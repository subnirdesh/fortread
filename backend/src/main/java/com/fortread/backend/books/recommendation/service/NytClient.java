package com.fortread.backend.books.recommendation.service;

import com.fortread.backend.books.recommendation.config.NytConfig;
import com.fortread.backend.books.recommendation.dto.NytBestsellerResponse;
import com.fortread.backend.books.recommendation.dto.NytBookItem;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.Collections;
import java.util.List;

/**
 * Calls the NYT Books API to fetch bestseller lists.
 *
 * Endpoint: GET /lists/current/{list-name}.json?api-key=KEY
 *
 * Returns up to 15 books per list (NYT limit).
 * Books include ISBN, title, author, description but low-res covers —
 * covers are enriched separately by NytEnrichmentService via Google Books.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class NytClient {

    private final RestTemplate restTemplate;
    private final NytConfig    nytConfig;

    /**
     * Fetches the current bestseller list by name.
     *
     * @param listName e.g. "hardcover-fiction", "hardcover-nonfiction"
     * @return list of NytBookItem, empty list on error
     */
    public List<NytBookItem> fetchBestsellerList(String listName) {
        String url = buildUrl(listName);
        log.info("Fetching NYT list: '{}'  url={}", listName, url);

        try {
            NytBestsellerResponse response = restTemplate.getForObject(
                    url, NytBestsellerResponse.class
            );

            if (response == null
                    || !"OK".equals(response.getStatus())
                    || response.getResults() == null
                    || response.getResults().getBooks() == null) {
                log.warn("NYT API returned empty or error response for list: '{}'", listName);
                return Collections.emptyList();
            }

            List<NytBookItem> books = response.getResults().getBooks();
            log.info("NYT list '{}' returned {} books", listName, books.size());
            return books;

        } catch (Exception e) {
            log.error("NYT API call failed for list '{}': {}", listName, e.getMessage());
            return Collections.emptyList();
        }
    }

    /**
     * Convenience method — fetches the configured TRENDING list.
     */
    public List<NytBookItem> fetchTrending() {
        return fetchBestsellerList(nytConfig.getTrendingList());
    }

    /**
     * Convenience method — fetches the configured ACCLAIMED list.
     */
    public List<NytBookItem> fetchAcclaimed() {
        return fetchBestsellerList(nytConfig.getAcclaimedList());
    }

    // ── Private ───────────────────────────────────────────────────────────────

    private String buildUrl(String listName) {
        return String.format("%s/lists/current/%s.json?api-key=%s",
                nytConfig.getBaseUrl(),
                listName,
                nytConfig.getApiKey());
    }
}
