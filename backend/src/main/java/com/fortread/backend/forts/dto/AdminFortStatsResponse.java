package com.fortread.backend.forts.dto;

public record AdminFortStatsResponse(
        long totalPending,
        long approvedToday,
        long rejectedToday,
        long totalApproved,
        long totalRejected
) {
}
