package com.fortread.backend.integration.googlebooks.client;


import com.fortread.backend.common.exception.ApiException;
import com.fortread.backend.integration.googlebooks.config.GoogleBooksConfig;
import com.fortread.backend.integration.googlebooks.dto.GoogleBookItem;
import com.fortread.backend.integration.googlebooks.dto.GoogleBooksApiResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/**
 * Implementation of Google Books API client
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class GoogleBooksClientImpl implements GoogleBooksClient {

    private final RestClient googleBookRestClient;
    private final GoogleBooksConfig config;


    @Override
    public GoogleBooksApiResponse searchBooks(String query, int maxResults, int startIndex) {
        log.info("Searching Google Books: query='{}', maxResults={}, startIndex={}",
                query, maxResults, startIndex);

        try{

                // Building URL with query parameters
                String url = "/volumes?q={query}&maxResults={maxResults}&startIndex={startIndex}";

                // Adding API key
                if (config.getApiKey() != null && !config.getApiKey().isEmpty()) {
                    url += "&key={apiKey}";
                }

                // Making Http Call
                GoogleBooksApiResponse response=googleBookRestClient.get()
                        .uri(url,query,maxResults,startIndex,config.getApiKey())
                        .retrieve()
                        .body(GoogleBooksApiResponse.class);

                log.info("Found {} books", response != null ? response.getTotalItems() : 0);
                return response;

        } catch(Exception e){
            log.error("Error calling Google Books API", e);
            throw new ApiException(
                    "Failed to search books: " + e.getMessage(),
                    HttpStatus.SERVICE_UNAVAILABLE
            );
        }
    }


    @Override
    public GoogleBookItem getBookById(String volumeId) {

        log.info("Fetching book details for volumeId={}", volumeId);

        try{
            String url = "/volumes/{volumeId}";

            if (config.getApiKey() != null && !config.getApiKey().isEmpty()) {
                url += "?key={apiKey}";
            }

            GoogleBookItem book = googleBookRestClient.get()
                    .uri(url, volumeId, config.getApiKey())
                    .retrieve()
                    .body(GoogleBookItem.class);


            log.info("Retrieved book: {}", book != null ? book.getVolumeInfo().getTitle() : "null");
            return book;
        } catch (Exception e) {
            log.error("Error fetching book by ID", e);
            throw new ApiException(
                    "Failed to fetch book details: " + e.getMessage(),
                    HttpStatus.SERVICE_UNAVAILABLE
            );
        }
    }
}
