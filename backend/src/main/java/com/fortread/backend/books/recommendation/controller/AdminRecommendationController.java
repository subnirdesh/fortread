package com.fortread.backend.books.recommendation.controller;


import com.fortread.backend.books.recommendation.service.RecommendationStatsService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.Map;

/**
 * Admin-only endpoints for recommendation analytics.
 * Route: /api/admin/recommendations
 */
@Slf4j
@RestController
@RequestMapping("/api/admin/recommendations")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminRecommendationController {

    private final RecommendationStatsService statsService;

    /**
     * GET /api/admin/recommendations/stats
     * Returns aggregated recommendation stats for the admin dashboard.
     */
    @GetMapping("/stats")
    public ResponseEntity<?> getStats() {
        log.info("Admin fetching recommendation stats");
        Map<String, Object> stats = statsService.getAdminStats();
        return ResponseEntity.ok(Map.of(
                "success",   true,
                "status",    200,
                "message",   "Recommendation stats fetched",
                "data",      stats,
                "timestamp", LocalDateTime.now().toString()
        ));
    }
}
