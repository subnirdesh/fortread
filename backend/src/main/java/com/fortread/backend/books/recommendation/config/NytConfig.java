package com.fortread.backend.books.recommendation.config;


import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

/**
 * Binds NYT Books API properties from application.properties.
 *
 * Add to application.properties:
 *   nyt.api-key=YOUR_NYT_KEY
 *   nyt.base-url=https://api.nytimes.com/svc/books/v3
 *   nyt.trending-list=hardcover-fiction
 *   nyt.acclaimed-list=hardcover-nonfiction
 */
@Data
@Configuration
@ConfigurationProperties(prefix = "nyt")
public class NytConfig {

    private String apiKey;
    private String baseUrl = "https://api.nytimes.com/svc/books/v3";

    /**
     * NYT list name for the TRENDING shelf.
     * Full list: https://api.nytimes.com/svc/books/v3/lists/names.json?api-key=KEY
     * Other good options: combined-print-and-e-book-fiction, trade-fiction-paperback
     */
    private String trendingList = "hardcover-fiction";

    /**
     * NYT list name for the ACCLAIMED shelf.
     * hardcover-nonfiction covers serious acclaimed titles.
     */
    private String acclaimedList = "hardcover-nonfiction";
}