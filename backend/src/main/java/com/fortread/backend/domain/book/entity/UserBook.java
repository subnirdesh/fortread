package com.fortread.backend.domain.book.entity;

import com.fortread.backend.domain.book.enums.ReadingStatus;
import com.fortread.backend.domain.common.BaseEntity;
import com.fortread.backend.domain.user.entity.User;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

@Entity
@Table(name = "user_books",
        uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "book_id"}))
@Getter
@Setter
@SuperBuilder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(onlyExplicitlyIncluded = true, callSuper = false)

public class UserBook  extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "book_id", nullable = false)
    private Book book;

    @Enumerated(EnumType.STRING)
    @Column(name = "reading_status", nullable = false)
    @Builder.Default
    private ReadingStatus readingStatus = ReadingStatus.WANT_TO_READ;

    @Column(length = 2000, columnDefinition = "TEXT")
    private String notes;

    @Column(name = "current_page")
    private Integer currentPage;

    @Column(name = "rating")
    private Integer rating;

}
