package com.fortread.backend.forts.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.*;
import java.time.LocalDateTime;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class BanUserRequest {

    @NotBlank(message = "Reason is required")
    private String reason;

    private LocalDateTime expiresAt; // null = permanent

    private Long relatedReportId;
}
