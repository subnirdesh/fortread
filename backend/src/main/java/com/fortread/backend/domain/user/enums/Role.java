package com.fortread.backend.domain.user.enums;


import lombok.Getter;

@Getter
public enum Role {
    USER,             // Regular users - read, recommend, discuss
    MODERATOR,       // Community moderators - can manage discussions
    ADMIN  ;         // Full access - manage everything

    /**
     * Gets role with ROLE_ prefix for Spring Security
     */
    public String getAuthority() {
        return "ROLE_" + this.name();
    }
}
