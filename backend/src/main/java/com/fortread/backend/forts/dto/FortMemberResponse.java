package com.fortread.backend.forts.dto;

import com.fortread.backend.domain.fort.enums.MemberRole;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FortMemberResponse {
    private Long id;
    private Long userId;
    private String userName;
    private MemberRole role;
    private Integer postsCount;
    private Integer commentsCount;
    private LocalDateTime joinedAt;
}
