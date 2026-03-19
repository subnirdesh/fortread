package com.fortread.backend.forts.dto;

import lombok.*;
import java.time.LocalDateTime;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class UserStrikeResponse {
    private Long id;
    private Long userId;
    private String userName;
    private String issuedByName;
    private String fortName;
    private String reason;
    private String description;
    private Boolean isActive;
    private LocalDateTime createdAt;
}