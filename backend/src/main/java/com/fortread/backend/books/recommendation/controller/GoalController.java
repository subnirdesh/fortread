package com.fortread.backend.books.recommendation.controller;


import com.fortread.backend.books.recommendation.config.ReadingGoal;
import com.fortread.backend.books.recommendation.dto.BookShelfDto;
import com.fortread.backend.books.recommendation.service.GoalRecommendationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

/**
 * Goal-oriented book recommendation endpoints.
 *
 * GET  /api/recommendations/goals          → list all 12 goals (metadata only, no API calls)
 * GET  /api/recommendations/goals/{goalId} → shelf for a specific goal
 *                                            (Gemini + Google Books, cached 24h)
 *
 * Access: Public (covered by /api/recommendations/** permitAll)
 */
@Slf4j
@RestController
@RequestMapping("/api/recommendations/goals")
@RequiredArgsConstructor
public class GoalController {

    private final GoalRecommendationService goalService;

    /**
     * Returns all goal definitions for the UI goal picker.
     * Fast — no API calls, just enum metadata.
     */
    @GetMapping
    public ResponseEntity<?> getAllGoals() {
        return ResponseEntity.ok(success("Goals fetched", goalService.getAllGoals()));
    }

    /**
     * Returns a book shelf for the given goal.
     * Checks DB cache first — only calls Gemini + Google Books on cache miss.
     */
    @GetMapping("/{goalId}")
    public ResponseEntity<?> getGoalShelf(@PathVariable String goalId) {
        log.info("Goal shelf requested: '{}'", goalId);
        try {
            ReadingGoal goal  = ReadingGoal.fromId(goalId);
            BookShelfDto shelf = goalService.getGoalShelf(goal);
            return ResponseEntity.ok(success("Goal shelf fetched", shelf));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(error("Unknown goal: " + goalId));
        } catch (Exception e) {
            log.error("Goal shelf failed for '{}': {}", goalId, e.getMessage(), e);
            return ResponseEntity.status(503)
                    .body(error("Could not load books for this goal. Please try again."));
        }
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
        r.put("status",    400);
        r.put("message",   message);
        r.put("data",      null);
        r.put("timestamp", LocalDateTime.now().toString());
        return r;
    }
}