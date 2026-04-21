package com.fortread.backend.forts.service;

import com.fortread.backend.common.exception.ApiException;
import com.fortread.backend.domain.fort.entity.*;
import com.fortread.backend.domain.fort.enums.VoteType;
import com.fortread.backend.domain.fort.repository.CommentRepository;
import com.fortread.backend.domain.fort.repository.CommentVoteRepository;
import com.fortread.backend.domain.fort.repository.PostRepository;
import com.fortread.backend.domain.user.entity.User;
import com.fortread.backend.domain.user.repository.UserRepository;
import com.fortread.backend.forts.dto.*;
import com.fortread.backend.forts.service.impl.CommentServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("CommentServiceImpl Tests")
class CommentServiceTest {

    @Mock private CommentRepository commentRepository;
    @Mock private CommentVoteRepository commentVoteRepository;
    @Mock private PostRepository postRepository;
    @Mock private UserRepository userRepository;

    @InjectMocks
    private CommentServiceImpl commentService;

    // --- Fixtures ---
    private User user;
    private Fort fort;
    private Post post;
    private Comment comment;

    @BeforeEach
    void setUp() {
        user = User.builder()
                .id(1L)
                .email("user@example.com")
                .userName("testuser")
                .build();

        fort = Fort.builder()
                .id(10L)
                .name("test-fort")
                .displayName("Test Fort")
                .build();

        post = Post.builder()
                .id(50L)
                .fort(fort)
                .author(user)
                .title("Test Post")
                .isLocked(false)
                .commentCount(3)
                .build();

        comment = Comment.builder()
                .id(200L)
                .post(post)
                .author(user)
                .content("Test comment content")
                .isAnonymous(false)
                .isRemoved(false)
                .depth(0)
                .upvoteCount(0)
                .downvoteCount(0)
                .build();
    }

    // =========================================================
    // createComment
    // =========================================================
    @Nested
    @DisplayName("createComment()")
    class CreateComment {

        private CreateCommentRequest request;

        @BeforeEach
        void setUp() {
            request = CreateCommentRequest.builder()
                    .content("Hello world")
                    .isAnonymous(false)
                    .build();
        }

        @Test
        @DisplayName("creates top-level comment successfully")
        void createComment_success() {
            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(postRepository.findActivePost(50L)).thenReturn(Optional.of(post));
            when(commentRepository.save(any(Comment.class))).thenAnswer(inv -> {
                Comment c = inv.getArgument(0);
                c.setId(300L);
                return c;
            });
            when(postRepository.save(any(Post.class))).thenReturn(post);
            when(commentVoteRepository.findByCommentIdAndUserId(anyLong(), anyLong()))
                    .thenReturn(Optional.empty());

            CommentResponse response = commentService.createComment(50L, request, "user@example.com");

            assertThat(response).isNotNull();
            assertThat(response.getContent()).isEqualTo("Hello world");
            assertThat(response.getIsAnonymous()).isFalse();
            assertThat(response.getDepth()).isEqualTo(0);
            // Post comment count should be incremented
            assertThat(post.getCommentCount()).isEqualTo(4);
            verify(postRepository).save(post);
        }

        @Test
        @DisplayName("creates anonymous comment and sets anonymous name")
        void createComment_anonymous_setsAnonymousName() {
            request.setIsAnonymous(true);

            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(postRepository.findActivePost(50L)).thenReturn(Optional.of(post));
            when(commentRepository.save(any(Comment.class))).thenAnswer(inv -> {
                Comment c = inv.getArgument(0);
                c.setId(300L);
                return c;
            });
            when(postRepository.save(any(Post.class))).thenReturn(post);
            // lenient: comment.getId() is set to 300L so the actual call will match,
            // but use lenient to avoid strict-stub mismatch if the ID somehow differs
            lenient().when(commentVoteRepository.findByCommentIdAndUserId(eq(300L), eq(1L)))
                    .thenReturn(Optional.empty());

            CommentResponse response = commentService.createComment(50L, request, "user@example.com");

            assertThat(response.getIsAnonymous()).isTrue();
            assertThat(response.getAnonymousName()).startsWith("Anonymous Reader #");
            // Author still visible to themselves
            assertThat(response.getAuthorId()).isEqualTo(1L);
        }

