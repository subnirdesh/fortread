package com.fortread.backend.books.search.dto;


import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class BookDetailResponse {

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
        private boolean isSaved;
        private String language;
        private Double averageRating;
        private Integer ratingsCount;

}
