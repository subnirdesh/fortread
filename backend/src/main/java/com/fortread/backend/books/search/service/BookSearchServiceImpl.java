package com.fortread.backend.books.search.service;

import com.fortread.backend.books.search.dto.BookDetailResponse;
import com.fortread.backend.books.search.dto.BookSearchResponse;
import com.fortread.backend.integration.googlebooks.client.GoogleBooksClient;
import com.fortread.backend.integration.googlebooks.dto.GoogleBookItem;
import com.fortread.backend.integration.googlebooks.dto.GoogleBooksApiResponse;
import com.fortread.backend.integration.googlebooks.dto.GoogleVolumeInfo;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.Collections;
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
    public BookSearchResponse searchBooks(String query, int page, int pageSize, String userEmail) {

        log.info("Searching books: query='{}', page={}, pageSize={}", query, page, pageSize);

        //Calculating index page for pagination
        int startIndex = page * pageSize;

        // Calling Google Books API
        GoogleBooksApiResponse googleResponse = googleBooksClient.searchBooks(
                query,
                pageSize,
                startIndex
        );

        // Transforming Google's response to our response
        if (googleResponse == null || googleResponse.getItems() == null) {
            return BookSearchResponse.builder()
                    .totalResults(0)
                    .currentPage(page)
                    .pageSize(pageSize)
                    .books(Collections.emptyList())
                    .build();
        }


        // Mapping  Google books to our BookItem DTOs
        List<BookSearchResponse.BookItem> books = googleResponse.getItems().stream()
                .map(item -> mapToBookItem(item, userEmail))
                .collect(Collectors.toList());


        return BookSearchResponse.builder()
                .totalResults(googleResponse.getTotalItems())
                .currentPage(page)
                .pageSize(pageSize)
                .books(books)
                .build();

    }



    @Override
    public BookDetailResponse getBookDetails(String googleBooksId, String userEmail) {

        log.info("Fetching book details: googleBooksId={}", googleBooksId);

        GoogleBookItem googleBook = googleBooksClient.getBookById(googleBooksId);

        return mapToBookDetail(googleBook, userEmail);
    }



    // Mapping Google Book API to our Book Item DTO
    private BookSearchResponse.BookItem mapToBookItem(GoogleBookItem item, String userEmail) {
        GoogleVolumeInfo info = item.getVolumeInfo();


        return BookSearchResponse.BookItem.builder()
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
