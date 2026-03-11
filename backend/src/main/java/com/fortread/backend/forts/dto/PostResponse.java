package com.fortread.backend.forts.dto;

import com.fortread.backend.domain.fort.enums.PostType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PostResponse {
    private Long id;
    private Long fortId;
    private String fortName;
    private String fortDisplayName;

    // Author
    private Long authorId;
    private String authorName;
    private Boolean isAnonymous;
    private String anonymousName;

    // Content
    private String title;
    private String content;
    private PostType postType;

    // Book reference
    private String googleBooksId;

    // Engagement
    private Integer upvoteCount;
    private Integer downvoteCount;
    private Integer commentCount;
    private Integer viewCount;

    // User-specific (if authenticated)
    private String userVote; // "UPVOTE", "DOWNVOTE", or null
    private Boolean isAuthor;

    // Flags
    private Boolean isPinned;
    private Boolean isLocked;
    private Boolean isEdited;

    // Timestamps
    private LocalDateTime createdAt;
    private LocalDateTime editedAt;
}
