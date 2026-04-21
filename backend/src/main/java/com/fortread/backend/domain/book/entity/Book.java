package com.fortread.backend.domain.book.entity;


import com.fortread.backend.domain.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.*;
import lombok.experimental.SuperBuilder;

import java.util.Set;

@Entity
@Table(name="books")

@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
@Getter
@Setter
@EqualsAndHashCode(onlyExplicitlyIncluded = true, callSuper = false)
public class Book extends BaseEntity {
    @Column(name = "google_books_id", unique = true, nullable = false)
    private String googleBooksId;

    @Column(length = 500)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String authors; // JSON array as string

    private String publisher;

    @Column(name = "published_date")
    private String publishedDate;

    @Column(length = 2000, columnDefinition = "TEXT")
    private String description;

    @Column(name = "cover_image", length = 500)
    private String coverImage;

    private String isbn;

    @Column(name = "page_count")
    private Integer pageCount;

    @Column(columnDefinition = "TEXT")
    private String categories; // JSON array as string

    @OneToMany(mappedBy = "book")
    private Set<UserBook> userBooks;

}
