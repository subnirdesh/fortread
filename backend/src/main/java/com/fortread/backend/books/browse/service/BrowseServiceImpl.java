package com.fortread.backend.books.browse.service;

import com.fortread.backend.books.browse.client.NytClient;
import com.fortread.backend.books.browse.dto.BrowseResponse;
import com.fortread.backend.books.browse.dto.BrowseShelfDto;
import com.fortread.backend.books.recommendation.dto.BookShelfDto;
import com.fortread.backend.books.recommendation.service.BookCacheService;
import com.fortread.backend.books.search.dto.BookSearchItemResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/**
 * Owns all curated/editorial shelf fetching and caching.
 *
 * Completely separate from RecommendationService (AI) and LibraryService (user books).
 *
 * Reuses existing BookCacheService + cached_shelves table —
 * no new DB table needed. Each shelf is stored by its shelfType key.
 *
 * Shelf types owned by this service:
 *   NYT_BESTSELLERS  — from NytClient → NYT API + Google Books cover enrichment
 *   TRENDING         — from Google Books API (popular fiction)
 *   QUICK_READS      — from Google Books API (short, high-rated)
 *   ACCLAIMED        — from Google Books API (award winners)
 *   MIND_EXPANDING   — from Google Books API (popular non-fiction)
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class BrowseServiceImpl implements BrowseService {

    private final NytClient        nytClient;
    private final BookCacheService bookCacheService;

    // Google Books queries for non-NYT shelves
    // These mirror whatever queries RecommendationServiceImpl was using
    // before this refactor — move them here and remove from that class.
    private static final String SHELF_TYPE_NYT       = "NYT_BESTSELLERS";
    private static final String SHELF_TYPE_TRENDING  = "TRENDING";
    private static final String SHELF_TYPE_QUICK     = "QUICK_READS";
    private static final String SHELF_TYPE_ACCLAIMED = "ACCLAIMED";
    private static final String SHELF_TYPE_MIND      = "MIND_EXPANDING";

    @Override
    public BrowseResponse getShelves() {
        List<BrowseShelfDto> shelves = new ArrayList<>();

        // ── NYT Bestsellers ──────────────────────────────────────────────────
        shelves.add(loadNytShelf(SHELF_TYPE_NYT, "NYT Bestsellers",
                "This week's New York Times bestselling fiction", "NYT Pick"));

        // ── Google Books curated shelves ─────────────────────────────────────
        // These were previously in RecommendationServiceImpl — now moved here.
        // Each calls bookCacheService.getShelf() first; fetches + saves on miss.
        shelves.add(loadCachedShelf(SHELF_TYPE_TRENDING));
        shelves.add(loadCachedShelf(SHELF_TYPE_QUICK));
        shelves.add(loadCachedShelf(SHELF_TYPE_ACCLAIMED));
        shelves.add(loadCachedShelf(SHELF_TYPE_MIND));

        // Filter out null/empty shelves (failed fetches)
        List<BrowseShelfDto> valid = shelves.stream()
                .filter(s -> s != null && s.getBooks() != null && !s.getBooks().isEmpty())
                .toList();

        log.info("Browse shelves loaded: {}/{} shelves valid",
                valid.size(), shelves.size());

        return BrowseResponse.builder().shelves(valid).build();
    }

    // ── NYT shelf (NytClient handles fetch + Google Books cover enrichment) ───

    private BrowseShelfDto loadNytShelf(String shelfType, String title,
                                        String subtitle, String matchTag) {
        // Check DB cache first (6hr TTL — same as other shelves)
        Optional<BookShelfDto> cached = bookCacheService.getShelf(shelfType);
        if (cached.isPresent()) {
            log.info("Browse cache HIT: '{}'", shelfType);
            return bookShelfDtoToBrowseShelfDto(cached.get());
        }

        log.info("Browse cache MISS: '{}' — fetching from NYT", shelfType);
        try {
            BrowseShelfDto shelf = nytClient.fetchTrendingShelf();
            if (!shelf.getBooks().isEmpty()) {
                // Save to cache as BookShelfDto (reusing existing cache table)
                bookCacheService.saveShelf(browseShelfDtoToBookShelfDto(shelf));
            }
            return shelf;
        } catch (Exception e) {
            log.error("NYT shelf fetch failed: {}", e.getMessage());
            return null;
        }
    }

    // ── Google Books curated shelves (already cached by RecommendationServiceImpl) ──

    /**
     * Loads a non-NYT shelf from the DB cache.
     * These shelves are populated by RecommendationServiceImpl on first load.
     * BrowseServiceImpl just reads them — no duplicate fetching.
     *
     * If cache is empty (first boot), returns null → filtered out from response.
     * RecommendationServiceImpl will populate them on next /discover call.
     *
     * Alternative: trigger fetch here if cache is empty.
     * For now, cache-read-only keeps this service simple.
     */
    private BrowseShelfDto loadCachedShelf(String shelfType) {
        return bookCacheService.getShelf(shelfType)
                .map(this::bookShelfDtoToBrowseShelfDto)
                .orElse(null);
    }

    // ── DTO conversion ────────────────────────────────────────────────────────
    // BookShelfDto (recommendation package) ↔ BrowseShelfDto (browse package)
    // They are structurally identical — conversion is straightforward.
    // Long term: extract a shared ShelfDto to avoid this. For now this is fine.

    private BrowseShelfDto bookShelfDtoToBrowseShelfDto(BookShelfDto src) {
        return BrowseShelfDto.builder()
                .shelfType(src.getShelfType())
                .title(src.getTitle())
                .subtitle(src.getSubtitle())
                .matchTag(src.getMatchTag())
                .books(src.getBooks())
                .build();
    }

    private BookShelfDto browseShelfDtoToBookShelfDto(BrowseShelfDto src) {
        return BookShelfDto.builder()
                .shelfType(src.getShelfType())
                .title(src.getTitle())
                .subtitle(src.getSubtitle())
                .matchTag(src.getMatchTag())
                .books(src.getBooks())
                .build();
    }
}
