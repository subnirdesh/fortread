package com.fortread.backend.books.recommendation.service;



import com.fortread.backend.integration.googlebooks.dto.GoogleBookItem;
import com.fortread.backend.integration.googlebooks.dto.GoogleVolumeInfo;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Slf4j
@Service
public class BookFilterServiceImpl implements BookFilterService {

    @Override
    public List<GoogleBookItem> filterAndDeduplicate(List<GoogleBookItem> rawItems, int maxResults) {
        if (rawItems == null || rawItems.isEmpty()) return List.of();

        Set<String> seen = new HashSet<>();

        List<GoogleBookItem> filtered = rawItems.stream()
                .filter(this::passesQualityCheck)
                .filter(item -> {
                    String fingerprint = buildFingerprint(item);
                    if (seen.contains(fingerprint)) {
                        log.debug("Deduplicating: {}", fingerprint);
                        return false;
                    }
                    seen.add(fingerprint);
                    return true;
                })
                .limit(maxResults)
                .toList();

        log.info("BookFilter: {} raw → {} after filter/dedup (max {})",
                rawItems.size(), filtered.size(), maxResults);

        return filtered;
    }

    @Override
    public boolean passesQualityCheck(GoogleBookItem item) {
        if (item == null || item.getVolumeInfo() == null) return false;
        GoogleVolumeInfo info = item.getVolumeInfo();

        if (info.getTitle() == null || info.getTitle().isBlank()) return false;
        if (info.getAuthors() == null || info.getAuthors().isEmpty()) return false;
        if (info.getImageLinks() == null) return false;

        boolean hasCover = info.getImageLinks().getThumbnail() != null
                || info.getImageLinks().getSmallThumbnail() != null;
        return hasCover;
    }

    private String buildFingerprint(GoogleBookItem item) {
        GoogleVolumeInfo info = item.getVolumeInfo();
        String title = normalise(info.getTitle());
        String author = (info.getAuthors() != null && !info.getAuthors().isEmpty())
                ? normalise(info.getAuthors().get(0)) : "";
        return title + "|" + author;
    }

    private String normalise(String input) {
        if (input == null) return "";
        return input.toLowerCase().replaceAll("\\s+", "");
    }
}
