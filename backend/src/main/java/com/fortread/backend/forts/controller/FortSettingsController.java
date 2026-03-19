package com.fortread.backend.forts.controller;

import com.fortread.backend.common.dto.ApiResponse;
import com.fortread.backend.forts.dto.AppointModeratorRequest;
import com.fortread.backend.forts.dto.UpdateFortSettingsRequest;
import com.fortread.backend.forts.service.ModerationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/forts")
@RequiredArgsConstructor
public class FortSettingsController {

    private final ModerationService moderationService;

    /**
     * PUT /api/forts/{fortName}/settings
     * Creator or moderator can update fort settings
     */
    @PutMapping("/{fortName}/settings")
    public ResponseEntity<ApiResponse<Void>> updateSettings(
            @PathVariable String fortName,
            @Valid @RequestBody UpdateFortSettingsRequest request,
            Authentication authentication) {

        moderationService.updateFortSettings(fortName, request, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success(null, "Fort settings updated"));
    }

    /**
     * POST /api/forts/{fortName}/moderators
     * Fort creator appoints a moderator
     */
    @PostMapping("/{fortName}/moderators")
    public ResponseEntity<ApiResponse<Void>> appointModerator(
            @PathVariable String fortName,
            @Valid @RequestBody AppointModeratorRequest request,
            Authentication authentication) {

        moderationService.appointModerator(fortName, request, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success(null, "Moderator appointed successfully"));
    }

    /**
     * DELETE /api/forts/{fortName}/moderators/{userId}
     * Fort creator removes a moderator
     */
    @DeleteMapping("/{fortName}/moderators/{userId}")
    public ResponseEntity<ApiResponse<Void>> removeModerator(
            @PathVariable String fortName,
            @PathVariable Long userId,
            Authentication authentication) {

        moderationService.removeModerator(fortName, userId, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success(null, "Moderator removed"));
    }
}
