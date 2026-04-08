package com.fortread.backend.books.recommendation.controller;

import com.fortread.backend.books.recommendation.dto.MlRecommendRequest;
import com.fortread.backend.books.recommendation.dto.MlRecommendResponse;
import com.fortread.backend.books.recommendation.service.DiscoverHistoryService;
import com.fortread.backend.books.recommendation.service.MlRecommendationService;
import com.fortread.backend.books.recommendation.service.RecommendationStatsService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.Map;

/**
 * REST controller for the Fortread ML recommendation model.
 *
 * Route:   POST /api/recommendations/ml
 * Access:  Public (already covered by /api/recommendations/** permitAll in SecurityBeansConfig)
 *
 * Flow:
 *   React → POST /api/recommendations/ml
 *         → MlRecommendationService
 *         → Python Flask POST http://localhost:8000/recommend
 *         → MlRecommendResponse (mapped, typed)
 *         → ApiResponse wrapper
 *         → React
 */
@Slf4j
@RestController
@RequestMapping("/api/recommendations/ml")
@RequiredArgsConstructor
public class MlRecommendationController {

    private final MlRecommendationService mlRecommendationService;
    private final DiscoverHistoryService historyService;


    @PostMapping
    public ResponseEntity<?> recommend(
            @RequestBody(required = false) MlRecommendRequest request,
            @AuthenticationPrincipal UserDetails userDetails)
    {
        // Guard against preflight OPTIONS requests or empty body
        if (request == null) {
            return ResponseEntity.badRequest().body(errorResponse("Request body is required"));
        }

        log.info("ML recommend request: query='{}', k={}", request.getQuery(), request.getK());

        // Validate
        if (request.getQuery() == null || request.getQuery().isBlank()) {
            return ResponseEntity.badRequest().body(errorResponse("Query must not be empty"));
        }
        if (request.getK() <= 0 || request.getK() > 20) {
            request.setK(8); // clamp to safe default
        }

        try {
            MlRecommendResponse result = mlRecommendationService.recommend(
                    request.getQuery().trim(),
                    request.getK()
            );
            log.info("Service returned, serializing response..."); // add this
            ResponseEntity<?> ok = ResponseEntity.ok(successResponse(result));
            log.info("Serialization OK");
            if (userDetails != null) {
                historyService.saveChat(
                        userDetails.getUsername(),              // email
                        RecommendationStatsService.MODEL_ML,    // "FORTREAD_ML"
                        request.getQuery().trim(),              // original query
                        "ml::" + normalisePrompt(request.getQuery()), // promptKey — must match service logic
                        result.getBooks() != null ? result.getBooks().size() : 0
                );
            }
            return ok;
        } catch (Exception e) {
            log.error("FULL ERROR:", e); // change to log full stack
            return ResponseEntity.status(503).body(errorResponse(e.getMessage()));
        }
    }

    // ── Standard ApiResponse wrapper ─────────

    private String normalisePrompt(String prompt) {
        return prompt.toLowerCase().replaceAll("[^a-z0-9]", "").trim();
    }

    private Map<String, Object> successResponse(Object data) {
        Map<String, Object> response = new java.util.HashMap<>();
        response.put("success",   true);
        response.put("status",    200);
        response.put("message",   "ML recommendations fetched successfully");
        response.put("data",      data);
        response.put("timestamp", LocalDateTime.now().toString());
        return response;
    }

    private Map<String, Object> errorResponse(String message) {
        Map<String, Object> response = new java.util.HashMap<>();
        response.put("success",   false);
        response.put("status",    503);
        response.put("message",   message != null ? message : "Unknown error");
        response.put("data",      new java.util.HashMap<>());
        response.put("timestamp", LocalDateTime.now().toString());
        return response;
    }
}