package com.fortread.backend.registration.dto;

import java.time.LocalDateTime;

/**
 * RegistrationResponse - Output DTO for successful registration
 */

public record RegistrationResponse (
        Long userId,
        String email,
        String message,
        LocalDateTime registeredAt

){}
