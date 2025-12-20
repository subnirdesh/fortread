package com.fortread.backend.registration.dto;

import com.fasterxml.jackson.annotation.JsonFormat;

import java.time.LocalDateTime;

/**
 * RegistrationResponse - Output DTO for successful registration
 */

public record RegistrationResponse (

        Long userId,
        String userName,
        String email,
        String message,

        @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
        LocalDateTime registeredAt,

        boolean emailVerificationSent

){}
