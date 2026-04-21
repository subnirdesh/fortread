package com.fortread.backend.domain.fort.repository;


import com.fortread.backend.domain.fort.entity.FortMember;
import com.fortread.backend.domain.fort.enums.FortStatus;
import com.fortread.backend.domain.fort.enums.MemberRole;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface FortMemberRepository extends JpaRepository<FortMember,Long> {

    // Check membership
    boolean existsByFortIdAndUserId(Long fortId, Long userId);

    // Get member record
    Optional<FortMember> findByFortIdAndUserId(Long fortId, Long userId);

    // Get all members of a fort
    Page<FortMember> findByFortIdOrderByCreatedAtDesc(Long fortId, Pageable pageable);

    // Get user's joined forts
    Page<FortMember> findByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);

    // Count members
    long countByFortId(Long fortId);

    // Get moderators
    List<FortMember> findByFortIdAndRole(Long fortId, MemberRole role);

    // Delete membership
    void deleteByFortIdAndUserId(Long fortId, Long userId);

    // Get user's favorite forts
    @Query("SELECT fm FROM FortMember fm WHERE fm.user.id = :userId " +
            "AND fm.isFavorite = true ORDER BY fm.lastActiveAt DESC")
    Page<FortMember> findUserFavoriteForts(@Param("userId") Long userId, Pageable pageable);

    @Query("SELECT COUNT(fm) FROM FortMember fm WHERE fm.user.email = :email AND fm.isBanned = false")
    int countByUserEmailAndIsBannedFalse(@Param("email") String email);


    @Query("SELECT COUNT(fm) FROM FortMember fm " +
            "JOIN fm.fort f " +
            "WHERE fm.user.id = :userId " +
            "AND f.status = com.fortread.backend.domain.fort.enums.FortStatus.APPROVED")
    long countApprovedJoinedForts(@Param("userId") Long userId);

}
