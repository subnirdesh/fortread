package com.fortread.backend.books.recommendation.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Scheduled job that cleans up expired cache rows.
 * Runs every night at 3am to keep the tables lean.
 *
 * Without this, expired rows accumulate forever —
 * particularly discover results which are keyed per prompt.
 */
@Slf4j
@Component
@EnableScheduling
@RequiredArgsConstructor
public class CacheCleanupScheduler {

    private final BookCacheService bookCacheService;

    /**
     * Runs at 3:00 AM every day.
     * Deletes expired rows from cached_shelves, cached_books,
     * and cached_discover_results.
     */
    @Scheduled(cron = "0 0 3 * * *")
    public void cleanupExpiredEntries() {
        log.info("Cache cleanup starting...");
        bookCacheService.deleteAllExpired();
        log.info("Cache cleanup complete");
    }
}
