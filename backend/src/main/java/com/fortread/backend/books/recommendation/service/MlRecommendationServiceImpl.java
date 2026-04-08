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
import org.springframework.web.util.UriComponentsBuilder;

import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class MlRecommendationServiceImpl implements MlRecommendationService {

    private final RestTemplate              restTemplate;
    private final GeminiClient             geminiClient;
    private final BookCacheService         bookCacheService;
    private final RecommendationStatsService statsService;
    private final ObjectMapper             objectMapper;

    @Value("${recommendation.ml.api-url:http://localhost:8000}")
    private String mlApiUrl;

    private static final String GOOGLE_BOOKS_URL  = "https://www.googleapis.com/books/v1/volumes";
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
            statsService.record(RecommendationStatsService.MODEL_ML, elapsed, true, false,
                    cached.get().getBooks() != null ? cached.get().getBooks().size() : 0);
            return shelfDtoToMlResponse(cached.get());
        }
        log.info("ML cache MISS for key='{}' — calling Flask + enrichment", promptKey);

        try {
            // ── Step 2: Call Flask for ranked books ──────────────────────────
            List<MlBookResult> books = callFlask(query, k);
            if (books.isEmpty()) {
                log.warn("Flask returned no books for query='{}'", query);
                long elapsed = System.currentTimeMillis() - startTime;
                statsService.record(RecommendationStatsService.MODEL_ML, elapsed, false, false, 0);
                return emptyResponse(query);
            }

            // ── Step 3: Enrich with Google Books covers ───────────────────────
            // All books get cover enrichment — non-fatal if individual lookups fail
            enrichWithCovers(books);

            // ── Step 4: Gemini explanations for top-N books ───────────────────
            List<MlBookResult> toExplain = books.subList(0, Math.min(EXPLANATION_LIMIT, books.size()));
            enrichWithExplanations(query, toExplain);

            log.info("ML recommend complete: {} books, {} with covers, {} with explanations",
                    books.size(),
                    books.stream().filter(b -> b.getCoverImage() != null).count(),
                    toExplain.size());

            // ── Step 5: Build response ───────────────────────────────────────
            MlRecommendResponse response = new MlRecommendResponse(
                    "Picks for: \"" + query + "\"",
                    "Ranked by Fortread ML · explained by Gemini",
                    "ML Match",
                    books
            );

            // ── Step 6: Persist to DB cache ──────────────────────────────────
            saveToCache(promptKey, query, response);

            // ── Step 7: Record stats ─────────────────────────────────────────
            long elapsed = System.currentTimeMillis() - startTime;
            statsService.record(RecommendationStatsService.MODEL_ML, elapsed, false, false, books.size());

            return response;

        } catch (Exception e) {
            long elapsed = System.currentTimeMillis() - startTime;
            statsService.record(RecommendationStatsService.MODEL_ML, elapsed, false, true, 0);
            throw e;
        }
    }

    // ── Flask call ───────────────────────────────────────────────────────────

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

    // ── Google Books cover enrichment ─────────────────────────────────────────

    /**
     * For each book, searches Google Books by title + author to find a cover image.
     * Mutates the books list in-place (sets coverImage field).
     *
     * Uses title+author query because Flask books have no ISBN.
     * Non-fatal — books without covers still show with placeholder.
     */
    private void enrichWithCovers(List<MlBookResult> books) {
        for (MlBookResult book : books) {
            try {
                String cover = fetchCoverFromGoogleBooks(book.getTitle(), book.getAuthors());
                if (cover != null) {
                    book.setCoverImage(cover);
                }
            } catch (Exception e) {
                // Non-fatal — book still shows without cover
                log.debug("Cover fetch failed for '{}': {}", book.getTitle(), e.getMessage());
            }
        }
    }

    /**
     * Calls Google Books API with title + author query.
     * Returns the best available cover URL or null if not found.
     *
     * Query strategy: "intitle:{title} inauthor:{firstAuthor}"
     * Prefers: extraLarge → large → thumbnail → smallThumbnail
     * Always forces HTTPS and strips &edge=curl distortion.
     */
    private String fetchCoverFromGoogleBooks(String title, String authors) {
        if (title == null || title.isBlank()) return null;

        // Build search query — use first author only to avoid over-constraining
        String firstAuthor = authors != null
                ? authors.split(",")[0].trim()
                : "";

        String searchQuery = firstAuthor.isBlank()
                ? "intitle:" + title
                : "intitle:" + title + " inauthor:" + firstAuthor;

        String url = UriComponentsBuilder.fromHttpUrl(GOOGLE_BOOKS_URL)
                .queryParam("q",          searchQuery)
                .queryParam("maxResults", 1)
                .queryParam("fields",     "items(id,volumeInfo(imageLinks))")
                .toUriString();

        ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                url, HttpMethod.GET, null,
                new ParameterizedTypeReference<Map<String, Object>>() {}
        );

        Map<String, Object> body = response.getBody();
        if (body == null) return null;

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> items = (List<Map<String, Object>>) body.get("items");
        if (items == null || items.isEmpty()) return null;

        @SuppressWarnings("unchecked")
        Map<String, Object> volumeInfo = (Map<String, Object>) items.get(0).get("volumeInfo");
        if (volumeInfo == null) return null;

        @SuppressWarnings("unchecked")
        Map<String, Object> imageLinks = (Map<String, Object>) volumeInfo.get("imageLinks");
        if (imageLinks == null) return null;

        // Prefer highest resolution
        String cover = firstNonNull(
                getString(imageLinks, "extraLarge"),
                getString(imageLinks, "large"),
                getString(imageLinks, "thumbnail"),
                getString(imageLinks, "smallThumbnail")
        );

        if (cover == null) return null;

        // Force HTTPS + remove curl distortion
        return cover.replace("http://", "https://").replace("&edge=curl", "");
    }

    // ── Gemini explanation enrichment ─────────────────────────────────────────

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
        }
    }

    // ── Cache: read ──────────────────────────────────────────────────────────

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

    // ── BookSearchItemResponse ↔ MlBookResult conversion ─────────────────────

    /**
     * Packs MlBookResult → BookSearchItemResponse for DB storage.
     * Envelope format stored in description field:
     * {"originalDescription":"...","score":0.87,"explanation":"...","coverImage":"https://..."}
     */
    private BookSearchItemResponse mlBookToStorageBook(MlBookResult ml) {
        BookSearchItemResponse storage = new BookSearchItemResponse();
        storage.setTitle(ml.getTitle());
        storage.setAuthors(ml.getAuthors() != null
                ? List.of(ml.getAuthors().split(",\\s*"))
                : Collections.emptyList());
        // Store coverImage directly on the DTO field too for easy access
        storage.setCoverImage(ml.getCoverImage());

        try {
            Map<String, Object> envelope = new HashMap<>();
            envelope.put("originalDescription", ml.getDescription());
            envelope.put("score",               ml.getScore());
            envelope.put("explanation",         ml.getExplanation());
            envelope.put("coverImage",          ml.getCoverImage()); // persisted in envelope
            storage.setDescription(objectMapper.writeValueAsString(envelope));
        } catch (Exception e) {
            storage.setDescription(ml.getDescription());
        }

        return storage;
    }

    /**
     * Unpacks BookSearchItemResponse → MlBookResult from DB cache.
     * Restores score, explanation, and coverImage from JSON envelope.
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
                Map<String, Object> envelope = objectMapper.readValue(
                        desc, new TypeReference<Map<String, Object>>() {}
                );
                ml.setDescription((String) envelope.get("originalDescription"));
                Object scoreObj = envelope.get("score");
                if (scoreObj instanceof Number) {
                    ml.setScore(((Number) scoreObj).doubleValue());
                }
                ml.setExplanation((String) envelope.get("explanation"));
                ml.setCoverImage((String) envelope.get("coverImage")); // restored from cache
            } else {
                ml.setDescription(desc);
                // Fallback: try coverImage from the DTO field directly
                ml.setCoverImage(storage.getCoverImage());
            }
        } catch (Exception e) {
            ml.setDescription(storage.getDescription());
            ml.setCoverImage(storage.getCoverImage());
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
        book.setCoverImage(null); // will be set by enrichWithCovers()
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

    @SafeVarargs
    private <T> T firstNonNull(T... values) {
        for (T v : values) if (v != null) return v;
        return null;
    }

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