package com.fortread.backend.domain.book.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

/**
 * Persisted book detail cache entry.
 * google_books_id IS the primary key — no surrogate needed.
 */
@Entity
@Table(name = "cached_books")
@Getter @Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CachedBook {

    @Id
    @Column(name = "google_books_id", length = 100)
    private String googleBooksId;

    @Column(name = "title", length = 500)
    private String title;

    @Column(name = "author", length = 255)
    private String author;

    /** Full JSON of BookDetailResponse */
    @Column(name = "book_json", nullable = false, columnDefinition = "TEXT")
    private String bookJson;

    @Column(name = "cached_at", nullable = false)
    private LocalDateTime cachedAt;

    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;

    public boolean isExpired() {
        return LocalDateTime.now().isAfter(expiresAt);
    }
}
