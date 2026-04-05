package com.fortread.backend.books.recommendation.dto;

import lombok.Data;

@Data
public class MlRecommendRequest {
    private String query;
    private int k = 8;
}
