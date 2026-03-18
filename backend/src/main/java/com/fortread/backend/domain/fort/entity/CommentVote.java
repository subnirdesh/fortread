package com.fortread.backend.domain.fort.entity;

import com.fortread.backend.domain.fort.enums.VoteType;
import com.fortread.backend.domain.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "comment_votes",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_comment_vote_user",
                columnNames = {"comment_id", "user_id"}
        ),
        indexes = {
                @Index(name = "idx_comment_vote_comment_id", columnList = "comment_id"),
                @Index(name = "idx_comment_vote_user_id", columnList = "user_id")
        })
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Getter
@Setter
public class CommentVote {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "comment_id", nullable = false)
    private Comment comment;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(name = "vote_type", nullable = false)
    private VoteType voteType;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}