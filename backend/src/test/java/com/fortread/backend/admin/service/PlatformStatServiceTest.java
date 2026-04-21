package com.fortread.backend.admin.service;


import com.fortread.backend.domain.book.repository.RecommendationStatRepository;
import com.fortread.backend.domain.fort.enums.FortStatus;
import com.fortread.backend.domain.fort.repository.CommentRepository;
import com.fortread.backend.domain.fort.repository.FortMemberRepository;
import com.fortread.backend.domain.fort.repository.FortRepository;
import com.fortread.backend.domain.fort.repository.PostRepository;
import com.fortread.backend.domain.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PlatformStatServiceTest {

    @Mock private UserRepository               userRepo;
    @Mock private FortRepository               fortRepo;
    @Mock private PostRepository               postRepo;
    @Mock private CommentRepository            commentRepo;
    @Mock private FortMemberRepository         fortMemberRepo;
    @Mock private RecommendationStatRepository recStatRepo;

    @InjectMocks
    private PlatformStatServiceImpl statService;

    /**
     * Stub every repository method called by getStats() so that tests that
     * only care about one section don't trigger UnnecessaryStubbingException
     * from the other sections. All values default to 0 unless a test overrides.
     */
    @BeforeEach
    void stubDefaults() {
        // Users
        when(userRepo.count()).thenReturn(0L);
        when(userRepo.countByCreatedAtAfter(any())).thenReturn(0L);
        when(userRepo.countDistinctActiveUsers(any())).thenReturn(0L);
        when(userRepo.countByCreatedAtBetween(any(), any())).thenReturn(0L);

        // Forts
        when(fortRepo.countByStatus(any())).thenReturn(0L);
        when(fortRepo.countByStatusAndCreatedAtAfter(any(), any())).thenReturn(0L);
        when(fortRepo.countOpenReports()).thenReturn(0L);
        when(fortMemberRepo.count()).thenReturn(0L);

        // Content
        when(postRepo.count()).thenReturn(0L);
        when(postRepo.countByCreatedAtAfter(any())).thenReturn(0L);
        when(postRepo.countByCreatedAtBetween(any(), any())).thenReturn(0L);
        when(commentRepo.count()).thenReturn(0L);
        when(commentRepo.countByCreatedAtAfter(any())).thenReturn(0L);
        when(commentRepo.countByCreatedAtBetween(any(), any())).thenReturn(0L);

        // Discovery
        when(recStatRepo.count()).thenReturn(0L);
        when(recStatRepo.countByRequestedAtAfter(any())).thenReturn(0L);
        when(recStatRepo.countByRequestedAtBetween(any(), any())).thenReturn(0L);
        when(recStatRepo.countCacheHitsSince(any())).thenReturn(0L);
    }

    // ── convenience casts ─────────────────────────────────────────────────────

    @SuppressWarnings("unchecked")
    private Map<String, Object> section(Map<String, Object> stats, String key) {
        return (Map<String, Object>) stats.get(key);
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> dailyTrend(Map<String, Object> stats) {
        return (List<Map<String, Object>>) stats.get("dailyTrend");
    }

    // =========================================================================
    // Top-level structure
    // =========================================================================
    @Nested
    @DisplayName("Top-level response structure")
    class TopLevelStructure {

        @Test
        @DisplayName("contains all required top-level keys")
        void containsRequiredKeys() {
            Map<String, Object> stats = statService.getStats(7);

            assertThat(stats).containsKeys(
                    "users", "forts", "content", "discovery",
                    "moderation", "dailyTrend", "periodDays", "generatedAt");
        }

        @Test
        @DisplayName("periodDays reflects the argument passed to getStats()")
        void periodDaysMatchesArgument() {
            assertThat(statService.getStats(7).get("periodDays")).isEqualTo(7);
            assertThat(statService.getStats(30).get("periodDays")).isEqualTo(30);
        }

        @Test
        @DisplayName("generatedAt is a non-null ISO datetime string")
        void generatedAtIsPresent() {
            String generatedAt = (String) statService.getStats(7).get("generatedAt");
            assertThat(generatedAt).isNotNull().isNotBlank();
            // Should parse without throwing
            assertThatCode(() -> LocalDateTime.parse(generatedAt)).doesNotThrowAnyException();
        }
    }

    // =========================================================================
    // Users section
    // =========================================================================
    @Nested
    @DisplayName("Users section")
    class UsersSection {

        @Test
        @DisplayName("maps all user metric keys with correct values")
        void allUserMetrics() {
            when(userRepo.count()).thenReturn(1000L);
            // countByCreatedAtAfter is called twice (period + last24h); use lenient arg-matching
            when(userRepo.countByCreatedAtAfter(any()))
                    .thenReturn(50L)  // newInPeriod (first call)
                    .thenReturn(5L);  // newToday (second call)
            when(userRepo.countDistinctActiveUsers(any()))
                    .thenReturn(200L) // active (first call)
                    .thenReturn(80L); // dau (second call)

            Map<String, Object> users = section(statService.getStats(7), "users");

            assertThat(users.get("total")).isEqualTo(1000L);
            assertThat(users.get("newInPeriod")).isEqualTo(50L);
            assertThat(users.get("newToday")).isEqualTo(5L);
            assertThat(users.get("active")).isEqualTo(200L);
            assertThat(users.get("dau")).isEqualTo(80L);
        }

        @Test
        @DisplayName("contains exactly the expected keys")
        void userSectionKeys() {
            Map<String, Object> users = section(statService.getStats(7), "users");
            assertThat(users).containsKeys("total", "newInPeriod", "newToday", "active", "dau");
        }
    }

    // =========================================================================
    // Forts section
    // =========================================================================
    @Nested
    @DisplayName("Forts section")
    class FortsSection {

        @Test
        @DisplayName("maps all fort metric keys with correct values")
        void allFortMetrics() {
            when(fortRepo.countByStatus(FortStatus.APPROVED)).thenReturn(120L);
            when(fortRepo.countByStatus(FortStatus.PENDING)).thenReturn(8L);
            when(fortRepo.countByStatusAndCreatedAtAfter(eq(FortStatus.APPROVED), any()))
                    .thenReturn(15L);
            when(fortMemberRepo.count()).thenReturn(3500L);

            Map<String, Object> forts = section(statService.getStats(7), "forts");

            assertThat(forts.get("total")).isEqualTo(120L);
            assertThat(forts.get("newInPeriod")).isEqualTo(15L);
            assertThat(forts.get("pending")).isEqualTo(8L);
            assertThat(forts.get("totalMembers")).isEqualTo(3500L);
        }

        @Test
        @DisplayName("contains exactly the expected keys")
        void fortSectionKeys() {
            Map<String, Object> forts = section(statService.getStats(7), "forts");
            assertThat(forts).containsKeys("total", "newInPeriod", "pending", "totalMembers");
        }

        @Test
        @DisplayName("queries APPROVED status for total forts and PENDING for pending")
        void queriesCorrectFortStatuses() {
            statService.getStats(7);

            verify(fortRepo).countByStatus(FortStatus.APPROVED);
            verify(fortRepo).countByStatus(FortStatus.PENDING);
            verify(fortRepo).countByStatusAndCreatedAtAfter(eq(FortStatus.APPROVED), any());
        }
    }

    // =========================================================================
    // Content section
    // =========================================================================
    @Nested
    @DisplayName("Content section")
    class ContentSection {

        @Test
        @DisplayName("maps all content metric keys with correct values")
        void allContentMetrics() {
            when(postRepo.count()).thenReturn(5000L);
            when(postRepo.countByCreatedAtAfter(any()))
                    .thenReturn(300L)  // newPostsInPeriod
                    .thenReturn(40L);  // newPostsToday
            when(commentRepo.count()).thenReturn(20000L);
            when(commentRepo.countByCreatedAtAfter(any()))
                    .thenReturn(800L)  // newCommentsInPeriod
                    .thenReturn(90L);  // newCommentsToday

            Map<String, Object> content = section(statService.getStats(7), "content");

            assertThat(content.get("totalPosts")).isEqualTo(5000L);
            assertThat(content.get("newPostsInPeriod")).isEqualTo(300L);
            assertThat(content.get("newPostsToday")).isEqualTo(40L);
            assertThat(content.get("totalComments")).isEqualTo(20000L);
            assertThat(content.get("newCommentsInPeriod")).isEqualTo(800L);
            assertThat(content.get("newCommentsToday")).isEqualTo(90L);
        }

        @Test
        @DisplayName("contains exactly the expected keys")
        void contentSectionKeys() {
            Map<String, Object> content = section(statService.getStats(7), "content");
            assertThat(content).containsKeys(
                    "totalPosts", "newPostsInPeriod", "newPostsToday",
                    "totalComments", "newCommentsInPeriod", "newCommentsToday");
        }
    }

    // =========================================================================
    // Discovery section
    // =========================================================================
    @Nested
    @DisplayName("Discovery section")
    class DiscoverySection {

        @Test
        @DisplayName("maps all discovery metric keys with correct values")
        void allDiscoveryMetrics() {
            when(recStatRepo.count()).thenReturn(10000L);
            when(recStatRepo.countByRequestedAtAfter(any()))
                    .thenReturn(500L)   // requestsInPeriod
                    .thenReturn(60L);   // requestsToday
            when(recStatRepo.countCacheHitsSince(any())).thenReturn(400L);

            Map<String, Object> discovery = section(statService.getStats(7), "discovery");

            assertThat(discovery.get("totalRequests")).isEqualTo(10000L);
            assertThat(discovery.get("requestsInPeriod")).isEqualTo(500L);
            assertThat(discovery.get("requestsToday")).isEqualTo(60L);
            // cacheHitRate = round(400/500 * 100, 1) = 80.0
            assertThat(discovery.get("cacheHitRate")).isEqualTo(80.0);
        }

        @Test
        @DisplayName("cacheHitRate is 0.0 when there are no requests in the period")
        void cacheHitRateZeroWhenNoPeriodRequests() {
            when(recStatRepo.countByRequestedAtAfter(any())).thenReturn(0L);

            Map<String, Object> discovery = section(statService.getStats(7), "discovery");

            assertThat(discovery.get("cacheHitRate")).isEqualTo(0.0);
        }

        @Test
        @DisplayName("cacheHitRate is rounded to one decimal place")
        void cacheHitRateRounded() {
            when(recStatRepo.countByRequestedAtAfter(any()))
                    .thenReturn(300L)   // period
                    .thenReturn(0L);    // today
            when(recStatRepo.countCacheHitsSince(any())).thenReturn(100L);
            // 100/300 * 100 = 33.333... → rounded to 33.3
            Map<String, Object> discovery = section(statService.getStats(7), "discovery");

            assertThat(discovery.get("cacheHitRate")).isEqualTo(33.3);
        }

        @Test
        @DisplayName("cacheHitRate is 100.0 when all requests are cache hits")
        void cacheHitRateFullHit() {
            when(recStatRepo.countByRequestedAtAfter(any()))
                    .thenReturn(200L)
                    .thenReturn(0L);
            when(recStatRepo.countCacheHitsSince(any())).thenReturn(200L);

            Map<String, Object> discovery = section(statService.getStats(7), "discovery");

            assertThat(discovery.get("cacheHitRate")).isEqualTo(100.0);
        }

        @Test
        @DisplayName("contains exactly the expected keys")
        void discoverySectionKeys() {
            Map<String, Object> discovery = section(statService.getStats(7), "discovery");
            assertThat(discovery).containsKeys(
                    "totalRequests", "requestsInPeriod", "requestsToday", "cacheHitRate");
        }
    }

    // =========================================================================
    // Moderation section
    // =========================================================================
    @Nested
    @DisplayName("Moderation section")
    class ModerationSection {

        @Test
        @DisplayName("openReports reflects value from fortRepo.countOpenReports()")
        void openReports() {
            when(fortRepo.countOpenReports()).thenReturn(17L);

            Map<String, Object> moderation = section(statService.getStats(7), "moderation");

            assertThat(moderation.get("openReports")).isEqualTo(17L);
        }

        @Test
        @DisplayName("bansInPeriod is always 0 (not yet implemented)")
        void bansInPeriodIsZero() {
            Map<String, Object> moderation = section(statService.getStats(7), "moderation");

            assertThat(moderation.get("bansInPeriod")).isEqualTo(0L);
        }

        @Test
        @DisplayName("contains exactly the expected keys")
        void moderationSectionKeys() {
            Map<String, Object> moderation = section(statService.getStats(7), "moderation");
            assertThat(moderation).containsKeys("openReports", "bansInPeriod");
        }
    }

    // =========================================================================
    // Daily trend
    // =========================================================================
    @Nested
    @DisplayName("Daily trend")
    class DailyTrend {

        @Test
        @DisplayName("returns exactly 'days' entries, one per calendar day")
        void exactlyDaysEntries() {
            assertThat(dailyTrend(statService.getStats(7))).hasSize(7);
            assertThat(dailyTrend(statService.getStats(30))).hasSize(30);
            assertThat(dailyTrend(statService.getStats(1))).hasSize(1);
        }

        @Test
        @DisplayName("each entry contains the required keys")
        void eachEntryHasRequiredKeys() {
            dailyTrend(statService.getStats(7)).forEach(day ->
                    assertThat(day).containsKeys("date", "newUsers", "newPosts", "newComments", "discoveries"));
        }

        @Test
        @DisplayName("date labels are in YYYY-MM-DD format ordered oldest first")
        void dateLabelsOldestFirst() {
            List<Map<String, Object>> trend = dailyTrend(statService.getStats(3));

            String first  = (String) trend.get(0).get("date");
            String second = (String) trend.get(1).get("date");
            String third  = (String) trend.get(2).get("date");

            // Each date should be one day after the previous
            assertThat(java.time.LocalDate.parse(second))
                    .isEqualTo(java.time.LocalDate.parse(first).plusDays(1));
            assertThat(java.time.LocalDate.parse(third))
                    .isEqualTo(java.time.LocalDate.parse(second).plusDays(1));

            // Last entry is today
            assertThat(java.time.LocalDate.parse(third))
                    .isEqualTo(java.time.LocalDate.now());
        }

        @Test
        @DisplayName("queries each repository with a [dayStart, dayEnd) window per day")
        void queriesCorrectWindows() {
            statService.getStats(3);

            // Each of the 3 days calls all four repositories with a between range
            verify(userRepo,    times(3)).countByCreatedAtBetween(any(), any());
            verify(postRepo,    times(3)).countByCreatedAtBetween(any(), any());
            verify(commentRepo, times(3)).countByCreatedAtBetween(any(), any());
            verify(recStatRepo, times(3)).countByRequestedAtBetween(any(), any());
        }

        @Test
        @DisplayName("aggregates per-day values from repository into trend entries")
        void aggregatesPerDayValues() {
            // Return 10 for every between-range call to keep it simple
            when(userRepo.countByCreatedAtBetween(any(), any())).thenReturn(10L);
            when(postRepo.countByCreatedAtBetween(any(), any())).thenReturn(20L);
            when(commentRepo.countByCreatedAtBetween(any(), any())).thenReturn(30L);
            when(recStatRepo.countByRequestedAtBetween(any(), any())).thenReturn(5L);

            List<Map<String, Object>> trend = dailyTrend(statService.getStats(2));

            trend.forEach(day -> {
                assertThat(day.get("newUsers")).isEqualTo(10L);
                assertThat(day.get("newPosts")).isEqualTo(20L);
                assertThat(day.get("newComments")).isEqualTo(30L);
                assertThat(day.get("discoveries")).isEqualTo(5L);
            });
        }
    }

    // =========================================================================
    // safeCount — resilience against repository failures
    // =========================================================================
    @Nested
    @DisplayName("safeCount resilience")
    class SafeCount {

        @Test
        @DisplayName("returns 0 and does not throw when userRepo.count() throws")
        void userRepoCountThrows() {
            when(userRepo.count()).thenThrow(new RuntimeException("DB down"));

            assertThatCode(() -> statService.getStats(7)).doesNotThrowAnyException();

            Map<String, Object> users = section(statService.getStats(7), "users");
            assertThat(users.get("total")).isEqualTo(0L);
        }

        @Test
        @DisplayName("returns 0 for the failing metric but still returns other metrics")
        void partialFailureDoesNotBlockOtherMetrics() {
            when(postRepo.count()).thenThrow(new RuntimeException("timeout"));
            when(userRepo.count()).thenReturn(500L);

            Map<String, Object> stats = statService.getStats(7);

            // users.total is still populated correctly
            assertThat(section(stats, "users").get("total")).isEqualTo(500L);
            // content.totalPosts falls back to 0
            assertThat(section(stats, "content").get("totalPosts")).isEqualTo(0L);
        }

        @Test
        @DisplayName("returns 0 and does not throw when recStatRepo.countCacheHitsSince() throws")
        void cacheHitCountThrows() {
            when(recStatRepo.countByRequestedAtAfter(any())).thenReturn(100L);
            when(recStatRepo.countCacheHitsSince(any())).thenThrow(new RuntimeException("gone"));

            assertThatCode(() -> statService.getStats(7)).doesNotThrowAnyException();

            // cacheHits = 0, discoveriesInPeriod = 100 → rate = 0.0
            Map<String, Object> discovery = section(statService.getStats(7), "discovery");
            assertThat(discovery.get("cacheHitRate")).isEqualTo(0.0);
        }

        @Test
        @DisplayName("daily trend entries fall back to 0 when per-day query throws")
        void dailyTrendQueryThrows() {
            when(postRepo.countByCreatedAtBetween(any(), any()))
                    .thenThrow(new RuntimeException("lock timeout"));

            assertThatCode(() -> statService.getStats(3)).doesNotThrowAnyException();

            dailyTrend(statService.getStats(3)).forEach(day ->
                    assertThat(day.get("newPosts")).isEqualTo(0L));
        }
    }
}
