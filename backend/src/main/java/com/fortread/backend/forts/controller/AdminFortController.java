package com.fortread.backend.forts.controller;

import com.fortread.backend.common.dto.ApiResponse;
import com.fortread.backend.domain.fort.enums.FortStatus;
import com.fortread.backend.forts.dto.AdminFortStatsResponse;
import com.fortread.backend.forts.dto.FortResponse;
import com.fortread.backend.forts.service.FortService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/forts")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminFortController {

    private final FortService fortService;

    /**
     * Get today's admin stats (pending, approved today, rejected today)
     */
    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<AdminFortStatsResponse>> getAdminStats() {
        AdminFortStatsResponse stats = fortService.getAdminStats();
        return ResponseEntity.ok(ApiResponse.success(stats, "Admin stats retrieved successfully"));
    }

    /**
     * Get forts by status (ALL, PENDING, APPROVED, REJECTED)
     * status param is optional — if omitted returns all forts
     */
    @GetMapping
    public ResponseEntity<ApiResponse<Page<FortResponse>>> getFortsByStatus(
            @RequestParam(required = false) FortStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Pageable pageable = PageRequest.of(page, size);
        Page<FortResponse> forts = fortService.getAdminForts(status, pageable);

        return ResponseEntity.ok(
                ApiResponse.success(forts, "Forts retrieved successfully"));
    }

    /**
     * Get pending forts for approval
     */
    @GetMapping("/pending")
    public ResponseEntity<ApiResponse<Page<FortResponse>>> getPendingForts(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Pageable pageable = PageRequest.of(page, size);
        Page<FortResponse> forts = fortService.getPendingForts(pageable);

        return ResponseEntity.ok(
                ApiResponse.success(forts, "Pending forts retrieved successfully"));
    }

    /**
     * Approve a fort
     */
    @PostMapping("/{fortId}/approve")
    public ResponseEntity<ApiResponse<FortResponse>> approveFort(
            @PathVariable Long fortId,
            Authentication authentication) {

        String adminEmail = authentication.getName();
        FortResponse fort = fortService.approveFort(fortId, adminEmail);

        return ResponseEntity.ok(
                ApiResponse.success(fort, "Fort approved successfully"));
    }

    /**
     * Reject a fort
     */
    @PostMapping("/{fortId}/reject")
    public ResponseEntity<ApiResponse<FortResponse>> rejectFort(
            @PathVariable Long fortId,
            @RequestParam String reason,
            Authentication authentication) {

        String adminEmail = authentication.getName();
        FortResponse fort = fortService.rejectFort(fortId, reason, adminEmail);

        return ResponseEntity.ok(
                ApiResponse.success(fort, "Fort rejected successfully"));
    }
}
