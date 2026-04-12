package com.fortread.backend.forts.dto;

import lombok.Builder;
import lombok.Data;
import java.time.LocalDateTime;

/**
 * Response DTO for a user's own comment, enriched with
 * post title and fort name for profile page context display.
 *
 * Used by GET /api/forts/comments/my
 */
@Data
@Builder
public class MyCommentResponse {

    private Long id;
    private String content;
    private boolean isAnonymous;
    private boolean isRemoved;
    private int upvoteCount;
    private int downvoteCount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    // Post context — shown as breadcrumb on profile
    private Long postId;
    private String postTitle;

    // Fort context
    private String fortName;
    private String fortDisplayName;
}