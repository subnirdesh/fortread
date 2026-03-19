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

    private static final String SYSTEM_PROMPT = """
            You are a book recommendation assistant for Fortread, a reading community platform.
            A user will describe their mood, situation, or what they want from reading.
            Extract their intent and return ONLY valid JSON with NO markdown fences, NO extra text.
            The JSON must contain exactly these fields:
            {
              "shelfTitle": "short poetic shelf title, max 6 words",
              "shelfSubtitle": "one sentence explaining why these books fit this mood",
              "googleBooksQuery": "an optimised Google Books API search query string",
              "mood": "single lowercase word mood label",
              "matchTag": "single capitalised word shown as badge on each book card e.g. Hopeful"
            }
            """;

    public GeminiIntentDto extractIntent(String userPrompt) {
        log.info("Calling Gemini. Prompt: '{}'", userPrompt);

        String url = buildUrl();
        HttpEntity<Map<String, Object>> request = buildRequest(userPrompt);

        try {
            ResponseEntity<String> response = restTemplate.exchange(
                    url, HttpMethod.POST, request, String.class
            );
            String rawJson = extractTextFromResponse(response.getBody());
            log.debug("Gemini raw response: {}", rawJson);

            GeminiIntentDto intent = objectMapper.readValue(rawJson, GeminiIntentDto.class);
            log.info("Intent extracted: shelfTitle='{}', query='{}'",
                    intent.getShelfTitle(), intent.getGoogleBooksQuery());
            return intent;

        } catch (Exception e) {
            log.error("Gemini API call failed: {}", e.getMessage(), e);
            throw new RuntimeException("Failed to extract intent from Gemini: " + e.getMessage(), e);
        }
    }

    private String buildUrl() {
        RecommendationConfig.Gemini g = config.getGemini();
        return String.format("%s/%s:generateContent?key=%s",
                g.getBaseUrl(), g.getModel(), g.getApiKey());
    }

    private HttpEntity<Map<String, Object>> buildRequest(String userPrompt) {
        RecommendationConfig.Gemini g = config.getGemini();
        String fullPrompt = SYSTEM_PROMPT + "\n\nUser input: \"" + userPrompt + "\"";

        Map<String, Object> body = Map.of(
                "contents", List.of(
                        Map.of("parts", List.of(Map.of("text", fullPrompt)))
                ),
                "generationConfig", Map.of(
                        "temperature", g.getTemperature(),
                        "maxOutputTokens", g.getMaxOutputTokens(),
                        "responseMimeType", "application/json"
                )
        );

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        return new HttpEntity<>(body, headers);
    }

    private String extractTextFromResponse(String responseBody) throws Exception {
        JsonNode root = objectMapper.readTree(responseBody);
        String text = root
                .path("candidates").get(0)
                .path("content")
                .path("parts").get(0)
                .path("text")
                .asText();

        return text
                .replaceAll("(?s)```json\\s*", "")
                .replaceAll("(?s)```\\s*", "")
                .trim();
    }
}
