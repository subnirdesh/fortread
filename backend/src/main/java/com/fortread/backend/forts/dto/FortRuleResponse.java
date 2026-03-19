package com.fortread.backend.forts.dto;

import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class FortRuleResponse {
    private Long id;
    private Integer ruleNumber;
    private String title;
    private String description;
}