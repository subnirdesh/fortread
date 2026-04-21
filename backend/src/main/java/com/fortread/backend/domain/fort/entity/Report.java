package com.fortread.backend.domain.fort.entity;


import com.fortread.backend.domain.common.BaseEntity;
import com.fortread.backend.domain.fort.enums.ReportReason;
import com.fortread.backend.domain.fort.enums.ReportStatus;
import com.fortread.backend.domain.fort.enums.ReportType;
import com.fortread.backend.domain.user.entity.User;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

@Entity
@Table(name = "reports",
        indexes = {
                @Index(name = "idx_report_status", columnList = "status"),
                @Index(name = "idx_report_fort_id", columnList = "fort_id"),
                @Index(name = "idx_report_reporter_id", columnList = "reporter_id"),
                @Index(name = "idx_report_target", columnList = "report_type, target_id")
        },
        uniqueConstraints = @UniqueConstraint(
                name = "uk_report_reporter_target",
                columnNames = {"reporter_id", "report_type", "target_id"}
        ))
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
@Getter
@Setter
@EqualsAndHashCode(onlyExplicitlyIncluded = true, callSuper = false)
public class Report extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reporter_id", nullable = false)
    private User reporter;

    // The fort this report belongs to (for scoped mod queue)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fort_id")
    private Fort fort;

    @Enumerated(EnumType.STRING)
    @Column(name = "report_type", nullable = false)
    private ReportType reportType; // POST, COMMENT, USER

    @Column(name = "target_id", nullable = false)
    private Long targetId; // ID of the post/comment/user being reported

    @Enumerated(EnumType.STRING)
    @Column(name = "reason", nullable = false)
    private ReportReason reason;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description; // Optional extra context from reporter

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    @Builder.Default
    private ReportStatus status = ReportStatus.OPEN;

    // Priority score — incremented when multiple users report same content
    @Column(name = "priority_score")
    @Builder.Default
    private Integer priorityScore = 1;

    // Who resolved/dismissed this report
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "resolved_by")
    private User resolvedBy;

    @Column(name = "resolution_note", columnDefinition = "TEXT")
    private String resolutionNote;
}
