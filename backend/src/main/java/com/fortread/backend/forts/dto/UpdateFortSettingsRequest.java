package com.fortread.backend.forts.dto;

import lombok.*;
import java.util.List;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class UpdateFortSettingsRequest {
    private String displayName;
    private String description;
    private String rulesSummary;
    private String iconUrl;
    private String bannerUrl;
    private String coverImageUrl;
    private List<FortRuleRequest> rules;
}
