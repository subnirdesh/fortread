package com.fortread.backend.forts.dto;

import com.fortread.backend.domain.fort.enums.ModerationActionType;
import com.fortread.backend.domain.fort.enums.ReportType;
import lombok.*;
import java.time.LocalDateTime;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class ModerationActionResponse {
    private Long id;
    private ModerationActionType actionType;
    private Long performedById;
    private String performedByName;
    private Long fortId;
    private String fortName;
    private ReportType targetType;
    private Long targetId;
    private String reason;
    private String notes;
    private LocalDateTime createdAt;
}