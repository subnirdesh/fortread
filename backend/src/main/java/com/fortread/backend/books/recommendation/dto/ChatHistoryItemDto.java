package com.fortread.backend.books.recommendation.dto;


import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Summary of one past chat — shown in the history sidebar.
 * Lightweight — no books data, just enough to render the list.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChatHistoryItemDto {
    private Long          id;
    private String        model;        // "FORTREAD_ML" or "GEMINI"
    private String        query;        // original query text
    private String        promptKey;    // used to fetch full result
    private Integer       booksCount;
    private LocalDateTime createdAt;
}
