package com.fortread.backend.integration.googlebooks.client;


import com.fortread.backend.integration.googlebooks.dto.GoogleBookItem;
import com.fortread.backend.integration.googlebooks.dto.GoogleBooksApiResponse;

/**
 * Interface for Google Books API client
 */
public interface GoogleBooksClient {


    GoogleBooksApiResponse searchBooks(String query, int maxResults, int startIndex);
    GoogleBookItem getBookById(String volumeId);
}
