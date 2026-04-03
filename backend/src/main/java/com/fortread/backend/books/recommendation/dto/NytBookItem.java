package com.fortread.backend.books.recommendation.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;
import java.util.List;

/**
 * Represents one book entry from the NYT Books API response.
 *
 * NYT response structure:
 * {
 *   "results": {
 *     "books": [
 *       {
 *         "rank": 1,
 *         "title": "INTERMEZZO",
 *         "author": "Sally Rooney",
 *         "description": "...",
 *         "primary_isbn13": "9780374602468",
 *         "primary_isbn10": "0374602468",
 *         "book_image": "https://...",   ← NYT thumbnail (low quality)
 *         "amazon_product_url": "..."
 *       }
 *     ]
 *   }
 * }
 */
@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class NytBookItem {

    private Integer rank;
    private String title;
    private String author;
    private String description;

    @JsonProperty("primary_isbn13")
    private String isbn13;

    @JsonProperty("primary_isbn10")
    private String isbn10;

    /** NYT's own thumbnail — low res, we replace this with Google Books cover */
    @JsonProperty("book_image")
    private String bookImage;

    @JsonProperty("amazon_product_url")
    private String amazonUrl;

    /**
     * Returns the best available ISBN for Google Books lookup.
     * Prefers ISBN-13 as it's more reliable.
     */
    public String getBestIsbn() {
        if (isbn13 != null && !isbn13.isBlank()) return isbn13;
        return isbn10;
    }
}
