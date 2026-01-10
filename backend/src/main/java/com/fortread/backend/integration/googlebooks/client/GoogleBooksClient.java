package com.fortread.backend.integration.googlebooks.client;


import com.fortread.backend.books.search.dto.BookSearchRequest;
import com.fortread.backend.integration.googlebooks.dto.GoogleBookItem;
import com.fortread.backend.integration.googlebooks.dto.GoogleBooksApiResponse;

/**
 * Interface for Google Books API client
 */
public interface GoogleBooksClient {



    GoogleBooksApiResponse searchBooks(BookSearchRequest bookSearchRequest, int page, int size);

    GoogleBookItem getBookById(String volumeId);
}
