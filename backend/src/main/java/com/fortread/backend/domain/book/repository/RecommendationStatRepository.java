package com.fortread.backend.domain.book.repository;


import com.fortread.backend.domain.book.entity.RecommendationStat;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface RecommendationStatRepository extends JpaRepository<RecommendationStat, Long> {

    // ── Counts ────────────────────────────────────────────────────────────────

    long countByModel(String model);

    long countByRequestedAtAfter(LocalDateTime since);

    long countByModelAndRequestedAtAfter(String model, LocalDateTime since);

    long countByErrorTrue();

    long countByCacheHitTrue();

    // ── Averages ──────────────────────────────────────────────────────────────

    @Query("SELECT AVG(r.responseTimeMs) FROM RecommendationStat r WHERE r.model = :model AND r.cacheHit = false AND r.error = false")
    Double avgResponseTimeMsByModel(@Param("model") String model);

    @Query("SELECT AVG(r.responseTimeMs) FROM RecommendationStat r WHERE r.cacheHit = false AND r.error = false")
    Double avgResponseTimeMs();

    // ── Time-series (last 7 days, grouped by day) ─────────────────────────────

    @Query("""
        SELECT CAST(r.requestedAt AS DATE) as day, COUNT(r) as total
        FROM RecommendationStat r
        WHERE r.requestedAt >= :since
        GROUP BY CAST(r.requestedAt AS DATE)
        ORDER BY CAST(r.requestedAt AS DATE)
        """)
    List<Object[]> countByDaySince(@Param("since") LocalDateTime since);

    @Query("""
        SELECT CAST(r.requestedAt AS DATE) as day, r.model, COUNT(r) as total
        FROM RecommendationStat r
        WHERE r.requestedAt >= :since
        GROUP BY CAST(r.requestedAt AS DATE), r.model
        ORDER BY CAST(r.requestedAt AS DATE)
        """)
    List<Object[]> countByDayAndModelSince(@Param("since") LocalDateTime since);

    // ── Cache performance ─────────────────────────────────────────────────────

    @Query("SELECT COUNT(r) FROM RecommendationStat r WHERE r.cacheHit = true AND r.requestedAt >= :since")
    long countCacheHitsSince(@Param("since") LocalDateTime since);

    @Query("SELECT COUNT(r) FROM RecommendationStat r WHERE r.requestedAt >= :since")
    long countTotalSince(@Param("since") LocalDateTime since);

    long countByRequestedAtBetween(LocalDateTime start, LocalDateTime end);
}