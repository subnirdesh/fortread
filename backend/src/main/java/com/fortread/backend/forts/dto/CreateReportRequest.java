package com.fortread.backend.forts.dto;

import com.fortread.backend.domain.fort.enums.ReportReason;
import com.fortread.backend.domain.fort.enums.ReportType;
import jakarta.validation.constraints.NotNull;
import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class CreateReportRequest {

    @NotNull(message = "Report type is required")
    private ReportType reportType;

    @NotNull(message = "Target ID is required")
    private Long targetId;

    @NotNull(message = "Reason is required")
    private ReportReason reason;

    private String description;
}
