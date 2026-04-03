package com.fortread.backend.domain.user.dto;

import lombok.Builder;
import lombok.Data;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDateTime;

public class UserProfileDto {

    /**
     * Response — full profile data returned to frontend
     */
    @Data
    @Builder
    public static class Response {
        private String email;
        private String userName;
        private String role;
        private LocalDateTime joinedAt;
        private LocalDateTime lastLogin;
        private int savedBooksCount;
        private int fortsJoinedCount;
        private int fortsCreatedCount;
    }

    /**
     * Request — only userName is editable (OAuth only, no password)
     */
    @Data
    public static class UpdateRequest {

        @NotBlank(message = "Username cannot be blank")
        @Size(min = 3, max = 30, message = "Username must be between 3 and 30 characters")
        private String userName;
    }
}
