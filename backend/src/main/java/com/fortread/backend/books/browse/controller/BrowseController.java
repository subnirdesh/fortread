package com.fortread.backend.books.browse.controller;



import com.fortread.backend.books.browse.dto.BrowseResponse;
import com.fortread.backend.books.browse.service.BrowseService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

/**
 * Public endpoint for curated/editorial book shelves.
 * Used by LibraryPage to show NYT Bestsellers + curated shelves.
 *
 * Route:  GET /api/browse/shelves
 * Access: Public (no auth required)
 *
 * Completely separate from /api/recommendations/** (AI-powered discovery).
 */
@Slf4j
@RestController
@RequestMapping("/api/browse")
@RequiredArgsConstructor
public class BrowseController {

    private final BrowseService browseService;

    @GetMapping("/shelves")
    public ResponseEntity<?> getShelves() {
        log.info("Browse shelves requested");
        BrowseResponse response = browseService.getShelves();

        Map<String, Object> apiResponse = new HashMap<>();
        apiResponse.put("success",   true);
        apiResponse.put("status",    200);
        apiResponse.put("message",   "Browse shelves fetched successfully");
        apiResponse.put("data",      response);
        apiResponse.put("timestamp", LocalDateTime.now().toString());

        return ResponseEntity.ok(apiResponse);
    }
}
