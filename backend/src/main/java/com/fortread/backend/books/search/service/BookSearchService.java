package com.fortread.backend.books.search.service;

import com.fortread.backend.books.search.dto.BookDetailResponse;
import com.fortread.backend.books.search.dto.BookSearchResponse;

public interface BookSearchService {

    BookSearchResponse searchBooks(String query, int page, int pageSize, String userEmail);
    BookDetailResponse getBookDetails(String googleBooksId, String userEmail);
}
