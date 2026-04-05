package com.fortread.backend.books.recommendation.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fortread.backend.books.recommendation.config.RecommendationConfig;
import com.fortread.backend.books.recommendation.dto.GeminiIntentDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class GeminiClient {

    private final RestTemplate restTemplate;
    private final RecommendationConfig config;
    private final ObjectMapper objectMapper;

    // ==============================
    // SYSTEM PROMPT (JSON MODE)
    // ==============================
    private static final String SYSTEM_PROMPT = """
        You are a book recommendation assistant for Fortread.
        Extract intent and return ONLY valid JSON:
        {
          "shelfTitle": "...",
          "shelfSubtitle": "...",
          "googleBooksQuery": "...",
          "mood": "...",
          "matchTag": "..."
        }
        """;

    // ==============================
    // PUBLIC METHODS
    // ==============================

    public GeminiIntentDto extractIntent(String userPrompt) {
        try {
            String fullPrompt = SYSTEM_PROMPT + "\n\nUser input: \"" + userPrompt + "\"";

            HttpEntity<Map<String, Object>> request = buildJsonRequest(fullPrompt);
            String response = callGeminiApi(request);
            String cleaned = extractText(response);

            return objectMapper.readValue(cleaned, GeminiIntentDto.class);

        } catch (Exception e) {
            log.error("Intent extraction failed: {}", e.getMessage(), e);
            throw new RuntimeException("Gemini intent extraction failed", e);
        }
    }

    public String generateExplanation(String userQuery, String bookTitle, String description) {
        try {
            String prompt = String.format("""
                User searched for: "%s"
                
                Book: %s
                Description: %s
                
                Give ONE concise sentence explaining why it matches.
                No quotes. No "This book".
                """,
                    userQuery,
                    bookTitle,
                    description != null ? description : "No description"
            );

            HttpEntity<Map<String, Object>> request = buildTextRequest(prompt);
            String response = callGeminiApi(request);

            return extractText(response);

        } catch (Exception e) {
            log.warn("Explanation failed for '{}': {}", bookTitle, e.getMessage());
            return null;
        }
    }

    // ==============================
    // REQUEST BUILDERS
    // ==============================

    private HttpEntity<Map<String, Object>> buildJsonRequest(String prompt) {
        RecommendationConfig.Gemini g = config.getGemini();

        Map<String, Object> body = Map.of(
                "contents", List.of(Map.of(
                        "parts", List.of(Map.of("text", prompt))
                )),
                "generationConfig", Map.of(
                        "temperature", g.getTemperature(),
                        "maxOutputTokens", g.getMaxOutputTokens(),
                        "responseMimeType", "application/json"
                )
        );

        return buildHttpEntity(body);
    }

    private HttpEntity<Map<String, Object>> buildTextRequest(String prompt) {
        RecommendationConfig.Gemini g = config.getGemini();

        Map<String, Object> body = Map.of(
                "contents", List.of(Map.of(
                        "parts", List.of(Map.of("text", prompt))
                )),
                "generationConfig", Map.of(
                        "temperature", g.getTemperature(),
                        "maxOutputTokens", g.getMaxOutputTokens()
                )
        );

        return buildHttpEntity(body);
    }

    private HttpEntity<Map<String, Object>> buildHttpEntity(Map<String, Object> body) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        return new HttpEntity<>(body, headers);
    }

    // ==============================
    // CORE API CALL
    // ==============================

    private String callGeminiApi(HttpEntity<Map<String, Object>> request) {
        String url = buildUrl();

        ResponseEntity<String> response = restTemplate.exchange(
                url, HttpMethod.POST, request, String.class
        );

        if (!response.getStatusCode().is2xxSuccessful()) {
            throw new RuntimeException("Gemini API error: " + response.getStatusCode());
        }

        return response.getBody();
    }

    private String buildUrl() {
        RecommendationConfig.Gemini g = config.getGemini();
        return String.format("%s/%s:generateContent?key=%s",
                g.getBaseUrl(), g.getModel(), g.getApiKey());
    }

    // ==============================
    // RESPONSE PARSING
    // ==============================

    private String extractText(String responseBody) {
        try {
            JsonNode root = objectMapper.readTree(responseBody);

            JsonNode candidates = root.path("candidates");
            if (!candidates.isArray() || candidates.size() == 0) {
                throw new RuntimeException("No candidates in Gemini response");
            }

            String text = candidates.get(0)
                    .path("content")
                    .path("parts").get(0)
                    .path("text")
                    .asText();

            return cleanResponse(text);

        } catch (Exception e) {
            log.error("Failed to parse Gemini response: {}", e.getMessage());
            throw new RuntimeException("Invalid Gemini response", e);
        }
    }

    private String cleanResponse(String text) {
        return text
                .replaceAll("(?s)```json\\s*", "")
                .replaceAll("(?s)```\\s*", "")
                .trim();
    }
}