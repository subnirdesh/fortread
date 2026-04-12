package com.fortread.backend.forts.controller;

import com.fortread.backend.common.dto.ApiResponse;
import com.fortread.backend.common.pagination.PageResponse;
import com.fortread.backend.common.pagination.PageUtils;
import com.fortread.backend.forts.dto.*;
import com.fortread.backend.forts.service.CommentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/forts")
@RequiredArgsConstructor
public class CommentController {

    private final CommentService commentService;

    /**
     * POST /api/forts/posts/{postId}/comments
     * Create a comment (or reply if parentCommentId is set)
     */
    @PostMapping("/posts/{postId}/comments")
    public ResponseEntity<ApiResponse<CommentResponse>> createComment(
            @PathVariable Long postId,
            @Valid @RequestBody CreateCommentRequest request,
            Authentication authentication) {

        String userEmail = authentication.getName();
        CommentResponse comment = commentService.createComment(postId, request, userEmail);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success(comment, "Comment created successfully"));
    }

    /**
     * GET /api/forts/posts/{postId}/comments
     * Get all comments for a post (nested tree structure)
     */
    @GetMapping("/posts/{postId}/comments")
    public ResponseEntity<ApiResponse<List<CommentResponse>>> getPostComments(
            @PathVariable Long postId,
            Authentication authentication) {

        String userEmail = authentication != null ? authentication.getName() : null;
        List<CommentResponse> comments = commentService.getPostComments(postId, userEmail);

        return ResponseEntity.ok(
                ApiResponse.success(comments, "Comments retrieved successfully"));
    }

    /**
     * GET /api/forts/comments/my
     * Returns the authenticated user's own comments with post + fort context.
     * Anonymous comments are included but shown with anonymous name.
     */
    @GetMapping("/comments/my")
    public ResponseEntity<ApiResponse<PageResponse<MyCommentResponse>>> getMyComments(
            Pageable pageable,
            Authentication authentication) {

        String email = authentication.getName();
        if (email == null) {
            return ResponseEntity.status(401)
                    .body(ApiResponse.error("Not authenticated", 401));
        }

        Page<MyCommentResponse> results = commentService.getMyComments(email, pageable);
        PageResponse<MyCommentResponse> pageResponse = PageUtils.toPageResponse(results);

        return ResponseEntity.ok(ApiResponse.success(pageResponse, "Comments retrieved successfully"));

    }
        /**
         * PUT /api/forts/comments/{commentId}
         * Edit a comment (author only)
         */
    @PutMapping("/comments/{commentId}")
    public ResponseEntity<ApiResponse<CommentResponse>> updateComment(
            @PathVariable Long commentId,
            @Valid @RequestBody UpdateCommentRequest request,
            Authentication authentication) {

        String userEmail = authentication.getName();
        CommentResponse comment = commentService.updateComment(commentId, request, userEmail);

        return ResponseEntity.ok(
                ApiResponse.success(comment, "Comment updated successfully"));
    }

    /**
     * DELETE /api/forts/comments/{commentId}
     * Soft-delete a comment (author only)
     */
    @DeleteMapping("/comments/{commentId}")
    public ResponseEntity<ApiResponse<Void>> deleteComment(
            @PathVariable Long commentId,
            Authentication authentication) {

        String userEmail = authentication.getName();
        commentService.deleteComment(commentId, userEmail);

        return ResponseEntity.ok(
                ApiResponse.success(null, "Comment deleted successfully"));
    }

    /**
     * POST /api/forts/comments/{commentId}/vote
     * Vote on a comment (toggles if same vote sent twice)
     */
    @PostMapping("/comments/{commentId}/vote")
    public ResponseEntity<ApiResponse<Void>> voteComment(
            @PathVariable Long commentId,
            @Valid @RequestBody VoteRequest request,
            Authentication authentication) {

        String userEmail = authentication.getName();
        commentService.voteComment(commentId, request, userEmail);

        return ResponseEntity.ok(
                ApiResponse.success(null, "Vote recorded successfully"));
    }

    /**
     * DELETE /api/forts/comments/{commentId}/vote
     * Remove vote from a comment
     */
    @DeleteMapping("/comments/{commentId}/vote")
    public ResponseEntity<ApiResponse<Void>> removeCommentVote(
            @PathVariable Long commentId,
            Authentication authentication) {

        String userEmail = authentication.getName();
        commentService.removeCommentVote(commentId, userEmail);

        return ResponseEntity.ok(
                ApiResponse.success(null, "Vote removed successfully"));
    }



}
