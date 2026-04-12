package com.fortread.backend.forts.controller;

import com.fortread.backend.forts.dto.FeedPostResponse;
import com.fortread.backend.forts.service.FeedService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Home feed — aggregated posts from all approved forts.
 * Route:  GET /api/feed
 * Access: Authenticated (feed is protected)
 *
 * Sort modes:
 *   hot      → (upvotes - downvotes) + recency weight
 *   new      → createdAt DESC
 *   top      → upvoteCount DESC
 *   trending → high comment + vote activity in last 24h
 */
@Slf4j
@RestController
@RequestMapping("/api/feed")
@RequiredArgsConstructor
public class FeedController {

    private final FeedService feedService;

    @GetMapping
    public ResponseEntity<?> getFeed(
            @RequestParam(defaultValue = "hot")  String sort,
            @RequestParam(defaultValue = "0")    int    page,
            @RequestParam(defaultValue = "10")   int    size,
            @AuthenticationPrincipal UserDetails userDetails) {

        // Clamp page size
        size = Math.min(size, 20);
        String userEmail = userDetails != null ? userDetails.getUsername() : null;

        Page<FeedPostResponse> feed = feedService.getFeed(sort, page, size, userEmail);

        Map<String, Object> response = new HashMap<>();
        response.put("success",   true);
        response.put("status",    200);
        response.put("message",   "Feed fetched");
        response.put("data",      buildPageData(feed));
        response.put("timestamp", LocalDateTime.now().toString());
        return ResponseEntity.ok(response);
    }

    @GetMapping("/suggested-forts")
    public ResponseEntity<?> getSuggestedForts(
            @AuthenticationPrincipal UserDetails userDetails) {

        String userEmail = userDetails != null ? userDetails.getUsername() : null;
        List<?> suggested = feedService.getSuggestedForts(userEmail, 5);

        Map<String, Object> response = new HashMap<>();
        response.put("success",   true);
        response.put("status",    200);
        response.put("message",   "Suggested forts fetched");
        response.put("data",      suggested);
        response.put("timestamp", LocalDateTime.now().toString());
        return ResponseEntity.ok(response);
    }

    private Map<String, Object> buildPageData(Page<FeedPostResponse> page) {
        Map<String, Object> data = new HashMap<>();
        data.put("content",       page.getContent());
        data.put("totalElements", page.getTotalElements());
        data.put("totalPages",    page.getTotalPages());
        data.put("currentPage",   page.getNumber());
        data.put("pageSize",      page.getSize());
        data.put("hasNext",       page.hasNext());
        data.put("hasPrevious",   page.hasPrevious());
        return data;
    }
}
