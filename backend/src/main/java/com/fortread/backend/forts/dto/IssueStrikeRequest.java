package com.fortread.backend.forts.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class IssueStrikeRequest {

    @NotBlank(message = "Reason is required")
    private String reason;

    private String description;

    private Long relatedReportId;
}
