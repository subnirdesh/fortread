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
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.RestClient;

import java.util.Collections;
import java.util.Optional;

@Slf4j
@Component
@RequiredArgsConstructor
public class GoogleBooksClientImpl implements GoogleBooksClient {

    private final RestClient googleBookRestClient;
    private final GoogleBooksConfig config;

    private static final int MAX_RETRIES = 3;

    @Override
    public GoogleBooksApiResponse searchBooks(BookSearchRequest request, int page, int size) {

        String query = buildAdvancedQuery(request);
        int startIndex = page * size;

        int attempt = 0;
        long delay = 500;

        while (attempt < MAX_RETRIES) {
            try {
                log.info("Google Books call attempt {} for query='{}'", attempt + 1, request.getQuery());

                GoogleBooksApiResponse response = googleBookRestClient.get()
                        .uri(uriBuilder -> uriBuilder
                                .path("/volumes")
                                .queryParam("q", query)
                                .queryParam("maxResults", size)
                                .queryParam("startIndex", startIndex)
                                .queryParamIfPresent("orderBy",
                                        request.getSortOrder() == BookSearchRequest.SortOrder.NEWEST
                                                ? Optional.of("newest") : Optional.empty())
                                .queryParamIfPresent("key",
                                        Optional.ofNullable(config.getApiKey()))
                                .build())
                        .retrieve()
                        .body(GoogleBooksApiResponse.class);

                int count = (response != null && response.getItems() != null)
                        ? response.getItems().size() : 0;

                log.info("Google Books success: {} items", count);

                return response != null ? response : emptyResponse();

            } catch (HttpServerErrorException.ServiceUnavailable ex) {
                attempt++;
                log.warn("503 from Google Books (attempt {}/{})", attempt, MAX_RETRIES);

                if (attempt >= MAX_RETRIES) {
                    return emptyResponse();
                }

                sleep(delay);
                delay *= 2;

            } catch (Exception ex) {
                log.error("Google Books API failed", ex);
                return emptyResponse();
            }
        }

        return emptyResponse();
    }

    // ------------------------
    // Query Builder (FIXED)
    // ------------------------
    private String buildAdvancedQuery(BookSearchRequest request) {

        StringBuilder queryBuilder = new StringBuilder();
        String term = request.getQuery().trim();

        switch (request.getSearchType()) {
            case TITLE:
                queryBuilder.append("intitle:").append(term);
                break;
            case AUTHOR:
                queryBuilder.append("inauthor:").append(term);
                break;
            case ISBN:
                queryBuilder.append("isbn:").append(term);
                break;
            case ALL:
            default:
                queryBuilder.append(term);
        }

        if (request.getCategory() != null && !request.getCategory().isEmpty()) {
            queryBuilder.append("+subject:").append(request.getCategory());
        }

        return queryBuilder.toString();
    }

    // ------------------------
    // Fallback
    // ------------------------
    private GoogleBooksApiResponse emptyResponse() {
        return GoogleBooksApiResponse.builder()
                .items(Collections.emptyList())
                .totalItems(0)
                .build();
    }

    private void sleep(long delay) {
        try {
            Thread.sleep(delay);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    // ------------------------
    // Get by ID (cleaned)
    // ------------------------
    @Override
    public GoogleBookItem getBookById(String volumeId) {

        try {
            return googleBookRestClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .path("/volumes/{id}")
                            .queryParamIfPresent("key", Optional.ofNullable(config.getApiKey()))
                            .build(volumeId))
                    .retrieve()
                    .body(GoogleBookItem.class);

        } catch (Exception e) {
            log.error("Error fetching book {}", volumeId, e);
            throw new ApiException("Failed to fetch book", HttpStatus.SERVICE_UNAVAILABLE);
        }
    }
}