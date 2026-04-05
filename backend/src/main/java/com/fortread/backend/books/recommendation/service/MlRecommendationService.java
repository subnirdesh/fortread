package com.fortread.backend.books.recommendation.service;


import com.fortread.backend.books.recommendation.dto.MlRecommendResponse;

public interface MlRecommendationService {

    /**
     * Calls the Python Flask ML engine and returns a formatted shelf.
     *
     * @param query Natural language query from the user
     * @param k     Number of books to return
     * @return MlRecommendResponse with shelf title, subtitle, tag, and book list
     */
    MlRecommendResponse recommend(String query, int k);
}