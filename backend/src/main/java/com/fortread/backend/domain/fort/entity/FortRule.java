package com.fortread.backend.domain.fort.entity;

import com.fortread.backend.domain.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "fort_rules",
        indexes = {
                @Index(name = "idx_fort_rule_fort_id", columnList = "fort_id")
        })
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Getter
@Setter
@EqualsAndHashCode(onlyExplicitlyIncluded = true, callSuper = false)
public class FortRule extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fort_id", nullable = false)
    private Fort fort;

    @Column(name = "rule_number", nullable = false)
    private Integer ruleNumber;

    @Column(name = "title", nullable = false, length = 100)
    private String title;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;
}
