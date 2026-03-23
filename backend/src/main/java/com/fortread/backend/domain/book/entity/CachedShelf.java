package com.fortread.backend.domain.book.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

/**
 * Persisted shelf cache entry.
 * shelf_type is UNIQUE — one row per shelf type (TRENDING, QUICK_READS, etc.)
 */
@Entity
@Table(name = "cached_shelves")
@Getter @Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CachedShelf {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "shelf_type", nullable = false, unique = true, length = 50)
    private String shelfType;

    @Column(name = "title", nullable = false, length = 255)
    private String title;

    @Column(name = "subtitle", length = 500)
    private String subtitle;

    @Column(name = "match_tag", length = 100)
    private String matchTag;

    /** Full JSON array of BookSearchItemResponse objects */
    @Column(name = "books_json", nullable = false, columnDefinition = "TEXT")
    private String booksJson;

    @Column(name = "cached_at", nullable = false)
    private LocalDateTime cachedAt;

    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;

    public boolean isExpired() {
        return LocalDateTime.now().isAfter(expiresAt);
    }
}