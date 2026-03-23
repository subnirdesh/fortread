package com.fortread.backend.books.search.service;

import com.fortread.backend.books.recommendation.service.BookCacheService;
import com.fortread.backend.books.search.dto.BookDetailResponse;
import com.fortread.backend.books.search.dto.BookSearchItemResponse;
import com.fortread.backend.books.search.dto.BookSearchRequest;
import com.fortread.backend.common.pagination.PageRequest;
import com.fortread.backend.common.pagination.PageUtils;
import com.fortread.backend.integration.googlebooks.client.GoogleBooksClient;
import com.fortread.backend.integration.googlebooks.dto.GoogleBookItem;
import com.fortread.backend.integration.googlebooks.dto.GoogleBooksApiResponse;
import com.fortread.backend.integration.googlebooks.dto.GoogleVolumeInfo;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * Book search service with DB-backed caching for book details.
 *
 * Search results are NOT cached in DB — they are query-dependent
 * and users expect fresh results. Book details however are stable
 * and expensive to re-fetch, so we cache those in DB for 24h.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class BookSearchServiceImpl implements BookSearchService {

    private final GoogleBooksClient googleBooksClient;
    private final BookCacheService  bookCacheService;

    @Override
    public Page<BookSearchItemResponse> searchBooks(
            BookSearchRequest bookSearchRequest,
            PageRequest pageRequest,
            String userEmail) {

        log.info("Searching books: query='{}', page={}, size={}",
                bookSearchRequest.getQuery(), pageRequest.getPage(), pageRequest.getSize());

        bookSearchRequest.applyDefaults();

        GoogleBooksApiResponse googleResponse = googleBooksClient.searchBooks(
                bookSearchRequest,
                pageRequest.getPage(),
                pageRequest.getSize()
        );

        if (googleResponse == null || googleResponse.getItems() == null) {
            return new PageImpl<>(
                    Collections.emptyList(),
                    PageUtils.toPageable(pageRequest),
                    0
            );
        }

        List<BookSearchItemResponse> items = googleResponse.getItems().stream()
                .map(item -> mapToBookItem(item, userEmail))
                .toList();

        if (bookSearchRequest.getSortOrder() == BookSearchRequest.SortOrder.OLDEST) {
            items = sortByOldest(items);
        }

        long totalItems = Math.min(googleResponse.getTotalItems(), 1000);

        return new PageImpl<>(items, PageUtils.toPageable(pageRequest), totalItems);
    }

    @Override
    public BookDetailResponse getBookDetails(String googleBooksId, String userEmail) {
        log.info("Book detail request: '{}'", googleBooksId);

        // 1. Check DB cache first
        Optional<BookDetailResponse> cached = bookCacheService.getBookDetail(googleBooksId);
        if (cached.isPresent()) {
            log.info("Cache HIT — book detail: '{}'", googleBooksId);
            return cached.get();
        }

        // 2. Cache MISS — fetch from Google Books
        log.info("Cache MISS — fetching from Google Books: '{}'", googleBooksId);
        GoogleBookItem googleBook = googleBooksClient.getBookById(googleBooksId);
        BookDetailResponse book = mapToBookDetail(googleBook, userEmail);

        // 3. Persist to DB cache
        try {
            bookCacheService.saveBookDetail(googleBooksId, book);
        } catch (Exception e) {
            log.warn("Failed to cache book detail '{}': {}", googleBooksId, e.getMessage());
        }

        return book;
    }

    // ── Private helpers ───────────────────────────────────────────────────────

    private List<BookSearchItemResponse> sortByOldest(List<BookSearchItemResponse> books) {
        return books.stream()
                .sorted(Comparator.comparing(
                        BookSearchItemResponse::getPublishedDate,
                        Comparator.nullsLast(Comparator.naturalOrder())
                ))
                .collect(Collectors.toList());
    }

    private BookSearchItemResponse mapToBookItem(GoogleBookItem item, String userEmail) {
        GoogleVolumeInfo info = item.getVolumeInfo();
        return BookSearchItemResponse.builder()
                .googleBooksId(item.getId())
                .title(info.getTitle())
                .authors(info.getAuthors())
                .publisher(info.getPublisher())
                .publishedDate(info.getPublishedDate())
                .description(truncateDescription(info.getDescription()))
                .coverImage(getCoverImage(info))
                .isbn(info.getIsbn())
                .pageCount(info.getPageCount())
                .categories(info.getCategories())
                .isSaved(false)
                .build();
    }

    private BookDetailResponse mapToBookDetail(GoogleBookItem item, String userEmail) {
        GoogleVolumeInfo info = item.getVolumeInfo();
        return BookDetailResponse.builder()
                .googleBooksId(item.getId())
                .title(info.getTitle())
                .authors(info.getAuthors())
                .publisher(info.getPublisher())
                .publishedDate(info.getPublishedDate())
                .description(info.getDescription())
                .coverImage(getCoverImage(info))
                .isbn(info.getIsbn())
                .pageCount(info.getPageCount())
                .categories(info.getCategories())
                .isSaved(false)
                .build();
    }

    private String getCoverImage(GoogleVolumeInfo info) {
        if (info.getImageLinks() == null) return null;
        String thumbnail = info.getImageLinks().getThumbnail();
        return thumbnail != null ? thumbnail : info.getImageLinks().getSmallThumbnail();
    }

    private String truncateDescription(String description) {
        if (description == null) return null;
        if (description.length() <= 200) return description;
        return description.substring(0, 197) + "...";
    }
}