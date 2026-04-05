package com.fortread.backend.books.recommendation.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fortread.backend.books.recommendation.dto.BookShelfDto;
import com.fortread.backend.books.recommendation.dto.MlBookResult;
import com.fortread.backend.books.recommendation.dto.MlRecommendResponse;
import com.fortread.backend.books.search.dto.BookSearchItemResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class MlRecommendationServiceImpl implements MlRecommendationService {

    private final RestTemplate     restTemplate;
    private final GeminiClient     geminiClient;
    private final BookCacheService bookCacheService;
    private final RecommendationStatsService statsService;
    private final ObjectMapper     objectMapper;

    @Value("${recommendation.ml.api-url:http://localhost:8000}")
    private String mlApiUrl;

    // Prefix distinguishes ML cache entries from Gemini entries in the same table
    private static final String ML_CACHE_PREFIX   = "ml::";
    private static final int    EXPLANATION_LIMIT = 5;

    // ── Public entry point ───────────────────────────────────────────────────

    @Override
    public MlRecommendResponse recommend(String query, int k) {
        log.info("ML recommend: query='{}', k={}", query, k);

        long startTime = System.currentTimeMillis();
        String promptKey = ML_CACHE_PREFIX + normalisePrompt(query);

        // ── Step 1: Check DB cache ───────────────────────────────────────────
        Optional<BookShelfDto> cached = bookCacheService.getDiscoverResult(promptKey);
        if (cached.isPresent()) {
            log.info("ML cache HIT for key='{}'", promptKey);
            long elapsed = System.currentTimeMillis() - startTime;
            // Record as cache hit — response time is near-zero
            statsService.record(RecommendationStatsService.MODEL_ML, elapsed, true, false,
                    cached.get().getBooks() != null ? cached.get().getBooks().size() : 0);
            return shelfDtoToMlResponse(cached.get());
        }
        log.info("ML cache MISS for key='{}' — calling Flask + Gemini", promptKey);

        try {
            // ── Step 2: Call Flask ───────────────────────────────────────────
            List<MlBookResult> books = callFlask(query, k);
            if (books.isEmpty()) {
                log.warn("Flask returned no books for query='{}'", query);
                long elapsed = System.currentTimeMillis() - startTime;
                statsService.record(RecommendationStatsService.MODEL_ML, elapsed, false, false, 0);
                return emptyResponse(query);
            }

            // ── Step 3: Gemini explanations ──────────────────────────────────
            List<MlBookResult> toExplain = books.subList(0, Math.min(EXPLANATION_LIMIT, books.size()));
            enrichWithExplanations(query, toExplain);

            log.info("ML recommend complete: {} books, {} with explanations",
                    books.size(), toExplain.size());

            // ── Step 4: Build response ───────────────────────────────────────
            MlRecommendResponse response = new MlRecommendResponse(
                    "Picks for: \"" + query + "\"",
                    "Ranked by Fortread ML · explained by Gemini",
                    "ML Match",
                    books
            );

            // ── Step 5: Cache ────────────────────────────────────────────────
            saveToCache(promptKey, query, response);

            // ── Step 6: Record stats ─────────────────────────────────────────
            long elapsed = System.currentTimeMillis() - startTime;
            statsService.record(RecommendationStatsService.MODEL_ML, elapsed, false, false, books.size());

            return response;

        } catch (Exception e) {
            long elapsed = System.currentTimeMillis() - startTime;
            statsService.record(RecommendationStatsService.MODEL_ML, elapsed, false, true, 0);
            throw e; // re-throw so controller still returns 503
        }
    }


    // ── Flask ────────────────────────────────────────────────────────────────

    private List<MlBookResult> callFlask(String query, int k) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);

            Map<String, Object> body = Map.of("query", query, "k", k);
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);

            ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                    mlApiUrl + "/recommend",
                    HttpMethod.POST,
                    entity,
                    new ParameterizedTypeReference<Map<String, Object>>() {}
            );

            Map<String, Object> flaskBody = response.getBody();
            if (flaskBody == null) return Collections.emptyList();

            @SuppressWarnings("unchecked")
            List<Map<String, Object>> rawResults =
                    (List<Map<String, Object>>) flaskBody.getOrDefault("results", Collections.emptyList());

            return rawResults.stream().map(this::mapToMlBook).toList();

        } catch (Exception e) {
            log.error("Flask call failed for query='{}': {}", query, e.getMessage(), e);
            throw new RuntimeException("ML recommendation engine unavailable.", e);
        }
    }

    // ── Gemini enrichment ────────────────────────────────────────────────────

    private void enrichWithExplanations(String userQuery, List<MlBookResult> books) {
        for (MlBookResult book : books) {
            try {
                String explanation = geminiClient.generateExplanation(
                        userQuery, book.getTitle(), book.getDescription()
                );
                book.setExplanation(explanation);
            } catch (Exception e) {
                log.warn("Gemini explanation failed for '{}': {}", book.getTitle(), e.getMessage());
                book.setExplanation(null);
            }
        }
    }

    // ── Cache: write ─────────────────────────────────────────────────────────

    /**
     * Saves ML results into cached_discover_results.
     *
     * Problem: BookCacheService.saveDiscoverResult() expects BookShelfDto
     * with List<BookSearchItemResponse>, but we have List<MlBookResult>.
     *
     * Solution: Pack each MlBookResult into BookSearchItemResponse by
     * serialising { originalDescription, score, explanation } as a JSON
     * envelope in the description field. This survives the round-trip
     * without any schema changes.
     */
    private void saveToCache(String promptKey, String originalPrompt,
                             MlRecommendResponse response) {
        try {
            List<BookSearchItemResponse> storageBooks = response.getBooks()
                    .stream()
                    .map(this::mlBookToStorageBook)
                    .toList();

            BookShelfDto shelfDto = BookShelfDto.builder()
                    .shelfType(promptKey)
                    .title(response.getShelfTitle())
                    .subtitle(response.getShelfSubtitle())
                    .matchTag(response.getMatchTag())
                    .books(storageBooks)
                    .build();

            bookCacheService.saveDiscoverResult(promptKey, originalPrompt, shelfDto);
            log.info("ML result cached: key='{}'", promptKey);

        } catch (Exception e) {
            log.error("Failed to cache ML result '{}': {}", promptKey, e.getMessage());
            // Non-fatal — cache miss on next request is acceptable
        }
    }

    // ── Cache: read ──────────────────────────────────────────────────────────

    /**
     * Converts BookShelfDto (from cache) back to MlRecommendResponse.
     * Unpacks the JSON envelope from each book's description field.
     */
    private MlRecommendResponse shelfDtoToMlResponse(BookShelfDto shelf) {
        List<MlBookResult> books = shelf.getBooks()
                .stream()
                .map(this::storageBookToMlBook)
                .toList();

        return new MlRecommendResponse(
                shelf.getTitle(),
                shelf.getSubtitle(),
                shelf.getMatchTag(),
                books
        );
    }

    // ── BookSearchItemResponse ↔ MlBookResult conversion ────────────────────

    /**
     * Packs MlBookResult → BookSearchItemResponse for DB storage.
     *
     * Score and explanation are serialised into the description field:
     * {"originalDescription":"...","score":0.87,"explanation":"..."}
     */
    private BookSearchItemResponse mlBookToStorageBook(MlBookResult ml) {
        BookSearchItemResponse storage = new BookSearchItemResponse();
        storage.setTitle(ml.getTitle());
        storage.setAuthors(ml.getAuthors() != null
                ? List.of(ml.getAuthors().split(",\\s*"))
                : Collections.emptyList());

        try {
            Map<String, Object> envelope = new HashMap<>();
            envelope.put("originalDescription", ml.getDescription());
            envelope.put("score",               ml.getScore());
            envelope.put("explanation",         ml.getExplanation());
            storage.setDescription(objectMapper.writeValueAsString(envelope));
        } catch (Exception e) {
            // Fallback to plain description
            storage.setDescription(ml.getDescription());
        }

        return storage;
    }

    /**
     * Unpacks BookSearchItemResponse → MlBookResult from DB.
     * Detects JSON envelope vs plain description string.
     */
    private MlBookResult storageBookToMlBook(BookSearchItemResponse storage) {
        MlBookResult ml = new MlBookResult();
        ml.setTitle(storage.getTitle());
        ml.setAuthors(storage.getAuthors() != null
                ? String.join(", ", storage.getAuthors())
                : null);

        try {
            String desc = storage.getDescription();
            if (desc != null && desc.startsWith("{")) {
                // Packed envelope — unpack score + explanation
                Map<String, Object> envelope = objectMapper.readValue(
                        desc, new TypeReference<Map<String, Object>>() {}
                );
                ml.setDescription((String) envelope.get("originalDescription"));
                Object scoreObj = envelope.get("score");
                if (scoreObj instanceof Number) {
                    ml.setScore(((Number) scoreObj).doubleValue());
                }
                ml.setExplanation((String) envelope.get("explanation"));
            } else {
                ml.setDescription(desc);
            }
        } catch (Exception e) {
            ml.setDescription(storage.getDescription());
        }

        return ml;
    }

    // ── Small helpers ────────────────────────────────────────────────────────

    private MlBookResult mapToMlBook(Map<String, Object> raw) {
        MlBookResult book = new MlBookResult();
        book.setTitle(getString(raw, "title"));
        book.setAuthors(getString(raw, "authors"));
        book.setDescription(getString(raw, "description"));
        book.setExplanation(null);
        Object scoreObj = raw.get("score");
        if (scoreObj instanceof Number) {
            book.setScore(((Number) scoreObj).doubleValue());
        }
        return book;
    }

    private String getString(Map<String, Object> map, String key) {
        Object val = map.get(key);
        return val instanceof String ? (String) val : null;
    }

    /**
     * Normalises prompt to a stable cache key — same logic used by
     * RecommendationServiceImpl for Gemini discover results.
     * "Philosophy books that make sense!" → "philosophybooksthatmakesense"
     */
    private String normalisePrompt(String prompt) {
        return prompt.toLowerCase().replaceAll("[^a-z0-9]", "").trim();
    }

    private MlRecommendResponse emptyResponse(String query) {
        return new MlRecommendResponse(
                "Picks for: \"" + query + "\"",
                "No results returned from ML engine",
                "ML Match",
                Collections.emptyList()
        );
    }
}