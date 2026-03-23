package com.fortread.backend.domain.book.repository;




import com.fortread.backend.domain.book.entity.CachedShelf;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface CachedShelfRepository extends JpaRepository<CachedShelf, Long> {

    /** Find shelf by type — main lookup path */
    Optional<CachedShelf> findByShelfType(String shelfType);

    /** Find all shelves that are still fresh */
    @Query("SELECT s FROM CachedShelf s WHERE s.expiresAt > :now")
    List<CachedShelf> findAllFresh(@org.springframework.data.repository.query.Param("now") LocalDateTime now);

    /** Count how many shelves are currently fresh */
    @Query("SELECT COUNT(s) FROM CachedShelf s WHERE s.expiresAt > :now")
    long countFresh(@org.springframework.data.repository.query.Param("now") LocalDateTime now);

    /** Delete all expired entries — called by cleanup scheduler */
    @Modifying
    @Query("DELETE FROM CachedShelf s WHERE s.expiresAt < :now")
    void deleteExpired(@org.springframework.data.repository.query.Param("now") LocalDateTime now);
}
