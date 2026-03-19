package com.fortread.backend.books.recommendation.config;


import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Data
@Configuration
@ConfigurationProperties(prefix = "recommendation")
public class RecommendationConfig {

    private Gemini gemini = new Gemini();
    private Shelves shelves = new Shelves();

    @Data
    public static class Gemini {
        private String apiKey;
        private String model = "gemini-2.5-flash";
        private int maxOutputTokens = 1000;
        private double temperature = 0.7;
        private String baseUrl = "https://generativelanguage.googleapis.com/v1beta/models";
    }

    @Data
    public static class Shelves {
        private int booksPerShelf = 10;
        private int fetchMultiplier = 3;
    }
}
