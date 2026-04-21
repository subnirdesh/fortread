package com.fortread.backend.auth.controller;

import com.fortread.backend.common.dto.ApiResponse;
import com.fortread.backend.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Public Controller - Endpoints that don't require authentication
 * Used for landing page and public information
 */
@RestController
@RequestMapping("/api/public")
@RequiredArgsConstructor
@CrossOrigin(origins = "http://localhost:5173")
public class PublicController {

    private final UserRepository userRepository;

    /**
     * Get public statistics for landing page
     * This endpoint is public and doesn't require authentication
     */
    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<Map<String, Long>>> getPublicStats() {
        // Get total user count
        long totalUsers = userRepository.count();

        
        Map<String, Long> stats = Map.of(
                "totalUsers", totalUsers,
                "totalBooksTracked", 0L,
                "totalNotesShared", 0L
        );

        ApiResponse<Map<String, Long>> response = ApiResponse.success(
                stats,
                "Public statistics retrieved successfully"
        );

        return ResponseEntity.ok(response);
    }
}

