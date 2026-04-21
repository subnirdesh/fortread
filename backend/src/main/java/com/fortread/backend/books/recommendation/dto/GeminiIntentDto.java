package com.fortread.backend.books.recommendation.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class GeminiIntentDto {
    private String shelfTitle;
    private String shelfSubtitle;
    private String googleBooksQuery;
    private String mood;
    private String matchTag;
}
