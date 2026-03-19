package com.fortread.backend.forts.dto;

import com.fortread.backend.domain.fort.enums.ReportReason;
import com.fortread.backend.domain.fort.enums.ReportStatus;
import com.fortread.backend.domain.fort.enums.ReportType;
import lombok.*;
import java.time.LocalDateTime;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class ReportResponse {
    private Long id;
    private Long reporterId;
    private String reporterName;
    private Long fortId;
    private String fortName;
    private ReportType reportType;
    private Long targetId;
    private ReportReason reason;
    private String description;
    private ReportStatus status;
    private Integer priorityScore;
    private String resolvedByName;
    private String resolutionNote;
    private LocalDateTime createdAt;
}
