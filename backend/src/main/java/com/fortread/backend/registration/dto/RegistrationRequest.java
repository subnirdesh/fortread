package com.fortread.backend.registration.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * RegistrationRequest - Input DTO for user registration
 */

 public  record RegistrationRequest(


        @NotBlank(message = "Username is required")
        @Size(min = 5, max = 50, message = "Username must be 5-50 characters")
        String userName,


        @NotBlank(message = "Email is required")
        @Email(message = "Email must be valid")
        String email,

        @NotBlank(message = "Password is required")
        @Pattern(
                regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,}$",
                message = "Password must be at least 8 characters with uppercase, lowercase, and digit"
        )
        String password
){}

