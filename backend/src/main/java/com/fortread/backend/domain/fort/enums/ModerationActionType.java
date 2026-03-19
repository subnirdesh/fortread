package com.fortread.backend.domain.fort.enums;

public enum ModerationActionType {
    REMOVE_POST,
    REMOVE_COMMENT,
    LOCK_POST,
    UNLOCK_POST,
    PIN_POST,
    UNPIN_POST,
    WARN_USER,
    STRIKE_USER,
    BAN_USER_FROM_FORT,
    UNBAN_USER_FROM_FORT,
    PLATFORM_BAN,
    PLATFORM_UNBAN,
    DISMISS_REPORT,
    RESOLVE_REPORT,
    APPOINT_MODERATOR,
    REMOVE_MODERATOR
}
