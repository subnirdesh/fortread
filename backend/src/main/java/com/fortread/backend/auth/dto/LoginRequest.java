package com.fortread.backend.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/**
 * DTO for login requests
 */
public record LoginRequest(
        @NotBlank(message = "Email is required")
        @Email(message = " Email address must be a valid. ")
        String email,
        @NotBlank(message = "Password is required")
        @Pattern(
                regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,}$",
                message = "Password must be at least 8 characters with uppercase, lowercase, and digit"
        )
        String password
) {}
