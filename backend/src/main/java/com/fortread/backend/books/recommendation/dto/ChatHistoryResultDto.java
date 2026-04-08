package com.fortread.backend.books.recommendation.dto;


import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Full result returned when a user loads a past chat.
 * The shelf field is either MlRecommendResponse (FORTREAD_ML) or BookShelfDto (GEMINI).
 *
 * cacheHit = true  → result came from cached_discover_results, zero API calls
 * cacheHit = false → cache had expired, query was re-run live (rare after TTL extension)
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChatHistoryResultDto {
    private Long          chatId;
    private String        model;
    private String        query;
    private Object        shelf;      // MlRecommendResponse or BookShelfDto
    private boolean       cacheHit;
    private LocalDateTime createdAt;
}
