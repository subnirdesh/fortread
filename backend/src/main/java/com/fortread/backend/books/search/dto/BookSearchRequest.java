package com.fortread.backend.books.search.dto;


import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import javax.swing.*;

/**
 * Request DTO for book search with filters and sorting
 * - Validates input
 * - Documents API contract
 * - Easy to add new filters later
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BookSearchRequest {

    private String query;
    private SearchType searchType;
    private String category;
    private SortOrder   sortOrder;


    /**
     * Enum for search type
     */
    public enum SearchType {
        ALL,        // Search in all fields
        TITLE,      // Search only in title
        AUTHOR,     // Search only in author
        ISBN        // Search by ISBN
    }

    /**
     * Enum for sort order
     */
    public enum SortOrder {
        RELEVANCE,  // Most relevant first (Google default)
        NEWEST,     // Newest published first
        OLDEST      // Oldest published first
    }

    /**
     * Set defaults if not provided
     */
    public void applyDefaults() {
        if (searchType == null) {
            searchType = SearchType.ALL;
        }
        if (sortOrder == null) {
            sortOrder = SortOrder.RELEVANCE;
        }
    }


}
