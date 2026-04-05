package com.fortread.backend.books.browse.service;



import com.fortread.backend.books.browse.dto.BrowseResponse;

public interface BrowseService {

    /**
     * Returns all curated shelves for the Library page.
     * Order: NYT_BESTSELLERS → TRENDING → QUICK_READS → ACCLAIMED → MIND_EXPANDING
     *
     * Each shelf checks DB cache first (6hr TTL).
     * Cache miss → fetches from NYT API or Google Books → saves to DB.
     */
    BrowseResponse getShelves();
}
