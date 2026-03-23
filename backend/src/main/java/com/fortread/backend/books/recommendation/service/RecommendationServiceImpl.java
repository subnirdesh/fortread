package com.fortread.backend.books.recommendation.service;


import com.fortread.backend.books.recommendation.config.RecommendationConfig;
import com.fortread.backend.books.recommendation.dto.*;
import com.fortread.backend.books.search.dto.BookSearchItemResponse;
import com.fortread.backend.books.search.dto.BookSearchRequest;
import com.fortread.backend.integration.googlebooks.client.GoogleBooksClient;
import com.fortread.backend.integration.googlebooks.dto.GoogleBookItem;
import com.fortread.backend.integration.googlebooks.dto.GoogleBooksApiResponse;
import com.fortread.backend.integration.googlebooks.dto.GoogleVolumeInfo;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

/**
 * Recommendation service — DB-backed caching via BookCacheService.
 *
 * Flow for discover():
 *  1. Normalise prompt → generate prompt key
 *  2. Check DB cache → return if fresh hit
 *  3. MISS → call Gemini + Google Books + filter
 *  4. Save result to DB cache
 *  5. Return result
 *
 * Flow for getStaticShelves():
 *  1. Check DB for all 4 shelf types
 *  2. For each shelf: fresh hit → use DB, stale/missing → fetch from Google Books
 *  3. Save any newly fetched shelves to DB
 *  4. Return all 4 shelves
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class RecommendationServiceImpl implements RecommendationService {

    private final GeminiClient       geminiClient;
    private final GoogleBooksClient  googleBooksClient;
    private final BookFilterService  bookFilterService;
    private final RecommendationConfig config;
    private final BookCacheService   bookCacheService;

    private static final List<StaticShelfDef> STATIC_SHELF_DEFS = List.of(
            new StaticShelfDef("TRENDING",       "Captivating the world right now",          "The books everyone is talking about",              "bestseller fiction 2024"),
            new StaticShelfDef("QUICK_READS",    "Finish before Monday",                     "Under 250 pages — satisfying and complete",        "short novels literary fiction"),
            new StaticShelfDef("ACCLAIMED",      "Critically acclaimed this year",            "Prize winners and editor's darlings",              "booker prize winner literary 2024"),
            new StaticShelfDef("MIND_EXPANDING", "Expand your mind",                         "Non-fiction that genuinely changes how you think", "popular science philosophy self-improvement")
    );

    // ── Public API ─────────────────────────────────────────────────────────────

    @Override
    public DiscoverResponse discover(String prompt) {
        String promptKey = normalisePrompt(prompt);
        log.info("Discover request. promptKey='{}'", promptKey);

        // 1. Check DB cache first
        Optional<BookShelfDto> cached = bookCacheService.getDiscoverResult(promptKey);
        if (cached.isPresent()) {
            log.info("Cache HIT — discover: '{}'", promptKey);
            return DiscoverResponse.builder()
                    .aiShelf(cached.get())
                    .staticShelves(Collections.emptyList())
                    .build();
        }

        // 2. Cache MISS — call Gemini + Google Books
        log.info("Cache MISS — calling Gemini for: '{}'", promptKey);
        GeminiIntentDto intent = geminiClient.extractIntent(prompt);

        List<BookSearchItemResponse> books = fetchAndFilter(
                intent.getGoogleBooksQuery(),
                config.getShelves().getBooksPerShelf()
        );

        BookShelfDto aiShelf = BookShelfDto.builder()
                .title(intent.getShelfTitle())
                .subtitle(intent.getShelfSubtitle())
                .matchTag(intent.getMatchTag())
                .shelfType("AI_CURATED")
                .books(books)
                .build();

        // 3. Save to DB cache asynchronously — don't block the response
        try {
            bookCacheService.saveDiscoverResult(promptKey, prompt, aiShelf);
        } catch (Exception e) {
            log.warn("Failed to persist discover cache, continuing: {}", e.getMessage());
        }

        return DiscoverResponse.builder()
                .aiShelf(aiShelf)
                .staticShelves(Collections.emptyList())
                .build();
    }

    @Override
    public DiscoverResponse getStaticShelves() {
        log.info("Static shelves requested");

        List<BookShelfDto> shelves = new ArrayList<>();

        for (StaticShelfDef def : STATIC_SHELF_DEFS) {

            // 1. Check DB cache for this shelf type
            Optional<BookShelfDto> cached = bookCacheService.getShelf(def.type());

            if (cached.isPresent()) {
                log.info("Cache HIT — shelf: '{}'", def.type());
                shelves.add(cached.get());
                continue;
            }

            // 2. Cache MISS — fetch from Google Books
            log.info("Cache MISS — fetching shelf: '{}'", def.type());
            try {
                List<BookSearchItemResponse> books = fetchAndFilter(
                        def.query(),
                        config.getShelves().getBooksPerShelf()
                );

                BookShelfDto shelf = BookShelfDto.builder()
                        .title(def.title())
                        .subtitle(def.subtitle())
                        .matchTag(null)
                        .shelfType(def.type())
                        .books(books)
                        .build();

                // 3. Persist to DB
                bookCacheService.saveShelf(shelf);
                shelves.add(shelf);

            } catch (Exception e) {
                log.error("Failed to load shelf '{}': {}", def.type(), e.getMessage());
            }
        }

        return DiscoverResponse.builder()
                .aiShelf(null)
                .staticShelves(shelves)
                .build();
    }

    // ── Prompt normalisation ───────────────────────────────────────────────────

    public String normalisePrompt(String prompt) {
        if (prompt == null) return "";
        String normalised = prompt.toLowerCase()
                .replaceAll("[^a-z0-9\\s]", "")
                .replaceAll("\\s+", " ")
                .trim();
        // Truncate to 255 chars to fit the DB column
        return normalised.length() > 255 ? normalised.substring(0, 255) : normalised;
    }

    // ── Private helpers ────────────────────────────────────────────────────────

    private List<BookSearchItemResponse> fetchAndFilter(String query, int maxResults) {
        int fetchSize = maxResults * config.getShelves().getFetchMultiplier();
        log.debug("Google Books fetch: query='{}', fetchSize={}", query, fetchSize);

        BookSearchRequest searchRequest = BookSearchRequest.builder()
                .query(query)
                .searchType(BookSearchRequest.SearchType.ALL)
                .sortOrder(BookSearchRequest.SortOrder.RELEVANCE)
                .build();
        searchRequest.applyDefaults();

        GoogleBooksApiResponse apiResponse = googleBooksClient.searchBooks(searchRequest, 0, fetchSize);

        if (apiResponse == null || apiResponse.getItems() == null) {
            log.warn("Google Books returned no results for: '{}'", query);
            return Collections.emptyList();
        }

        List<GoogleBookItem> filtered = bookFilterService.filterAndDeduplicate(
                apiResponse.getItems(), maxResults
        );

        return filtered.stream()
                .map(this::mapToBookCard)
                .toList();
    }

    private BookSearchItemResponse mapToBookCard(GoogleBookItem item) {
        GoogleVolumeInfo info = item.getVolumeInfo();
        return BookSearchItemResponse.builder()
                .googleBooksId(item.getId())
                .title(info.getTitle())
                .authors(info.getAuthors())
                .publisher(info.getPublisher())
                .publishedDate(info.getPublishedDate())
                .description(truncate(info.getDescription(), 200))
                .coverImage(getCoverImage(info))
                .isbn(info.getIsbn())
                .pageCount(info.getPageCount())
                .categories(info.getCategories())
                .isSaved(false)
                .build();
    }

    private String getCoverImage(GoogleVolumeInfo info) {
        if (info.getImageLinks() == null) return null;
        String t = info.getImageLinks().getThumbnail();
        return t != null ? t : info.getImageLinks().getSmallThumbnail();
    }

    private String truncate(String text, int max) {
        if (text == null) return null;
        return text.length() <= max ? text : text.substring(0, max - 3) + "...";
    }

    private record StaticShelfDef(String type, String title, String subtitle, String query) {}
}