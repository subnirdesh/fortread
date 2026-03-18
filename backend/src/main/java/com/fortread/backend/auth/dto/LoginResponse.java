package com.fortread.backend.auth.dto;

import lombok.Builder;

/**
 * DTO for login requests
 */
@Builder
public record LoginResponse(
        String email,
        String username,
        String accessToken,   // Short-lived token (15 min)
        String refreshToken,// Long-lived token (7 days)
        String tokenType,
        String role

) {

}
