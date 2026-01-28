package com.fortread.backend.books.library.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fortread.backend.domain.book.enums.ReadingStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SavedBookResponse {

    //Book info
    private String googleBooksId;
    private String title;
    private List<String> authors;
    private String coverImage;
    private String publisher;
    private String publishedDate;
    private Integer pageCount;
    private String description;
    private List<String> categories;

    // User-specific info
    private ReadingStatus readingStatus;
    private String notes;
    private Integer currentPage;
    private Integer rating;
    private LocalDateTime savedAt;
    private LocalDateTime lastUpdatedAt;

    // Computed fields
    @JsonProperty("isSaved")
    private boolean isSaved;

    private Integer readingProgress; // Percentage
}


