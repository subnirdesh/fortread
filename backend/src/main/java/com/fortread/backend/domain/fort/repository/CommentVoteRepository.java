package com.fortread.backend.domain.fort.repository;

import com.fortread.backend.domain.fort.entity.CommentVote;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CommentVoteRepository extends JpaRepository<CommentVote, Long> {

    Optional<CommentVote> findByCommentIdAndUserId(Long commentId, Long userId);

    boolean existsByCommentIdAndUserId(Long commentId, Long userId);

    void deleteByCommentIdAndUserId(Long commentId, Long userId);

    // Batch load votes for multiple comments
    List<CommentVote> findByUserIdAndCommentIdIn(Long userId, List<Long> commentIds);
}
