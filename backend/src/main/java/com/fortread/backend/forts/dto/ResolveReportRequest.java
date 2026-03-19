package com.fortread.backend.forts.dto;

import com.fortread.backend.domain.fort.enums.ReportStatus;
import jakarta.validation.constraints.NotNull;
import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class ResolveReportRequest {

    @NotNull
    private ReportStatus status; // RESOLVED or DISMISSED

    private String resolutionNote;
}