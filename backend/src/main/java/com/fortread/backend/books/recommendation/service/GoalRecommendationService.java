package com.fortread.backend.books.recommendation.service;



import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fortread.backend.books.recommendation.config.ReadingGoal;
import com.fortread.backend.books.recommendation.dto.BookShelfDto;
import com.fortread.backend.books.search.dto.BookSearchItemResponse;
import com.fortread.backend.integration.googlebooks.dto.GoogleBookItem;
import com.fortread.backend.integration.googlebooks.dto.GoogleVolumeInfo;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import java.util.*;
import java.util.concurrent.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class GoalRecommendationService {

    private final GeminiClient      geminiClient;
    private final BookCacheService  bookCacheService;
    private final BookFilterService bookFilterService;
    private final RestTemplate      restTemplate;
    private final ObjectMapper      objectMapper;

    @Value("${recommendation.shelves.books-per-shelf:10}")
    private int booksPerShelf;

    private static final String GOOGLE_BOOKS_URL  = "https://www.googleapis.com/books/v1/volumes";
    private static final String GOAL_CACHE_PREFIX = "goal::";
    private static final int    GOAL_TTL_HOURS    = 24;
    private static final int    QUERIES_PER_GOAL  = 3;
    private static final int    FETCH_PER_QUERY   = 15;

    // ── Public entry point ────────────────────────────────────────────────────

    public BookShelfDto getGoalShelf(ReadingGoal goal) {
        String cacheKey = GOAL_CACHE_PREFIX + goal.getId();

        // Step 1: DB cache check
        Optional<BookShelfDto> cached = bookCacheService.getDiscoverResult(cacheKey);
        if (cached.isPresent()) {
            log.info("Goal cache HIT: '{}'", goal.getId());
            return cached.get();
        }
        log.info("Goal cache MISS: '{}' — calling Gemini + Google Books", goal.getId());

        // Step 2: Ask Gemini for 3 targeted search queries
        List<String> queries = generateQueries(goal);
        if (queries.isEmpty()) {
            log.warn("Gemini returned no queries for goal '{}'", goal.getId());
            return emptyShelf(goal);
        }

        // Step 3: Fetch Google Books for all queries in parallel
        // Returns List<GoogleBookItem> — deserialized with Jackson using your existing DTO
        List<GoogleBookItem> rawItems = fetchBooksParallel(queries);

        // Step 4: Filter + deduplicate
        // BookFilterService.filterAndDeduplicate() takes List<GoogleBookItem> — exact match
        List<GoogleBookItem> filtered =
                bookFilterService.filterAndDeduplicate(rawItems, booksPerShelf);

        if (filtered.isEmpty()) {
            log.warn("No books survived filtering for goal '{}'", goal.getId());
            return emptyShelf(goal);
        }

        log.info("Goal '{}': {} raw → {} after filter",
                goal.getId(), rawItems.size(), filtered.size());

        // Step 5: Map List<GoogleBookItem> → List<BookSearchItemResponse>
        // Done inline — BookFilterService only exposes filterAndDeduplicate()
        // Mapping uses exact field names from GoogleVolumeInfo and BookSearchItemResponse
        List<BookSearchItemResponse> books = mapToBookSearchItems(filtered);

        // Step 6: Build shelf
        BookShelfDto shelf = BookShelfDto.builder()
                .shelfType(cacheKey)
                .title(goal.getEmoji() + " " + goal.getLabel())
                .subtitle(goal.getDescription())
                .matchTag("Goal Pick")
                .books(books)
                .build();

        // Step 7: Cache with 24hr TTL
        try {
            bookCacheService.saveDiscoverResultWithTtl(
                    cacheKey, goal.getLabel(), shelf, GOAL_TTL_HOURS);
        } catch (Exception e) {
            log.error("Failed to cache goal shelf '{}': {}", cacheKey, e.getMessage());
        }

        return shelf;
    }

    public List<Map<String, Object>> getAllGoals() {
        List<Map<String, Object>> result = new ArrayList<>();
        for (ReadingGoal g : ReadingGoal.values()) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id",          g.getId());
            m.put("label",       g.getLabel());
            m.put("emoji",       g.getEmoji());
            m.put("description", g.getDescription());
            result.add(m);
        }
        return result;
    }

    // ── GoogleBookItem → BookSearchItemResponse mapping ───────────────────────

    /**
     * Maps List<GoogleBookItem> → List<BookSearchItemResponse>.
     *
     * Field mapping:
     *   GoogleBookItem.id                       → googleBooksId
     *   GoogleVolumeInfo.title                  → title
     *   GoogleVolumeInfo.authors                → authors
     *   GoogleVolumeInfo.publisher              → publisher
     *   GoogleVolumeInfo.publishedDate          → publishedDate
     *   GoogleVolumeInfo.description            → description
     *   GoogleVolumeInfo.imageLinks.thumbnail   → coverImage (HTTPS, no curl)
     *   GoogleVolumeInfo.getIsbn()              → isbn  (ISBN-13 preferred)
     *   GoogleVolumeInfo.pageCount              → pageCount
     *   GoogleVolumeInfo.categories             → categories
     *   isSaved                                 → false (feed context, not user library)
     */
    private List<BookSearchItemResponse> mapToBookSearchItems(List<GoogleBookItem> items) {
        List<BookSearchItemResponse> result = new ArrayList<>();
        for (GoogleBookItem item : items) {
            if (item == null || item.getVolumeInfo() == null) continue;
            result.add(mapSingle(item));
        }
        return result;
    }

    private BookSearchItemResponse mapSingle(GoogleBookItem item) {
        GoogleVolumeInfo info = item.getVolumeInfo();

        // Pick best cover — prefer thumbnail, fall back to smallThumbnail
        String coverImage = null;
        if (info.getImageLinks() != null) {
            String raw = info.getImageLinks().getThumbnail() != null
                    ? info.getImageLinks().getThumbnail()
                    : info.getImageLinks().getSmallThumbnail();
            if (raw != null) {
                // Force HTTPS + remove curl distortion parameter
                coverImage = raw
                        .replace("http://", "https://")
                        .replace("&edge=curl", "");
            }
        }

        return BookSearchItemResponse.builder()
                .googleBooksId(item.getId())
                .title(info.getTitle())
                .authors(info.getAuthors())
                .publisher(info.getPublisher())
                .publishedDate(info.getPublishedDate())
                .description(info.getDescription())
                .coverImage(coverImage)
                .isbn(info.getIsbn())           // uses GoogleVolumeInfo.getIsbn() helper
                .pageCount(info.getPageCount() > 0 ? info.getPageCount() : null)
                .categories(info.getCategories())
                .isSaved(false)
                .build();
    }

    // ── Gemini query generation ───────────────────────────────────────────────

    private List<String> generateQueries(ReadingGoal goal) {
        try {
            String prompt =
                    "A reader wants to " + goal.getLabel().toLowerCase() + ".\n" +
                            "Their goal: " + goal.getGeminiHint() + "\n\n" +
                            "Generate exactly " + QUERIES_PER_GOAL + " diverse Google Books search " +
                            "queries that would find the best books for this goal. Each query should " +
                            "target a different angle so results are varied and complementary.\n\n" +
                            "Rules:\n" +
                            "- Each query: 3-6 words\n" +
                            "- Specific topic keywords, not author names\n" +
                            "- Different enough to surface different books\n\n" +
                            "Respond ONLY with valid JSON, no markdown:\n" +
                            "{\"queries\": [\"query one\", \"query two\", \"query three\"]}";

            String rawJson = geminiClient.generateRawJson(prompt);

            Map<String, Object> parsed = objectMapper.readValue(
                    rawJson, new TypeReference<Map<String, Object>>() {});

            Object queriesObj = parsed.get("queries");
            if (queriesObj instanceof List) {
                List<String> queries = new ArrayList<>();
                for (Object q : (List<?>) queriesObj) {
                    if (q instanceof String) queries.add((String) q);
                }
                return queries;
            }
            return Collections.emptyList();

        } catch (Exception e) {
            log.error("Gemini query generation failed for goal '{}': {}",
                    goal.getId(), e.getMessage());
            return List.of(goal.getGeminiHint());
        }
    }

    // ── Google Books parallel fetch ───────────────────────────────────────────

    private List<GoogleBookItem> fetchBooksParallel(List<String> queries) {
        ExecutorService executor = Executors.newFixedThreadPool(
                Math.min(queries.size(), 3));
        List<Future<List<GoogleBookItem>>> futures = new ArrayList<>();

        for (String query : queries) {
            futures.add(executor.submit(() -> fetchGoogleBooks(query, FETCH_PER_QUERY)));
        }

        List<GoogleBookItem> all = new ArrayList<>();
        for (Future<List<GoogleBookItem>> future : futures) {
            try {
                all.addAll(future.get(10, TimeUnit.SECONDS));
            } catch (Exception e) {
                log.warn("Parallel book fetch failed: {}", e.getMessage());
            }
        }

        executor.shutdown();
        return all;
    }

    /**
     * Fetches Google Books API and deserializes each item into GoogleBookItem.
     * Uses objectMapper.treeToValue() — compatible with @JsonIgnoreProperties
     * on GoogleBookItem and GoogleVolumeInfo, so unknown fields are safely ignored.
     */
    private List<GoogleBookItem> fetchGoogleBooks(String query, int maxResults) {
        try {
            String url = UriComponentsBuilder.fromHttpUrl(GOOGLE_BOOKS_URL)
                    .queryParam("q",            query)
                    .queryParam("maxResults",   maxResults)
                    .queryParam("orderBy",      "relevance")
                    .queryParam("printType",    "books")
                    .queryParam("langRestrict", "en")
                    .toUriString();

            ResponseEntity<String> response = restTemplate.exchange(
                    url, HttpMethod.GET, null, String.class);

            if (response.getBody() == null) return Collections.emptyList();

            JsonNode root  = objectMapper.readTree(response.getBody());
            JsonNode items = root.path("items");

            if (!items.isArray() || items.isEmpty()) return Collections.emptyList();

            List<GoogleBookItem> books = new ArrayList<>();
            for (JsonNode itemNode : items) {
                try {
                    books.add(objectMapper.treeToValue(itemNode, GoogleBookItem.class));
                } catch (Exception e) {
                    log.debug("Skipping undeserializable book item: {}", e.getMessage());
                }
            }
            return books;

        } catch (Exception e) {
            log.warn("Google Books fetch failed for '{}': {}", query, e.getMessage());
            return Collections.emptyList();
        }
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private BookShelfDto emptyShelf(ReadingGoal goal) {
        return BookShelfDto.builder()
                .shelfType(GOAL_CACHE_PREFIX + goal.getId())
                .title(goal.getEmoji() + " " + goal.getLabel())
                .subtitle(goal.getDescription())
                .matchTag("Goal Pick")
                .books(Collections.emptyList())
                .build();
    }
}