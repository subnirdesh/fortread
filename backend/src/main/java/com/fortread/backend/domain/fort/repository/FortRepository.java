package com.fortread.backend.domain.fort.repository;

import com.fortread.backend.domain.fort.entity.Fort;
import com.fortread.backend.domain.fort.enums.FortStatus;
import com.fortread.backend.domain.fort.enums.FortType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Optional;

@Repository
public interface FortRepository extends JpaRepository<Fort,Long> {

    // Find by name (URL slug)
    Optional<Fort> findByName(String name);

    boolean existsByName(String name);

    // Get approved forts
    Page<Fort> findByStatusOrderByCreatedAtDesc(FortStatus status, Pageable pageable);

    // Get forts by type
    Page<Fort> findByStatusAndFortTypeOrderByMemberCountDesc(
            FortStatus status, FortType fortType, Pageable pageable);

    // Search forts
    @Query("SELECT f FROM Fort f WHERE f.status = 'APPROVED' " +
            "AND (LOWER(f.displayName) LIKE LOWER(CONCAT('%', :query, '%')) " +
            "OR LOWER(f.description) LIKE LOWER(CONCAT('%', :query, '%')))")
    Page<Fort> searchApprovedForts(@Param("query") String query, Pageable pageable);

    // Get user's created forts
    Page<Fort> findByCreatorIdOrderByCreatedAtDesc(Long creatorId, Pageable pageable);

    // Admin: Get pending forts
    Page<Fort> findByStatusOrderByCreatedAtAsc(FortStatus status, Pageable pageable);

    // Popular forts
    @Query("SELECT f FROM Fort f WHERE f.status = 'APPROVED' " +
            "ORDER BY f.memberCount DESC, f.postCount DESC")
    Page<Fort> findPopularForts(Pageable pageable);

    // Count by status
    long countByStatus(FortStatus status);

    // Count approved today
    @Query("SELECT COUNT(f) FROM Fort f WHERE f.status = 'APPROVED' " +
            "AND f.updatedAt >= :startOfDay")
    long countApprovedToday(@Param("startOfDay") LocalDateTime startOfDay);

    // Count rejected today
    @Query("SELECT COUNT(f) FROM Fort f WHERE f.status = 'REJECTED' " +
            "AND f.updatedAt >= :startOfDay")
    long countRejectedToday(@Param("startOfDay") LocalDateTime startOfDay);

    Page<Fort> findAllByOrderByCreatedAtDesc(Pageable pageable);

    // Count approved forts created after a date (for "new in period" metric)
    long countByStatusAndCreatedAtAfter(FortStatus status, LocalDateTime since);

    // Count open (pending) reports across all forts
    // Uses Report entity — adjust class name if yours differs
    @Query("SELECT COUNT(r) FROM Report r WHERE r.status = 'PENDING'")
    long countOpenReports();
}
