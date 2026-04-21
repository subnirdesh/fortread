package com.fortread.backend.integration.googlebooks.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;


/**
 * Maps to Google Books API volumeInfo object
 */
 @Data
@JsonIgnoreProperties(ignoreUnknown = true)
 @AllArgsConstructor
 @NoArgsConstructor
public class GoogleVolumeInfo {
    private String title;

    private List<String> authors;

    private String publisher;

    private String publishedDate;

    private String description;

    private List<String> categories;

    private int pageCount;

    private ImageLinks imageLinks;

    private List<IndustryIdentifier> industryIdentifiers;

    /**
     * Nested class for book cover images
     */
    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    @Builder
    public static class ImageLinks {
        private String smallThumbnail;
        private String thumbnail;
    }

    /**
     * Nested class for ISBN numbers
     */
    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    @Builder
    @AllArgsConstructor
    public static class IndustryIdentifier {
        private String type; // "ISBN_10" or "ISBN_13"
        private String identifier;
    }

    /**
     * Helper method to get ISBN-13 (much-preferred)
     */
    public String getIsbn() {
        if (industryIdentifiers == null) return null;

        // Trying ISBN-13 first
        String isbn13 = industryIdentifiers.stream()
                .filter(id -> "ISBN_13".equals(id.getType()))
                .map(IndustryIdentifier::getIdentifier)
                .findFirst()
                .orElse(null);

        if (isbn13 != null) return isbn13;

        // Fallback to ISBN-10 ( if issuw with 13)
        return industryIdentifiers.stream()
                .filter(id -> "ISBN_10".equals(id.getType()))
                .map(IndustryIdentifier::getIdentifier)
                .findFirst()
                .orElse(null);
    }
}
