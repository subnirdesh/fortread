package com.fortread.backend.domain.user.service;



import com.fortread.backend.domain.book.repository.UserBookRepository;
import com.fortread.backend.domain.fort.repository.FortMemberRepository;
import com.fortread.backend.domain.user.dto.UserProfileDto;
import com.fortread.backend.domain.user.entity.User;
import com.fortread.backend.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserProfileServiceImpl implements UserProfileService {

    private final UserRepository       userRepository;
    private final FortMemberRepository fortMemberRepository;
    private final UserBookRepository bookRepository;

    @Override
    @Transactional(readOnly = true)
    public UserProfileDto.Response getProfile(String email) {
        User user = findUser(email);
        return buildResponse(user);
    }

    @Override
    @Transactional
    public UserProfileDto.Response updateProfile(String email, UserProfileDto.UpdateRequest request) {
        User user = findUser(email);

        // Check username not already taken by someone else
        userRepository.findByUserName(request.getUserName())
                .filter(existing -> !existing.getEmail().equals(email))
                .ifPresent(existing -> {
                    throw new IllegalArgumentException("Username already taken");
                });

        user.setUserName(request.getUserName());
        userRepository.save(user);

        log.info("Username updated for {}: → '{}'", email, request.getUserName());
        return buildResponse(user);
    }

    // ── Private helpers ───────────────────────────────────────────────────────

    private User findUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found: " + email));
    }

    private UserProfileDto.Response buildResponse(User user) {
        // Count forts joined (as member, not creator)
        int fortsJoined = Math.toIntExact(fortMemberRepository.countApprovedJoinedForts(user.getId()));

        // Count forts created
        int fortsCreated = user.getForts() != null ? user.getForts().size() : 0;

        // Count saved books
        int savedBooks = Math.toIntExact(bookRepository.countByUserId(user.getId()));

        return UserProfileDto.Response.builder()
                .email(user.getEmail())
                .userName(user.getUserName())
                .role(user.getRole().name())
                .joinedAt(user.getCreatedAt())
                .lastLogin(user.getLastLogin())
                .savedBooksCount(savedBooks)
                .fortsJoinedCount(fortsJoined)
                .fortsCreatedCount(fortsCreated)
                .build();
    }
}