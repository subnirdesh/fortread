package com.fortread.backend.forts.service.impl;

import com.fortread.backend.common.exception.ApiException;
import com.fortread.backend.domain.fort.entity.Fort;
import com.fortread.backend.domain.fort.entity.FortMember;
import com.fortread.backend.domain.fort.entity.Post;
import com.fortread.backend.domain.fort.enums.FortStatus;
import com.fortread.backend.domain.fort.enums.MemberRole;
import com.fortread.backend.domain.fort.enums.PostType;
import com.fortread.backend.domain.fort.repository.FortMemberRepository;
import com.fortread.backend.domain.fort.repository.FortRepository;
import com.fortread.backend.domain.fort.repository.PostRepository;
import com.fortread.backend.domain.user.entity.User;
import com.fortread.backend.domain.user.repository.UserRepository;
import com.fortread.backend.forts.dto.CreatePostRequest;
import com.fortread.backend.forts.dto.PostResponse;
import com.fortread.backend.forts.dto.UpdatePostRequest;
import com.fortread.backend.forts.service.PostService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
@Slf4j
public class PostServiceImpl implements PostService {

    private final PostRepository postRepository;
    private final FortRepository fortRepository;
    private final FortMemberRepository fortMemberRepository;
    private final UserRepository userRepository;

    @Override
    @Transactional
    public PostResponse createPost(String fortName, CreatePostRequest request, String userEmail) {
        log.info("Creating post in fort: {} by user: {}", fortName, userEmail);

        User user = getUserByEmail(userEmail);
        Fort fort = getFortByName(fortName);

        // Verify fort is approved
        if (fort.getStatus() != FortStatus.APPROVED) {
            throw new ApiException("Cannot post in unapproved fort", HttpStatus.FORBIDDEN);
        }

        // Verify user is a member
        if (!fortMemberRepository.existsByFortIdAndUserId(fort.getId(), user.getId())) {
            throw new ApiException("Must be a member to post", HttpStatus.FORBIDDEN);
        }

        // Create post
        Post post = Post.builder()
                .fort(fort)
                .author(user)
                .title(request.getTitle())
                .content(request.getContent())
                .postType(PostType.TEXT)
                .googleBooksId(request.getGoogleBooksId())
                .isAnonymous(request.getIsAnonymous())
                .build();

        // Generate anonymous name if needed (Phase 2)
        if (request.getIsAnonymous()) {
            post.setAnonymousName("Anonymous Reader #" + generateAnonymousId());
        }

        post = postRepository.save(post);

        log.info("Post created successfully: ID {}", post.getId());

        return mapToPostResponse(post, user.getId());
    }

    @Override
    public PostResponse getPost(Long postId, String userEmail) {
        Post post = postRepository.findActivePost(postId)
                .orElseThrow(() -> new ApiException("Post not found", HttpStatus.NOT_FOUND));

        Long userId = userEmail != null ? getUserByEmail(userEmail).getId() : null;

        // Increment view count (async would be better)
        post.setViewCount(post.getViewCount() + 1);
        postRepository.save(post);

        return mapToPostResponse(post, userId);
    }

    @Override
    public Page<PostResponse> getFortPosts(String fortName, String sortBy,
                                           Pageable pageable, String userEmail) {
        Fort fort = getFortByName(fortName);
        Long userId = userEmail != null ? getUserByEmail(userEmail).getId() : null;

        Page<Post> posts;

        if ("hot".equalsIgnoreCase(sortBy)) {
            posts = postRepository.findHotPosts(fort.getId(), pageable);
        } else {
            posts = postRepository.findFortPostsWithPinned(fort.getId(), pageable);
        }

        return posts.map(post -> mapToPostResponse(post, userId));
    }

