package com.fortread.backend.books.recommendation.controller;

import com.fortread.backend.books.recommendation.dto.ChatHistoryItemDto;
import com.fortread.backend.books.recommendation.dto.ChatHistoryResultDto;
import com.fortread.backend.books.recommendation.service.DiscoverHistoryService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Discover chat history endpoints — authenticated users only.
 *
 * GET  /api/recommendations/history          → list of past queries (sidebar)
 * GET  /api/recommendations/history/{id}     → full result for one past chat
 * DELETE /api/recommendations/history/{id}   → delete one chat
 * DELETE /api/recommendations/history        → clear all history
 */
@Slf4j
@RestController
@RequestMapping("/api/recommendations/history")
@RequiredArgsConstructor
public class DiscoverHistoryController {

    private final DiscoverHistoryService historyService;

    @GetMapping
    public ResponseEntity<?> getHistory(
            @AuthenticationPrincipal UserDetails userDetails) {
        List<ChatHistoryItemDto> history =
                historyService.getHistory(userDetails.getUsername());
        return ResponseEntity.ok(success("History fetched", history));
    }

    @GetMapping("/{chatId}")
    public ResponseEntity<?> loadChat(
            @PathVariable Long chatId,
            @AuthenticationPrincipal UserDetails userDetails) {
        try {
            ChatHistoryResultDto result =
                    historyService.loadChat(userDetails.getUsername(), chatId);
            return ResponseEntity.ok(success("Chat loaded", result));
        } catch (RuntimeException e) {
            return ResponseEntity.status(404).body(error(e.getMessage()));
        }
    }

    @DeleteMapping("/{chatId}")
    public ResponseEntity<?> deleteChat(
            @PathVariable Long chatId,
            @AuthenticationPrincipal UserDetails userDetails) {
        historyService.deleteChat(userDetails.getUsername(), chatId);
        return ResponseEntity.ok(success("Chat deleted", null));
    }

    @DeleteMapping
    public ResponseEntity<?> clearHistory(
            @AuthenticationPrincipal UserDetails userDetails) {
        historyService.clearAllHistory(userDetails.getUsername());
        return ResponseEntity.ok(success("History cleared", null));
    }

    private Map<String, Object> success(String message, Object data) {
        Map<String, Object> r = new HashMap<>();
        r.put("success",   true);
        r.put("status",    200);
        r.put("message",   message);
        r.put("data",      data);
        r.put("timestamp", LocalDateTime.now().toString());
        return r;
    }

    private Map<String, Object> error(String message) {
        Map<String, Object> r = new HashMap<>();
        r.put("success",   false);
        r.put("status",    404);
        r.put("message",   message != null ? message : "Not found");
        r.put("data",      null);
        r.put("timestamp", LocalDateTime.now().toString());
        return r;
    }
}
