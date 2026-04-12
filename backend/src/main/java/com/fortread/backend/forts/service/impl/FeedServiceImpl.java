package com.fortread.backend.forts.service.impl;


import com.fortread.backend.domain.fort.entity.Fort;
import com.fortread.backend.domain.fort.entity.Post;
import com.fortread.backend.domain.fort.repository.FortMemberRepository;
import com.fortread.backend.domain.fort.repository.FortRepository;
import com.fortread.backend.domain.fort.repository.PostRepository;
import com.fortread.backend.domain.user.entity.User;
import com.fortread.backend.domain.user.repository.UserRepository;
import com.fortread.backend.forts.dto.FeedPostResponse;
import com.fortread.backend.forts.service.FeedService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class FeedServiceImpl implements FeedService {

    private final PostRepository       postRepo;
    private final FortRepository       fortRepo;
    private final FortMemberRepository fortMemberRepo;
    private final UserRepository       userRepo;

    // ── Feed ─────────────────────────────────────────────────────────────────

    @Override
    public Page<FeedPostResponse> getFeed(String sort, int page, int size, String userEmail) {
        Pageable pageable = buildPageable(sort, page, size);
        Page<Post> posts  = fetchPosts(sort, pageable);

        // Get user for vote lookup (optional)
        Optional<User> user = userEmail != null
                ? userRepo.findByEmail(userEmail)
                : Optional.empty();

        List<FeedPostResponse> content = posts.getContent()
                .stream()
                .map(p -> mapPost(p, user.orElse(null)))
                .toList();

        return new PageImpl<>(content, pageable, posts.getTotalElements());
    }

    // ── Suggested forts ───────────────────────────────────────────────────────

    /**
     * Returns popular forts the user hasn't joined yet.
     * If user is null, returns the most popular forts overall.
     */
    @Override
    public List<Map<String, Object>> getSuggestedForts(String userEmail, int limit) {
        Optional<User> user = userEmail != null
                ? userRepo.findByEmail(userEmail)
                : Optional.empty();

        // Get all approved forts sorted by member count
        Page<Fort> popular = fortRepo.findPopularForts(PageRequest.of(0, 20));

        return popular.getContent().stream()
                .filter(fort -> {
                    // Exclude forts user already joined
                    if (user.isEmpty()) return true;
                    return !fortMemberRepo.existsByFortIdAndUserId(fort.getId(), user.get().getId());
                })
                .limit(limit)
                .map(this::mapFortSuggestion)
                .toList();
    }

    // ── Private helpers ───────────────────────────────────────────────────────

    private Pageable buildPageable(String sort, int page, int size) {
        return switch (sort.toLowerCase()) {
            case "new"      -> PageRequest.of(page, size, Sort.by("createdAt").descending());
            case "top"      -> PageRequest.of(page, size, Sort.by("upvoteCount").descending());
            // hot and trending use custom queries — pageable just for offset
            default         -> PageRequest.of(page, size);
        };
    }

    private Page<Post> fetchPosts(String sort, Pageable pageable) {
        return switch (sort.toLowerCase()) {
            case "new"      -> postRepo.findFeedPostsNew(pageable);
            case "top"      -> postRepo.findFeedPostsTop(pageable);
            case "trending" -> postRepo.findFeedPostsTrending(
                    LocalDateTime.now().minusHours(24), pageable);
            default         -> postRepo.findFeedPostsHot(pageable); // hot
        };
    }

    private FeedPostResponse mapPost(Post post, User currentUser) {
        Fort fort = post.getFort();

        // Truncate content for feed preview
        String preview = post.getContent();
        if (preview != null && preview.length() > 300) {
            preview = preview.substring(0, 300) + "…";
        }

        // Author — respect anonymous flag
        String authorName = null;
        if (!post.getIsAnonymous() && post.getAuthor() != null) {
            authorName = post.getAuthor().getUserName();
        }

        return FeedPostResponse.builder()
                .id(post.getId())
                .title(post.getTitle())
                .content(preview)
                .postType(post.getPostType() != null ? post.getPostType().name() : "TEXT")
                .authorName(authorName)
                .isAnonymous(post.getIsAnonymous())
                .fortId(fort.getId())
                .fortName(fort.getName())
                .fortDisplayName(fort.getDisplayName())
                .fortIconUrl(fort.getIconUrl())
                .upvoteCount(post.getUpvoteCount())
                .downvoteCount(post.getDownvoteCount())
                .commentCount(post.getCommentCount())
                .isPinned(post.getIsPinned())
                .isLocked(post.getIsLocked())
                .userVote(null) // extend later with PostVoteRepository lookup
                .createdAt(post.getCreatedAt())
                .build();
    }

    private Map<String, Object> mapFortSuggestion(Fort fort) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id",          fort.getId());
        m.put("name",        fort.getName());
        m.put("displayName", fort.getDisplayName());
        m.put("description", fort.getDescription());
        m.put("iconUrl",     fort.getIconUrl());
        m.put("memberCount", fort.getMemberCount());
        m.put("postCount",   fort.getPostCount());
        return m;
    }
}
