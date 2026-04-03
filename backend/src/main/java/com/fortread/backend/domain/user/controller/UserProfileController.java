package com.fortread.backend.domain.user.controller;



import com.fortread.backend.common.dto.ApiResponse;
import com.fortread.backend.domain.user.dto.UserProfileDto;
import com.fortread.backend.domain.user.service.UserProfileService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.*;

/**
 * Profile endpoints — authenticated user only.
 *
 * GET  /api/users/me        → current user's profile + stats
 * PUT  /api/users/me        → update userName only
 */
@Slf4j
@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@CrossOrigin(origins = "http://localhost:5173")
public class UserProfileController {

    private final UserProfileService userProfileService;

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserProfileDto.Response>> getProfile(
            Authentication authentication) {

        String email = extractEmail(authentication);
        log.info("GET /api/users/me — email: {}", email);

        UserProfileDto.Response profile = userProfileService.getProfile(email);
        return ResponseEntity.ok(ApiResponse.success(profile, "Profile retrieved"));
    }

    @PutMapping("/me")
    public ResponseEntity<ApiResponse<UserProfileDto.Response>> updateProfile(
            @Valid @RequestBody UserProfileDto.UpdateRequest request,
            Authentication authentication) {

        String email = extractEmail(authentication);
        log.info("PUT /api/users/me — email: {}, newUserName: '{}'", email, request.getUserName());

        UserProfileDto.Response updated = userProfileService.updateProfile(email, request);
        return ResponseEntity.ok(ApiResponse.success(updated, "Profile updated"));
    }

    // ── Helper ────────────────────────────────────────────────────────────────

    private String extractEmail(Authentication authentication) {
        if (authentication == null) throw new RuntimeException("Not authenticated");
        Object principal = authentication.getPrincipal();
        if (principal instanceof OAuth2User oauth) return oauth.getAttribute("email");
        if (principal instanceof UserDetails ud) return ud.getUsername();
        throw new RuntimeException("Cannot extract email from authentication");
    }
}