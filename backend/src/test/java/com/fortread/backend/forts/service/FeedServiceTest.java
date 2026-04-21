package com.fortread.backend.forts.service;

import com.fortread.backend.domain.fort.entity.Fort;
import com.fortread.backend.domain.fort.entity.Post;
import com.fortread.backend.domain.fort.repository.FortMemberRepository;
import com.fortread.backend.domain.fort.repository.FortRepository;
import com.fortread.backend.domain.fort.repository.PostRepository;
import com.fortread.backend.domain.user.entity.User;
import com.fortread.backend.domain.user.repository.UserRepository;
import com.fortread.backend.forts.dto.FeedPostResponse;
import com.fortread.backend.forts.service.impl.FeedServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class FeedServiceTest {

    @Mock private PostRepository       postRepo;
    @Mock private FortRepository       fortRepo;
    @Mock private FortMemberRepository fortMemberRepo;
    @Mock private UserRepository       userRepo;

    @InjectMocks
    private FeedServiceImpl feedService;

    private static final String USER_EMAIL = "user@example.com";
    private static final Long   USER_ID    = 42L;
    private static final Long   FORT_ID    = 1L;
    private static final Long   POST_ID    = 100L;

    private User  user;
    private Fort  fort;
    private Post  post;

    @BeforeEach
    void setUp() {
        user = User.builder()
                .id(USER_ID)
                .email(USER_EMAIL)
                .userName("testuser")
                .build();

        fort = Fort.builder()
                .id(FORT_ID)
                .name("testfort")
                .displayName("Test Fort")
                .description("A test fort")
                .iconUrl("https://example.com/icon.png")
                .memberCount(100)
                .postCount(50)
                .build();

        post = Post.builder()
                .id(POST_ID)
                .title("Test Post")
                .content("Short content")
                .fort(fort)
                .author(user)
                .isAnonymous(false)
                .upvoteCount(10)
                .downvoteCount(2)
                .commentCount(5)
                .isPinned(false)
                .isLocked(false)
                .createdAt(LocalDateTime.now())
                .build();
    }

    // =========================================================================
    // Helpers
    // =========================================================================

    private Page<Post> singlePostPage(Pageable pageable) {
        return new PageImpl<>(List.of(post), pageable, 1);
    }

    private Page<Post> emptyPostPage(Pageable pageable) {
        return new PageImpl<>(List.of(), pageable, 0);
    }

    // =========================================================================
    // getFeed — sort routing
    // =========================================================================

    @Nested
    @DisplayName("getFeed – sort routing")
    class GetFeedSortRouting {

        @Test
        @DisplayName("'new' routes to findFeedPostsNew with descending createdAt sort")
        void sortNew() {
            ArgumentCaptor<Pageable> cap = ArgumentCaptor.forClass(Pageable.class);
            when(postRepo.findFeedPostsNew(cap.capture())).thenReturn(emptyPostPage(PageRequest.of(0, 10)));
            when(userRepo.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));

            feedService.getFeed("new", 0, 10, USER_EMAIL);

            verify(postRepo).findFeedPostsNew(any());
            verify(postRepo, never()).findFeedPostsTop(any());
            verify(postRepo, never()).findFeedPostsHot(any());
            verify(postRepo, never()).findFeedPostsTrending(any(), any());

            Pageable pageable = cap.getValue();
            assertThat(pageable.getSort().getOrderFor("createdAt")).isNotNull();
            assertThat(pageable.getSort().getOrderFor("createdAt").getDirection())
                    .isEqualTo(Sort.Direction.DESC);
        }

        @Test
        @DisplayName("'top' routes to findFeedPostsTop with descending upvoteCount sort")
        void sortTop() {
            ArgumentCaptor<Pageable> cap = ArgumentCaptor.forClass(Pageable.class);
            when(postRepo.findFeedPostsTop(cap.capture())).thenReturn(emptyPostPage(PageRequest.of(0, 10)));
            when(userRepo.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));

            feedService.getFeed("top", 0, 10, USER_EMAIL);

            verify(postRepo).findFeedPostsTop(any());
            Pageable pageable = cap.getValue();
            assertThat(pageable.getSort().getOrderFor("upvoteCount")).isNotNull();
            assertThat(pageable.getSort().getOrderFor("upvoteCount").getDirection())
                    .isEqualTo(Sort.Direction.DESC);
        }

        @Test
        @DisplayName("'trending' routes to findFeedPostsTrending with a cutoff timestamp")
        void sortTrending() {
            ArgumentCaptor<LocalDateTime> timeCap = ArgumentCaptor.forClass(LocalDateTime.class);
            when(postRepo.findFeedPostsTrending(timeCap.capture(), any()))
                    .thenReturn(emptyPostPage(PageRequest.of(0, 10)));
            when(userRepo.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));

            LocalDateTime before = LocalDateTime.now().minusHours(24).minusSeconds(1);
            feedService.getFeed("trending", 0, 10, USER_EMAIL);
            LocalDateTime after  = LocalDateTime.now().minusHours(24).plusSeconds(1);

            verify(postRepo).findFeedPostsTrending(any(), any());
            assertThat(timeCap.getValue()).isBetween(before, after);
        }

        @ParameterizedTest(name = "''{0}'' routes to findFeedPostsHot (default)")
        @ValueSource(strings = {"hot", "HOT", "unknown", ""})
        @DisplayName("unknown / 'hot' sort falls back to findFeedPostsHot")
        void sortHotAndFallback(String sort) {
            when(postRepo.findFeedPostsHot(any())).thenReturn(emptyPostPage(PageRequest.of(0, 10)));
            when(userRepo.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));

            feedService.getFeed(sort, 0, 10, USER_EMAIL);

            verify(postRepo).findFeedPostsHot(any());
            verify(postRepo, never()).findFeedPostsNew(any());
            verify(postRepo, never()).findFeedPostsTop(any());
            verify(postRepo, never()).findFeedPostsTrending(any(), any());
        }
    }

    // =========================================================================
    // getFeed — pagination
    // =========================================================================

    @Nested
    @DisplayName("getFeed – pagination")
    class GetFeedPagination {

        @Test
        @DisplayName("returns correct page metadata from repository")
        void pageMetadataPreserved() {
            Pageable pageable = PageRequest.of(2, 5, Sort.by("createdAt").descending());
            Page<Post> repoPage = new PageImpl<>(List.of(post), pageable, 30);
            when(postRepo.findFeedPostsNew(any())).thenReturn(repoPage);
            when(userRepo.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));

            Page<FeedPostResponse> result = feedService.getFeed("new", 2, 5, USER_EMAIL);

            assertThat(result.getTotalElements()).isEqualTo(30);
            assertThat(result.getNumber()).isEqualTo(2);
            assertThat(result.getSize()).isEqualTo(5);
            assertThat(result.getContent()).hasSize(1);
        }

        @Test
        @DisplayName("empty page is returned when repository returns no posts")
        void emptyPage() {
            when(postRepo.findFeedPostsHot(any())).thenReturn(emptyPostPage(PageRequest.of(0, 10)));
            when(userRepo.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));

            Page<FeedPostResponse> result = feedService.getFeed("hot", 0, 10, USER_EMAIL);

            assertThat(result.getContent()).isEmpty();
            assertThat(result.getTotalElements()).isZero();
        }
    }

    // =========================================================================
    // getFeed — post mapping
    // =========================================================================

    @Nested
    @DisplayName("getFeed – post mapping")
    class GetFeedPostMapping {

        @BeforeEach
        void stubRepoNew() {
            when(postRepo.findFeedPostsNew(any()))
                    .thenAnswer(inv -> singlePostPage(inv.getArgument(0)));
            when(userRepo.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));
        }

        @Test
        @DisplayName("maps post fields correctly")
        void mapsPostFields() {
            Page<FeedPostResponse> result = feedService.getFeed("new", 0, 10, USER_EMAIL);

            FeedPostResponse dto = result.getContent().get(0);
            assertThat(dto.getId()).isEqualTo(POST_ID);
            assertThat(dto.getTitle()).isEqualTo("Test Post");
            assertThat(dto.getContent()).isEqualTo("Short content");
            assertThat(dto.getUpvoteCount()).isEqualTo(10);
            assertThat(dto.getDownvoteCount()).isEqualTo(2);
            assertThat(dto.getCommentCount()).isEqualTo(5);
            assertThat(dto.isPinned()).isFalse();
            assertThat(dto.isLocked()).isFalse();
            assertThat(dto.getUserVote()).isNull();
        }

        @Test
        @DisplayName("maps fort fields correctly")
        void mapsFortFields() {
            Page<FeedPostResponse> result = feedService.getFeed("new", 0, 10, USER_EMAIL);

            FeedPostResponse dto = result.getContent().get(0);
            assertThat(dto.getFortId()).isEqualTo(FORT_ID);
            assertThat(dto.getFortName()).isEqualTo("testfort");
            assertThat(dto.getFortDisplayName()).isEqualTo("Test Fort");
            assertThat(dto.getFortIconUrl()).isEqualTo("https://example.com/icon.png");
        }

        @Test
        @DisplayName("shows author name when post is not anonymous")
        void nonAnonymousShowsAuthorName() {
            post.setIsAnonymous(false);

            FeedPostResponse dto = feedService.getFeed("new", 0, 10, USER_EMAIL)
                    .getContent().get(0);

            assertThat(dto.getAuthorName()).isEqualTo("testuser");
            assertThat(dto.isAnonymous()).isFalse();
        }

        @Test
        @DisplayName("hides author name when post is anonymous")
        void anonymousHidesAuthorName() {
            post.setIsAnonymous(true);

            FeedPostResponse dto = feedService.getFeed("new", 0, 10, USER_EMAIL)
                    .getContent().get(0);

            assertThat(dto.getAuthorName()).isNull();
            assertThat(dto.isAnonymous()).isTrue();
        }

        @Test
        @DisplayName("hides author name when author is null regardless of anonymous flag")
        void nullAuthorHidesName() {
            post.setAuthor(null);
            post.setIsAnonymous(false);

            FeedPostResponse dto = feedService.getFeed("new", 0, 10, USER_EMAIL)
                    .getContent().get(0);

            assertThat(dto.getAuthorName()).isNull();
        }

        @Test
        @DisplayName("content longer than 300 chars is truncated with ellipsis")
        void longContentTruncated() {
            post.setContent("A".repeat(400));

            FeedPostResponse dto = feedService.getFeed("new", 0, 10, USER_EMAIL)
                    .getContent().get(0);

            assertThat(dto.getContent()).hasSize(301); // 300 + "…"
            assertThat(dto.getContent()).endsWith("…");
        }

        @Test
        @DisplayName("content exactly 300 chars is not truncated")
        void contentExactly300NotTruncated() {
            String exact = "B".repeat(300);
            post.setContent(exact);

            FeedPostResponse dto = feedService.getFeed("new", 0, 10, USER_EMAIL)
                    .getContent().get(0);

            assertThat(dto.getContent()).isEqualTo(exact);
            assertThat(dto.getContent()).doesNotEndWith("…");
        }

        @Test
        @DisplayName("null content is preserved as null without NPE")
        void nullContentHandled() {
            post.setContent(null);

            assertThatCode(() -> feedService.getFeed("new", 0, 10, USER_EMAIL))
                    .doesNotThrowAnyException();

            FeedPostResponse dto = feedService.getFeed("new", 0, 10, USER_EMAIL)
                    .getContent().get(0);
            assertThat(dto.getContent()).isNull();
        }

        @Test
        @DisplayName("null postType defaults to 'TEXT'")
        void nullPostTypeDefaultsToText() {
            post.setPostType(null);

            FeedPostResponse dto = feedService.getFeed("new", 0, 10, USER_EMAIL)
                    .getContent().get(0);

            assertThat(dto.getPostType()).isEqualTo("TEXT");
        }
    }

    // =========================================================================
    // getFeed — user resolution
    // =========================================================================

    @Nested
    @DisplayName("getFeed – user resolution")
    class GetFeedUserResolution {

        @Test
        @DisplayName("does not query userRepo when userEmail is null")
        void nullEmailSkipsUserLookup() {
            when(postRepo.findFeedPostsHot(any())).thenReturn(emptyPostPage(PageRequest.of(0, 10)));

            feedService.getFeed("hot", 0, 10, null);

            verify(userRepo, never()).findByEmail(any());
        }

        @Test
        @DisplayName("queries userRepo when userEmail is provided")
        void emailTriggersUserLookup() {
            when(postRepo.findFeedPostsNew(any())).thenReturn(emptyPostPage(PageRequest.of(0, 10)));
            when(userRepo.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));

            feedService.getFeed("new", 0, 10, USER_EMAIL);

            verify(userRepo).findByEmail(USER_EMAIL);
        }

        @Test
        @DisplayName("works gracefully when user email is not found in DB")
        void unknownEmailDoesNotThrow() {
            when(postRepo.findFeedPostsNew(any())).thenReturn(emptyPostPage(PageRequest.of(0, 10)));
            when(userRepo.findByEmail(USER_EMAIL)).thenReturn(Optional.empty());

            assertThatCode(() -> feedService.getFeed("new", 0, 10, USER_EMAIL))
                    .doesNotThrowAnyException();
        }
    }

    // =========================================================================
    // getSuggestedForts
    // =========================================================================

    @Nested
    @DisplayName("getSuggestedForts")
    class GetSuggestedForts {

        private Fort buildFort(Long id, String name) {
            return Fort.builder()
                    .id(id)
                    .name(name)
                    .displayName("Display " + name)
                    .description("Desc " + name)
                    .iconUrl("https://example.com/" + name + ".png")
                    .memberCount(10)
                    .postCount(5)
                    .build();
        }

        @Test
        @DisplayName("returns popular forts the user has not joined, up to limit")
        void returnsUnjoined() {
            Fort joined  = buildFort(1L, "joined");
            Fort free1   = buildFort(2L, "free1");
            Fort free2   = buildFort(3L, "free2");
            Fort free3   = buildFort(4L, "free3");

            when(userRepo.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));
            when(fortRepo.findPopularForts(any(Pageable.class)))
                    .thenReturn(new PageImpl<>(List.of(joined, free1, free2, free3)));
            when(fortMemberRepo.existsByFortIdAndUserId(1L, USER_ID)).thenReturn(true);
            when(fortMemberRepo.existsByFortIdAndUserId(2L, USER_ID)).thenReturn(false);
            when(fortMemberRepo.existsByFortIdAndUserId(3L, USER_ID)).thenReturn(false);


            List<Map<String, Object>> result = feedService.getSuggestedForts(USER_EMAIL, 2);

            assertThat(result).hasSize(2);
            assertThat(result.get(0).get("name")).isEqualTo("free1");
            assertThat(result.get(1).get("name")).isEqualTo("free2");
        }

        @Test
        @DisplayName("maps all fort fields correctly")
        void mapsFortFields() {
            when(userRepo.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));
            when(fortRepo.findPopularForts(any(Pageable.class)))
                    .thenReturn(new PageImpl<>(List.of(fort)));
            when(fortMemberRepo.existsByFortIdAndUserId(FORT_ID, USER_ID)).thenReturn(false);

            List<Map<String, Object>> result = feedService.getSuggestedForts(USER_EMAIL, 5);

            assertThat(result).hasSize(1);
            Map<String, Object> m = result.get(0);
            assertThat(m.get("id")).isEqualTo(FORT_ID);
            assertThat(m.get("name")).isEqualTo("testfort");
            assertThat(m.get("displayName")).isEqualTo("Test Fort");
            assertThat(m.get("description")).isEqualTo("A test fort");
            assertThat(m.get("iconUrl")).isEqualTo("https://example.com/icon.png");
            assertThat(m.get("memberCount")).isEqualTo(100);
            assertThat(m.get("postCount")).isEqualTo(50);
        }

        @Test
        @DisplayName("does not call fortMemberRepo and returns all forts when userEmail is null")
        void nullEmailSkipsMembershipCheck() {
            when(fortRepo.findPopularForts(any()))
                    .thenReturn(new PageImpl<>(List.of(fort)));

            List<Map<String, Object>> result = feedService.getSuggestedForts(null, 5);

            assertThat(result).hasSize(1);
            verifyNoInteractions(userRepo, fortMemberRepo);
        }

        @Test
        @DisplayName("respects the limit parameter")
        void respectsLimit() {
            List<Fort> forts = List.of(
                    buildFort(1L, "f1"), buildFort(2L, "f2"),
                    buildFort(3L, "f3"), buildFort(4L, "f4")
            );
            when(fortRepo.findPopularForts(any())).thenReturn(new PageImpl<>(forts));

            List<Map<String, Object>> result = feedService.getSuggestedForts(null, 2);

            assertThat(result).hasSize(2);
        }

        @Test
        @DisplayName("returns empty list when all popular forts are already joined")
        void allJoined() {
            Fort f1 = buildFort(10L, "f1");
            Fort f2 = buildFort(11L, "f2");

            when(userRepo.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));
            when(fortRepo.findPopularForts(any())).thenReturn(new PageImpl<>(List.of(f1, f2)));
            when(fortMemberRepo.existsByFortIdAndUserId(10L, USER_ID)).thenReturn(true);
            when(fortMemberRepo.existsByFortIdAndUserId(11L, USER_ID)).thenReturn(true);

            List<Map<String, Object>> result = feedService.getSuggestedForts(USER_EMAIL, 5);

            assertThat(result).isEmpty();
        }

        @Test
        @DisplayName("returns empty list when no popular forts exist")
        void noPopularForts() {
            when(fortRepo.findPopularForts(any())).thenReturn(new PageImpl<>(List.of()));

            List<Map<String, Object>> result = feedService.getSuggestedForts(null, 5);

            assertThat(result).isEmpty();
        }

        @Test
        @DisplayName("queries findPopularForts with page size 20")
        void queriesWithPageSize20() {
            ArgumentCaptor<PageRequest> cap = ArgumentCaptor.forClass(PageRequest.class);
            when(fortRepo.findPopularForts(cap.capture())).thenReturn(new PageImpl<>(List.of()));

            feedService.getSuggestedForts(null, 5);

            assertThat(cap.getValue().getPageSize()).isEqualTo(20);
            assertThat(cap.getValue().getPageNumber()).isZero();
        }
    }
}
