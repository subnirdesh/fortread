package com.fortread.backend.forts.dto;

import lombok.*;
import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CommentResponse {

    private Long id;
    private Long postId;

    // Author — hidden if anonymous (unless it's the author viewing)
    private Long authorId;
    private String authorName;
    private Boolean isAnonymous;
    private String anonymousName;

    // Content
    private String content;

    // Threading
    private Long parentCommentId;
    private Integer depth;
    private List<CommentResponse> replies;

    // Engagement
    private Integer upvoteCount;
    private Integer downvoteCount;
    private String userVote; // "UPVOTE", "DOWNVOTE", or null

    // Flags
    private Boolean isAuthor;  // true if requesting user is the author
    private Boolean isEdited;

    // Timestamps
    private LocalDateTime createdAt;
    private LocalDateTime editedAt;
}