package com.fortread.backend.domain.book.repository;


import com.fortread.backend.domain.book.entity.CachedDiscoverResult;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Optional;

@Repository
public interface CachedDiscoverResultRepository extends JpaRepository<CachedDiscoverResult, Long> {

    /** Find by normalised prompt key — main lookup path */
    Optional<CachedDiscoverResult> findByPromptKey(String promptKey);

    /** Delete all expired discover cache entries */
    @Modifying
    @Query("DELETE FROM CachedDiscoverResult d WHERE d.expiresAt < :now")
    void deleteExpired(@org.springframework.data.repository.query.Param("now") LocalDateTime now);
}
