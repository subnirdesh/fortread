package com.fortread.backend.domain.fort.repository;

import com.fortread.backend.domain.fort.entity.Post;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Optional;

public interface PostRepository extends JpaRepository<Post,Long> {
    // Gets fort's posts (not removed)
    @Query("SELECT p FROM Post p WHERE p.fort.id = :fortId " +
            "AND p.isRemoved = false ORDER BY p.createdAt DESC")
    Page<Post> findActiveFortPosts(@Param("fortId") Long fortId, Pageable pageable);

    // Gets pinned posts first, then regular
    @Query("SELECT p FROM Post p WHERE p.fort.id = :fortId " +
            "AND p.isRemoved = false ORDER BY p.isPinned DESC, p.createdAt DESC")
    Page<Post> findFortPostsWithPinned(@Param("fortId") Long fortId, Pageable pageable);

    // Gets single post (not removed)
    @Query("SELECT p FROM Post p WHERE p.id = :postId AND p.isRemoved = false")
    Optional<Post> findActivePost(@Param("postId") Long postId);

    // Gets user's posts
    Page<Post> findByAuthorIdAndIsRemovedOrderByCreatedAtDesc(
            Long authorId, Boolean isRemoved, Pageable pageable);

    // Hot posts (by engagement)
    @Query("SELECT p FROM Post p WHERE p.fort.id = :fortId AND p.isRemoved = false " +
            "ORDER BY (p.upvoteCount - p.downvoteCount) DESC, p.commentCount DESC, p.createdAt DESC")
    Page<Post> findHotPosts(@Param("fortId") Long fortId, Pageable pageable);

    // Counts posts in fort
    long countByFortIdAndIsRemoved(Long fortId, Boolean isRemoved);

    long countByCreatedAtAfter(LocalDateTime since);
    long countByCreatedAtBetween(LocalDateTime start, LocalDateTime end);

    // ── HOT: Wilson score approximation — upvotes weighted with recency ───────────
    @Query("""
    SELECT p FROM Post p
    WHERE p.isRemoved = false
    AND p.fort.status = com.fortread.backend.domain.fort.enums.FortStatus.APPROVED
    ORDER BY (p.upvoteCount - p.downvoteCount) DESC, p.createdAt DESC
""")
    Page<Post> findFeedPostsHot(Pageable pageable);


    // ── NEW: most recent posts across all approved forts ──────────────────────────
    @Query("""
    SELECT p FROM Post p
    WHERE p.isRemoved = false
    AND p.fort.status = com.fortread.backend.domain.fort.enums.FortStatus.APPROVED
    ORDER BY p.createdAt DESC
""")
    Page<Post> findFeedPostsNew(Pageable pageable);


    // ── TOP: all-time highest upvote count ───────────────────────────────────────
    @Query("""
    SELECT p FROM Post p
    WHERE p.isRemoved = false
    AND p.fort.status = com.fortread.backend.domain.fort.enums.FortStatus.APPROVED
    ORDER BY p.upvoteCount DESC, p.commentCount DESC
""")
    Page<Post> findFeedPostsTop(Pageable pageable);


    // ── TRENDING: high engagement in last 24h ────────────────────────────────────
    @Query("""
    SELECT p FROM Post p
    WHERE p.isRemoved = false
    AND p.fort.status = com.fortread.backend.domain.fort.enums.FortStatus.APPROVED
    AND p.createdAt >= :since
    ORDER BY (p.upvoteCount + p.commentCount) DESC, p.createdAt DESC
""")
    Page<Post> findFeedPostsTrending(@Param("since") LocalDateTime since, Pageable pageable);
}
