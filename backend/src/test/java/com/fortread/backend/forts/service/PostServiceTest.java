package com.fortread.backend.forts.service;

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
import com.fortread.backend.forts.service.impl.PostServiceImpl;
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
@DisplayName("PostServiceImpl Tests")
class PostServiceTest {

    @Mock private PostRepository postRepository;
    @Mock private FortRepository fortRepository;
    @Mock private FortMemberRepository fortMemberRepository;
    @Mock private UserRepository userRepository;

    @InjectMocks
    private PostServiceImpl postService;

    // --- Fixtures ---
    private User user;
    private Fort fort;
    private Post post;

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
                .status(FortStatus.APPROVED)
                .build();

        post = Post.builder()
                .id(100L)
                .fort(fort)
                .author(user)
                .title("Test Title")
                .content("Test content")
                .postType(PostType.TEXT)
                .isAnonymous(false)
                .isLocked(false)
                .isRemoved(false)
                .upvoteCount(0)
                .downvoteCount(0)
                .commentCount(0)
                .viewCount(0)
                .build();
    }

    // =========================================================
    // createPost
    // =========================================================
    @Nested
    @DisplayName("createPost()")
    class CreatePost {

        private CreatePostRequest request;

        @BeforeEach
        void setUp() {
            request = CreatePostRequest.builder()
                    .title("New Post")
                    .content("Some content")
                    .isAnonymous(false)
                    .build();
        }

        @Test
        @DisplayName("creates post successfully for approved fort member")
        void createPost_success() {
            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(fortRepository.findByName("test-fort")).thenReturn(Optional.of(fort));
            when(fortMemberRepository.existsByFortIdAndUserId(10L, 1L)).thenReturn(true);
            when(postRepository.save(any(Post.class))).thenAnswer(inv -> {
                Post p = inv.getArgument(0);
                p.setId(200L);
                return p;
            });

            PostResponse response = postService.createPost("test-fort", request, "user@example.com");

            assertThat(response).isNotNull();
            assertThat(response.getTitle()).isEqualTo("New Post");
            assertThat(response.getFortName()).isEqualTo("test-fort");
            assertThat(response.getIsAnonymous()).isFalse();
            verify(postRepository).save(any(Post.class));
        }

        @Test
        @DisplayName("creates anonymous post with generated anonymous name")
        void createPost_anonymousPost_setsAnonymousName() {
            request.setIsAnonymous(true);

            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(fortRepository.findByName("test-fort")).thenReturn(Optional.of(fort));
            when(fortMemberRepository.existsByFortIdAndUserId(10L, 1L)).thenReturn(true);
            when(postRepository.save(any(Post.class))).thenAnswer(inv -> inv.getArgument(0));

            PostResponse response = postService.createPost("test-fort", request, "user@example.com");

            assertThat(response.getIsAnonymous()).isTrue();
            assertThat(response.getAnonymousName()).startsWith("Anonymous Reader #");
            // Author should still be visible to themselves
            assertThat(response.getAuthorId()).isEqualTo(1L);
        }

        @Test
        @DisplayName("throws FORBIDDEN when fort is not approved")
        void createPost_unapprovedFort_throwsForbidden() {
            fort.setStatus(FortStatus.PENDING);

            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(fortRepository.findByName("test-fort")).thenReturn(Optional.of(fort));

            assertThatThrownBy(() -> postService.createPost("test-fort", request, "user@example.com"))
                    .isInstanceOf(ApiException.class)
                    .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.FORBIDDEN));

            verify(postRepository, never()).save(any());
        }

        @Test
        @DisplayName("throws FORBIDDEN when user is not a fort member")
        void createPost_nonMember_throwsForbidden() {
            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(fortRepository.findByName("test-fort")).thenReturn(Optional.of(fort));
            when(fortMemberRepository.existsByFortIdAndUserId(10L, 1L)).thenReturn(false);

            assertThatThrownBy(() -> postService.createPost("test-fort", request, "user@example.com"))
                    .isInstanceOf(ApiException.class)
                    .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.FORBIDDEN));

            verify(postRepository, never()).save(any());
        }

        @Test
        @DisplayName("throws NOT_FOUND when user does not exist")
        void createPost_userNotFound_throwsNotFound() {
            when(userRepository.findByEmail("ghost@example.com")).thenReturn(Optional.empty());

            assertThatThrownBy(() -> postService.createPost("test-fort", request, "ghost@example.com"))
                    .isInstanceOf(ApiException.class)
                    .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.NOT_FOUND));
        }

        @Test
        @DisplayName("throws NOT_FOUND when fort does not exist")
        void createPost_fortNotFound_throwsNotFound() {
            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(fortRepository.findByName("unknown-fort")).thenReturn(Optional.empty());

            assertThatThrownBy(() -> postService.createPost("unknown-fort", request, "user@example.com"))
                    .isInstanceOf(ApiException.class)
                    .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.NOT_FOUND));
        }
    }

    // =========================================================
    // getPost
    // =========================================================
    @Nested
    @DisplayName("getPost()")
    class GetPost {

        @Test
        @DisplayName("returns post and increments view count")
        void getPost_success_incrementsViewCount() {
            post.setViewCount(5);
            when(postRepository.findActivePost(100L)).thenReturn(Optional.of(post));
            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(postRepository.save(any(Post.class))).thenAnswer(inv -> inv.getArgument(0));

            PostResponse response = postService.getPost(100L, "user@example.com");

            assertThat(response.getViewCount()).isEqualTo(6);
            assertThat(response.getTitle()).isEqualTo("Test Title");
        }

        @Test
        @DisplayName("returns post for unauthenticated user (null email)")
        void getPost_nullEmail_success() {
            when(postRepository.findActivePost(100L)).thenReturn(Optional.of(post));
            when(postRepository.save(any(Post.class))).thenAnswer(inv -> inv.getArgument(0));

            PostResponse response = postService.getPost(100L, null);

            assertThat(response).isNotNull();
            // userId is null so isAuthor is never set — stays null (not false)
            assertThat(response.getIsAuthor()).isNull();
        }

        @Test
        @DisplayName("marks isAuthor=true when viewer is the author")
        void getPost_authorViewing_isAuthorTrue() {
            when(postRepository.findActivePost(100L)).thenReturn(Optional.of(post));
            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(postRepository.save(any(Post.class))).thenAnswer(inv -> inv.getArgument(0));

            PostResponse response = postService.getPost(100L, "user@example.com");

            assertThat(response.getIsAuthor()).isTrue();
        }

        @Test
        @DisplayName("hides real author info for anonymous post viewed by others")
        void getPost_anonymousPost_hidesAuthorForOthers() {
            post.setIsAnonymous(true);
            post.setAnonymousName("Anonymous Reader #42");

            User otherUser = User.builder().id(99L).email("other@example.com").userName("other").build();

            when(postRepository.findActivePost(100L)).thenReturn(Optional.of(post));
            when(userRepository.findByEmail("other@example.com")).thenReturn(Optional.of(otherUser));
            when(postRepository.save(any(Post.class))).thenAnswer(inv -> inv.getArgument(0));

            PostResponse response = postService.getPost(100L, "other@example.com");

            assertThat(response.getIsAnonymous()).isTrue();
            assertThat(response.getAnonymousName()).isEqualTo("Anonymous Reader #42");
            assertThat(response.getAuthorId()).isNull();
            assertThat(response.getAuthorName()).isNull();
        }

        @Test
        @DisplayName("throws NOT_FOUND when post does not exist")
        void getPost_notFound_throwsNotFound() {
            when(postRepository.findActivePost(999L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> postService.getPost(999L, "user@example.com"))
                    .isInstanceOf(ApiException.class)
                    .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.NOT_FOUND));
        }
    }

    // =========================================================
    // getFortPosts
    // =========================================================
    @Nested
    @DisplayName("getFortPosts()")
    class GetFortPosts {

        @Test
        @DisplayName("returns pinned-first posts by default sort")
        void getFortPosts_defaultSort_usesPinnedQuery() {
            Pageable pageable = PageRequest.of(0, 10);
            Page<Post> page = new PageImpl<>(List.of(post));

            when(fortRepository.findByName("test-fort")).thenReturn(Optional.of(fort));
            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(postRepository.findFortPostsWithPinned(10L, pageable)).thenReturn(page);

            Page<PostResponse> result = postService.getFortPosts("test-fort", "new", pageable, "user@example.com");

            assertThat(result.getTotalElements()).isEqualTo(1);
            verify(postRepository).findFortPostsWithPinned(10L, pageable);
            verify(postRepository, never()).findHotPosts(any(), any());
        }

        @Test
        @DisplayName("uses hot query when sortBy=hot")
        void getFortPosts_hotSort_usesHotQuery() {
            Pageable pageable = PageRequest.of(0, 10);
            Page<Post> page = new PageImpl<>(List.of(post));

            when(fortRepository.findByName("test-fort")).thenReturn(Optional.of(fort));
            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(postRepository.findHotPosts(10L, pageable)).thenReturn(page);

            Page<PostResponse> result = postService.getFortPosts("test-fort", "hot", pageable, "user@example.com");

            assertThat(result.getTotalElements()).isEqualTo(1);
            verify(postRepository).findHotPosts(10L, pageable);
            verify(postRepository, never()).findFortPostsWithPinned(any(), any());
        }

        @Test
        @DisplayName("works without authentication (null email)")
        void getFortPosts_noAuth_success() {
            Pageable pageable = PageRequest.of(0, 5);
            when(fortRepository.findByName("test-fort")).thenReturn(Optional.of(fort));
            when(postRepository.findFortPostsWithPinned(10L, pageable)).thenReturn(new PageImpl<>(List.of(post)));

            Page<PostResponse> result = postService.getFortPosts("test-fort", "new", pageable, null);

            assertThat(result).isNotNull();
            verify(userRepository, never()).findByEmail(any());
        }
    }

    // =========================================================
    // updatePost
    // =========================================================
    @Nested
    @DisplayName("updatePost()")
    class UpdatePost {

        @Test
        @DisplayName("updates title and content successfully")
        void updatePost_success() {
            UpdatePostRequest request = UpdatePostRequest.builder()
                    .title("Updated Title")
                    .content("Updated content")
                    .build();

            when(postRepository.findActivePost(100L)).thenReturn(Optional.of(post));
            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(postRepository.save(any(Post.class))).thenAnswer(inv -> inv.getArgument(0));

            PostResponse response = postService.updatePost(100L, request, "user@example.com");

            assertThat(response.getTitle()).isEqualTo("Updated Title");
            assertThat(response.getContent()).isEqualTo("Updated content");
            assertThat(response.getIsEdited()).isTrue();
        }

        @Test
        @DisplayName("only updates non-null fields")
        void updatePost_partialUpdate_onlyChangesProvidedFields() {
            UpdatePostRequest request = UpdatePostRequest.builder()
                    .title("Only Title Changed")
                    .build(); // content is null

            when(postRepository.findActivePost(100L)).thenReturn(Optional.of(post));
            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(postRepository.save(any(Post.class))).thenAnswer(inv -> inv.getArgument(0));

            PostResponse response = postService.updatePost(100L, request, "user@example.com");

            assertThat(response.getTitle()).isEqualTo("Only Title Changed");
            assertThat(response.getContent()).isEqualTo("Test content");
        }

        @Test
        @DisplayName("throws FORBIDDEN when user is not the author")
        void updatePost_notAuthor_throwsForbidden() {
            User otherUser = User.builder().id(99L).email("other@example.com").build();
            UpdatePostRequest request = UpdatePostRequest.builder().title("Hack").build();

            when(postRepository.findActivePost(100L)).thenReturn(Optional.of(post));
            when(userRepository.findByEmail("other@example.com")).thenReturn(Optional.of(otherUser));

            assertThatThrownBy(() -> postService.updatePost(100L, request, "other@example.com"))
                    .isInstanceOf(ApiException.class)
                    .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.FORBIDDEN));
        }

        @Test
        @DisplayName("throws FORBIDDEN when post is locked")
        void updatePost_lockedPost_throwsForbidden() {
            post.setIsLocked(true);
            UpdatePostRequest request = UpdatePostRequest.builder().title("New").build();

            when(postRepository.findActivePost(100L)).thenReturn(Optional.of(post));
            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));

            assertThatThrownBy(() -> postService.updatePost(100L, request, "user@example.com"))
                    .isInstanceOf(ApiException.class)
                    .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.FORBIDDEN));

            verify(postRepository, never()).save(any());
        }

        @Test
        @DisplayName("throws NOT_FOUND when post does not exist")
        void updatePost_postNotFound_throwsNotFound() {
            when(postRepository.findActivePost(999L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> postService.updatePost(999L, new UpdatePostRequest(), "user@example.com"))
                    .isInstanceOf(ApiException.class)
                    .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.NOT_FOUND));
        }
    }

    // =========================================================
    // deletePost
    // =========================================================
    @Nested
    @DisplayName("deletePost()")
    class DeletePost {

        private FortMember memberRole(MemberRole role) {
            return FortMember.builder()
                    .fort(fort)
                    .user(user)
                    .role(role)
                    .build();
        }

        @Test
        @DisplayName("author can soft-delete their own post")
        void deletePost_byAuthor_success() {
            FortMember member = memberRole(MemberRole.MEMBER);

            when(postRepository.findActivePost(100L)).thenReturn(Optional.of(post));
            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(fortMemberRepository.findByFortIdAndUserId(10L, 1L)).thenReturn(Optional.of(member));
            when(postRepository.save(any(Post.class))).thenAnswer(inv -> inv.getArgument(0));

            postService.deletePost(100L, "user@example.com");

            assertThat(post.getIsRemoved()).isTrue();
            assertThat(post.getRemovedReason()).isEqualTo("Deleted by author");
            assertThat(post.getRemovedAt()).isNotNull();
            assertThat(post.getRemovedBy()).isEqualTo(user);
            verify(postRepository).save(post);
        }

        @Test
        @DisplayName("moderator can remove another user's post")
        void deletePost_byModerator_success() {
            User moderator = User.builder().id(50L).email("mod@example.com").build();
            FortMember modMember = FortMember.builder().fort(fort).user(moderator).role(MemberRole.MODERATOR).build();

            when(postRepository.findActivePost(100L)).thenReturn(Optional.of(post));
            when(userRepository.findByEmail("mod@example.com")).thenReturn(Optional.of(moderator));
            when(fortMemberRepository.findByFortIdAndUserId(10L, 50L)).thenReturn(Optional.of(modMember));
            when(postRepository.save(any(Post.class))).thenAnswer(inv -> inv.getArgument(0));

            postService.deletePost(100L, "mod@example.com");

            assertThat(post.getIsRemoved()).isTrue();
            assertThat(post.getRemovedReason()).isEqualTo("Removed by moderator");
        }

        @Test
        @DisplayName("creator can remove another user's post")
        void deletePost_byCreator_success() {
            User creator = User.builder().id(51L).email("creator@example.com").build();
            FortMember creatorMember = FortMember.builder().fort(fort).user(creator).role(MemberRole.CREATOR).build();

            when(postRepository.findActivePost(100L)).thenReturn(Optional.of(post));
            when(userRepository.findByEmail("creator@example.com")).thenReturn(Optional.of(creator));
            when(fortMemberRepository.findByFortIdAndUserId(10L, 51L)).thenReturn(Optional.of(creatorMember));
            when(postRepository.save(any(Post.class))).thenAnswer(inv -> inv.getArgument(0));

            postService.deletePost(100L, "creator@example.com");

            assertThat(post.getIsRemoved()).isTrue();
        }

        @Test
        @DisplayName("throws FORBIDDEN when non-author regular member tries to delete")
        void deletePost_regularMemberNotAuthor_throwsForbidden() {
            User other = User.builder().id(99L).email("other@example.com").build();
            FortMember member = FortMember.builder().fort(fort).user(other).role(MemberRole.MEMBER).build();

            when(postRepository.findActivePost(100L)).thenReturn(Optional.of(post));
            when(userRepository.findByEmail("other@example.com")).thenReturn(Optional.of(other));
            when(fortMemberRepository.findByFortIdAndUserId(10L, 99L)).thenReturn(Optional.of(member));

            assertThatThrownBy(() -> postService.deletePost(100L, "other@example.com"))
                    .isInstanceOf(ApiException.class)
                    .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.FORBIDDEN));

            verify(postRepository, never()).save(any());
        }

        @Test
        @DisplayName("throws FORBIDDEN when user is not a fort member at all")
        void deletePost_notMember_throwsForbidden() {
            User other = User.builder().id(99L).email("other@example.com").build();

            when(postRepository.findActivePost(100L)).thenReturn(Optional.of(post));
            when(userRepository.findByEmail("other@example.com")).thenReturn(Optional.of(other));
            when(fortMemberRepository.findByFortIdAndUserId(10L, 99L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> postService.deletePost(100L, "other@example.com"))
                    .isInstanceOf(ApiException.class)
                    .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.FORBIDDEN));
        }

        @Test
        @DisplayName("throws NOT_FOUND when post does not exist")
        void deletePost_postNotFound_throwsNotFound() {
            when(postRepository.findActivePost(999L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> postService.deletePost(999L, "user@example.com"))
                    .isInstanceOf(ApiException.class)
                    .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.NOT_FOUND));
        }
    }

    // =========================================================
    // getUserPosts
    // =========================================================
    @Nested
    @DisplayName("getUserPosts()")
    class GetUserPosts {

        @Test
        @DisplayName("returns paginated posts for the user")
        void getUserPosts_success() {
            Pageable pageable = PageRequest.of(0, 10);
            Page<Post> page = new PageImpl<>(List.of(post));

            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(postRepository.findByAuthorIdAndIsRemovedOrderByCreatedAtDesc(1L, false, pageable))
                    .thenReturn(page);

            Page<PostResponse> result = postService.getUserPosts("user@example.com", pageable);

            assertThat(result.getTotalElements()).isEqualTo(1);
            assertThat(result.getContent().get(0).getAuthorId()).isEqualTo(1L);
        }

        @Test
        @DisplayName("returns empty page when user has no posts")
        void getUserPosts_noPosts_returnsEmpty() {
            Pageable pageable = PageRequest.of(0, 10);
            when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
            when(postRepository.findByAuthorIdAndIsRemovedOrderByCreatedAtDesc(1L, false, pageable))
                    .thenReturn(Page.empty());

            Page<PostResponse> result = postService.getUserPosts("user@example.com", pageable);

            assertThat(result.getTotalElements()).isZero();
        }

        @Test
        @DisplayName("throws NOT_FOUND when user does not exist")
        void getUserPosts_userNotFound_throwsNotFound() {
            when(userRepository.findByEmail("ghost@example.com")).thenReturn(Optional.empty());

            assertThatThrownBy(() -> postService.getUserPosts("ghost@example.com", PageRequest.of(0, 10)))
                    .isInstanceOf(ApiException.class)
                    .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.NOT_FOUND));
        }
    }
}