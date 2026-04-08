package com.fortread.backend.books.browse.client;

import com.fortread.backend.books.browse.config.NytConfig;
import com.fortread.backend.books.browse.dto.BrowseShelfDto;
import com.fortread.backend.books.search.dto.BookSearchItemResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.*;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import java.util.*;

/**
 * Fetches NYT Bestsellers and enriches each book with a cover image
 * from the Google Books API using the book's ISBN.
 *
 * Belongs in books/browse/ — this is editorial/curated content,
 * not AI-powered recommendation.
 *
 * Flow:
 *   NYT /lists/current/{list}.json
 *     → List of { title, author, primary_isbn13 }
 *     → For each ISBN → Google Books /volumes?q=isbn:{ISBN}
 *     → Extract thumbnail URL
 *     → Return BrowseShelfDto with cover-enriched books
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class NytClient {

    private final RestTemplate restTemplate;
    private final NytConfig nytConfig;

    private static final String GOOGLE_BOOKS_URL =
            "https://www.googleapis.com/books/v1/volumes";

    // ── Public API ────────────────────────────────────────────────────────────

    /**
     * Fetches NYT hardcover-fiction (or configured) list as BrowseShelfDto.
     */
    public BrowseShelfDto fetchTrendingShelf() {
        return fetchShelf(
                nytConfig.getTrendingList(),
                "NYT Bestsellers",
                "This week's New York Times bestselling fiction",
                "NYT_BESTSELLERS",
                "NYT Pick"
        );
    }

    /**
     * Fetches NYT hardcover-nonfiction (or configured) list as BrowseShelfDto.
     */
    public BrowseShelfDto fetchAcclaimedShelf() {
        return fetchShelf(
                nytConfig.getAcclaimedList(),
                "NYT Acclaimed Nonfiction",
                "This week's New York Times bestselling nonfiction",
                "NYT_ACCLAIMED",
                "NYT Pick"
        );
    }

    // ── Core fetch + enrich ───────────────────────────────────────────────────

    private BrowseShelfDto fetchShelf(String listName, String title, String subtitle,
                                      String shelfType, String matchTag) {
        log.info("Fetching NYT list: '{}'", listName);
        try {
            // ── 1. Call NYT API ──────────────────────────────────────────────
            String url = UriComponentsBuilder
                    .fromHttpUrl(nytConfig.getBaseUrl()
                            + "/lists/current/" + listName + ".json")
                    .queryParam("api-key", nytConfig.getApiKey())
                    .toUriString();

            ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                    url, HttpMethod.GET, null,
                    new ParameterizedTypeReference<Map<String, Object>>() {}
            );

            Map<String, Object> body = response.getBody();
            if (body == null) return emptyShelf(shelfType, title, subtitle, matchTag);

            @SuppressWarnings("unchecked")
            Map<String, Object> results =
                    (Map<String, Object>) body.get("results");
            if (results == null) return emptyShelf(shelfType, title, subtitle, matchTag);

            @SuppressWarnings("unchecked")
            List<Map<String, Object>> nytBooks =
                    (List<Map<String, Object>>) results.getOrDefault("books", Collections.emptyList());

            // ── 2. Map + enrich each book with Google Books cover ─────────────
            List<BookSearchItemResponse> books = new ArrayList<>();
            for (Map<String, Object> nytBook : nytBooks) {
                BookSearchItemResponse book = mapNytBook(nytBook);
                enrichWithGoogleBooksCover(book, nytBook);
                books.add(book);
            }

            log.info("NYT '{}': {} books, {} with covers",
                    listName, books.size(),
                    books.stream().filter(b -> b.getCoverImage() != null).count());

            return BrowseShelfDto.builder()
                    .shelfType(shelfType)
                    .title(title)
                    .subtitle(subtitle)
                    .matchTag(matchTag)
                    .books(books)
                    .build();

        } catch (Exception e) {
            log.error("Failed to fetch NYT list '{}': {}", listName, e.getMessage(), e);
            return emptyShelf(shelfType, title, subtitle, matchTag);
        }
    }

    // ── NYT → BookSearchItemResponse mapping ──────────────────────────────────

    private BookSearchItemResponse mapNytBook(Map<String, Object> nyt) {
        BookSearchItemResponse book = new BookSearchItemResponse();
        book.setTitle(getString(nyt, "title"));
        book.setDescription(getString(nyt, "description"));

        // NYT contributor field is like "by James Clear" — strip the "by"
        String contributor = getString(nyt, "contributor");
        String author      = getString(nyt, "author");
        String cleanAuthor = contributor != null
                ? contributor.replaceFirst("(?i)^by\\s+", "").trim()
                : author;
        book.setAuthors(cleanAuthor != null
                ? List.of(cleanAuthor) : Collections.emptyList());

        return book;
    }

    // ── Google Books cover enrichment ─────────────────────────────────────────

    /**
     * Uses the book's ISBN from NYT to query Google Books API for a cover.
     * Tries isbn13 first, falls back to isbn10.
     * Sets book.thumbnail and book.googleBooksId if found.
     */
    private void enrichWithGoogleBooksCover(BookSearchItemResponse book,
                                            Map<String, Object> nytBook) {
        String isbn = getString(nytBook, "primary_isbn13");
        if (isbn == null || isbn.isBlank()) {
            isbn = getString(nytBook, "primary_isbn10");
        }
        if (isbn == null || isbn.isBlank()) {
            log.debug("No ISBN for '{}' — skipping cover enrichment", book.getTitle());
            return;
        }

        try {
            String url = UriComponentsBuilder.fromHttpUrl(GOOGLE_BOOKS_URL)
                    .queryParam("q",          "isbn:" + isbn)
                    .queryParam("maxResults", 1)
                    .queryParam("fields",
                            "items(id,volumeInfo(imageLinks,industryIdentifiers))")
                    .toUriString();

            ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                    url, HttpMethod.GET, null,
                    new ParameterizedTypeReference<Map<String, Object>>() {}
            );

            Map<String, Object> gbBody = response.getBody();
            log.info("Google Books response for ISBN {}: {}", isbn, gbBody);
            if (gbBody == null) return;

            @SuppressWarnings("unchecked")
            List<Map<String, Object>> items =
                    (List<Map<String, Object>>) gbBody.get("items");
            if (items == null || items.isEmpty()) return;

            Map<String, Object> item = items.get(0);

            // Set Google Books ID — enables clicking through to BookDetail page
            String gbId = getString(item, "id");
            if (gbId != null) book.setGoogleBooksId(gbId);

            @SuppressWarnings("unchecked")
            Map<String, Object> volumeInfo =
                    (Map<String, Object>) item.get("volumeInfo");
            if (volumeInfo == null) return;

            @SuppressWarnings("unchecked")
            Map<String, Object> imageLinks =
                    (Map<String, Object>) volumeInfo.get("imageLinks");
            if (imageLinks == null) return;

            // Prefer highest resolution available
            String cover = firstNonNull(
                    getString(imageLinks, "extraLarge"),
                    getString(imageLinks, "large"),
                    getString(imageLinks, "thumbnail"),
                    getString(imageLinks, "smallThumbnail")
            );

            if (cover != null) {
                // Force HTTPS + remove curl distortion param
                cover = cover.replace("http://", "https://")
                        .replace("&edge=curl", "");
                book.setCoverImage(cover); // matches BookSearchItemResponse.coverImage
            }

        } catch (Exception e) {
            // Non-fatal — book still shows without cover
            log.debug("Cover enrichment failed for '{}': {}", book.getTitle(), e.getMessage());
        }
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private BrowseShelfDto emptyShelf(String shelfType, String title,
                                      String subtitle, String matchTag) {
        return BrowseShelfDto.builder()
                .shelfType(shelfType).title(title)
                .subtitle(subtitle).matchTag(matchTag)
                .books(Collections.emptyList())
                .build();
    }

    private String getString(Map<String, Object> map, String key) {
        Object val = map.get(key);
        return val instanceof String s ? s : null;
    }

    @SafeVarargs
    private <T> T firstNonNull(T... values) {
        for (T v : values) if (v != null) return v;
        return null;
    }
}