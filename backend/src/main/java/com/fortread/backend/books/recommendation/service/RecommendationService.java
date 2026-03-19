package com.fortread.backend.books.recommendation.service;

import com.fortread.backend.books.recommendation.dto.DiscoverResponse;

public interface RecommendationService {
    DiscoverResponse discover(String prompt);
    DiscoverResponse getStaticShelves();
}
