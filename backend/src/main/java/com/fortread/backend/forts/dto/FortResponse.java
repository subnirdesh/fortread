package com.fortread.backend.forts.dto;

import com.fortread.backend.domain.fort.enums.FortStatus;
import com.fortread.backend.domain.fort.enums.FortType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FortResponse {
    private Long id;
    private String name;
    private String displayName;
    private String description;
    private FortType fortType;
    private String googleBooksId;

    // Creator info
    private Long creatorId;
    private String creatorName;

    // Status
    private FortStatus status;

    // Stats
    private Integer memberCount;
    private Integer postCount;

    // Media
    private String iconUrl;
    private String bannerUrl;

    // User-specific (if authenticated)
    private Boolean isMember;
    private Boolean isModerator;
    private Boolean isCreator;

    // Timestamps
    private LocalDateTime createdAt;
    private LocalDateTime approvedAt;
}

