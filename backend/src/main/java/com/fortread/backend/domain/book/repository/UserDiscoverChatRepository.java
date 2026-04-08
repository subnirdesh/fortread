package com.fortread.backend.domain.book.repository;



import com.fortread.backend.domain.book.entity.UserDiscoverChat;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserDiscoverChatRepository extends JpaRepository<UserDiscoverChat, Long> {

    /**
     * Get all chats for a user, newest first.
     * Pageable allows limiting to last N chats.
     */
    List<UserDiscoverChat> findByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);

    /**
     * Check if user already has a chat with this exact prompt key
     * (to avoid duplicate history entries for repeated queries).
     */
    Optional<UserDiscoverChat> findByUserIdAndPromptKey(Long userId, String promptKey);

    /** Count total chats for a user */
    long countByUserId(Long userId);

    /** Delete all chats for a user (clear history) */
    void deleteByUserId(Long userId);

    /**
     * Find a specific chat by ID, ensuring it belongs to the requesting user.
     * Prevents users from accessing other users' chats.
     */
    Optional<UserDiscoverChat> findByIdAndUserId(Long id, Long userId);
}