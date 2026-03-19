package com.fortread.backend.books.recommendation.service;

import com.fortread.backend.integration.googlebooks.dto.GoogleBookItem;

import java.util.List;

public interface BookFilterService {
    List<GoogleBookItem> filterAndDeduplicate(List<GoogleBookItem> rawItems, int maxResults);

    boolean passesQualityCheck(GoogleBookItem item);
}
