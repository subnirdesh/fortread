package com.fortread.backend.domain.fort.repository;

import com.fortread.backend.domain.fort.entity.UserStrike;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface UserStrikeRepository extends JpaRepository<UserStrike, Long> {

    // Count active strikes for a user in a specific fort
    long countByUserIdAndFortIdAndIsActive(Long userId, Long fortId, Boolean isActive);

    // Count active platform-wide strikes for a user
    long countByUserIdAndFortIsNullAndIsActive(Long userId, Boolean isActive);

    // All strikes for a user in a fort
    Page<UserStrike> findByUserIdAndFortIdOrderByCreatedAtDesc(
            Long userId, Long fortId, Pageable pageable);

    // All strikes issued by a moderator
    Page<UserStrike> findByIssuedByIdAndFortIdOrderByCreatedAtDesc(
            Long issuedById, Long fortId, Pageable pageable);
}
