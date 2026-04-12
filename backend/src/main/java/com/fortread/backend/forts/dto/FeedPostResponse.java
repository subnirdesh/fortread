package com.fortread.backend.forts.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * One post in the home feed.
 * Includes fort context (name, displayName, iconUrl) so the feed
 * can show which fort each post belongs to.
 */

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FeedPostResponse {
    private Long          id;
    private String        title;
    private String        content;         // truncated to 300 chars for feed preview
    private String        postType;        // TEXT, IMAGE, LINK, BOOK

    // Author
    private String        authorName;      // null if anonymous post
    private boolean       isAnonymous;

    // Fort context
    private Long          fortId;
    private String        fortName;        // URL slug e.g. "fantasy-readers"
    private String        fortDisplayName; // e.g. "Fantasy Readers"
    private String        fortIconUrl;

    // Engagement
    private int           upvoteCount;
    private int           downvoteCount;
    private int           commentCount;
    private boolean       isPinned;
    private boolean       isLocked;

    // User-specific (null if not authenticated)
    private Integer       userVote;        // 1, -1, or null

    private LocalDateTime createdAt;
}
