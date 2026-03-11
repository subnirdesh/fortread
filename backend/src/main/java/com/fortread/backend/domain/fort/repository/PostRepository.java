package com.fortread.backend.domain.fort.repository;

import com.fortread.backend.domain.fort.entity.Post;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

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
}
