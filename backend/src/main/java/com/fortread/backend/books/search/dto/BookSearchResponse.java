package com.fortread.backend.books.search.dto;

import com.fortread.backend.integration.googlebooks.dto.GoogleBookItem;
import lombok.Builder;
import lombok.Data;

import java.util.List;


/**
 * Response DTO for book search
 */

@Data
@Builder
public class BookSearchResponse {

    private int totalResults;
    private int currentPage;
    private int pageSize;
    private List<BookItem> books;

    @Data
    @Builder
    public static class BookItem {
        private String googleBooksId;
        private String title;
        private List<String> authors;
        private String publisher;
        private String publishedDate;
        private String description;
        private String coverImage;
        private String isbn;
        private Integer pageCount;
        private List<String> categories;
        private boolean isSaved; // Is this book saved by current user?
    }

}
