package com.fortread.backend.domain.book.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

/**
 * Persisted AI discover result cache entry.
 * prompt_key is the normalised user prompt used as lookup key.
 */
@Entity
@Table(name = "cached_discover_results")
@Getter @Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CachedDiscoverResult {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Normalised prompt — lowercase, stripped punctuation, used as cache key */
    @Column(name = "prompt_key", nullable = false, unique = true, length = 255)
    private String promptKey;

    /** Original raw prompt for debugging/display */
    @Column(name = "original_prompt", length = 500)
    private String originalPrompt;

    @Column(name = "shelf_title", length = 255)
    private String shelfTitle;

    @Column(name = "shelf_subtitle", length = 500)
    private String shelfSubtitle;

    @Column(name = "match_tag", length = 100)
    private String matchTag;

    /** Full JSON array of BookSearchItemResponse */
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