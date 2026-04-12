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
        You are a book recommendation assistant for Fortread.
        Extract intent and return ONLY valid JSON with no extra text:
        {
          "shelfTitle": "...",
          "shelfSubtitle": "...",
          "googleBooksQuery": "...",
          "mood": "...",
          "matchTag": "..."
        }

        Rules for each field:

        shelfTitle    — Short, evocative shelf label (3-5 words). E.g. "Accessible Philosophy", "Stories That Heal"
        shelfSubtitle — One gentle sentence describing the shelf. E.g. "Philosophy that speaks to everyday life"
        matchTag      — 1-2 word vibe label. E.g. "Reflective", "Feel-Good", "Mind-Expanding"
        mood          — Single word emotional tone. E.g. "hopeful", "curious", "melancholic"

        googleBooksQuery — THIS IS THE MOST IMPORTANT FIELD. Rules:
          - Short keyword phrase, NOT a natural language sentence
          - 3-5 words maximum
          - Use subject: prefix for ONE genre word only
          - Be specific, avoid filler words like "that", "make", "actually"
          - Examples:
              "short stories about grief and healing"      →  "subject:fiction grief healing short stories"
              "philosophy books that actually make sense"  →  "subject:philosophy beginner accessible"
              "sci-fi books about AI taking over"          →  "subject:fiction artificial intelligence"
              "something to read when feeling anxious"     →  "subject:self-help anxiety mindfulness"
              "epic fantasy with strong female leads"      →  "subject:fantasy women protagonists"
              "i want to earn money and be successful"     →  "subject:self-help wealth success mindset"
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

            GeminiIntentDto intent = objectMapper.readValue(cleaned, GeminiIntentDto.class);
            log.info("Gemini intent: query='{}', title='{}'",
                    intent.getGoogleBooksQuery(), intent.getShelfTitle());

            return intent;

        } catch (Exception e) {
            log.warn("Gemini failed — using fallback intent: {}", e.getMessage());
            return buildFallbackIntent(userPrompt);
        }
    }

    private GeminiIntentDto buildFallbackIntent(String userPrompt) {
        // Instead of raw prompt, construct a minimal subject-tagged query
        // by extracting the most meaningful keywords from the prompt
        String fallbackQuery = buildFallbackQuery(userPrompt);
        log.info("Fallback query constructed: '{}'", fallbackQuery);

        return GeminiIntentDto.builder()
                .shelfTitle("Picks for You")
                .shelfSubtitle("Books that match your search")
                .googleBooksQuery(fallbackQuery)
                .mood(null)
                .matchTag("General Match")
                .build();
    }

    private String buildFallbackQuery(String userPrompt) {
        if (userPrompt == null || userPrompt.isBlank()) return "bestseller books";

        // Strip common filler words and keep meaningful keywords
        String cleaned = userPrompt.toLowerCase()
                .replaceAll("\\b(i|want|to|be|a|an|the|and|or|that|make|actually|books?|about|for|me|my|when|with|how|some|good|great|really|very|just|like)\\b", " ")
                .replaceAll("\\s+", " ")
                .trim();

        // Take first 4 meaningful words
        String[] words = cleaned.split("\\s+");
        String keywords = String.join(" ",
                java.util.Arrays.copyOfRange(words, 0, Math.min(words.length, 4))
        ).trim();

        return keywords.isBlank() ? "bestseller books" : keywords;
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
                    userQuery, bookTitle,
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

    public String generateRawJson(String prompt) {
        try {
            HttpEntity<Map<String, Object>> request = buildJsonRequest(prompt);
            String response = callGeminiApi(request);
            return extractText(response);
        } catch (Exception e) {
            log.error("generateRawJson failed: {}", e.getMessage(), e);
            throw new RuntimeException("Gemini raw JSON call failed: " + e.getMessage(), e);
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
        log.info("Calling Gemini API: model={}", config.getGemini().getModel());
        ResponseEntity<String> response = restTemplate.exchange(
                url, HttpMethod.POST, request, String.class
        );
        log.info("Gemini response status: {}", response.getStatusCode());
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
            if (!candidates.isArray() || candidates.isEmpty()) {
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