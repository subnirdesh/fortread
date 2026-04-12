package com.fortread.backend.books.recommendation.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
@JsonIgnoreProperties(ignoreUnknown = true)
public class GeminiIntentDto {
    private String shelfTitle;
    private String shelfSubtitle;
    private String googleBooksQuery;
    private String mood;
    private String matchTag;
}