    @Override
    @Transactional
    public PostResponse updatePost(Long postId, UpdatePostRequest request, String userEmail) {
        Post post = postRepository.findActivePost(postId)
                .orElseThrow(() -> new ApiException("Post not found", HttpStatus.NOT_FOUND));

        User user = getUserByEmail(userEmail);

        // Verify ownership
        if (!post.getAuthor().getId().equals(user.getId())) {
            throw new ApiException("Not authorized to edit this post", HttpStatus.FORBIDDEN);
        }

        // Check if post is locked
        if (post.getIsLocked()) {
            throw new ApiException("Post is locked and cannot be edited", HttpStatus.FORBIDDEN);
        }

        // Update fields
        if (request.getTitle() != null) {
            post.setTitle(request.getTitle());
        }
        if (request.getContent() != null) {
            post.setContent(request.getContent());
        }

        post.setUpdatedAt(LocalDateTime.now());
        post = postRepository.save(post);

        log.info("Post {} updated by user {}", postId, userEmail);

        return mapToPostResponse(post, user.getId());
    }

    @Override
    @Transactional
    public void deletePost(Long postId, String userEmail) {
        Post post = postRepository.findActivePost(postId)
                .orElseThrow(() -> new ApiException("Post not found", HttpStatus.NOT_FOUND));

        User user = getUserByEmail(userEmail);

        // Verify ownership or moderator
        FortMember member = fortMemberRepository.findByFortIdAndUserId(
                        post.getFort().getId(), user.getId())
                .orElseThrow(() -> new ApiException("Not authorized", HttpStatus.FORBIDDEN));

        boolean isAuthor = post.getAuthor().getId().equals(user.getId());
        boolean isModerator = member.getRole() == MemberRole.MODERATOR ||
                member.getRole() == MemberRole.CREATOR;

        if (!isAuthor && !isModerator) {
            throw new ApiException("Not authorized to delete this post", HttpStatus.FORBIDDEN);
        }

        // Soft delete
        post.setIsRemoved(true);
        post.setRemovedAt(LocalDateTime.now());
        post.setRemovedBy(user);
        post.setRemovedReason(isAuthor ? "Deleted by author" : "Removed by moderator");

        postRepository.save(post);

        log.info("Post {} deleted by user {}", postId, userEmail);
    }

    @Override
    public Page<PostResponse> getUserPosts(String userEmail, Pageable pageable) {
        User user = getUserByEmail(userEmail);

        Page<Post> posts = postRepository.findByAuthorIdAndIsRemovedOrderByCreatedAtDesc(
                user.getId(), false, pageable);

        return posts.map(post -> mapToPostResponse(post, user.getId()));
    }

    // Helper methods
    private User getUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
    }

    private Fort getFortByName(String name) {
        return fortRepository.findByName(name)
                .orElseThrow(() -> new ApiException("Fort not found", HttpStatus.NOT_FOUND));
    }

    private String generateAnonymousId() {
        return String.valueOf(System.currentTimeMillis() % 100000);
    }

    private PostResponse mapToPostResponse(Post post, Long userId) {
        PostResponse.PostResponseBuilder builder = PostResponse.builder()
                .id(post.getId())
                .fortId(post.getFort().getId())
                .fortName(post.getFort().getName())
                .fortDisplayName(post.getFort().getDisplayName())
                .title(post.getTitle())
                .content(post.getContent())
                .postType(post.getPostType())
                .googleBooksId(post.getGoogleBooksId())
                .upvoteCount(post.getUpvoteCount())
                .downvoteCount(post.getDownvoteCount())
                .commentCount(post.getCommentCount())
                .viewCount(post.getViewCount())
                .isPinned(post.getIsPinned())
                .isLocked(post.getIsLocked())
                .isEdited(post.getUpdatedAt() != null)
                .createdAt(post.getCreatedAt())
                .editedAt(post.getUpdatedAt());

        // Handle anonymous posting
        if (post.getIsAnonymous()) {
            builder.isAnonymous(true)
                    .anonymousName(post.getAnonymousName());

            // Show real author only to the author themselves
            if (userId != null && post.getAuthor().getId().equals(userId)) {
                builder.authorId(post.getAuthor().getId())
                        .authorName(post.getAuthor().getUserName());
            }
        } else {
            builder.isAnonymous(false)
                    .authorId(post.getAuthor().getId())
                    .authorName(post.getAuthor().getUserName());
        }

        // Add user-specific data
        if (userId != null) {
            builder.isAuthor(post.getAuthor().getId().equals(userId));
            // Phase 2: Add user vote status
        }

        return builder.build();
    }






}
