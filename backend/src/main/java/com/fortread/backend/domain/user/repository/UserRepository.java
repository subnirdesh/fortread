package com.fortread.backend.domain.user.repository;

import com.fortread.backend.domain.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User,Long> {

    boolean existsByEmail(String email);
    Optional<User> findByEmail(String email);
    Optional<User> findByUserName(String username);
    boolean existsByUserName(String userName);
    // Count users registered after a date
    long countByCreatedAtAfter(LocalDateTime since);

    // Count users registered between two dates (daily trend)
    long countByCreatedAtBetween(LocalDateTime start, LocalDateTime end);

    // Active users = posted OR commented in the period
// Adjust entity/field names if your Post has a different author field
    @Query("""
    SELECT COUNT(DISTINCT u.id) FROM User u
    WHERE EXISTS (
        SELECT 1 FROM Post p WHERE p.author.id = u.id AND p.createdAt >= :since AND p.isRemoved = false
    ) OR EXISTS (
        SELECT 1 FROM Comment c WHERE c.author.id = u.id AND c.createdAt >= :since AND c.isRemoved = false
    )
""")
    long countDistinctActiveUsers(@Param("since") LocalDateTime since);

}
