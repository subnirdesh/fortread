package com.fortread.backend.admin.controller;


import com.fortread.backend.admin.service.PlatformStatService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

/**
 * Platform-wide business dashboard stats.
 * Route:  GET /api/admin/platform/stats?days=7  (or days=30)
 * Access: ADMIN only
 */
@Slf4j
@RestController
@RequestMapping("/api/admin/platform")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class PlatformStatsController {

    private final PlatformStatService platformStatsService;

    @GetMapping("/stats")
    public ResponseEntity<?> getStats(
            @RequestParam(defaultValue = "7") int days) {

        // Clamp to valid options
        if (days != 7 && days != 30) days = 7;

        log.info("Admin fetching platform stats: days={}", days);
        Map<String, Object> stats = platformStatsService.getStats(days);

        Map<String, Object> response = new HashMap<>();
        response.put("success",   true);
        response.put("status",    200);
        response.put("message",   "Platform stats fetched");
        response.put("data",      stats);
        response.put("timestamp", LocalDateTime.now().toString());
        return ResponseEntity.ok(response);
    }
}
