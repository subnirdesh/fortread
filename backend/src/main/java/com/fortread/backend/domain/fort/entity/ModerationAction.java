package com.fortread.backend.domain.fort.entity;

import com.fortread.backend.domain.common.BaseEntity;
import com.fortread.backend.domain.fort.enums.ModerationActionType;
import com.fortread.backend.domain.fort.enums.ReportType;
import com.fortread.backend.domain.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "moderation_actions",
        indexes = {
                @Index(name = "idx_mod_action_fort_id", columnList = "fort_id"),
                @Index(name = "idx_mod_action_performed_by", columnList = "performed_by"),
                @Index(name = "idx_mod_action_target", columnList = "target_type, target_id")
        })
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Getter
@Setter
@EqualsAndHashCode(onlyExplicitlyIncluded = true, callSuper = false)
public class ModerationAction extends BaseEntity {

    @Enumerated(EnumType.STRING)
    @Column(name = "action_type", nullable = false)
    private ModerationActionType actionType;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "performed_by", nullable = false)
    private User performedBy;

    // null = platform-wide action
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fort_id")
    private Fort fort;

    @Enumerated(EnumType.STRING)
    @Column(name = "target_type")
    private ReportType targetType; // POST, COMMENT, USER

    @Column(name = "target_id")
    private Long targetId;

    @Column(name = "reason", nullable = false)
    private String reason;

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    // The report that triggered this action (optional)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "related_report_id")
    private Report relatedReport;
}
