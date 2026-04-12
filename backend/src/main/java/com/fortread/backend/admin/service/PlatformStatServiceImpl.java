package com.fortread.backend.admin.service;

import com.fortread.backend.domain.book.repository.RecommendationStatRepository;
import com.fortread.backend.domain.fort.enums.FortStatus;
import com.fortread.backend.domain.fort.repository.CommentRepository;
import com.fortread.backend.domain.fort.repository.FortMemberRepository;
import com.fortread.backend.domain.fort.repository.FortRepository;
import com.fortread.backend.domain.fort.repository.PostRepository;
import com.fortread.backend.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class PlatformStatServiceImpl implements PlatformStatService {

    private final UserRepository userRepo;
    private final FortRepository fortRepo;
    private final PostRepository postRepo;
    private final CommentRepository commentRepo;
    private final FortMemberRepository fortMemberRepo;
    private final RecommendationStatRepository recStatRepo;

    @Override
    public Map<String, Object> getStats(int days) {
        LocalDateTime since   = LocalDateTime.now().minusDays(days);
        LocalDateTime last24h = LocalDateTime.now().minusHours(24);

        Map<String, Object> stats = new LinkedHashMap<>();

        // ── Users ─────────────────────────────────────────────────────────────
        long totalUsers    = safeCount(userRepo::count);
        long newInPeriod   = safeCount(() -> userRepo.countByCreatedAtAfter(since));
        long newToday      = safeCount(() -> userRepo.countByCreatedAtAfter(last24h));
        long activeUsers   = safeCount(() -> userRepo.countDistinctActiveUsers(since));
        long dau           = safeCount(() -> userRepo.countDistinctActiveUsers(last24h));

        stats.put("users", map(
                "total",       totalUsers,
                "newInPeriod", newInPeriod,
                "newToday",    newToday,
                "active",      activeUsers,
                "dau",         dau
        ));

        // ── Forts ──────────────────────────────────────────────────────────────
        // countByStatus() already exists in FortRepository — uses FortStatus enum
        long totalForts   = safeCount(() -> fortRepo.countByStatus(FortStatus.APPROVED));
        long pendingForts = safeCount(() -> fortRepo.countByStatus(FortStatus.PENDING));
        long newForts     = safeCount(() -> fortRepo.countByStatusAndCreatedAtAfter(
                FortStatus.APPROVED, since));
        long totalMembers = safeCount(fortMemberRepo::count);

        stats.put("forts", map(
                "total",        totalForts,
                "newInPeriod",  newForts,
                "pending",      pendingForts,
                "totalMembers", totalMembers
        ));

        // ── Content ────────────────────────────────────────────────────────────
        long totalPosts       = safeCount(postRepo::count);
        long newPosts         = safeCount(() -> postRepo.countByCreatedAtAfter(since));
        long newPostsToday    = safeCount(() -> postRepo.countByCreatedAtAfter(last24h));
        long totalComments    = safeCount(commentRepo::count);
        long newComments      = safeCount(() -> commentRepo.countByCreatedAtAfter(since));
        long newCommentsToday = safeCount(() -> commentRepo.countByCreatedAtAfter(last24h));

        stats.put("content", map(
                "totalPosts",          totalPosts,
                "newPostsInPeriod",    newPosts,
                "newPostsToday",       newPostsToday,
                "totalComments",       totalComments,
                "newCommentsInPeriod", newComments,
                "newCommentsToday",    newCommentsToday
        ));

        // ── Discovery ──────────────────────────────────────────────────────────
        long totalDiscoveries    = safeCount(recStatRepo::count);
        long discoveriesInPeriod = safeCount(() -> recStatRepo.countByRequestedAtAfter(since));
        long discoveriesToday    = safeCount(() -> recStatRepo.countByRequestedAtAfter(last24h));
        long cacheHits           = safeCount(() -> recStatRepo.countCacheHitsSince(since));
        double cacheHitRate      = discoveriesInPeriod > 0
                ? Math.round((cacheHits * 100.0 / discoveriesInPeriod) * 10.0) / 10.0
                : 0.0;

        stats.put("discovery", map(
                "totalRequests",    totalDiscoveries,
                "requestsInPeriod", discoveriesInPeriod,
                "requestsToday",    discoveriesToday,
                "cacheHitRate",     cacheHitRate
        ));

        // ── Moderation ─────────────────────────────────────────────────────────
        // countOpenReports() is a new @Query method added to FortRepository
        // safeCount wraps it — returns 0 if Report entity not set up yet
        long openReports  = safeCount(fortRepo::countOpenReports);

        stats.put("moderation", map(
                "openReports",  openReports,
                "bansInPeriod", 0L   // extend later when UserBanRepository is available
        ));

        // ── Daily trend ────────────────────────────────────────────────────────
        stats.put("dailyTrend",  buildDailyTrend(days));
        stats.put("periodDays",  days);
        stats.put("generatedAt", LocalDateTime.now().toString());

        return stats;
    }

    // ── Daily trend ───────────────────────────────────────────────────────────

    private List<Map<String, Object>> buildDailyTrend(int days) {
        List<Map<String, Object>> trend = new ArrayList<>();

        for (int i = days - 1; i >= 0; i--) {
            LocalDateTime dayStart = LocalDate.now().minusDays(i).atStartOfDay();
            LocalDateTime dayEnd   = dayStart.plusDays(1);
            String        label    = LocalDate.now().minusDays(i).toString();

            long users    = safeCount(() -> userRepo.countByCreatedAtBetween(dayStart, dayEnd));
            long posts    = safeCount(() -> postRepo.countByCreatedAtBetween(dayStart, dayEnd));
            long comments = safeCount(() -> commentRepo.countByCreatedAtBetween(dayStart, dayEnd));
            long discover = safeCount(() -> recStatRepo.countByRequestedAtBetween(dayStart, dayEnd));

            Map<String, Object> day = new LinkedHashMap<>();
            day.put("date",        label);
            day.put("newUsers",    users);
            day.put("newPosts",    posts);
            day.put("newComments", comments);
            day.put("discoveries", discover);
            trend.add(day);
        }

        return trend;
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private Map<String, Object> map(Object... keysAndValues) {
        Map<String, Object> m = new LinkedHashMap<>();
        for (int i = 0; i < keysAndValues.length - 1; i += 2) {
            m.put((String) keysAndValues[i], keysAndValues[i + 1]);
        }
        return m;
    }

    /**
     * Wraps any count query — returns 0 if the method doesn't exist yet
     * or throws. This means the dashboard never crashes due to a missing
     * repository method — it just shows 0 for that metric.
     */
    private long safeCount(LongSupplier supplier) {
        try {
            return supplier.getAsLong();
        } catch (Exception e) {
            log.warn("Stats count failed ({}): {}", supplier, e.getMessage());
            return 0L;
        }
    }

    @FunctionalInterface
    private interface LongSupplier {
        long getAsLong();
    }
}
