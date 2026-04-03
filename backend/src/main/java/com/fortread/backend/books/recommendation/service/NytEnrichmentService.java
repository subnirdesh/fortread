package com.fortread.backend.books.recommendation.service;


import com.fortread.backend.books.recommendation.dto.NytBookItem;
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
import java.util.List;
import java.util.Optional;

/**
 * Enriches NYT bestseller books with full metadata from Google Books.
 *
 * Why enrichment is needed:
 *  - NYT gives us: rank, title, author, description, ISBN, low-res cover
 *  - Google Books gives us: high-res cover, publisher, published date,
 *    categories, page count, googleBooksId (needed for navigation)
 *
 * Strategy per book:
 *  1. Search Google Books by ISBN (most reliable)
 *  2. If ISBN lookup fails → search by "title author" (fallback)
 *  3. If both fail → build a minimal BookSearchItemResponse from NYT data
 *     (no cover, but book still appears in shelf)
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class NytEnrichmentService {

    private final GoogleBooksClient googleBooksClient;

    /**
     * Enriches a list of NYT books with Google Books metadata.
     * Books that fail enrichment are included with minimal data (title/author at minimum).
     * Books with no cover after all attempts are excluded.
     *
     * @param nytBooks  raw NYT bestseller books
     * @param maxResults cap on returned results
     * @return enriched BookSearchItemResponse list
     */
    public List<BookSearchItemResponse> enrich(List<NytBookItem> nytBooks, int maxResults) {
        List<BookSearchItemResponse> enriched = new ArrayList<>();

        for (NytBookItem nytBook : nytBooks) {
            if (enriched.size() >= maxResults) break;

            Optional<BookSearchItemResponse> result = enrichSingle(nytBook);
            result.ifPresent(enriched::add);
        }

        log.info("NYT enrichment: {} input → {} enriched (max {})",
                nytBooks.size(), enriched.size(), maxResults);

        return enriched;
    }

    // ── Private ───────────────────────────────────────────────────────────────

    private Optional<BookSearchItemResponse> enrichSingle(NytBookItem nytBook) {

        // Strategy 1: ISBN lookup (most accurate)
        if (nytBook.getBestIsbn() != null) {
            Optional<BookSearchItemResponse> byIsbn = lookupByIsbn(nytBook);
            if (byIsbn.isPresent()) return byIsbn;
        }

        // Strategy 2: title + author search (fallback)
        Optional<BookSearchItemResponse> byTitle = lookupByTitleAuthor(nytBook);
        if (byTitle.isPresent()) return byTitle;

        // Strategy 3: build minimal from NYT data — include only if cover exists
        return buildFromNytData(nytBook);
    }

    private Optional<BookSearchItemResponse> lookupByIsbn(NytBookItem nytBook) {
        try {
            String query = "isbn:" + nytBook.getBestIsbn();
            BookSearchRequest request = BookSearchRequest.builder()
                    .query(query)
                    .searchType(BookSearchRequest.SearchType.ALL)
                    .sortOrder(BookSearchRequest.SortOrder.RELEVANCE)
                    .build();
            request.applyDefaults();

            GoogleBooksApiResponse response = googleBooksClient.searchBooks(request, 0, 3);

            if (response == null || response.getItems() == null || response.getItems().isEmpty()) {
                return Optional.empty();
            }

            GoogleBookItem best = response.getItems().get(0);
            BookSearchItemResponse mapped = mapToResponse(best, nytBook);

            // Must have a cover to be included
            if (mapped.getCoverImage() == null) return Optional.empty();

            log.debug("ISBN enrichment success: '{}'", nytBook.getTitle());
            return Optional.of(mapped);

        } catch (Exception e) {
            log.debug("ISBN lookup failed for '{}': {}", nytBook.getTitle(), e.getMessage());
            return Optional.empty();
        }
    }

    private Optional<BookSearchItemResponse> lookupByTitleAuthor(NytBookItem nytBook) {
        try {
            // Build a precise query: intitle + inauthor operators
            String query = String.format("intitle:%s inauthor:%s",
                    nytBook.getTitle(), nytBook.getAuthor());

            BookSearchRequest request = BookSearchRequest.builder()
                    .query(query)
                    .searchType(BookSearchRequest.SearchType.ALL)
                    .sortOrder(BookSearchRequest.SortOrder.RELEVANCE)
                    .build();
            request.applyDefaults();

            GoogleBooksApiResponse response = googleBooksClient.searchBooks(request, 0, 3);

            if (response == null || response.getItems() == null || response.getItems().isEmpty()) {
                return Optional.empty();
            }

            // Pick best match — first result that has a cover
            for (GoogleBookItem item : response.getItems()) {
                BookSearchItemResponse mapped = mapToResponse(item, nytBook);
                if (mapped.getCoverImage() != null) {
                    log.debug("Title/author enrichment success: '{}'", nytBook.getTitle());
                    return Optional.of(mapped);
                }
            }
            return Optional.empty();

        } catch (Exception e) {
            log.debug("Title/author lookup failed for '{}': {}", nytBook.getTitle(), e.getMessage());
            return Optional.empty();
        }
    }

    /**
     * Builds a minimal response from NYT data alone.
     * Only included if NYT provides a cover image — otherwise excluded.
     * googleBooksId will be null, meaning book detail navigation won't work,
     * but the book still appears in the shelf visually.
     */
    private Optional<BookSearchItemResponse> buildFromNytData(NytBookItem nytBook) {
        if (nytBook.getBookImage() == null || nytBook.getBookImage().isBlank()) {
            log.debug("Excluding book (no cover anywhere): '{}'", nytBook.getTitle());
            return Optional.empty();
        }

        log.debug("Using NYT fallback data for: '{}'", nytBook.getTitle());
        return Optional.of(BookSearchItemResponse.builder()
                .googleBooksId(null)
                .title(nytBook.getTitle())
                .authors(nytBook.getAuthor() != null ? List.of(nytBook.getAuthor()) : null)
                .description(truncate(nytBook.getDescription(), 200))
                .coverImage(nytBook.getBookImage())
                .isSaved(false)
                .build());
    }

    /**
     * Maps a Google Books item to BookSearchItemResponse,
     * filling in any gaps with NYT data.
     */
    private BookSearchItemResponse mapToResponse(GoogleBookItem item, NytBookItem nytBook) {
        GoogleVolumeInfo info = item.getVolumeInfo();

        // Prefer Google Books cover, fall back to NYT image
        String cover = getCoverImage(info);
        if (cover == null) cover = nytBook.getBookImage();

        // Prefer Google Books description, fall back to NYT description
        String desc = info.getDescription() != null
                ? info.getDescription()
                : nytBook.getDescription();

        return BookSearchItemResponse.builder()
                .googleBooksId(item.getId())
                .title(info.getTitle() != null ? info.getTitle() : nytBook.getTitle())
                .authors(info.getAuthors() != null && !info.getAuthors().isEmpty()
                        ? info.getAuthors()
                        : List.of(nytBook.getAuthor()))
                .publisher(info.getPublisher())
                .publishedDate(info.getPublishedDate())
                .description(truncate(desc, 200))
                .coverImage(cover)
                .isbn(info.getIsbn() != null ? info.getIsbn() : nytBook.getBestIsbn())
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