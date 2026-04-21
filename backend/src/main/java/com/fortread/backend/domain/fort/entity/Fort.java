package com.fortread.backend.domain.fort.entity;

import com.fortread.backend.domain.common.BaseEntity;
import com.fortread.backend.domain.fort.enums.FortStatus;
import com.fortread.backend.domain.fort.enums.FortType;
import com.fortread.backend.domain.user.entity.User;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "forts")
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
@Getter
@Setter
@EqualsAndHashCode(onlyExplicitlyIncluded = true, callSuper = false)
public class Fort extends BaseEntity {

    @Column(unique = true, nullable = false, length = 100)
    private String name; // URL slug

    @Column(name = "display_name", nullable = false, length = 100)
    private String displayName;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(name = "fort_type", nullable = false)
    private FortType fortType;

    @Column(name = "google_books_id")
    private String googleBooksId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "creator_id", nullable = false)
    private User creator;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private FortStatus status = FortStatus.PENDING;

    @Column(name = "member_count")
    @Builder.Default
    private Integer memberCount = 1;

    @Column(name = "post_count")
    @Builder.Default
    private Integer postCount = 0;

    @Column(name = "is_private")
    @Builder.Default
    private Boolean isPrivate = false;

    @Column(name = "icon_url")
    private String iconUrl;

    @Column(name = "banner_url")
    private String bannerUrl;

    @Column(name = "is_archived")
    @Builder.Default
    private Boolean isArchived = false;

    @Column(name = "archived_reason", columnDefinition = "TEXT")
    private String archivedReason;

    @Column(name = "cover_image_url")
    private String coverImageUrl;

    @Column(name = "rules_summary", columnDefinition = "TEXT")
    private String rulesSummary; // Short rules blurb shown on fort header

    @OneToMany(mappedBy = "fort", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("ruleNumber ASC")
    @Builder.Default
    private List<FortRule> rules = new ArrayList<>();
}
