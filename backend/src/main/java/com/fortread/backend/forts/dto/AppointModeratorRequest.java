package com.fortread.backend.forts.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class AppointModeratorRequest {

    @NotBlank(message = "Username is required")
    private String username;
}
