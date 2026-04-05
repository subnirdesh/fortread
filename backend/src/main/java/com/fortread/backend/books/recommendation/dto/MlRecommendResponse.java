package com.fortread.backend.books.recommendation.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * What Spring Boot returns to the React frontend after calling Flask.
 * Mirrors BookShelfDto so the frontend can handle both models uniformly.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class MlRecommendResponse {
    @JsonProperty("shelfTitle")
    private String shelfTitle;

    @JsonProperty("shelfSubtitle")
    private String shelfSubtitle;

    @JsonProperty("matchTag")
    private String matchTag;

    @JsonProperty("books")
    private List<MlBookResult> books;
}