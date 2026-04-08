package com.fortread.backend.books.recommendation.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * One book result from the Python Flask ML engine.
 * Flask returns: { title, authors, description, score }
 * Spring Boot adds: explanation (from Gemini)
 */
@Data
@NoArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL) // omit null fields (e.g. explanation for books 6-10)
public class MlBookResult {

    @JsonProperty("title")
    private String title;

    @JsonProperty("authors")
    private String authors;

    @JsonProperty("description")
    private String description;

    @JsonProperty("score")
    private Double score;

    @JsonProperty("explanation")
    private String explanation; // null for books ranked 6-10

    @JsonProperty("coverImage")
    private String coverImage; // enriched from Google Books by Spring Boot — null if not found
}