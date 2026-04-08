package com.fortread.backend.books.library.controller;

import com.fortread.backend.books.library.dto.ReadingAnalyticsDto;
import com.fortread.backend.books.library.service.ReadingAnalyticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/library")
@RequiredArgsConstructor
public class ReadingAnalyticsController {

    private final ReadingAnalyticsService analyticsService;

    /**
     * GET /api/library/analytics
     * Returns full reading analytics for the authenticated user.
     */
    @GetMapping("/analytics")
    public ResponseEntity<Map<String, Object>> getAnalytics(
            @AuthenticationPrincipal UserDetails userDetails) {

        ReadingAnalyticsDto analytics = analyticsService.getAnalytics(userDetails.getUsername());

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("status", 200);
        response.put("message", "Analytics retrieved successfully");
        response.put("data", analytics);
        response.put("timestamp", java.time.LocalDateTime.now().toString());

        return ResponseEntity.ok(response);
    }
}
