package com.fortread.backend.domain.user.entity;

import com.fortread.backend.domain.book.entity.UserBook;
import com.fortread.backend.domain.common.BaseEntity;
import com.fortread.backend.domain.fort.entity.Fort;
import com.fortread.backend.domain.user.enums.AuthProvider;
import com.fortread.backend.domain.user.enums.Role;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import java.util.Set;

/**
 * User Entity - Represents a user in the fortread
 * Design Decisions:
 * - Simple registration: email + password only
 * - Preferences collected later (after onboarding)
 */

@Entity
@Getter
@Setter
@SuperBuilder
@Table(name = "users",
        indexes = {
                @Index(name = "idx_user_email", columnList = "email")
        })
@NoArgsConstructor
@AllArgsConstructor
public class User extends BaseEntity {

    @Column(name = "email", unique = true, nullable = false)
    private String email;

    @Column(name = "user_name")
    private String userName;

    @Enumerated(EnumType.STRING)
    @Column(name = "role", nullable = false)
    private Role role = Role.USER;


    @Enumerated(EnumType.STRING)
    @Column(name = "provider", nullable = false)
    private AuthProvider provider=AuthProvider.GOOGLE;

    @Column(name = "provider_id",nullable = false)
    private String providerId;

    @Column(name = "last_login")
    private LocalDateTime lastLogin;

    @Column(name = "account_locked", nullable = false)
    private boolean accountLocked = false;

    @OneToMany(mappedBy = "user", cascade = CascadeType.ALL, orphanRemoval = true)
    private Set<UserBook> savedBooks;

    @OneToMany(mappedBy = "creator")
    private List<Fort> forts;



    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        User user = (User) o;
        return Objects.equals(email, user.email);
    }

    @Override
    public int hashCode() {
        return Objects.hash(email);
    }

}




