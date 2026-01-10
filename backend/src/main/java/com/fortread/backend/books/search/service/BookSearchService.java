package com.fortread.backend.books.search.service;

import com.fortread.backend.books.search.dto.BookDetailResponse;
import com.fortread.backend.books.search.dto.BookSearchItemResponse;
import com.fortread.backend.books.search.dto.BookSearchRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;

public interface BookSearchService {

    Page<BookSearchItemResponse> searchBooks(BookSearchRequest bookSearchRequest, com.fortread.backend.common.pagination.PageRequest pageRequest, String userEmail);
    BookDetailResponse getBookDetails(String googleBooksId, String userEmail);
}
