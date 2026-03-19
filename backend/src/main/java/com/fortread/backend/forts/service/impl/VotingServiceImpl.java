package com.fortread.backend.forts.service.impl;



import com.fortread.backend.common.exception.ApiException;
import com.fortread.backend.domain.fort.entity.Post;
import com.fortread.backend.domain.fort.entity.PostVote;
import com.fortread.backend.domain.fort.enums.VoteType;
import com.fortread.backend.domain.fort.repository.PostRepository;
import com.fortread.backend.domain.fort.repository.PostVoteRepository;
import com.fortread.backend.domain.user.entity.User;
import com.fortread.backend.domain.user.repository.UserRepository;
import com.fortread.backend.forts.dto.VoteRequest;
import com.fortread.backend.forts.dto.VoteResponse;
import com.fortread.backend.forts.service.VotingService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Slf4j
public class VotingServiceImpl implements VotingService {

    private final PostRepository postRepository;
    private final PostVoteRepository postVoteRepository;
    private final UserRepository userRepository;

    @Override
    @Transactional
    public VoteResponse votePost(Long postId, VoteRequest request, String userEmail) {
        User user = getUserByEmail(userEmail);

        Post post = postRepository.findActivePost(postId)
                .orElseThrow(() -> new ApiException("Post not found", HttpStatus.NOT_FOUND));

        PostVote existing = postVoteRepository
                .findByPostIdAndUserId(postId, user.getId())
                .orElse(null);

        String resultVote;

        if (existing != null) {
            if (existing.getVoteType() == request.getVoteType()) {
                // Same vote — treat as toggle off (remove it)
                adjustCounts(post, existing.getVoteType(), -1);
                postVoteRepository.delete(existing);
                resultVote = null;
            } else {
                // Flip vote
                adjustCounts(post, existing.getVoteType(), -1);
                adjustCounts(post, request.getVoteType(), +1);
                existing.setVoteType(request.getVoteType());
                postVoteRepository.save(existing);
                resultVote = request.getVoteType().name();
            }
        } else {
            // New vote
            PostVote vote = PostVote.builder()
                    .post(post)
                    .user(user)
                    .voteType(request.getVoteType())
                    .build();
            postVoteRepository.save(vote);
            adjustCounts(post, request.getVoteType(), +1);
            resultVote = request.getVoteType().name();
        }

        postRepository.save(post);
        log.info("Post {} voted by {}: {}", postId, userEmail, resultVote);

        return VoteResponse.builder()
                .upvoteCount(post.getUpvoteCount())
                .downvoteCount(post.getDownvoteCount())
                .userVote(resultVote)
                .build();
    }

    @Override
    @Transactional
    public VoteResponse removePostVote(Long postId, String userEmail) {
        User user = getUserByEmail(userEmail);

        Post post = postRepository.findActivePost(postId)
                .orElseThrow(() -> new ApiException("Post not found", HttpStatus.NOT_FOUND));

        PostVote vote = postVoteRepository
                .findByPostIdAndUserId(postId, user.getId())
                .orElseThrow(() -> new ApiException("No vote found to remove", HttpStatus.NOT_FOUND));

        adjustCounts(post, vote.getVoteType(), -1);
        postVoteRepository.delete(vote);
        postRepository.save(post);

        log.info("Post vote removed for {} by {}", postId, userEmail);

        return VoteResponse.builder()
                .upvoteCount(post.getUpvoteCount())
                .downvoteCount(post.getDownvoteCount())
                .userVote(null)
                .build();
    }

    private void adjustCounts(Post post, VoteType type, int delta) {
        if (type == VoteType.UPVOTE) {
            post.setUpvoteCount(Math.max(0, post.getUpvoteCount() + delta));
        } else {
            post.setDownvoteCount(Math.max(0, post.getDownvoteCount() + delta));
        }
    }

    private User getUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
    }
}
