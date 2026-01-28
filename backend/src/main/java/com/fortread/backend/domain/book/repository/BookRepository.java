package com.fortread.backend.domain.book.repository;


import com.fortread.backend.domain.book.entity.Book;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface BookRepository extends JpaRepository<Book,Long> {

    Optional<Book> findByGoogleBooksId(String googleBooksId);
    boolean existsByGoogleBooksId(String googleBooksID);

}