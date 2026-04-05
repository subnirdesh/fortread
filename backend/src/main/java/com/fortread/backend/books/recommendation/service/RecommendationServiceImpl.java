package com.fortread.backend.books.recommendation.service;

import com.fortread.backend.books.browse.client.NytClient;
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

import java.util.*;

/**
 * Recommendation service with DB-backed caching.
 *
 * Shelf data sources:
 *  TRENDING       → NYT Hardcover Fiction bestseller list  (real cultural relevance)
 *  ACCLAIMED      → NYT Hardcover Nonfiction bestseller list
 *  QUICK_READS    → Google Books (short novels filter)
 *  MIND_EXPANDING → Google Books (non-fiction subject filter)
 *  AI_CURATED     → Gemini intent extraction + Google Books
 *
 * Each NYT shelf: NytClient → NytEnrichmentService → BookFilterService → DB cache
 * Each Google shelf: GoogleBooksClient → BookFilterService → DB cache
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class RecommendationServiceImpl implements RecommendationService {

    private final GeminiClient         geminiClient;
    private final GoogleBooksClient    googleBooksClient;
    private final BookFilterService    bookFilterService;
    private final RecommendationConfig config;
    private final BookCacheService     bookCacheService;
    private final NytClient nytClient;
    private final RecommendationStatsService statsService;

    // ── Shelf definitions ──────────────────────────────────────────────────────
    // NYT_TRENDING and NYT_ACCLAIMED use NytClient as source.
    // QUICK_READS and MIND_EXPANDING use Google Books directly.

    private enum ShelfSource { NYT_TRENDING, NYT_ACCLAIMED, GOOGLE_BOOKS }

    private record StaticShelfDef(
            String shelfType,
            String title,
            String subtitle,
            ShelfSource source,
            String googleBooksQuery     // only used when source = GOOGLE_BOOKS
    ) {}

    private static final List<StaticShelfDef> STATIC_SHELF_DEFS = List.of(
            new StaticShelfDef(
                    "TRENDING",
                    "Captivating the world right now",
                    "This week's NYT bestsellers",
                    ShelfSource.NYT_TRENDING,
                    null
            ),
            new StaticShelfDef(
                    "ACCLAIMED",
                    "Critically acclaimed right now",
                    "NYT bestselling nonfiction — ideas that matter",
                    ShelfSource.NYT_ACCLAIMED,
                    null
            ),
            new StaticShelfDef(
                    "QUICK_READS",
                    "Finish before Monday",
                    "Under 250 pages — satisfying and complete",
                    ShelfSource.GOOGLE_BOOKS,
                    "short novels literary fiction"
            ),
            new StaticShelfDef(
                    "MIND_EXPANDING",
                    "Expand your mind",
                    "Non-fiction that genuinely changes how you think",
                    ShelfSource.GOOGLE_BOOKS,
                    "popular science philosophy self-improvement"
            )
    );

    // ── Public API ─────────────────────────────────────────────────────────────

    @Override
    public DiscoverResponse discover(String prompt) {

        long startTime = System.currentTimeMillis();
        String promptKey = normalisePrompt(prompt);
        log.info("Discover: promptKey='{}'", promptKey);

        // 1. Check DB cache
        Optional<BookShelfDto> cached = bookCacheService.getDiscoverResult(promptKey);
        if (cached.isPresent()) {
            long elapsed = System.currentTimeMillis() - startTime;
            statsService.record(RecommendationStatsService.MODEL_GEMINI,
                    elapsed, true, false,
                    cached.get().getBooks() != null
                            ? cached.get().getBooks().size() : 0);
            log.info("Cache HIT — discover '{}'", promptKey);
            return DiscoverResponse.builder()
                    .aiShelf(cached.get())
                    .staticShelves(Collections.emptyList())
                    .build();
        }

        try {
            log.info("Cache MISS — calling Gemini for '{}'", promptKey);

            GeminiIntentDto intent = geminiClient.extractIntent(prompt);

            List<BookSearchItemResponse> books = fetchAndFilterFromGoogle(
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

            // 3. Persist to DB
            try {
                bookCacheService.saveDiscoverResult(promptKey, prompt, aiShelf);
            } catch (Exception e) {
                log.warn("Failed to persist discover cache: {}", e.getMessage());
            }


            long elapsed = System.currentTimeMillis() - startTime;
            statsService.record(
                    RecommendationStatsService.MODEL_GEMINI,
                    elapsed,
                    false, // cache miss
                    false, // no error
                    aiShelf.getBooks() != null ? aiShelf.getBooks().size() : 0
            );

            return DiscoverResponse.builder()
                    .aiShelf(aiShelf)
                    .staticShelves(Collections.emptyList())
                    .build();

        } catch (Exception e) {
            long elapsed = System.currentTimeMillis() - startTime;
            statsService.record(
                    RecommendationStatsService.MODEL_GEMINI,
                    elapsed,
                    false, // cache miss
                    true,  // error occurred
                    0
            );

            throw e;
        }
    }



    /**
     * Standard Google Books fetch + BookFilterService dedup/quality filter.
     */
    private List<BookSearchItemResponse> fetchAndFilterFromGoogle(String query, int maxResults) {
        int fetchSize = maxResults * config.getShelves().getFetchMultiplier();
        log.debug("Google Books fetch: query='{}', fetchSize={}", query, fetchSize);

        BookSearchRequest searchRequest = BookSearchRequest.builder()
                .query(query)
                .searchType(BookSearchRequest.SearchType.ALL)
                .sortOrder(BookSearchRequest.SortOrder.RELEVANCE)
                .build();
        searchRequest.applyDefaults();

        GoogleBooksApiResponse apiResponse = googleBooksClient.searchBooks(
                searchRequest, 0, fetchSize
        );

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

    // ── Prompt normalisation ───────────────────────────────────────────────────

    public String normalisePrompt(String prompt) {
        if (prompt == null) return "";
        String normalised = prompt.toLowerCase()
                .replaceAll("[^a-z0-9\\s]", "")
                .replaceAll("\\s+", " ")
                .trim();
        return normalised.length() > 255 ? normalised.substring(0, 255) : normalised;
    }

    // ── Mapping helpers ────────────────────────────────────────────────────────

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
}