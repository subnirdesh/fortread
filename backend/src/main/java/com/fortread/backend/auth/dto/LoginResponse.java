package com.fortread.backend.auth.dto;

/**
 * DTO for login requests
 */
public record LoginResponse(
        Long userId,
        String email,
        String username,
        String accessToken,   // Short-lived token (15 min)
        String refreshToken,  // Long-lived token (7 days)
        String tokenType,    // Always "Bearer"
        String message

) {
}
