package com.fortread.backend.books.recommendation.service;

import com.fortread.backend.domain.book.entity.RecommendationStat;
import com.fortread.backend.domain.book.repository.RecommendationStatRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class RecommendationStatsService {

    private final RecommendationStatRepository statRepo;

    public static final String MODEL_ML     = "FORTREAD_ML";
    public static final String MODEL_GEMINI = "GEMINI";

    // ── Recording (called from service impls) ─────────────────────────────────

    /**
     * Records one recommendation request.
     * Called @Async so it never slows down the actual recommendation response.
     */
    @Async
    public void record(String model, long responseTimeMs, boolean cacheHit,
                       boolean error, int booksReturned) {
        try {
            RecommendationStat stat = RecommendationStat.builder()
                    .model(model)
                    .responseTimeMs(responseTimeMs)
                    .cacheHit(cacheHit)
                    .error(error)
                    .booksReturned(booksReturned)
                    .requestedAt(LocalDateTime.now())
                    .build();
            statRepo.save(stat);
        } catch (Exception e) {
            // Stats recording must never crash the main flow
            log.error("Failed to record recommendation stat: {}", e.getMessage());
        }
    }

    // ── Aggregated stats for admin dashboard ──────────────────────────────────

    public Map<String, Object> getAdminStats() {
        LocalDateTime last7Days  = LocalDateTime.now().minusDays(7);
        LocalDateTime last24h    = LocalDateTime.now().minusHours(24);
        LocalDateTime last30Days = LocalDateTime.now().minusDays(30);

        long totalAll     = statRepo.count();
        long totalToday   = statRepo.countByRequestedAtAfter(last24h);
        long totalMl      = statRepo.countByModel(MODEL_ML);
        long totalGemini  = statRepo.countByModel(MODEL_GEMINI);
        long totalErrors  = statRepo.countByErrorTrue();
        long totalCacheHits = statRepo.countByCacheHitTrue();

        // Cache hit rate over last 7 days
        long recentTotal    = statRepo.countTotalSince(last7Days);
        long recentCacheHits = statRepo.countCacheHitsSince(last7Days);
        double cacheHitRate = recentTotal > 0
                ? Math.round((recentCacheHits * 100.0 / recentTotal) * 10.0) / 10.0
                : 0.0;

        // Error rate
        double errorRate = totalAll > 0
                ? Math.round((totalErrors * 100.0 / totalAll) * 10.0) / 10.0
                : 0.0;

        // Average response times (cache hits excluded — they're instant)
        Double avgMlMs     = statRepo.avgResponseTimeMsByModel(MODEL_ML);
        Double avgGeminiMs = statRepo.avgResponseTimeMsByModel(MODEL_GEMINI);

        // Model split %
        double mlPct     = totalAll > 0 ? Math.round((totalMl * 100.0 / totalAll) * 10.0) / 10.0 : 0;
        double geminiPct = totalAll > 0 ? Math.round((totalGemini * 100.0 / totalAll) * 10.0) / 10.0 : 0;

        // Daily breakdown for chart (last 7 days)
        List<Map<String, Object>> dailyTrend = buildDailyTrend(
                statRepo.countByDayAndModelSince(last7Days)
        );

        Map<String, Object> stats = new LinkedHashMap<>();

        // Overview cards
        stats.put("totalRequests",      totalAll);
        stats.put("requestsToday",      totalToday);
        stats.put("totalMlRequests",    totalMl);
        stats.put("totalGeminiRequests",totalGemini);
        stats.put("totalErrors",        totalErrors);
        stats.put("errorRate",          errorRate);
        stats.put("totalCacheHits",     totalCacheHits);
        stats.put("cacheHitRate",       cacheHitRate);

        // Response times (ms → formatted as seconds for display)
        stats.put("avgResponseTimeMlMs",     avgMlMs     != null ? Math.round(avgMlMs)     : null);
        stats.put("avgResponseTimeGeminiMs", avgGeminiMs != null ? Math.round(avgGeminiMs) : null);

        // Model split
        stats.put("mlPercent",     mlPct);
        stats.put("geminiPercent", geminiPct);

        // Chart data
        stats.put("dailyTrend", dailyTrend);

        return stats;
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    /**
     * Converts raw Object[] rows from countByDayAndModelSince into a
     * list of { date, fortreadMl, gemini } maps for the frontend chart.
     */
    private List<Map<String, Object>> buildDailyTrend(List<Object[]> rows) {
        // Build a map: date → { fortreadMl: N, gemini: N }
        Map<String, Map<String, Long>> byDate = new LinkedHashMap<>();

        // Pre-fill last 7 days so days with 0 requests still appear
        for (int i = 6; i >= 0; i--) {
            String date = LocalDate.now().minusDays(i).toString();
            Map<String, Long> day = new LinkedHashMap<>();
            day.put("fortreadMl", 0L);
            day.put("gemini", 0L);
            byDate.put(date, day);
        }

        for (Object[] row : rows) {
            String date  = row[0].toString(); // DATE cast
            String model = (String) row[1];
            long   count = ((Number) row[2]).longValue();

            if (byDate.containsKey(date)) {
                if (MODEL_ML.equals(model))     byDate.get(date).put("fortreadMl", count);
                if (MODEL_GEMINI.equals(model)) byDate.get(date).put("gemini", count);
            }
        }

        List<Map<String, Object>> result = new ArrayList<>();
        byDate.forEach((date, counts) -> {
            Map<String, Object> point = new LinkedHashMap<>();
            point.put("date",       date);
            point.put("fortreadMl", counts.get("fortreadMl"));
            point.put("gemini",     counts.get("gemini"));
            result.add(point);
        });
        return result;
    }
}