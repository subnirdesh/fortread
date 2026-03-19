package com.fortread.backend.domain.fort.repository;

import com.fortread.backend.domain.fort.entity.ModerationAction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ModerationActionRepository extends JpaRepository<ModerationAction, Long> {

    // Audit log for a fort (moderators see this)
    Page<ModerationAction> findByFortIdOrderByCreatedAtDesc(Long fortId, Pageable pageable);

    // Platform-wide audit log (admins see this)
    Page<ModerationAction> findAllByOrderByCreatedAtDesc(Pageable pageable);

    // Actions by a specific moderator
    Page<ModerationAction> findByPerformedByIdOrderByCreatedAtDesc(Long userId, Pageable pageable);
}
