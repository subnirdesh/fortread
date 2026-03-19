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
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminModerationController {

    private final ModerationService moderationService;

    /**
     * GET /api/admin/reports — Platform-wide report queue
     */
    @GetMapping("/reports")
    public ResponseEntity<ApiResponse<Page<ReportResponse>>> getAllReports(
            @RequestParam(defaultValue = "OPEN") String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Pageable pageable = PageRequest.of(page, size);
        Page<ReportResponse> reports = moderationService.getAllReports(status, pageable);
        return ResponseEntity.ok(ApiResponse.success(reports, "Reports retrieved"));
    }

    /**
     * GET /api/admin/audit-log — Platform-wide audit log
     */
    @GetMapping("/audit-log")
    public ResponseEntity<ApiResponse<Page<ModerationActionResponse>>> getPlatformAuditLog(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Pageable pageable = PageRequest.of(page, size);
        Page<ModerationActionResponse> log = moderationService.getPlatformAuditLog(pageable);
        return ResponseEntity.ok(ApiResponse.success(log, "Audit log retrieved"));
    }

    /**
     * POST /api/admin/users/{userId}/ban — Platform-wide ban
     */
    @PostMapping("/users/{userId}/ban")
    public ResponseEntity<ApiResponse<UserBanResponse>> platformBan(
            @PathVariable Long userId,
            @Valid @RequestBody BanUserRequest request,
            Authentication authentication) {

        UserBanResponse ban = moderationService.platformBanUser(userId, request, authentication.getName());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(ban, "User platform-banned"));
    }

    /**
     * POST /api/admin/users/{userId}/unban — Lift platform ban
     */
    @PostMapping("/users/{userId}/unban")
    public ResponseEntity<ApiResponse<Void>> platformUnban(
            @PathVariable Long userId,
            Authentication authentication) {

        moderationService.platformUnbanUser(userId, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success(null, "Platform ban lifted"));
    }
}

