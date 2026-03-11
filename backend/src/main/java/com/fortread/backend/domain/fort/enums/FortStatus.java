package com.fortread.backend.domain.fort.enums;

public enum FortStatus {
    PENDING,   // Awaiting admin approval
    APPROVED,  // Active and visible
    REJECTED,  // Rejected by admin
    ARCHIVED   // Archived/closed
}
