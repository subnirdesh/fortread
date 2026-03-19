package com.fortread.backend.forts.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class FortRuleRequest {
    private Long id; // null = new rule
    private Integer ruleNumber;

    @NotBlank
    private String title;

    private String description;
}