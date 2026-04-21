package com.fortread.backend.forts.service;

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
import com.fortread.backend.forts.service.impl.VotingServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class VotingServiceTest {

    @Mock private PostRepository postRepository;
    @Mock private PostVoteRepository postVoteRepository;
    @Mock private UserRepository userRepository;

    @InjectMocks
    private VotingServiceImpl votingService;

    private static final Long POST_ID = 1L;
    private static final Long USER_ID = 10L;
    private static final String USER_EMAIL = "user@example.com";

    private User user;
    private Post post;

    @BeforeEach
    void setUp() {
        user = User.builder()
                .id(USER_ID)
                .email(USER_EMAIL)
                .build();

        post = Post.builder()
                .id(POST_ID)
                .upvoteCount(5)
                .downvoteCount(2)
                .build();
    }

    // -------------------------------------------------------------------------
    // Helpers (minimal + controlled)
    // -------------------------------------------------------------------------

    private void mockUserFound() {
        when(userRepository.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));
    }

    private void mockPostFound() {
        when(postRepository.findActivePost(POST_ID)).thenReturn(Optional.of(post));
    }

    private void mockNoVote() {
        when(postVoteRepository.findByPostIdAndUserId(POST_ID, USER_ID))
                .thenReturn(Optional.empty());
    }

    private void mockExistingVote(VoteType type) {
        PostVote vote = PostVote.builder()
                .post(post)
                .user(user)
                .voteType(type)
                .build();

        when(postVoteRepository.findByPostIdAndUserId(POST_ID, USER_ID))
                .thenReturn(Optional.of(vote));
    }

    private VoteRequest req(VoteType type) {
        VoteRequest r = new VoteRequest();
        r.setVoteType(type);
        return r;
    }

    // =========================================================================
    // votePost — new vote
    // =========================================================================

    @Test
    void newUpvote() {
        mockUserFound();
        mockPostFound();
        mockNoVote();

        VoteResponse res = votingService.votePost(POST_ID, req(VoteType.UPVOTE), USER_EMAIL);

        assertThat(res.getUpvoteCount()).isEqualTo(6);
        assertThat(res.getDownvoteCount()).isEqualTo(2);
        assertThat(res.getUserVote()).isEqualTo("UPVOTE");

        verify(postVoteRepository).save(any());
        verify(postRepository).save(post);
    }

    @Test
    void newDownvote() {
        mockUserFound();
        mockPostFound();
        mockNoVote();

        VoteResponse res = votingService.votePost(POST_ID, req(VoteType.DOWNVOTE), USER_EMAIL);

        assertThat(res.getUpvoteCount()).isEqualTo(5);
        assertThat(res.getDownvoteCount()).isEqualTo(3);
        assertThat(res.getUserVote()).isEqualTo("DOWNVOTE");
    }

    // =========================================================================
    // toggle same vote
    // =========================================================================

    @Test
    void toggleOffUpvote() {
        mockUserFound();
        mockPostFound();
        mockExistingVote(VoteType.UPVOTE);

        VoteResponse res = votingService.votePost(POST_ID, req(VoteType.UPVOTE), USER_EMAIL);

        assertThat(res.getUpvoteCount()).isEqualTo(4);
        assertThat(res.getUserVote()).isNull();

        verify(postVoteRepository).delete(any());
    }

    // =========================================================================
    // flip vote
    // =========================================================================

    @Test
    void flipUpvoteToDownvote() {
        mockUserFound();
        mockPostFound();
        mockExistingVote(VoteType.UPVOTE);

        VoteResponse res = votingService.votePost(POST_ID, req(VoteType.DOWNVOTE), USER_EMAIL);

        assertThat(res.getUpvoteCount()).isEqualTo(4);
        assertThat(res.getDownvoteCount()).isEqualTo(3);
        assertThat(res.getUserVote()).isEqualTo("DOWNVOTE");

        verify(postVoteRepository).save(any());
    }

    // =========================================================================
    // ERROR CASES (clean + minimal)
    // =========================================================================

    @Test
    void userNotFound_votePost() {
        when(userRepository.findByEmail(USER_EMAIL)).thenReturn(Optional.empty());

        assertThatThrownBy(() ->
                votingService.votePost(POST_ID, req(VoteType.UPVOTE), USER_EMAIL))
                .isInstanceOf(ApiException.class);

        verifyNoInteractions(postRepository, postVoteRepository);
    }

    @Test
    void postNotFound_votePost() {
        mockUserFound();
        when(postRepository.findActivePost(POST_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() ->
                votingService.votePost(POST_ID, req(VoteType.UPVOTE), USER_EMAIL))
                .isInstanceOf(ApiException.class);

        verifyNoInteractions(postVoteRepository);
    }

    // =========================================================================
    // removePostVote
    // =========================================================================

    @Test
    void removeUpvote() {
        mockUserFound();
        mockPostFound();
        mockExistingVote(VoteType.UPVOTE);

        VoteResponse res = votingService.removePostVote(POST_ID, USER_EMAIL);

        assertThat(res.getUpvoteCount()).isEqualTo(4);
        assertThat(res.getUserVote()).isNull();

        verify(postVoteRepository).delete(any());
        verify(postRepository).save(post);
    }

    @Test
    void noVoteToRemove() {
        mockUserFound();

        assertThatThrownBy(() ->
                votingService.removePostVote(POST_ID, USER_EMAIL))
                .isInstanceOf(ApiException.class);

        verify(postVoteRepository, never()).delete(any());
    }

    @Test
    void userNotFound_removeVote() {
        when(userRepository.findByEmail(USER_EMAIL)).thenReturn(Optional.empty());

        assertThatThrownBy(() ->
                votingService.removePostVote(POST_ID, USER_EMAIL))
                .isInstanceOf(ApiException.class);

        verifyNoInteractions(postRepository, postVoteRepository);
    }
}