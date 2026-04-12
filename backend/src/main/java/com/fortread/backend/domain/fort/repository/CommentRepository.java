package com.fortread.backend.domain.fort.repository;


import com.fortread.backend.domain.fort.entity.Comment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface CommentRepository extends JpaRepository<Comment, Long> {

    // Top-level comments for a post (not replies)
    @Query("SELECT c FROM Comment c WHERE c.post.id = :postId " +
            "AND c.parentComment IS NULL AND c.isRemoved = false " +
            "ORDER BY c.createdAt ASC")
    List<Comment> findTopLevelCommentsByPost(@Param("postId") Long postId);

    // Replies to a specific comment
    @Query("SELECT c FROM Comment c WHERE c.parentComment.id = :parentId " +
            "AND c.isRemoved = false ORDER BY c.createdAt ASC")
    List<Comment> findRepliesByParent(@Param("parentId") Long parentId);

    // Active comment by id
    @Query("SELECT c FROM Comment c WHERE c.id = :id AND c.isRemoved = false")
    Optional<Comment> findActiveComment(@Param("id") Long id);

    long countByCreatedAtAfter(LocalDateTime since);
    long countByCreatedAtBetween(LocalDateTime start, LocalDateTime end);

    @Query("SELECT c FROM Comment c " +
            "JOIN FETCH c.post p " +
            "JOIN FETCH p.fort f " +
            "WHERE c.author.email = :email " +
            "ORDER BY c.createdAt DESC")
    Page<Comment> findByUserEmailOrderByCreatedAtDesc(
            @Param("email") String email,
            Pageable pageable);


}
