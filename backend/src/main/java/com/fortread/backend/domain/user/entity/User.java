package com.fortread.backend.domain.user.entity;

import com.fortread.backend.domain.common.BaseEntity;
import com.fortread.backend.domain.user.Role;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.Objects;

/**
 * User Entity - Represents a user in the fortread
 * Design Decisions:
 * - Simple registration: email + password only
 * - Preferences collected later (after onboarding)
 */

@Entity
@Getter
@Setter
@NoArgsConstructor
@Table(name = "users",
        indexes = {
                @Index(name = "idx_user_email", columnList = "email")
        })
public class User extends BaseEntity {

    @Column(name="user_name",unique = true,nullable = false,length = 50)
    private String userName;

    @Column(name = "email", unique = true, nullable = false, length = 100)
    private String email;

    @Column(name = "password", nullable = false, length = 255)
    private String password;

    @Enumerated(EnumType.STRING)
    @Column(name="role",nullable = false,length = 20)
    private Role role=Role.USER;

    @Column(name = "enabled", nullable = false)
    private boolean enabled = false;

    @Column(name = "account_locked", nullable = false)
    private boolean accountLocked = false;

    @Column(name = "last_login")
    private LocalDateTime lastLogin;

    public User(String email, String password) {
        this.email = email;
        this.password = password;
        this.enabled = true;
        this.accountLocked = false;
    }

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

    @Override
    public String toString() {
        return "User{" +
                "id=" + getId() +
                ", email='" + email + '\'' +
                ", enabled=" + enabled +
                ", accountLocked=" + accountLocked +
                ", createdAt=" + getCreatedAt() +
                '}';
    }









}
