package com.fortread.backend.forts.service.impl;


import com.fortread.backend.common.exception.ApiException;
import com.fortread.backend.domain.fort.entity.*;
import com.fortread.backend.domain.fort.enums.VoteType;
import com.fortread.backend.domain.fort.repository.CommentRepository;
import com.fortread.backend.domain.fort.repository.CommentVoteRepository;
import com.fortread.backend.domain.fort.repository.PostRepository;
import com.fortread.backend.domain.user.entity.User;
import com.fortread.backend.domain.user.repository.UserRepository;
import com.fortread.backend.forts.dto.*;
import com.fortread.backend.forts.service.CommentService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class CommentServiceImpl implements CommentService {

    private final CommentRepository commentRepository;
    private final CommentVoteRepository commentVoteRepository;
    private final PostRepository postRepository;
    private final UserRepository userRepository;

    private static final int MAX_DEPTH = 5; // Limit nesting

    @Override
    @Transactional
    public CommentResponse createComment(Long postId, CreateCommentRequest request, String userEmail) {
        User user = getUserByEmail(userEmail);

        Post post = postRepository.findActivePost(postId)
                .orElseThrow(() -> new ApiException("Post not found", HttpStatus.NOT_FOUND));

        if (Boolean.TRUE.equals(post.getIsLocked())) {
            throw new ApiException("This post is locked — no new comments allowed", HttpStatus.FORBIDDEN);
        }

        Comment.CommentBuilder builder = Comment.builder()
                .post(post)
                .author(user)
                .content(request.getContent())
                .isAnonymous(request.getIsAnonymous());

        // Handle anonymous name
        if (Boolean.TRUE.equals(request.getIsAnonymous())) {
            builder.anonymousName("Anonymous Reader #" + generateAnonymousId(user.getId(), postId));
        }

        // Handle threading
        if (request.getParentCommentId() != null) {
            Comment parent = commentRepository.findActiveComment(request.getParentCommentId())
                    .orElseThrow(() -> new ApiException("Parent comment not found", HttpStatus.NOT_FOUND));

            int newDepth = parent.getDepth() + 1;
            if (newDepth > MAX_DEPTH) {
                throw new ApiException("Maximum comment nesting depth reached", HttpStatus.BAD_REQUEST);
            }

            builder.parentComment(parent).depth(newDepth);
        }

        Comment comment = commentRepository.save(builder.build());

        // Increment post comment count
        post.setCommentCount(post.getCommentCount() + 1);
        postRepository.save(post);

        log.info("Comment {} created on post {} by {}", comment.getId(), postId, userEmail);

        return mapToResponse(comment, user.getId(), null);
    }

    @Override
    @Transactional(readOnly = true)
    public List<CommentResponse> getPostComments(Long postId, String userEmail) {
        Long userId = userEmail != null ? getUserByEmail(userEmail).getId() : null;

        List<Comment> topLevel = commentRepository.findTopLevelCommentsByPost(postId);

        // Batch-load votes for all comments if user is logged in
        Map<Long, VoteType> voteMap = buildVoteMap(topLevel, userId);

        return topLevel.stream()
                .map(c -> mapToResponseWithReplies(c, userId, voteMap))
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public CommentResponse updateComment(Long commentId, UpdateCommentRequest request, String userEmail) {
        User user = getUserByEmail(userEmail);

        Comment comment = commentRepository.findActiveComment(commentId)
                .orElseThrow(() -> new ApiException("Comment not found", HttpStatus.NOT_FOUND));

        if (!comment.getAuthor().getId().equals(user.getId())) {
            throw new ApiException("You can only edit your own comments", HttpStatus.FORBIDDEN);
        }

        comment.setContent(request.getContent());
        comment.setEditedAt(LocalDateTime.now());
        comment = commentRepository.save(comment);

        log.info("Comment {} updated by {}", commentId, userEmail);

        return mapToResponse(comment, user.getId(), null);
    }

    @Override
    @Transactional
    public void deleteComment(Long commentId, String userEmail) {
        User user = getUserByEmail(userEmail);

        Comment comment = commentRepository.findActiveComment(commentId)
                .orElseThrow(() -> new ApiException("Comment not found", HttpStatus.NOT_FOUND));

        if (!comment.getAuthor().getId().equals(user.getId())) {
            throw new ApiException("You can only delete your own comments", HttpStatus.FORBIDDEN);
        }

        // Soft delete — keeps thread structure intact
        comment.setIsRemoved(true);
        comment.setRemovedReason("Deleted by author");
        comment.setRemovedBy(user);
        comment.setRemovedAt(LocalDateTime.now());
        commentRepository.save(comment);

        // Decrement post comment count
        Post post = comment.getPost();
        post.setCommentCount(Math.max(0, post.getCommentCount() - 1));
        postRepository.save(post);

        log.info("Comment {} soft-deleted by {}", commentId, userEmail);
    }

    @Override
    @Transactional
    public void voteComment(Long commentId, VoteRequest request, String userEmail) {
        User user = getUserByEmail(userEmail);

        Comment comment = commentRepository.findActiveComment(commentId)
                .orElseThrow(() -> new ApiException("Comment not found", HttpStatus.NOT_FOUND));

        CommentVote existing = commentVoteRepository
                .findByCommentIdAndUserId(commentId, user.getId())
                .orElse(null);

        if (existing != null) {
            if (existing.getVoteType() == request.getVoteType()) {
                // Same vote — do nothing (use removeCommentVote to undo)
                return;
            }
            // Flip vote
            adjustCounts(comment, existing.getVoteType(), -1);
            adjustCounts(comment, request.getVoteType(), +1);
            existing.setVoteType(request.getVoteType());
            commentVoteRepository.save(existing);
        } else {
            // New vote
            CommentVote vote = CommentVote.builder()
                    .comment(comment)
                    .user(user)
                    .voteType(request.getVoteType())
                    .build();
            commentVoteRepository.save(vote);
            adjustCounts(comment, request.getVoteType(), +1);
        }

        commentRepository.save(comment);
        log.info("Comment {} voted {} by {}", commentId, request.getVoteType(), userEmail);
    }

    @Override
    @Transactional
    public void removeCommentVote(Long commentId, String userEmail) {
        User user = getUserByEmail(userEmail);

        Comment comment = commentRepository.findActiveComment(commentId)
                .orElseThrow(() -> new ApiException("Comment not found", HttpStatus.NOT_FOUND));

        CommentVote vote = commentVoteRepository
                .findByCommentIdAndUserId(commentId, user.getId())
                .orElseThrow(() -> new ApiException("No vote found to remove", HttpStatus.NOT_FOUND));

        adjustCounts(comment, vote.getVoteType(), -1);
        commentVoteRepository.delete(vote);
        commentRepository.save(comment);

        log.info("Comment vote removed for {} by {}", commentId, userEmail);
    }

    @Override
    public Page<MyCommentResponse> getMyComments(String email, Pageable pageable) {

        Pageable sortedPageable = PageRequest.of(
                pageable.getPageNumber(),
                pageable.getPageSize(),
                Sort.by(Sort.Direction.DESC, "createdAt")
        );

        Page<Comment> comments =
                commentRepository.findByUserEmailOrderByCreatedAtDesc(email, sortedPageable);

        return comments.map(comment -> MyCommentResponse.builder()
                .id(comment.getId())
                .content(comment.getIsRemoved() ? "[removed]" : comment.getContent())
                .isAnonymous(comment.getIsAnonymous())
                .isRemoved(comment.getIsRemoved())
                .upvoteCount(comment.getUpvoteCount() != null ? comment.getUpvoteCount() : 0)
                .downvoteCount(comment.getDownvoteCount() != null ? comment.getDownvoteCount() : 0)
                .createdAt(comment.getCreatedAt())
                .updatedAt(comment.getUpdatedAt())
                .postId(comment.getPost().getId())
                .postTitle(comment.getPost().getTitle())
                .fortName(comment.getPost().getFort().getName())
                .fortDisplayName(comment.getPost().getFort().getDisplayName())
                .build());
    }

    // ─── Helpers ──────────────────────────────────────────────────────────────

    private void adjustCounts(Comment comment, VoteType type, int delta) {
        if (type == VoteType.UPVOTE) {
            comment.setUpvoteCount(Math.max(0, comment.getUpvoteCount() + delta));
        } else {
            comment.setDownvoteCount(Math.max(0, comment.getDownvoteCount() + delta));
        }
    }

    private User getUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
    }

    /**
     * Generates a stable anonymous ID — same user always gets same alias per post.
     * Uses hash so it's consistent across sessions.
     */
    private String generateAnonymousId(Long userId, Long postId) {
        int hash = Math.abs((userId.toString() + postId.toString()).hashCode()) % 9999;
        return String.format("%04d", hash);
    }

    /**
     * Batch load votes for a list of comments + all their replies (flattened).
     */
    private Map<Long, VoteType> buildVoteMap(List<Comment> comments, Long userId) {
        if (userId == null || comments.isEmpty()) return Map.of();

        List<Long> allIds = collectAllCommentIds(comments);
        return commentVoteRepository.findByUserIdAndCommentIdIn(userId, allIds)
                .stream()
                .collect(Collectors.toMap(
                        v -> v.getComment().getId(),
                        CommentVote::getVoteType
                ));
    }

    private List<Long> collectAllCommentIds(List<Comment> comments) {
        List<Long> ids = new java.util.ArrayList<>();
        for (Comment c : comments) {
            ids.add(c.getId());
            if (c.getReplies() != null && !c.getReplies().isEmpty()) {
                ids.addAll(collectAllCommentIds(c.getReplies()));
            }
        }
        return ids;
    }

    private CommentResponse mapToResponse(Comment comment, Long viewerUserId, Map<Long, VoteType> voteMap) {
        boolean isAnon = Boolean.TRUE.equals(comment.getIsAnonymous());
        boolean isAuthor = viewerUserId != null && comment.getAuthor().getId().equals(viewerUserId);

        VoteType userVote = voteMap != null ? voteMap.get(comment.getId()) : null;
        if (userVote == null && viewerUserId != null) {
            // Fallback single lookup (for create/update responses)
            userVote = commentVoteRepository
                    .findByCommentIdAndUserId(comment.getId(), viewerUserId)
                    .map(CommentVote::getVoteType)
                    .orElse(null);
        }

        return CommentResponse.builder()
                .id(comment.getId())
                .postId(comment.getPost().getId())
                // Only expose author identity if not anonymous, or if viewer is the author
                .authorId(isAnon && !isAuthor ? null : comment.getAuthor().getId())
                .authorName(isAnon && !isAuthor ? null : comment.getAuthor().getUserName())
                .isAnonymous(isAnon)
                .anonymousName(isAnon ? comment.getAnonymousName() : null)
                .content(comment.getContent())
                .parentCommentId(comment.getParentComment() != null ? comment.getParentComment().getId() : null)
                .depth(comment.getDepth())
                .upvoteCount(comment.getUpvoteCount())
                .downvoteCount(comment.getDownvoteCount())
                .userVote(userVote != null ? userVote.name() : null)
                .isAuthor(isAuthor)
                .isEdited(comment.getEditedAt() != null)
                .createdAt(comment.getCreatedAt())
                .editedAt(comment.getEditedAt())
                .build();
    }

    private CommentResponse mapToResponseWithReplies(Comment comment, Long viewerUserId, Map<Long, VoteType> voteMap) {
        CommentResponse response = mapToResponse(comment, viewerUserId, voteMap);

        List<Comment> replies = commentRepository.findRepliesByParent(comment.getId());
        List<CommentResponse> replyResponses = replies.stream()
                .map(r -> mapToResponseWithReplies(r, viewerUserId, voteMap))
                .collect(Collectors.toList());

        response.setReplies(replyResponses);
        return response;
    }
}
