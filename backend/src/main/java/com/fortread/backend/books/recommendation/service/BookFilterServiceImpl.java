package com.fortread.backend.books.recommendation.service;

import com.fortread.backend.integration.googlebooks.dto.GoogleBookItem;
import com.fortread.backend.integration.googlebooks.dto.GoogleVolumeInfo;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Filters and deduplicates raw Google Books API results.
 *
 * ── Quality rules (book must pass ALL) ───────────────────────────────────────
 *  1. Has a non-blank title
 *  2. Has at least one author
 *  3. Has a cover image (thumbnail or smallThumbnail)
 *  4. Title does not start with a junk keyword (summary, guidebook, etc.)
 *  5. Title does not contain junk phrases (unofficial, study guide, etc.)
 *  6. Page count, if present, must be >= MIN_PAGE_COUNT (filters pamphlets)
 *  7. Not categorised as a junk category (Study Aids, etc.)
 *  8. Description does not contain disclaimer language ("this is a summary")
 *
 * ── Deduplication rule ────────────────────────────────────────────────────────
 *  - Fingerprint = normalise(title) + "|" + normalise(firstAuthor)
 *  - First occurrence wins; duplicates are dropped
 */
@Slf4j
@Service
public class BookFilterServiceImpl implements BookFilterService {

    // Books shorter than this are almost certainly summaries or pamphlets
    private static final int MIN_PAGE_COUNT = 60;

    // Titles that START with these are junk (case-insensitive after normalise)
    private static final List<String> JUNK_TITLE_PREFIXES = List.of(
            "summary of",
            "summary:",
            "summary -",
            "summary and analysis",
            "guidebook for",
            "guide to",
            "workbook for",
            "study guide",
            "analysis of",
            "review of",
            "notes on",
            "cliff notes",
            "sparknotes",
            "the unofficial"
    );

    // Titles that CONTAIN these anywhere are junk
    private static final List<String> JUNK_TITLE_CONTAINS = List.of(
            "unofficial guide",
            "unofficial companion",
            "unofficial summary",
            "key takeaways",
            "chapter by chapter",
            "book summary",
            "| summary",
            ": summary",
            "- summary",
            "inspired by",       // "Habits Inspired by Indian Wisdom" type books
            "based on the book"
    );

    // Google Books categories that are almost never real books
    private static final List<String> JUNK_CATEGORIES = List.of(
            "study aids",
            "study guides",
            "reference"
    );

    // Description phrases that signal a summary/companion (lowercase match)
    private static final List<String> JUNK_DESCRIPTION_PHRASES = List.of(
            "this is a summary",
            "this is an unofficial",
            "this is not the original",
            "this book is not meant to replace",
            "disclaimer: this is a summary",
            "unofficial summary",
            "summary of the book",
            "companion to the book",
            "not affiliated with the original"
    );

    // ── Public API ────────────────────────────────────────────────────────────

    /**
     * Filter and deduplicate a raw list of GoogleBookItems.
     *
     * @param rawItems   unfiltered items from Google Books API
     * @param maxResults max number of items to return after filtering
     * @return filtered, deduplicated list capped at maxResults
     */
    @Override
    public List<GoogleBookItem> filterAndDeduplicate(List<GoogleBookItem> rawItems, int maxResults) {
        if (rawItems == null || rawItems.isEmpty()) {
            return List.of();
        }

        Set<String> seen = new HashSet<>();

        List<GoogleBookItem> filtered = rawItems.stream()
                .filter(this::passesQualityCheck)
                .filter(item -> {
                    String fingerprint = buildFingerprint(item);
                    if (seen.contains(fingerprint)) {
                        log.debug("Deduplicating: '{}'", item.getVolumeInfo().getTitle());
                        return false;
                    }
                    seen.add(fingerprint);
                    return true;
                })
                .limit(maxResults)
                .toList();

        log.info("BookFilter: {} raw → {} clean (max {})",
                rawItems.size(), filtered.size(), maxResults);

        return filtered;
    }

    // ── Private helpers ───────────────────────────────────────────────────────

    private boolean passesQualityCheck(GoogleBookItem item) {
        if (item == null || item.getVolumeInfo() == null) return false;

        GoogleVolumeInfo info = item.getVolumeInfo();

        // 1. Must have a title
        if (info.getTitle() == null || info.getTitle().isBlank()) {
            return false;
        }

        // 2. Must have at least one author
        if (info.getAuthors() == null || info.getAuthors().isEmpty()) {
            return false;
        }

        // 3. Must have a cover image
        if (info.getImageLinks() == null) return false;
        boolean hasCover = info.getImageLinks().getThumbnail() != null
                || info.getImageLinks().getSmallThumbnail() != null;
        if (!hasCover) return false;

        // 4. Title must not start with a junk prefix
        if (hasJunkTitlePrefix(info.getTitle())) {
            log.debug("Filtered junk prefix: '{}'", info.getTitle());
            return false;
        }

        // 5. Title must not contain junk phrases
        if (hasJunkTitleContent(info.getTitle())) {
            log.debug("Filtered junk content: '{}'", info.getTitle());
            return false;
        }

        // 6. Page count filter — only apply if pageCount is explicitly set
        Integer pageCount = info.getPageCount();

        if (pageCount > 0 && pageCount < MIN_PAGE_COUNT) {
            log.debug("Filtered short book ({} pages): '{}'", pageCount, info.getTitle());
            return false;
        }

        // 7. Junk category filter
        if (hasJunkCategory(info.getCategories())) {
            log.debug("Filtered junk category: '{}'", info.getTitle());
            return false;
        }

        // 8. Description disclaimer filter
        if (hasJunkDescription(info.getDescription())) {
            log.debug("Filtered disclaimer description: '{}'", info.getTitle());
            return false;
        }

        return true;
    }

    private boolean hasJunkTitlePrefix(String title) {
        String lower = title.toLowerCase().trim();
        return JUNK_TITLE_PREFIXES.stream().anyMatch(lower::startsWith);
    }

    private boolean hasJunkTitleContent(String title) {
        String lower = title.toLowerCase();
        return JUNK_TITLE_CONTAINS.stream().anyMatch(lower::contains);
    }

    private boolean hasJunkCategory(List<String> categories) {
        if (categories == null || categories.isEmpty()) return false;
        return categories.stream()
                .filter(c -> c != null)
                .map(String::toLowerCase)
                .anyMatch(cat -> JUNK_CATEGORIES.stream().anyMatch(cat::contains));
    }

    private boolean hasJunkDescription(String description) {
        if (description == null || description.isBlank()) return false;
        String lower = description.toLowerCase();
        return JUNK_DESCRIPTION_PHRASES.stream().anyMatch(lower::contains);
    }

    /**
     * Fingerprint = normalised title + "|" + normalised first author.
     * Prevents the same book appearing multiple times (different editions,
     * publishers, slight title variations).
     */
    private String buildFingerprint(GoogleBookItem item) {
        GoogleVolumeInfo info = item.getVolumeInfo();
        String title = normalise(info.getTitle());
        String author = (info.getAuthors() != null && !info.getAuthors().isEmpty())
                ? normalise(info.getAuthors().get(0))
                : "";
        return title + "|" + author;
    }

    /**
     * Normalises a string for comparison:
     * lowercase, strip all whitespace, strip punctuation.
     */
    private String normalise(String input) {
        if (input == null) return "";
        return input.toLowerCase()
                .replaceAll("[^a-z0-9]", ""); // strip spaces, punctuation, special chars
    }
}