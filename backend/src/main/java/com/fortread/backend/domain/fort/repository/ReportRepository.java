package com.fortread.backend.domain.fort.repository;

import com.fortread.backend.domain.fort.entity.Report;
import com.fortread.backend.domain.fort.enums.ReportStatus;
import com.fortread.backend.domain.fort.enums.ReportType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ReportRepository extends JpaRepository<Report, Long> {

    // Check if user already reported this item (enforce one-report-per-user)
    boolean existsByReporterIdAndReportTypeAndTargetId(
            Long reporterId, ReportType reportType, Long targetId);

    // Get existing report for same target (to increment priority score)
    @Query("SELECT r FROM Report r WHERE r.reportType = :type AND r.targetId = :targetId " +
            "AND r.status = 'OPEN' ORDER BY r.createdAt ASC")
    Optional<Report> findOpenReportForTarget(
            @Param("type") ReportType type, @Param("targetId") Long targetId);

    // Fort-scoped report queue (for moderators)
    Page<Report> findByFortIdAndStatusOrderByPriorityScoreDescCreatedAtAsc(
            Long fortId, ReportStatus status, Pageable pageable);

    // Platform-wide report queue (for admins)
    Page<Report> findByStatusOrderByPriorityScoreDescCreatedAtAsc(
            ReportStatus status, Pageable pageable);

    // All reports for a fort regardless of status
    Page<Report> findByFortIdOrderByCreatedAtDesc(Long fortId, Pageable pageable);

    // Count open reports for a fort (for badge on mod dashboard)
    long countByFortIdAndStatus(Long fortId, ReportStatus status);

    // Count platform-wide open reports (admin badge)
    long countByStatus(ReportStatus status);
}