        @Test
        @DisplayName("creates reply with correct depth when parent exists")
        void createComment_withParent_setsDepthCorrectly() {
            Comment parent = Comment.builder()
                    .id(201L)
                    .post(post)
                    .author(user)
                    .depth(2)
                    .isRemoved(false)
                    .build();
            request.setParentCommentId(201L);

            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(postRepository.findActivePost(50L)).thenReturn(Optional.of(post));
            when(commentRepository.findActiveComment(201L)).thenReturn(Optional.of(parent));
            when(commentRepository.save(any(Comment.class))).thenAnswer(inv -> {
                Comment c = inv.getArgument(0);
                c.setId(302L);
                return c;
            });
            when(postRepository.save(any(Post.class))).thenReturn(post);
            lenient().when(commentVoteRepository.findByCommentIdAndUserId(eq(302L), eq(1L)))
                    .thenReturn(Optional.empty());

            CommentResponse response = commentService.createComment(50L, request, "user@example.com");

            assertThat(response.getDepth()).isEqualTo(3); // parent.depth + 1
            assertThat(response.getParentCommentId()).isEqualTo(201L);
        }

        @Test
        @DisplayName("throws BAD_REQUEST when nesting exceeds MAX_DEPTH (5)")
        void createComment_exceedsMaxDepth_throwsBadRequest() {
            Comment deepParent = Comment.builder()
                    .id(202L)
                    .post(post)
                    .depth(5) // already at max
                    .isRemoved(false)
                    .build();
            request.setParentCommentId(202L);

            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(postRepository.findActivePost(50L)).thenReturn(Optional.of(post));
            when(commentRepository.findActiveComment(202L)).thenReturn(Optional.of(deepParent));

            assertThatThrownBy(() -> commentService.createComment(50L, request, "user@example.com"))
                    .isInstanceOf(ApiException.class)
                    .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));

