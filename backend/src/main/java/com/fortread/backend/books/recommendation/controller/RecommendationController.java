package com.fortread.backend.books.recommendation.controller;

import com.fortread.backend.books.recommendation.dto.DiscoverRequest;
import com.fortread.backend.books.recommendation.dto.DiscoverResponse;
import com.fortread.backend.books.recommendation.service.RecommendationService;
import com.fortread.backend.common.dto.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/api/recommendations")
@RequiredArgsConstructor
@CrossOrigin(origins = "http://localhost:5173")
public class RecommendationController {

    private final RecommendationService recommendationService;

    @PostMapping("/discover")
    public ResponseEntity<ApiResponse<DiscoverResponse>> discover(
            @Valid @RequestBody DiscoverRequest request
    ) {
        log.info(">>> /discover endpoint hit");
        if (request == null || request.getPrompt() == null) {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("Prompt is required", HttpStatus.BAD_REQUEST.value()));
        }

        log.info("POST /discover — prompt: '{}'", request.getPrompt());
        DiscoverResponse response = recommendationService.discover(request.getPrompt());
        return ResponseEntity.ok(ApiResponse.success(response, "Books curated successfully"));
    }


    @GetMapping("/shelves")
    public ResponseEntity<ApiResponse<DiscoverResponse>> getStaticShelves() {
        log.info("GET /shelves — loading static shelves");
        DiscoverResponse response = recommendationService.getStaticShelves();
        return ResponseEntity.ok(ApiResponse.success(response, "Shelves loaded successfully"));
    }
}