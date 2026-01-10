package com.fortread.backend.integration.googlebooks.client;


import com.fortread.backend.books.search.dto.BookSearchRequest;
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
    public GoogleBooksApiResponse searchBooks(BookSearchRequest bookSearchRequest, int page, int size) {
        log.info("Searching Google Books: query='{}', filters={}, page={}, size={}",
                bookSearchRequest.getQuery(), bookSearchRequest,page,size);


        try{

                // Build ingadvanced query string
                String query = buildAdvancedQuery(bookSearchRequest);

                // Calculating start index for pagination
                int startIndex = page * size;

                // Building URL with  parameters
                StringBuilder urlBuilder = new StringBuilder("/volumes");
                urlBuilder.append("?q=").append(query);
                urlBuilder.append("&maxResults=").append(size);
                urlBuilder.append("&startIndex=").append(startIndex);

                // AdDING sort order if not default
                if (bookSearchRequest.getSortOrder() == BookSearchRequest.SortOrder.NEWEST) {
                    urlBuilder.append("&orderBy=newest");
                }

                // Adding API key if configured
                if (config.getApiKey() != null && !config.getApiKey().isEmpty()) {
                    urlBuilder.append("&key=").append(config.getApiKey());
                }

                String url = urlBuilder.toString();
                log.debug("Request URL: {}", url);

                // Making Http Call
                GoogleBooksApiResponse response=googleBookRestClient.get()
                        .uri(url)
                        .retrieve()
                        .body(GoogleBooksApiResponse.class);

            log.info("Response received: {}", response);
            log.info("Total items: {}", response != null ? response.getTotalItems() : "null");
            log.info("Items count: {}",
                    response != null && response.getItems() != null ? response.getItems().size() : 0);

            log.info("Found {} books", response != null ? response.getTotalItems() : 0);
                log.info("Key {} ?", config.getApiKey() != null ? "Used" : "not Used");
                return response;

        } catch(Exception e){
            log.error("Error calling Google Books API", e);
            throw new ApiException(
                    "Failed to search books: " + e.getMessage(),
                    HttpStatus.SERVICE_UNAVAILABLE
            );
        }
    }

    /**
     * Build advanced query string based on search type and filters
     *
     * Google Books API query syntax:
     * - intitle:term    -> Search in title
     * - inauthor:term   -> Search in author
     * - isbn:term       -> Search by ISBN
     * - subject:term    -> Search by category
     * - term            -> Search all fields
     */
    private String buildAdvancedQuery(BookSearchRequest request){

        StringBuilder queryBuilder=new StringBuilder();
        String searchTerm = request.getQuery().trim();

        // Apply search type filter
        switch(request.getSearchType()){

            case TITLE:
                //Searching only on TITLE field
                queryBuilder.append("intitle:").append(searchTerm);
                break;

            case AUTHOR:
                //Searching only on AUTHOR field
                queryBuilder.append("inauthor:").append(searchTerm);
                break;

            case ISBN:
                //Searching only on ISBN Field
                queryBuilder.append("isbn:").append(searchTerm);

            case ALL:
            default:
                // Searching in all fields
                queryBuilder.append(searchTerm);
                break;
        }

        // Applying category filtering if provided
        if (request.getCategory() != null && !request.getCategory().isEmpty()) {
            // Adding category with + operator for AND logic
            queryBuilder.append("+subject:").append(request.getCategory());
        }

        String finalQuery = queryBuilder.toString();
        log.debug("Built query: {}", finalQuery);


        return  finalQuery;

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
