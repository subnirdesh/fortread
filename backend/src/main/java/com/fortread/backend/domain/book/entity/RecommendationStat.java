package com.fortread.backend.domain.book.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

/**
 * Records one recommendation request for admin analytics.
 * No user identity, no raw query text — aggregated stats only.
 */
@Entity
@Table(name = "recommendation_stats", indexes = {
        @Index(name = "idx_rec_stats_model",      columnList = "model"),
        @Index(name = "idx_rec_stats_requested_at", columnList = "requested_at"),
})
@Getter @Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RecommendationStat {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Which model served this request: "FORTREAD_ML" or "GEMINI" */
    @Column(name = "model", nullable = false, length = 20)
    private String model;

    /** Response time in milliseconds (Flask+Gemini or Gemini+GoogleBooks) */
    @Column(name = "response_time_ms")
    private Long responseTimeMs;

    /** True = served from DB cache, False = full pipeline ran */
    @Column(name = "cache_hit", nullable = false)
    private boolean cacheHit;

    /** True = request resulted in an error */
    @Column(name = "is_error", nullable = false)
    private boolean error;

    /** How many books were returned (0 on error) */
    @Column(name = "books_returned")
    private Integer booksReturned;

    @Column(name = "requested_at", nullable = false)
    private LocalDateTime requestedAt;
}