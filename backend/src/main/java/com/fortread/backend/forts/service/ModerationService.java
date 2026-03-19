package com.fortread.backend.forts.service;

import com.fortread.backend.forts.dto.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface ModerationService {

    // ─── Reports ──────────────────────────────────────────────────────────────
    ReportResponse createReport(CreateReportRequest request, String reporterEmail);
    Page<ReportResponse> getFortReports(String fortName, String status, Pageable pageable, String userEmail);
    Page<ReportResponse> getAllReports(String status, Pageable pageable);
    ReportResponse resolveReport(Long reportId, ResolveReportRequest request, String userEmail);

    // ─── Strikes ──────────────────────────────────────────────────────────────
    UserStrikeResponse issueStrike(String fortName, Long targetUserId, IssueStrikeRequest request, String moderatorEmail);
    Page<UserStrikeResponse> getFortStrikes(String fortName, Pageable pageable, String userEmail);

    // ─── Bans ─────────────────────────────────────────────────────────────────
    UserBanResponse banUserFromFort(String fortName, Long targetUserId, BanUserRequest request, String moderatorEmail);
    void unbanUserFromFort(String fortName, Long targetUserId, String moderatorEmail);
    UserBanResponse platformBanUser(Long targetUserId, BanUserRequest request, String adminEmail);
    void platformUnbanUser(Long targetUserId, String adminEmail);
    Page<UserBanResponse> getFortBans(String fortName, Pageable pageable, String userEmail);

    // ─── Post/Comment actions ─────────────────────────────────────────────────
    void removePost(Long postId, String reason, String moderatorEmail);
    void restorePost(Long postId, String moderatorEmail);
    void lockPost(Long postId, String moderatorEmail);
    void unlockPost(Long postId, String moderatorEmail);
    void pinPost(Long postId, String moderatorEmail);
    void unpinPost(Long postId, String moderatorEmail);
    void removeComment(Long commentId, String reason, String moderatorEmail);

    // ─── Moderator management ─────────────────────────────────────────────────
    void appointModerator(String fortName, AppointModeratorRequest request, String creatorEmail);
    void removeModerator(String fortName, Long userId, String creatorEmail);

    // ─── Fort settings ────────────────────────────────────────────────────────
    void updateFortSettings(String fortName, UpdateFortSettingsRequest request, String userEmail);

    // ─── Dashboard ────────────────────────────────────────────────────────────
    ModDashboardStatsResponse getModStats(String fortName, String userEmail);
    Page<ModerationActionResponse> getAuditLog(String fortName, Pageable pageable, String userEmail);
    Page<ModerationActionResponse> getPlatformAuditLog(Pageable pageable);
}

