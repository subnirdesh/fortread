package com.fortread.backend.forts.dto;

import com.fortread.backend.domain.fort.enums.BanType;
import lombok.*;
import java.time.LocalDateTime;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class UserBanResponse {
    private Long id;
    private Long userId;
    private String userName;
    private String bannedByName;
    private BanType banType;
    private String fortName;
    private String reason;
    private LocalDateTime expiresAt;
    private Boolean isActive;
    private LocalDateTime createdAt;
}
