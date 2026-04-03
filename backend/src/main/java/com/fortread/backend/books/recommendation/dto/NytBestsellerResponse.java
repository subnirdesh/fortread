package com.fortread.backend.books.recommendation.dto;



import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;
import java.util.List;

/**
 * Top-level wrapper for NYT Books API bestseller list response.
 *
 * Full response shape:
 * {
 *   "status": "OK",
 *   "results": {
 *     "list_name": "Hardcover Fiction",
 *     "bestsellers_date": "2026-03-15",
 *     "books": [ ... ]
 *   }
 * }
 */
@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class NytBestsellerResponse {

    private String status;
    private Results results;

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class Results {

        @JsonProperty("list_name")
        private String listName;

        @JsonProperty("bestsellers_date")
        private String bestsellerDate;

        @JsonProperty("published_date")
        private String publishedDate;

        private List<NytBookItem> books;
    }
}
