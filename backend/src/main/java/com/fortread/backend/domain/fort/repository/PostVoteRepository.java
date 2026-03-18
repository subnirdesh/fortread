package com.fortread.backend.domain.fort.repository;

import com.fortread.backend.domain.fort.entity.PostVote;
import com.fortread.backend.domain.fort.enums.VoteType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PostVoteRepository extends JpaRepository<PostVote, Long> {

    Optional<PostVote> findByPostIdAndUserId(Long postId, Long userId);

    boolean existsByPostIdAndUserId(Long postId, Long userId);

    void deleteByPostIdAndUserId(Long postId, Long userId);

    // Get all user's votes for a list of posts (for batch loading)
    List<PostVote> findByUserIdAndPostIdIn(Long userId, List<Long> postIds);
}
