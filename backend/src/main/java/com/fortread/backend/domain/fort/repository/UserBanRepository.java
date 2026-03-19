package com.fortread.backend.domain.fort.repository;

import com.fortread.backend.domain.fort.entity.UserBan;
import com.fortread.backend.domain.fort.enums.BanType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserBanRepository extends JpaRepository<UserBan, Long> {

    // Check if user is actively banned from a fort
    @Query("SELECT CASE WHEN COUNT(b) > 0 THEN true ELSE false END FROM UserBan b " +
            "WHERE b.user.id = :userId AND b.fort.id = :fortId AND b.isActive = true " +
            "AND (b.expiresAt IS NULL OR b.expiresAt > CURRENT_TIMESTAMP)")
    boolean isUserBannedFromFort(@Param("userId") Long userId, @Param("fortId") Long fortId);

    // Check if user is platform-banned
    @Query("SELECT CASE WHEN COUNT(b) > 0 THEN true ELSE false END FROM UserBan b " +
            "WHERE b.user.id = :userId AND b.banType = 'PLATFORM' AND b.isActive = true " +
            "AND (b.expiresAt IS NULL OR b.expiresAt > CURRENT_TIMESTAMP)")
    boolean isUserPlatformBanned(@Param("userId") Long userId);

    // Get active fort ban for a user
    Optional<UserBan> findByUserIdAndFortIdAndIsActive(Long userId, Long fortId, Boolean isActive);

    // List all bans in a fort (for mod dashboard)
    Page<UserBan> findByFortIdAndIsActiveTrueOrderByCreatedAtDesc(Long fortId, Pageable pageable);

    // List all platform bans (admin)
    Page<UserBan> findByBanTypeAndIsActiveTrueOrderByCreatedAtDesc(BanType banType, Pageable pageable);
}
