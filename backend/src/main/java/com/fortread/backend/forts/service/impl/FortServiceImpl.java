package com.fortread.backend.forts.service.impl;

import com.fortread.backend.common.exception.ApiException;
import com.fortread.backend.domain.fort.entity.Fort;
import com.fortread.backend.domain.fort.entity.FortMember;
import com.fortread.backend.domain.fort.enums.FortStatus;
import com.fortread.backend.domain.fort.enums.FortType;
import com.fortread.backend.domain.fort.enums.MemberRole;
import com.fortread.backend.domain.fort.repository.FortMemberRepository;
import com.fortread.backend.domain.fort.repository.FortRepository;
import com.fortread.backend.domain.user.entity.User;
import com.fortread.backend.domain.user.repository.UserRepository;
import com.fortread.backend.forts.dto.*;
import com.fortread.backend.forts.service.FortService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class FortServiceImpl implements FortService {

    private final FortRepository fortRepository;
    private final FortMemberRepository fortMemberRepository;
    private final UserRepository userRepository;

    @Override
    @Transactional
    public FortResponse createFort(CreateFortRequest request, String userEmail) {
        log.info("Creating fort: {} by user: {}", request.getName(), userEmail);

        User user = getUserByEmail(userEmail);

        // Validate fort name uniqueness
        String fullFortName = "fort-" + request.getName();
        if (fortRepository.existsByName(fullFortName)) {
            throw new ApiException("Fort name already exists", HttpStatus.CONFLICT);
        }

        // Create fort
        Fort fort = Fort.builder()
                .name(fullFortName)
                .displayName(request.getDisplayName())
                .description(request.getDescription())
                .fortType(request.getFortType())
                .googleBooksId(request.getGoogleBooksId())
                .creator(user)
                .status(FortStatus.PENDING)
                .isPrivate(request.getIsPrivate())
                .build();

        fort = fortRepository.save(fort);

        // Auto-join creator as CREATOR role
        FortMember creatorMember = FortMember.builder()
                .fort(fort)
                .user(user)
                .role(MemberRole.CREATOR)
                .build();

        fortMemberRepository.save(creatorMember);

        log.info("Fort created successfully: {}, awaiting approval", fort.getName());

        return mapToFortResponse(fort, user.getId());
    }

    @Override
    public FortDetailResponse getFortDetails(String fortName, String userEmail) {
        Fort fort = getFortByName(fortName);

        Long userId = userEmail != null ? getUserByEmail(userEmail).getId() : null;

        FortResponse fortResponse = mapToFortResponse(fort, userId);

        // Get moderators
        List<FortMemberResponse> moderators = fortMemberRepository
                .findByFortIdAndRole(fort.getId(), MemberRole.MODERATOR)
                .stream()
                .map(this::mapToFortMemberResponse)
                .toList();

        return FortDetailResponse.builder()
                .fort(fortResponse)
                .moderators(moderators)
                .build();
    }

    @Override
    public Page<FortResponse> getAllForts(FortStatus status, FortType type,
                                          Pageable pageable, String userEmail) {
        Long userId = userEmail != null ? getUserByEmail(userEmail).getId() : null;

        Page<Fort> forts;
        if (type != null) {
            forts = fortRepository.findByStatusAndFortTypeOrderByMemberCountDesc(
                    status != null ? status : FortStatus.APPROVED, type, pageable);
        } else {
            forts = fortRepository.findByStatusOrderByCreatedAtDesc(
                    status != null ? status : FortStatus.APPROVED, pageable);
        }

        return forts.map(fort -> mapToFortResponse(fort, userId));
    }

    @Override
    public Page<FortResponse> searchForts(String query, Pageable pageable, String userEmail) {
        Long userId = userEmail != null ? getUserByEmail(userEmail).getId() : null;

        Page<Fort> forts = fortRepository.searchApprovedForts(query, pageable);
        return forts.map(fort -> mapToFortResponse(fort, userId));
    }

    @Override
    public Page<FortResponse> getPopularForts(Pageable pageable, String userEmail) {
        Long userId = userEmail != null ? getUserByEmail(userEmail).getId() : null;

        Page<Fort> forts = fortRepository.findPopularForts(pageable);
        return forts.map(fort -> mapToFortResponse(fort, userId));
    }

    @Override
    @Transactional
    public void joinFort(String fortName, String userEmail) {
        Fort fort = getFortByName(fortName);
        User user = getUserByEmail(userEmail);

        // Check if fort is approved
        if (fort.getStatus() != FortStatus.APPROVED) {
            throw new ApiException("Cannot join unapproved fort", HttpStatus.FORBIDDEN);
        }

        // Check if already a member
        if (fortMemberRepository.existsByFortIdAndUserId(fort.getId(), user.getId())) {
            throw new ApiException("Already a member of this fort", HttpStatus.CONFLICT);
        }

        // Join fort
        FortMember member = FortMember.builder()
                .fort(fort)
                .user(user)
                .role(MemberRole.MEMBER)
                .build();

        fortMemberRepository.save(member);

        // ── Updating memberCount ──
        fort.setMemberCount(fort.getMemberCount() + 1);
        fortRepository.save(fort);

        log.info("User {} joined fort {}", userEmail, fortName);
    }

    @Override
    @Transactional
    public void leaveFort(String fortName, String userEmail) {
        Fort fort = getFortByName(fortName);
        User user = getUserByEmail(userEmail);

        // Check membership
        FortMember member = fortMemberRepository.findByFortIdAndUserId(fort.getId(), user.getId())
                .orElseThrow(() -> new ApiException("Not a member of this fort", HttpStatus.NOT_FOUND));

        // Creator cannot leave their own fort
        if (member.getRole() == MemberRole.CREATOR) {
            throw new ApiException("Fort creator cannot leave their own fort", HttpStatus.FORBIDDEN);
        }

        fortMemberRepository.delete(member);

        // ── Updating memberCount ──
        fort.setMemberCount(Math.max(0, fort.getMemberCount() - 1));
        fortRepository.save(fort);

        log.info("User {} left fort {}", userEmail, fortName);
    }

    @Override
    public Page<FortResponse> getUserJoinedForts(String userEmail, Pageable pageable) {
        User user = getUserByEmail(userEmail);

        Page<FortMember> members = fortMemberRepository.findByUserIdOrderByCreatedAtDesc(
                user.getId(), pageable);

        return members.map(member -> mapToFortResponse(member.getFort(), user.getId()));

    }

    @Override
    public Page<FortMemberResponse> getFortMembers(String fortName, Pageable pageable) {
        Fort fort = getFortByName(fortName);

        Page<FortMember> members = fortMemberRepository.findByFortIdOrderByCreatedAtDesc(
                fort.getId(), pageable);

        return members.map(this::mapToFortMemberResponse);
    }

    @Override
    @Transactional
    public FortResponse approveFort(Long fortId, String adminEmail) {
        Fort fort = fortRepository.findById(fortId)
                .orElseThrow(() -> new ApiException("Fort not found", HttpStatus.NOT_FOUND));

        User admin = getUserByEmail(adminEmail);

        fort.setStatus(FortStatus.APPROVED);

        fort = fortRepository.save(fort);

        log.info("Fort {} approved by {}", fort.getName(), adminEmail);

        return mapToFortResponse(fort, admin.getId());
    }

    @Override
    @Transactional
    public FortResponse rejectFort(Long fortId, String reason, String adminEmail) {
        Fort fort = fortRepository.findById(fortId)
                .orElseThrow(() -> new ApiException("Fort not found", HttpStatus.NOT_FOUND));

        User admin = getUserByEmail(adminEmail);

        fort.setStatus(FortStatus.REJECTED);
        fort.setArchivedReason(reason);

        fort = fortRepository.save(fort);

        log.info("Fort {} rejected by {}: {}", fort.getName(), adminEmail, reason);

        return mapToFortResponse(fort, admin.getId());
    }

    @Override
    public Page<FortResponse> getPendingForts(Pageable pageable) {
        Page<Fort> forts = fortRepository.findByStatusOrderByCreatedAtAsc(
                FortStatus.PENDING, pageable);

        return forts.map(fort -> mapToFortResponse(fort, null));
    }

    /**
     * Get admin stats — pending count + today's approved/rejected
     */
    @Override
    public AdminFortStatsResponse getAdminStats() {
        LocalDateTime startOfDay = LocalDateTime.now().toLocalDate().atStartOfDay();

        long totalPending  = fortRepository.countByStatus(FortStatus.PENDING);
        long totalApproved = fortRepository.countByStatus(FortStatus.APPROVED);
        long totalRejected = fortRepository.countByStatus(FortStatus.REJECTED);
        long approvedToday = fortRepository.countApprovedToday(startOfDay);
        long rejectedToday = fortRepository.countRejectedToday(startOfDay);

        return new AdminFortStatsResponse(
                totalPending,
                approvedToday,
                rejectedToday,
                totalApproved,
                totalRejected
        );
    }

    /**
     * Get forts by status for admin (null = all forts)
     */
    @Override
    public Page<FortResponse> getAdminForts(FortStatus status, Pageable pageable) {
        Page<Fort> forts;
        if (status == null) {
            forts = fortRepository.findAllByOrderByCreatedAtDesc(pageable);
        } else {
            forts = fortRepository.findByStatusOrderByCreatedAtDesc(status, pageable);
        }
        return forts.map(fort -> mapToFortResponse(fort, null));
    }

    // Helper methods
    private User getUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
    }

    private Fort getFortByName(String name) {
        return fortRepository.findByName(name)
                .orElseThrow(() -> new ApiException("Fort not found", HttpStatus.NOT_FOUND));
    }

    private FortResponse mapToFortResponse(Fort fort, Long userId) {
        FortResponse.FortResponseBuilder builder = FortResponse.builder()
                .id(fort.getId())
                .name(fort.getName())
                .displayName(fort.getDisplayName())
                .description(fort.getDescription())
                .fortType(fort.getFortType())
                .googleBooksId(fort.getGoogleBooksId())
                .creatorId(fort.getCreator().getId())
                .creatorName(fort.getCreator().getUserName())
                .status(fort.getStatus())
                .memberCount(fort.getMemberCount())
                .postCount(fort.getPostCount())
                .iconUrl(fort.getIconUrl())
                .bannerUrl(fort.getBannerUrl())
                .createdAt(fort.getCreatedAt());

        // Add user-specific data if authenticated
        if (userId != null) {
            FortMember member = fortMemberRepository.findByFortIdAndUserId(fort.getId(), userId)
                    .orElse(null);

            builder.isMember(member != null)
                    .isModerator(member != null && member.getRole() == MemberRole.MODERATOR)
                    .isCreator(member != null && member.getRole() == MemberRole.CREATOR);
        }

        return builder.build();
    }

    private FortMemberResponse mapToFortMemberResponse(FortMember member) {
        return FortMemberResponse.builder()
                .id(member.getId())
                .userId(member.getUser().getId())
                .userName(member.getUser().getUserName())
                .role(member.getRole())
                .postsCount(member.getPostsCount())
                .commentsCount(member.getCommentsCount())
                .build();
    }

}
