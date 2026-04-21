package com.fortread.backend.domain.fort.entity;

import com.fortread.backend.domain.common.BaseEntity;
import com.fortread.backend.domain.user.entity.User;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

@Entity
@Table(name = "user_strikes",
        indexes = {
                @Index(name = "idx_strike_user_id", columnList = "user_id"),
                @Index(name = "idx_strike_fort_id", columnList = "fort_id")
        })
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
@Getter
@Setter
@EqualsAndHashCode(onlyExplicitlyIncluded = true, callSuper = false)
public class UserStrike extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "issued_by", nullable = false)
    private User issuedBy;

    // null = platform-wide strike (admin only), set = fort-scoped strike
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fort_id")
    private Fort fort;

    @Column(name = "reason", nullable = false)
    private String reason;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    // Link to the report that triggered this strike (optional)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "related_report_id")
    private Report relatedReport;

    @Column(name = "is_active")
    @Builder.Default
    private Boolean isActive = true;
}