            verify(commentRepository, never()).save(any());
        }

        @Test
        @DisplayName("throws FORBIDDEN when post is locked")
        void createComment_lockedPost_throwsForbidden() {
            post.setIsLocked(true);

            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(postRepository.findActivePost(50L)).thenReturn(Optional.of(post));

            assertThatThrownBy(() -> commentService.createComment(50L, request, "user@example.com"))
                    .isInstanceOf(ApiException.class)
                    .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.FORBIDDEN));

            verify(commentRepository, never()).save(any());
        }

        @Test
        @DisplayName("throws NOT_FOUND when post does not exist")
        void createComment_postNotFound_throwsNotFound() {
            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(postRepository.findActivePost(999L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> commentService.createComment(999L, request, "user@example.com"))
                    .isInstanceOf(ApiException.class)
                    .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.NOT_FOUND));
        }

        @Test
        @DisplayName("throws NOT_FOUND when parent comment does not exist")
        void createComment_parentNotFound_throwsNotFound() {
            request.setParentCommentId(999L);

            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(postRepository.findActivePost(50L)).thenReturn(Optional.of(post));
            when(commentRepository.findActiveComment(999L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> commentService.createComment(50L, request, "user@example.com"))
                    .isInstanceOf(ApiException.class)
                    .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.NOT_FOUND));
        }

        @Test
        @DisplayName("throws NOT_FOUND when user does not exist")
        void createComment_userNotFound_throwsNotFound() {
            when(userRepository.findByEmail("ghost@example.com")).thenReturn(Optional.empty());

            assertThatThrownBy(() -> commentService.createComment(50L, request, "ghost@example.com"))
                    .isInstanceOf(ApiException.class)
                    .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.NOT_FOUND));
        }
    }

    // =========================================================
    // getPostComments
    // =========================================================
    @Nested
    @DisplayName("getPostComments()")
    class GetPostComments {

        @Test
        @DisplayName("returns top-level comments with replies for authenticated user")
        void getPostComments_authenticated_returnsWithVotes() {
            comment.setReplies(List.of());
            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(commentRepository.findTopLevelCommentsByPost(50L)).thenReturn(List.of(comment));
            when(commentVoteRepository.findByUserIdAndCommentIdIn(eq(1L), anyList())).thenReturn(List.of());
            when(commentRepository.findRepliesByParent(200L)).thenReturn(List.of());

            List<CommentResponse> result = commentService.getPostComments(50L, "user@example.com");

            assertThat(result).hasSize(1);
            assertThat(result.get(0).getId()).isEqualTo(200L);
            assertThat(result.get(0).getReplies()).isEmpty();
            verify(commentVoteRepository).findByUserIdAndCommentIdIn(eq(1L), anyList());
        }

        @Test
        @DisplayName("returns comments without vote lookup for unauthenticated user")
        void getPostComments_unauthenticated_skipsVoteLookup() {
            comment.setReplies(List.of());
            when(commentRepository.findTopLevelCommentsByPost(50L)).thenReturn(List.of(comment));
            when(commentRepository.findRepliesByParent(200L)).thenReturn(List.of());

            List<CommentResponse> result = commentService.getPostComments(50L, null);

            assertThat(result).hasSize(1);
            verify(commentVoteRepository, never()).findByUserIdAndCommentIdIn(any(), any());
            verify(userRepository, never()).findByEmail(any());
        }

        @Test
        @DisplayName("returns nested replies recursively")
        void getPostComments_withReplies_returnsNestedStructure() {
            Comment reply = Comment.builder()
                    .id(201L)
                    .post(post)
                    .author(user)
                    .content("A reply")
                    .parentComment(comment)
                    .depth(1)
                    .isAnonymous(false)
                    .isRemoved(false)
                    .upvoteCount(0)
                    .downvoteCount(0)
                    .build();
            reply.setReplies(List.of());

            comment.setReplies(List.of(reply));

            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(commentRepository.findTopLevelCommentsByPost(50L)).thenReturn(List.of(comment));
            when(commentVoteRepository.findByUserIdAndCommentIdIn(eq(1L), anyList())).thenReturn(List.of());
            when(commentRepository.findRepliesByParent(200L)).thenReturn(List.of(reply));
            when(commentRepository.findRepliesByParent(201L)).thenReturn(List.of());

            List<CommentResponse> result = commentService.getPostComments(50L, "user@example.com");

            assertThat(result).hasSize(1);
            assertThat(result.get(0).getReplies()).hasSize(1);
            assertThat(result.get(0).getReplies().get(0).getId()).isEqualTo(201L);
        }

        @Test
        @DisplayName("returns empty list when post has no comments")
        void getPostComments_noComments_returnsEmpty() {
            when(commentRepository.findTopLevelCommentsByPost(50L)).thenReturn(List.of());

            List<CommentResponse> result = commentService.getPostComments(50L, null);

            assertThat(result).isEmpty();
        }
    }

    // =========================================================
    // updateComment
    // =========================================================
    @Nested
    @DisplayName("updateComment()")
    class UpdateComment {

        @Test
        @DisplayName("updates comment content successfully")
        void updateComment_success() {
            UpdateCommentRequest request = UpdateCommentRequest.builder()
                    .content("Updated content")
                    .build();

            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(commentRepository.findActiveComment(200L)).thenReturn(Optional.of(comment));
            when(commentRepository.save(any(Comment.class))).thenAnswer(inv -> inv.getArgument(0));
            when(commentVoteRepository.findByCommentIdAndUserId(anyLong(), anyLong()))
                    .thenReturn(Optional.empty());

            CommentResponse response = commentService.updateComment(200L, request, "user@example.com");

            assertThat(response.getContent()).isEqualTo("Updated content");
            assertThat(response.getIsEdited()).isTrue();
            verify(commentRepository).save(comment);
        }

        @Test
        @DisplayName("throws FORBIDDEN when user is not the comment author")
        void updateComment_notAuthor_throwsForbidden() {
            User other = User.builder().id(99L).email("other@example.com").build();
            UpdateCommentRequest request = UpdateCommentRequest.builder().content("Hacked").build();

            when(userRepository.findByEmail("other@example.com")).thenReturn(Optional.of(other));
            when(commentRepository.findActiveComment(200L)).thenReturn(Optional.of(comment));

            assertThatThrownBy(() -> commentService.updateComment(200L, request, "other@example.com"))
                    .isInstanceOf(ApiException.class)
                    .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.FORBIDDEN));

            verify(commentRepository, never()).save(any());
        }

        @Test
        @DisplayName("throws NOT_FOUND when comment does not exist")
        void updateComment_commentNotFound_throwsNotFound() {
            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(commentRepository.findActiveComment(999L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> commentService.updateComment(999L, new UpdateCommentRequest(), "user@example.com"))
                    .isInstanceOf(ApiException.class)
                    .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.NOT_FOUND));
        }
    }

    // =========================================================
    // deleteComment
    // =========================================================
    @Nested
    @DisplayName("deleteComment()")
    class DeleteComment {

        @Test
        @DisplayName("soft-deletes comment and decrements post comment count")
        void deleteComment_success() {
            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(commentRepository.findActiveComment(200L)).thenReturn(Optional.of(comment));
            when(commentRepository.save(any(Comment.class))).thenAnswer(inv -> inv.getArgument(0));
            when(postRepository.save(any(Post.class))).thenReturn(post);

            commentService.deleteComment(200L, "user@example.com");

            assertThat(comment.getIsRemoved()).isTrue();
            assertThat(comment.getRemovedReason()).isEqualTo("Deleted by author");
            assertThat(comment.getRemovedBy()).isEqualTo(user);
            assertThat(comment.getRemovedAt()).isNotNull();
            assertThat(post.getCommentCount()).isEqualTo(2); // 3 - 1
            verify(commentRepository).save(comment);
            verify(postRepository).save(post);
        }

        @Test
        @DisplayName("comment count does not go below 0")
        void deleteComment_commentCountFloorAtZero() {
            post.setCommentCount(0);

            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(commentRepository.findActiveComment(200L)).thenReturn(Optional.of(comment));
            when(commentRepository.save(any(Comment.class))).thenAnswer(inv -> inv.getArgument(0));
            when(postRepository.save(any(Post.class))).thenReturn(post);

            commentService.deleteComment(200L, "user@example.com");

            assertThat(post.getCommentCount()).isEqualTo(0);
        }

        @Test
        @DisplayName("throws FORBIDDEN when user is not the comment author")
        void deleteComment_notAuthor_throwsForbidden() {
            User other = User.builder().id(99L).email("other@example.com").build();

            when(userRepository.findByEmail("other@example.com")).thenReturn(Optional.of(other));
            when(commentRepository.findActiveComment(200L)).thenReturn(Optional.of(comment));

            assertThatThrownBy(() -> commentService.deleteComment(200L, "other@example.com"))
                    .isInstanceOf(ApiException.class)
                    .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.FORBIDDEN));

            verify(commentRepository, never()).save(any());
            verify(postRepository, never()).save(any());
        }

        @Test
        @DisplayName("throws NOT_FOUND when comment does not exist")
        void deleteComment_commentNotFound_throwsNotFound() {
            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(commentRepository.findActiveComment(999L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> commentService.deleteComment(999L, "user@example.com"))
                    .isInstanceOf(ApiException.class)
                    .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.NOT_FOUND));
        }
    }

    // =========================================================
    // voteComment
    // =========================================================
    @Nested
    @DisplayName("voteComment()")
    class VoteComment {

        @Test
        @DisplayName("creates new upvote when no prior vote exists")
        void voteComment_newUpvote_incrementsUpvoteCount() {
            VoteRequest request = new VoteRequest(VoteType.UPVOTE);

            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(commentRepository.findActiveComment(200L)).thenReturn(Optional.of(comment));
            when(commentVoteRepository.findByCommentIdAndUserId(200L, 1L)).thenReturn(Optional.empty());
            when(commentVoteRepository.save(any(CommentVote.class))).thenAnswer(inv -> inv.getArgument(0));
            when(commentRepository.save(any(Comment.class))).thenReturn(comment);

            commentService.voteComment(200L, request, "user@example.com");

            assertThat(comment.getUpvoteCount()).isEqualTo(1);
            assertThat(comment.getDownvoteCount()).isEqualTo(0);
            verify(commentVoteRepository).save(any(CommentVote.class));
        }

        @Test
        @DisplayName("creates new downvote when no prior vote exists")
        void voteComment_newDownvote_incrementsDownvoteCount() {
            VoteRequest request = new VoteRequest(VoteType.DOWNVOTE);

            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(commentRepository.findActiveComment(200L)).thenReturn(Optional.of(comment));
            when(commentVoteRepository.findByCommentIdAndUserId(200L, 1L)).thenReturn(Optional.empty());
            when(commentVoteRepository.save(any(CommentVote.class))).thenAnswer(inv -> inv.getArgument(0));
            when(commentRepository.save(any(Comment.class))).thenReturn(comment);

            commentService.voteComment(200L, request, "user@example.com");

            assertThat(comment.getDownvoteCount()).isEqualTo(1);
            assertThat(comment.getUpvoteCount()).isEqualTo(0);
        }

        @Test
        @DisplayName("flips vote from upvote to downvote correctly")
        void voteComment_flipUpvoteToDownvote_adjustsBothCounts() {
            comment.setUpvoteCount(1);
            CommentVote existingVote = CommentVote.builder()
                    .comment(comment).user(user).voteType(VoteType.UPVOTE).build();
            VoteRequest request = new VoteRequest(VoteType.DOWNVOTE);

            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(commentRepository.findActiveComment(200L)).thenReturn(Optional.of(comment));
            when(commentVoteRepository.findByCommentIdAndUserId(200L, 1L)).thenReturn(Optional.of(existingVote));
            when(commentVoteRepository.save(any(CommentVote.class))).thenAnswer(inv -> inv.getArgument(0));
            when(commentRepository.save(any(Comment.class))).thenReturn(comment);

            commentService.voteComment(200L, request, "user@example.com");

            assertThat(comment.getUpvoteCount()).isEqualTo(0);
            assertThat(comment.getDownvoteCount()).isEqualTo(1);
            assertThat(existingVote.getVoteType()).isEqualTo(VoteType.DOWNVOTE);
        }

        @Test
        @DisplayName("does nothing when same vote type is submitted again")
        void voteComment_sameVoteType_isIdempotent() {
            comment.setUpvoteCount(1);
            CommentVote existingVote = CommentVote.builder()
                    .comment(comment).user(user).voteType(VoteType.UPVOTE).build();
            VoteRequest request = new VoteRequest(VoteType.UPVOTE);

            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(commentRepository.findActiveComment(200L)).thenReturn(Optional.of(comment));
            when(commentVoteRepository.findByCommentIdAndUserId(200L, 1L)).thenReturn(Optional.of(existingVote));

            commentService.voteComment(200L, request, "user@example.com");

            // No changes — counts unchanged, no save
            assertThat(comment.getUpvoteCount()).isEqualTo(1);
            verify(commentVoteRepository, never()).save(any());
            verify(commentRepository, never()).save(any());
        }

        @Test
        @DisplayName("upvote count does not go below 0 when adjusting")
        void voteComment_adjustCountsFloorAtZero() {
            comment.setUpvoteCount(0); // Already zero
            CommentVote existingVote = CommentVote.builder()
                    .comment(comment).user(user).voteType(VoteType.UPVOTE).build();
            VoteRequest request = new VoteRequest(VoteType.DOWNVOTE);

            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(commentRepository.findActiveComment(200L)).thenReturn(Optional.of(comment));
            when(commentVoteRepository.findByCommentIdAndUserId(200L, 1L)).thenReturn(Optional.of(existingVote));
            when(commentVoteRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
            when(commentRepository.save(any())).thenReturn(comment);

            commentService.voteComment(200L, request, "user@example.com");

            assertThat(comment.getUpvoteCount()).isEqualTo(0); // Math.max(0, 0 - 1)
        }

        @Test
        @DisplayName("throws NOT_FOUND when comment does not exist")
        void voteComment_commentNotFound_throwsNotFound() {
            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(commentRepository.findActiveComment(999L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> commentService.voteComment(999L, new VoteRequest(VoteType.UPVOTE), "user@example.com"))
                    .isInstanceOf(ApiException.class)
                    .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.NOT_FOUND));
        }
    }

    // =========================================================
    // removeCommentVote
    // =========================================================
    @Nested
    @DisplayName("removeCommentVote()")
    class RemoveCommentVote {

        @Test
        @DisplayName("removes upvote and decrements upvote count")
        void removeCommentVote_upvote_decrementsUpvoteCount() {
            comment.setUpvoteCount(5);
            CommentVote vote = CommentVote.builder()
                    .comment(comment).user(user).voteType(VoteType.UPVOTE).build();

            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(commentRepository.findActiveComment(200L)).thenReturn(Optional.of(comment));
            when(commentVoteRepository.findByCommentIdAndUserId(200L, 1L)).thenReturn(Optional.of(vote));
            when(commentRepository.save(any())).thenReturn(comment);

            commentService.removeCommentVote(200L, "user@example.com");

            assertThat(comment.getUpvoteCount()).isEqualTo(4);
            verify(commentVoteRepository).delete(vote);
        }

        @Test
        @DisplayName("removes downvote and decrements downvote count")
        void removeCommentVote_downvote_decrementsDownvoteCount() {
            comment.setDownvoteCount(3);
            CommentVote vote = CommentVote.builder()
                    .comment(comment).user(user).voteType(VoteType.DOWNVOTE).build();

            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(commentRepository.findActiveComment(200L)).thenReturn(Optional.of(comment));
            when(commentVoteRepository.findByCommentIdAndUserId(200L, 1L)).thenReturn(Optional.of(vote));
            when(commentRepository.save(any())).thenReturn(comment);

            commentService.removeCommentVote(200L, "user@example.com");

            assertThat(comment.getDownvoteCount()).isEqualTo(2);
            verify(commentVoteRepository).delete(vote);
        }

        @Test
        @DisplayName("throws NOT_FOUND when no vote exists to remove")
        void removeCommentVote_noVoteExists_throwsNotFound() {
            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(commentRepository.findActiveComment(200L)).thenReturn(Optional.of(comment));
            when(commentVoteRepository.findByCommentIdAndUserId(200L, 1L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> commentService.removeCommentVote(200L, "user@example.com"))
                    .isInstanceOf(ApiException.class)
                    .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.NOT_FOUND));

            verify(commentVoteRepository, never()).delete(any());
        }

        @Test
        @DisplayName("throws NOT_FOUND when comment does not exist")
        void removeCommentVote_commentNotFound_throwsNotFound() {
            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(commentRepository.findActiveComment(999L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> commentService.removeCommentVote(999L, "user@example.com"))
                    .isInstanceOf(ApiException.class)
                    .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.NOT_FOUND));
        }
    }

    // =========================================================
    // getMyComments
    // =========================================================
    @Nested
    @DisplayName("getMyComments()")
    class GetMyComments {

        @Test
        @DisplayName("returns paginated comments mapped to MyCommentResponse")
        void getMyComments_success() {
            Pageable pageable = PageRequest.of(0, 10);
            Page<Comment> page = new PageImpl<>(List.of(comment));

            when(commentRepository.findByUserEmailOrderByCreatedAtDesc(eq("user@example.com"), any(Pageable.class)))
                    .thenReturn(page);

            Page<MyCommentResponse> result = commentService.getMyComments("user@example.com", pageable);

            assertThat(result.getTotalElements()).isEqualTo(1);
            MyCommentResponse res = result.getContent().get(0);
            assertThat(res.getId()).isEqualTo(200L);
            assertThat(res.getContent()).isEqualTo("Test comment content");
            assertThat(res.getPostId()).isEqualTo(50L);
            assertThat(res.getPostTitle()).isEqualTo("Test Post");
            assertThat(res.getFortName()).isEqualTo("test-fort");
        }

        @Test
        @DisplayName("shows [removed] content for soft-deleted comments")
        void getMyComments_removedComment_showsRedactedContent() {
            comment.setIsRemoved(true);
            comment.setContent("Original content");
            Page<Comment> page = new PageImpl<>(List.of(comment));

            when(commentRepository.findByUserEmailOrderByCreatedAtDesc(eq("user@example.com"), any(Pageable.class)))
                    .thenReturn(page);

            Page<MyCommentResponse> result = commentService.getMyComments("user@example.com", PageRequest.of(0, 10));

            assertThat(result.getContent().get(0).getContent()).isEqualTo("[removed]");
            assertThat(result.getContent().get(0).isRemoved()).isTrue();
        }

        @Test
        @DisplayName("uses DESC createdAt sort regardless of input pageable sort")
        void getMyComments_alwaysSortsByCreatedAtDesc() {
            Pageable pageable = PageRequest.of(0, 5); // no sort specified
            when(commentRepository.findByUserEmailOrderByCreatedAtDesc(eq("user@example.com"), any(Pageable.class)))
                    .thenReturn(Page.empty());

            commentService.getMyComments("user@example.com", pageable);

            verify(commentRepository).findByUserEmailOrderByCreatedAtDesc(
                    eq("user@example.com"),
                    argThat(p -> p.getSort().getOrderFor("createdAt") != null
                            && p.getSort().getOrderFor("createdAt").isDescending())
            );
        }

        @Test
        @DisplayName("returns empty page when user has no comments")
        void getMyComments_noComments_returnsEmpty() {
            when(commentRepository.findByUserEmailOrderByCreatedAtDesc(eq("user@example.com"), any(Pageable.class)))
                    .thenReturn(Page.empty());

            Page<MyCommentResponse> result = commentService.getMyComments("user@example.com", PageRequest.of(0, 10));

            assertThat(result.getTotalElements()).isZero();
        }
    }
}