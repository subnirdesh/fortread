package com.fortread.backend.forts.controller;

import com.fortread.backend.common.dto.ApiResponse;
import com.fortread.backend.forts.dto.VoteRequest;
import com.fortread.backend.forts.dto.VoteResponse;
import com.fortread.backend.forts.service.VotingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/forts")
@RequiredArgsConstructor
public class VotingController {

    private final VotingService votingService;

    /**
     * POST /api/forts/posts/{postId}/vote
     * Vote on a post — returns updated counts + user's current vote
     * Sending same vote twice toggles it off
     */
    @PostMapping("/posts/{postId}/vote")
    public ResponseEntity<ApiResponse<VoteResponse>> votePost(
            @PathVariable Long postId,
            @Valid @RequestBody VoteRequest request,
            Authentication authentication) {

        String userEmail = authentication.getName();
        VoteResponse response = votingService.votePost(postId, request, userEmail);

        return ResponseEntity.ok(
                ApiResponse.success(response, "Vote recorded successfully"));
    }

    /**
     * DELETE /api/forts/posts/{postId}/vote
     * Remove vote from a post
     */
    @DeleteMapping("/posts/{postId}/vote")
    public ResponseEntity<ApiResponse<VoteResponse>> removePostVote(
            @PathVariable Long postId,
            Authentication authentication) {

        String userEmail = authentication.getName();
        VoteResponse response = votingService.removePostVote(postId, userEmail);

        return ResponseEntity.ok(
                ApiResponse.success(response, "Vote removed successfully"));
    }
}