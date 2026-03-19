package com.fortread.backend.forts.controller;

import com.fortread.backend.common.dto.ApiResponse;
import com.fortread.backend.forts.dto.*;
import com.fortread.backend.forts.service.ModerationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;


@RestController
@RequestMapping("/api/forts")
@RequiredArgsConstructor
public class ModerationController {

    private final ModerationService moderationService;



    /**
     * POST /api/forts/reports
     * Any authenticated user can report content
     */
    @PostMapping("/reports")
    public ResponseEntity<ApiResponse<ReportResponse>> createReport(
            @Valid @RequestBody CreateReportRequest request,
            Authentication authentication) {

        ReportResponse report = moderationService.createReport(request, authentication.getName());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(report, "Report submitted successfully"));
    }

    /**
     * GET /api/forts/{fortName}/mod/reports
     * Moderators see their fort's report queue
     */
    @GetMapping("/{fortName}/mod/reports")
    public ResponseEntity<ApiResponse<Page<ReportResponse>>> getFortReports(
            @PathVariable String fortName,
            @RequestParam(defaultValue = "OPEN") String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            Authentication authentication) {

        Pageable pageable = PageRequest.of(page, size);
        Page<ReportResponse> reports = moderationService.getFortReports(
                fortName, status, pageable, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success(reports, "Reports retrieved"));
    }

    /**
     * PUT /api/forts/reports/{reportId}/resolve
     * Moderator resolves or dismisses a report
     */
    @PutMapping("/reports/{reportId}/resolve")
    public ResponseEntity<ApiResponse<ReportResponse>> resolveReport(
            @PathVariable Long reportId,
            @Valid @RequestBody ResolveReportRequest request,
            Authentication authentication) {

        ReportResponse report = moderationService.resolveReport(reportId, request, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success(report, "Report " + request.getStatus().name().toLowerCase()));
    }

    // ─── Mod dashboard stats ──────────────────────────────────────────────────

    /**
     * GET /api/forts/{fortName}/mod/stats
     */
    @GetMapping("/{fortName}/mod/stats")
    public ResponseEntity<ApiResponse<ModDashboardStatsResponse>> getModStats(
            @PathVariable String fortName,
            Authentication authentication) {

        ModDashboardStatsResponse stats = moderationService.getModStats(fortName, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success(stats, "Mod stats retrieved"));
    }

    /**
     * GET /api/forts/{fortName}/mod/audit-log
     */
    @GetMapping("/{fortName}/mod/audit-log")
    public ResponseEntity<ApiResponse<Page<ModerationActionResponse>>> getAuditLog(
            @PathVariable String fortName,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            Authentication authentication) {

        Pageable pageable = PageRequest.of(page, size);
        Page<ModerationActionResponse> log = moderationService.getAuditLog(
                fortName, pageable, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success(log, "Audit log retrieved"));
    }

    // ─── Post actions ─────────────────────────────────────────────────────────

    @PostMapping("/posts/{postId}/remove")
    public ResponseEntity<ApiResponse<Void>> removePost(
            @PathVariable Long postId,
            @RequestParam String reason,
            Authentication authentication) {

        moderationService.removePost(postId, reason, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success(null, "Post removed"));
    }

    @PostMapping("/posts/{postId}/restore")
    public ResponseEntity<ApiResponse<Void>> restorePost(
            @PathVariable Long postId,
            Authentication authentication) {

        moderationService.restorePost(postId, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success(null, "Post restored"));
    }

    @PostMapping("/posts/{postId}/lock")
    public ResponseEntity<ApiResponse<Void>> lockPost(
            @PathVariable Long postId,
            Authentication authentication) {

        moderationService.lockPost(postId, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success(null, "Post locked"));
    }

    @PostMapping("/posts/{postId}/unlock")
    public ResponseEntity<ApiResponse<Void>> unlockPost(
            @PathVariable Long postId,
            Authentication authentication) {

        moderationService.unlockPost(postId, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success(null, "Post unlocked"));
    }

    @PostMapping("/posts/{postId}/pin")
    public ResponseEntity<ApiResponse<Void>> pinPost(
            @PathVariable Long postId,
            Authentication authentication) {

        moderationService.pinPost(postId, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success(null, "Post pinned"));
    }

    @PostMapping("/posts/{postId}/unpin")
    public ResponseEntity<ApiResponse<Void>> unpinPost(
            @PathVariable Long postId,
            Authentication authentication) {

        moderationService.unpinPost(postId, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success(null, "Post unpinned"));
    }

    @PostMapping("/comments/{commentId}/remove")
    public ResponseEntity<ApiResponse<Void>> removeComment(
            @PathVariable Long commentId,
            @RequestParam String reason,
            Authentication authentication) {

        moderationService.removeComment(commentId, reason, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success(null, "Comment removed"));
    }

    // ─── Strikes ──────────────────────────────────────────────────────────────

    @PostMapping("/{fortName}/mod/users/{userId}/strike")
    public ResponseEntity<ApiResponse<UserStrikeResponse>> issueStrike(
            @PathVariable String fortName,
            @PathVariable Long userId,
            @Valid @RequestBody IssueStrikeRequest request,
            Authentication authentication) {

        UserStrikeResponse strike = moderationService.issueStrike(
                fortName, userId, request, authentication.getName());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(strike, "Strike issued"));
    }

    @GetMapping("/{fortName}/mod/strikes")
    public ResponseEntity<ApiResponse<Page<UserStrikeResponse>>> getFortStrikes(
            @PathVariable String fortName,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            Authentication authentication) {

        Pageable pageable = PageRequest.of(page, size);
        Page<UserStrikeResponse> strikes = moderationService.getFortStrikes(
                fortName, pageable, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success(strikes, "Strikes retrieved"));
    }

    // ─── Bans ─────────────────────────────────────────────────────────────────

    @PostMapping("/{fortName}/mod/users/{userId}/ban")
    public ResponseEntity<ApiResponse<UserBanResponse>> banUser(
            @PathVariable String fortName,
            @PathVariable Long userId,
            @Valid @RequestBody BanUserRequest request,
            Authentication authentication) {

        UserBanResponse ban = moderationService.banUserFromFort(
                fortName, userId, request, authentication.getName());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(ban, "User banned from fort"));
    }

    @PostMapping("/{fortName}/mod/users/{userId}/unban")
    public ResponseEntity<ApiResponse<Void>> unbanUser(
            @PathVariable String fortName,
            @PathVariable Long userId,
            Authentication authentication) {

        moderationService.unbanUserFromFort(fortName, userId, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success(null, "User unbanned"));
    }

    @GetMapping("/{fortName}/mod/bans")
    public ResponseEntity<ApiResponse<Page<UserBanResponse>>> getFortBans(
            @PathVariable String fortName,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            Authentication authentication) {

        Pageable pageable = PageRequest.of(page, size);
        Page<UserBanResponse> bans = moderationService.getFortBans(
                fortName, pageable, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success(bans, "Bans retrieved"));
    }
}