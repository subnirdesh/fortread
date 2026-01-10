package com.fortread.backend.books.search.dto;

import lombok.Builder;
import lombok.Data;

import java.util.List;


/**
 * Response DTO for book search
 */

@Data
@Builder
public class BookSearchItemResponse {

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
        private boolean isSaved; //  TODO:Is this book saved by current user?
    }



