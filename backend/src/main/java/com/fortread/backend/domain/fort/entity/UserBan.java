package com.fortread.backend.domain.fort.entity;

import com.fortread.backend.domain.common.BaseEntity;
import com.fortread.backend.domain.fort.enums.BanType;
import com.fortread.backend.domain.user.entity.User;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

import java.time.LocalDateTime;

@Entity
@Table(name = "user_bans",
        indexes = {
                @Index(name = "idx_ban_user_id", columnList = "user_id"),
                @Index(name = "idx_ban_fort_id", columnList = "fort_id"),
                @Index(name = "idx_ban_active", columnList = "is_active")
        })
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
@Getter
@Setter
@EqualsAndHashCode(onlyExplicitlyIncluded = true, callSuper = false)
public class UserBan extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "banned_by", nullable = false)
    private User bannedBy;

    @Enumerated(EnumType.STRING)
    @Column(name = "ban_type", nullable = false)
    private BanType banType;

    // null = platform-wide ban
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fort_id")
    private Fort fort;

    @Column(name = "reason", nullable = false)
    private String reason;

    // null = permanent ban
    @Column(name = "expires_at")
    private LocalDateTime expiresAt;

    @Column(name = "is_active")
    @Builder.Default
    private Boolean isActive = true;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "related_report_id")
    private Report relatedReport;

    public boolean isExpired() {
        return expiresAt != null && LocalDateTime.now().isAfter(expiresAt);
    }
}
