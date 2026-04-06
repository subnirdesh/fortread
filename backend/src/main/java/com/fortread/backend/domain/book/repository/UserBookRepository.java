package com.fortread.backend.domain.book.repository;

import com.fortread.backend.domain.book.entity.UserBook;
import com.fortread.backend.domain.book.enums.ReadingStatus;
import com.fortread.backend.domain.user.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UserBookRepository  extends JpaRepository<UserBook,Long> {

    boolean existsByUserIdAndBookGoogleBooksId(Long userId,String googleBooksId);
    Optional<UserBook> findByUserIdAndBookGoogleBooksId(Long userId, String googleBooksId);
    Page<UserBook> findByUserId(Long userId, Pageable pageable);
    Page<UserBook> findByUserIdAndReadingStatus(Long userId, ReadingStatus status,Pageable pageable);
    void deleteByUserIdAndBookGoogleBooksId(Long userId, String googleBooksId);
    long countByUserId(Long userId);
    long countByUserIdAndReadingStatus(Long userId, ReadingStatus status);
    Page<UserBook> findByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);

    @Query("SELECT COALESCE(SUM(b.pageCount), 0) FROM UserBook ub " +
            "JOIN ub.book b WHERE ub.user.id = :userId " +
            "AND ub.readingStatus = 'COMPLETED'")
    long getTotalPagesReadByUserId(@Param("userId") Long userId);

    @Query("SELECT CASE WHEN COUNT(ub) > 0 THEN true ELSE false END " +
            "FROM UserBook ub WHERE ub.user.id = :userId " +
            "AND ub.book.googleBooksId IN :googleBooksIds")
    boolean existsByUserIdAndGoogleBooksIds(@Param("userId") Long userId,
                                            @Param("googleBooksIds") List<String> googleBooksIds);

    List<UserBook> findByUser(User user);







}
