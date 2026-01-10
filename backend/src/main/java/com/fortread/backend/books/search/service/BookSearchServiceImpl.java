package com.fortread.backend.books.search.service;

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

import java.awt.print.Book;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Book service implementation
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class BookSearchServiceImpl implements  BookSearchService  {

    private final GoogleBooksClient googleBooksClient;

    @Override
    public Page<BookSearchItemResponse> searchBooks(BookSearchRequest bookSearchRequest, PageRequest pageRequest, String userEmail) {

        log.info("Searching books: query='{}', page={}, pageSize={}", bookSearchRequest, pageRequest.getPage(), pageRequest.getSize());


        // Applying default to ssearch request
        bookSearchRequest.applyDefaults();



        // Calling Google Books API
        GoogleBooksApiResponse googleResponse = googleBooksClient.searchBooks(
                bookSearchRequest,
                pageRequest.getPage(),
                pageRequest.getSize()
        );

        log.info("Google response: {}", googleResponse);
        log.info("Total items from Google: {}",
                googleResponse != null ? googleResponse.getTotalItems() : "null");
        log.info("Items list: {}",
                googleResponse != null ? googleResponse.getItems() : "null");


        // Transforming Google's response to our response
        if (googleResponse == null || googleResponse.getItems() == null) {
            return new PageImpl<>(
                    Collections.emptyList(),
                    PageUtils.toPageable(pageRequest),
                    0
            );
        }


        // Mapping  Google books to our BookItem DTOs
        List<BookSearchItemResponse> items = googleResponse.getItems().stream()
                .map(item -> mapToBookItem(item, userEmail))
                .toList();

        // Handling OLDEST sorting (Google doesn't support this)
        // We sort results in memory by published date ascending
        if (bookSearchRequest.getSortOrder() == BookSearchRequest.SortOrder.OLDEST) {
            items = sortByOldest(items);
        }



        long totalItems = googleResponse.getTotalItems();
        if (totalItems > 1000) totalItems = 1000;  // Google Books API limit


        Page<BookSearchItemResponse> page = new PageImpl<>(
                items,
            PageUtils.toPageable(pageRequest),
            totalItems
        );

        log.info("Requested page: {}", pageRequest.getPage());
        log.info("Pageable: {}", page.getPageable());
        log.info("Returned items: {}", page.getContent().size());
        log.info("Total elements: {}", page.getTotalElements());
        log.info("Total pages: {}", page.getTotalPages());

        return page;

    }


    @Override
    public BookDetailResponse getBookDetails(String googleBooksId, String userEmail) {

        log.info("Fetching book details: googleBooksId={}", googleBooksId);

        GoogleBookItem googleBook = googleBooksClient.getBookById(googleBooksId);

        return mapToBookDetail(googleBook, userEmail);
    }



    private List<BookSearchItemResponse> sortByOldest(List<BookSearchItemResponse> books){

        return books.stream()
                .sorted(Comparator.comparing(
                        BookSearchItemResponse::getPublishedDate,
                        Comparator.nullsLast(Comparator.naturalOrder())
                ))
                .collect(Collectors.toList());
    }



    // Mapping Google Book API to our Book Item DTO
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
                .isSaved(false) // TODO: Check if user saved this book
                .build();

    }


    /**
     * Mapping  Google book to detailed response
     */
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
                .isSaved(false) // TODO: Check if user saved this book
                .build();
    }

    /**
     * * Getting  cover image URL
     */
    private String getCoverImage(GoogleVolumeInfo info) {
        if (info.getImageLinks() == null) return null;

        String thumbnail = info.getImageLinks().getThumbnail();
        if (thumbnail != null) return thumbnail;

        return info.getImageLinks().getSmallThumbnail();
    }

    /**
     * Truncating  description for search results
     */
    private String truncateDescription(String description) {
        if (description == null) return null;
        if (description.length() <= 200) return description;
        return description.substring(0, 197) + "...";
    }
}
