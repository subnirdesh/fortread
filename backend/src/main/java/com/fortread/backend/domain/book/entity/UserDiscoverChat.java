package com.fortread.backend.domain.book.entity;

import com.fortread.backend.domain.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * Records one AI discovery query made by a user.
 * Linked to cached_discover_results via promptKey for result retrieval.
 *
 * No query content privacy concern — user explicitly typed this query
 * and expects to see it in their own history. Only visible to the owner.
 */
@Entity
@Table(name = "user_discover_chats", indexes = {
        @Index(name = "idx_udc_user_id",    columnList = "user_id"),
        @Index(name = "idx_udc_created_at", columnList = "created_at"),
})
@Getter @Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserDiscoverChat {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** The user who made this query */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    /** "FORTREAD_ML" or "GEMINI" — which model was used */
    @Column(name = "model", nullable = false, length = 20)
    private String model;

    /** The original query as typed by the user */
    @Column(name = "query", nullable = false, length = 500)
    private String query;

    /**
     * Cache key used to look up result from cached_discover_results.
     * Format: "ml::{normalisedQuery}" for ML, "{normalisedPrompt}" for Gemini.
     */
    @Column(name = "prompt_key", nullable = false, length = 255)
    private String promptKey;

    /** How many books were returned — stored for display without re-fetching */
    @Column(name = "books_count")
    private Integer booksCount;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
}
