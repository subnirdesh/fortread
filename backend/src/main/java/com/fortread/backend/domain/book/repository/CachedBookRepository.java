package com.fortread.backend.domain.book.repository;


import com.fortread.backend.domain.book.entity.CachedBook;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;

@Repository
public interface CachedBookRepository extends JpaRepository<CachedBook, String> {

    /** Delete all expired book cache entries */
    @Modifying
    @Query("DELETE FROM CachedBook b WHERE b.expiresAt < :now")
    void deleteExpired(@org.springframework.data.repository.query.Param("now") LocalDateTime now);
}
