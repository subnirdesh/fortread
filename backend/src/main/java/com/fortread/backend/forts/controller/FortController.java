package com.fortread.backend.forts.controller;

import com.fortread.backend.common.dto.ApiResponse;
import com.fortread.backend.domain.fort.enums.FortStatus;
import com.fortread.backend.domain.fort.enums.FortType;
import com.fortread.backend.forts.dto.CreateFortRequest;
import com.fortread.backend.forts.dto.FortDetailResponse;
import com.fortread.backend.forts.dto.FortMemberResponse;
import com.fortread.backend.forts.dto.FortResponse;
import com.fortread.backend.forts.service.FortService;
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
public class FortController {

    private final FortService fortService;

    /**
     * Create a new fort (requires approval)
     */
    @PostMapping
    public ResponseEntity<ApiResponse<FortResponse>> createFort(
            @Valid @RequestBody CreateFortRequest request,
            Authentication authentication) {

        String userEmail = authentication.getName();
        FortResponse fort = fortService.createFort(request, userEmail);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success(fort, "Fort created successfully. Awaiting admin approval."));
    }

    /**
     * Get fort details
     */
    @GetMapping("/{fortName}")
    public ResponseEntity<ApiResponse<FortDetailResponse>> getFortDetails(
            @PathVariable String fortName,
            Authentication authentication) {

        String userEmail = authentication != null ? authentication.getName() : null;
        FortDetailResponse fort = fortService.getFortDetails(fortName, userEmail);

        return ResponseEntity.ok(
                ApiResponse.success(fort, "Fort details retrieved successfully"));
    }

    /**
     * List all approved forts
     */
    @GetMapping
    public ResponseEntity<ApiResponse<Page<FortResponse>>> getAllForts(
            @RequestParam(required = false) FortType type,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            Authentication authentication) {

        String userEmail = authentication != null ? authentication.getName() : null;
        Pageable pageable = PageRequest.of(page, size);

        Page<FortResponse> forts = fortService.getAllForts(
                FortStatus.APPROVED, type, pageable, userEmail);

        return ResponseEntity.ok(
                ApiResponse.success(forts, "Forts retrieved successfully"));
    }

    /**
     * Search forts
     */
    @GetMapping("/search")
    public ResponseEntity<ApiResponse<Page<FortResponse>>> searchForts(
            @RequestParam String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            Authentication authentication) {

        String userEmail = authentication != null ? authentication.getName() : null;
        Pageable pageable = PageRequest.of(page, size);

        Page<FortResponse> forts = fortService.searchForts(q, pageable, userEmail);

        return ResponseEntity.ok(
                ApiResponse.success(forts, "Search results retrieved successfully"));
    }

    /**
     * Get popular forts
     */
    @GetMapping("/popular")
    public ResponseEntity<ApiResponse<Page<FortResponse>>> getPopularForts(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            Authentication authentication) {

        String userEmail = authentication != null ? authentication.getName() : null;
        Pageable pageable = PageRequest.of(page, size);

        Page<FortResponse> forts = fortService.getPopularForts(pageable, userEmail);

        return ResponseEntity.ok(
                ApiResponse.success(forts, "Popular forts retrieved successfully"));
    }

    /**
     * Join a fort
     */
    @PostMapping("/{fortName}/join")
    public ResponseEntity<ApiResponse<Void>> joinFort(
            @PathVariable String fortName,
            Authentication authentication) {

        String userEmail = authentication.getName();
        fortService.joinFort(fortName, userEmail);

        return ResponseEntity.ok(
                ApiResponse.success(null, "Joined fort successfully"));
    }

    /**
     * Leave a fort
     */
    @PostMapping("/{fortName}/leave")
    public ResponseEntity<ApiResponse<Void>> leaveFort(
            @PathVariable String fortName,
            Authentication authentication) {

        String userEmail = authentication.getName();
        fortService.leaveFort(fortName, userEmail);

        return ResponseEntity.ok(
                ApiResponse.success(null, "Left fort successfully"));
    }

    /**
     * Get user's joined forts
     */
    @GetMapping("/my/joined")
    public ResponseEntity<ApiResponse<Page<FortResponse>>> getMyJoinedForts(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            Authentication authentication) {

        String userEmail = authentication.getName();
        Pageable pageable = PageRequest.of(page, size);

        Page<FortResponse> forts = fortService.getUserJoinedForts(userEmail, pageable);

        return ResponseEntity.ok(
                ApiResponse.success(forts, "Your forts retrieved successfully"));
    }

    /**
     * Get fort members
     */
    @GetMapping("/{fortName}/members")
    public ResponseEntity<ApiResponse<Page<FortMemberResponse>>> getFortMembers(
            @PathVariable String fortName,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {

        Pageable pageable = PageRequest.of(page, size);
        Page<FortMemberResponse> members = fortService.getFortMembers(fortName, pageable);

        return ResponseEntity.ok(
                ApiResponse.success(members, "Fort members retrieved successfully"));
    }

}
