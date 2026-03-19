package com.fortread.backend.forts.dto;

import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class ModDashboardStatsResponse {
    private long openReports;
    private long urgentReports;   // priority score >= 5
    private long activeBans;
    private long totalMembers;
    private long removedPostsThisWeek;
}
