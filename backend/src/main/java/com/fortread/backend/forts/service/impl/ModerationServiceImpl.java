package com.fortread.backend.forts.service.impl;



import com.fortread.backend.common.exception.ApiException;
import com.fortread.backend.domain.fort.entity.*;
import com.fortread.backend.domain.fort.enums.*;
import com.fortread.backend.domain.fort.repository.*;
import com.fortread.backend.domain.user.entity.User;
import com.fortread.backend.domain.user.enums.Role;
import com.fortread.backend.domain.user.repository.UserRepository;
import com.fortread.backend.forts.dto.*;
import com.fortread.backend.forts.service.ModerationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;


@Service
@RequiredArgsConstructor
@Slf4j
public class ModerationServiceImpl implements ModerationService {

    private final ReportRepository reportRepository;
    private final UserStrikeRepository strikeRepository;
    private final UserBanRepository banRepository;
    private final ModerationActionRepository actionRepository;
    private final FortRuleRepository ruleRepository;
    private final FortRepository fortRepository;
    private final FortMemberRepository memberRepository;
    private final PostRepository postRepository;
    private final CommentRepository commentRepository;
    private final UserRepository userRepository;

    private static final int STRIKE_AUTO_BAN_THRESHOLD = 3;
    private static final int REPORT_URGENT_THRESHOLD = 5;

    // ─── Reports ──────────────────────────────────────────────────────────────

    @Override
    @Transactional
    public ReportResponse createReport(CreateReportRequest request, String reporterEmail) {
        User reporter = getUserByEmail(reporterEmail);

        // One report per user per item
        if (reportRepository.existsByReporterIdAndReportTypeAndTargetId(
                reporter.getId(), request.getReportType(), request.getTargetId())) {
            throw new ApiException("You have already reported this content", HttpStatus.CONFLICT);
        }

        // Find the fort for scoping
        Fort fort = resolveFortFromTarget(request.getReportType(), request.getTargetId());

        // Check if there's already an open report for this target — if so, increment priority
        reportRepository.findOpenReportForTarget(request.getReportType(), request.getTargetId())
                .ifPresent(existing -> {
                    existing.setPriorityScore(existing.getPriorityScore() + 1);
                    reportRepository.save(existing);
                });

        Report report = Report.builder()
                .reporter(reporter)
                .fort(fort)
                .reportType(request.getReportType())
                .targetId(request.getTargetId())
                .reason(request.getReason())
                .description(request.getDescription())
                .status(ReportStatus.OPEN)
                .priorityScore(1)
                .build();

        report = reportRepository.save(report);
        log.info("Report {} created by {} for {} {}", report.getId(), reporterEmail,
                request.getReportType(), request.getTargetId());

        return mapToReportResponse(report);
    }

    @Override
    public Page<ReportResponse> getFortReports(String fortName, String status, Pageable pageable, String userEmail) {
        Fort fort = getFortByName(fortName);
        assertModeratorOrAdmin(fort, userEmail);

        ReportStatus reportStatus = status != null ? ReportStatus.valueOf(status) : ReportStatus.OPEN;
        return reportRepository
                .findByFortIdAndStatusOrderByPriorityScoreDescCreatedAtAsc(fort.getId(), reportStatus, pageable)
                .map(this::mapToReportResponse);
    }

    @Override
    public Page<ReportResponse> getAllReports(String status, Pageable pageable) {
        ReportStatus reportStatus = status != null ? ReportStatus.valueOf(status) : ReportStatus.OPEN;
        return reportRepository
                .findByStatusOrderByPriorityScoreDescCreatedAtAsc(reportStatus, pageable)
                .map(this::mapToReportResponse);
    }

    @Override
    @Transactional
    public ReportResponse resolveReport(Long reportId, ResolveReportRequest request, String userEmail) {
        Report report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ApiException("Report not found", HttpStatus.NOT_FOUND));
        User resolver = getUserByEmail(userEmail);
        assertModeratorOrAdmin(report.getFort(), userEmail);

        report.setStatus(request.getStatus());
        report.setResolvedBy(resolver);
        report.setResolutionNote(request.getResolutionNote());
        report = reportRepository.save(report);

        logAction(ModerationActionType.RESOLVE_REPORT, resolver, report.getFort(),
                ReportType.POST, reportId, "Report " + request.getStatus().name().toLowerCase(), null, report);

        return mapToReportResponse(report);
    }

    // ─── Strikes ──────────────────────────────────────────────────────────────

    @Override
    @Transactional
    public UserStrikeResponse issueStrike(String fortName, Long targetUserId,
                                          IssueStrikeRequest request, String moderatorEmail) {
        Fort fort = getFortByName(fortName);
        assertModeratorOrAdmin(fort, moderatorEmail);

        User moderator = getUserByEmail(moderatorEmail);
        User target = getUserById(targetUserId);

        Report relatedReport = request.getRelatedReportId() != null
                ? reportRepository.findById(request.getRelatedReportId()).orElse(null)
                : null;

        UserStrike strike = UserStrike.builder()
                .user(target)
                .issuedBy(moderator)
                .fort(fort)
                .reason(request.getReason())
                .description(request.getDescription())
                .relatedReport(relatedReport)
                .build();

        strike = strikeRepository.save(strike);

        // Update strike count on FortMember
        FortMember member = memberRepository.findByFortIdAndUserId(fort.getId(), targetUserId)
                .orElseThrow(() -> new ApiException("User is not a member of this fort", HttpStatus.NOT_FOUND));

        member.setStrikeCount(member.getStrikeCount() + 1);
        memberRepository.save(member);

        // Auto-ban if threshold reached
        if (member.getStrikeCount() >= STRIKE_AUTO_BAN_THRESHOLD) {
            log.info("Auto-banning user {} from fort {} — {} strikes reached",
                    targetUserId, fortName, STRIKE_AUTO_BAN_THRESHOLD);
            performFortBan(fort, target, moderator,
                    "Auto-ban: reached " + STRIKE_AUTO_BAN_THRESHOLD + " strikes", null, null);
        }

        logAction(ModerationActionType.STRIKE_USER, moderator, fort,
                ReportType.USER, targetUserId, request.getReason(), request.getDescription(), relatedReport);

        return mapToStrikeResponse(strike);
    }

    @Override
    public Page<UserStrikeResponse> getFortStrikes(String fortName, Pageable pageable, String userEmail) {
        Fort fort = getFortByName(fortName);
        assertModeratorOrAdmin(fort, userEmail);
        // Return all strikes in this fort across all users
        return strikeRepository
                .findByIssuedByIdAndFortIdOrderByCreatedAtDesc(
                        getUserByEmail(userEmail).getId(), fort.getId(), pageable)
                .map(this::mapToStrikeResponse);
    }

    // ─── Bans ─────────────────────────────────────────────────────────────────

    @Override
    @Transactional
    public UserBanResponse banUserFromFort(String fortName, Long targetUserId,
                                           BanUserRequest request, String moderatorEmail) {
        Fort fort = getFortByName(fortName);
        assertModeratorOrAdmin(fort, moderatorEmail);

        User moderator = getUserByEmail(moderatorEmail);
        User target = getUserById(targetUserId);
        Report relatedReport = request.getRelatedReportId() != null
                ? reportRepository.findById(request.getRelatedReportId()).orElse(null)
                : null;

        UserBan ban = performFortBan(fort, target, moderator, request.getReason(),
                request.getExpiresAt(), relatedReport);

        logAction(ModerationActionType.BAN_USER_FROM_FORT, moderator, fort,
                ReportType.USER, targetUserId, request.getReason(), null, relatedReport);

        return mapToBanResponse(ban);
    }

    @Override
    @Transactional
    public void unbanUserFromFort(String fortName, Long targetUserId, String moderatorEmail) {
        Fort fort = getFortByName(fortName);
        assertModeratorOrAdmin(fort, moderatorEmail);
        User moderator = getUserByEmail(moderatorEmail);

        banRepository.findByUserIdAndFortIdAndIsActive(targetUserId, fort.getId(), true)
                .ifPresent(ban -> {
                    ban.setIsActive(false);
                    banRepository.save(ban);
                });

        memberRepository.findByFortIdAndUserId(fort.getId(), targetUserId)
                .ifPresent(member -> {
                    member.setIsBanned(false);
                    memberRepository.save(member);
                });

        logAction(ModerationActionType.UNBAN_USER_FROM_FORT, moderator, fort,
                ReportType.USER, targetUserId, "User unbanned", null, null);
    }

    @Override
    @Transactional
    public UserBanResponse platformBanUser(Long targetUserId, BanUserRequest request, String adminEmail) {
        assertAdmin(adminEmail);
        User admin = getUserByEmail(adminEmail);
        User target = getUserById(targetUserId);

        UserBan ban = UserBan.builder()
                .user(target)
                .bannedBy(admin)
                .banType(BanType.PLATFORM)
                .reason(request.getReason())
                .expiresAt(request.getExpiresAt())
                .isActive(true)
                .build();

        ban = banRepository.save(ban);
        logAction(ModerationActionType.PLATFORM_BAN, admin, null,
                ReportType.USER, targetUserId, request.getReason(), null, null);

        return mapToBanResponse(ban);
    }

    @Override
    @Transactional
    public void platformUnbanUser(Long targetUserId, String adminEmail) {
        assertAdmin(adminEmail);
        User admin = getUserByEmail(adminEmail);

        banRepository.findAll().stream()
                .filter(b -> b.getUser().getId().equals(targetUserId)
                        && b.getBanType() == BanType.PLATFORM && b.getIsActive())
                .forEach(b -> { b.setIsActive(false); banRepository.save(b); });

        logAction(ModerationActionType.PLATFORM_UNBAN, admin, null,
                ReportType.USER, targetUserId, "Platform ban lifted", null, null);
    }

    @Override
    public Page<UserBanResponse> getFortBans(String fortName, Pageable pageable, String userEmail) {
        Fort fort = getFortByName(fortName);
        assertModeratorOrAdmin(fort, userEmail);
        return banRepository.findByFortIdAndIsActiveTrueOrderByCreatedAtDesc(fort.getId(), pageable)
                .map(this::mapToBanResponse);
    }

    // ─── Post / Comment actions ───────────────────────────────────────────────

    @Override
    @Transactional
    public void removePost(Long postId, String reason, String moderatorEmail) {
        Post post = getActivePost(postId);
        assertModeratorOrAdmin(post.getFort(), moderatorEmail);
        User moderator = getUserByEmail(moderatorEmail);

        post.setIsRemoved(true);
        post.setRemovedReason(reason);
        post.setRemovedBy(moderator);
        postRepository.save(post);

        logAction(ModerationActionType.REMOVE_POST, moderator, post.getFort(),
                ReportType.POST, postId, reason, null, null);
    }

    @Override
    @Transactional
    public void restorePost(Long postId, String moderatorEmail) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new ApiException("Post not found", HttpStatus.NOT_FOUND));
        assertModeratorOrAdmin(post.getFort(), moderatorEmail);

        post.setIsRemoved(false);
        post.setRemovedReason(null);
        post.setRemovedBy(null);
        postRepository.save(post);
    }

    @Override
    @Transactional
    public void lockPost(Long postId, String moderatorEmail) {
        Post post = getActivePost(postId);
        assertModeratorOrAdmin(post.getFort(), moderatorEmail);
        User moderator = getUserByEmail(moderatorEmail);

        post.setIsLocked(true);
        postRepository.save(post);

        logAction(ModerationActionType.LOCK_POST, moderator, post.getFort(),
                ReportType.POST, postId, "Post locked", null, null);
    }

    @Override
    @Transactional
    public void unlockPost(Long postId, String moderatorEmail) {
        Post post = getActivePost(postId);
        assertModeratorOrAdmin(post.getFort(), moderatorEmail);

        post.setIsLocked(false);
        postRepository.save(post);
    }

    @Override
    @Transactional
    public void pinPost(Long postId, String moderatorEmail) {
        Post post = getActivePost(postId);
        assertModeratorOrAdmin(post.getFort(), moderatorEmail);
        User moderator = getUserByEmail(moderatorEmail);

        post.setIsPinned(true);
        postRepository.save(post);

        logAction(ModerationActionType.PIN_POST, moderator, post.getFort(),
                ReportType.POST, postId, "Post pinned", null, null);
    }

    @Override
    @Transactional
    public void unpinPost(Long postId, String moderatorEmail) {
        Post post = getActivePost(postId);
        assertModeratorOrAdmin(post.getFort(), moderatorEmail);

        post.setIsPinned(false);
        postRepository.save(post);
    }

    @Override
    @Transactional
    public void removeComment(Long commentId, String reason, String moderatorEmail) {
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new ApiException("Comment not found", HttpStatus.NOT_FOUND));
        assertModeratorOrAdmin(comment.getPost().getFort(), moderatorEmail);
        User moderator = getUserByEmail(moderatorEmail);

        comment.setIsRemoved(true);
        comment.setRemovedReason(reason);
        comment.setRemovedBy(moderator);
        commentRepository.save(comment);

        logAction(ModerationActionType.REMOVE_COMMENT, moderator, comment.getPost().getFort(),
                ReportType.COMMENT, commentId, reason, null, null);
    }

    // ─── Moderator management ─────────────────────────────────────────────────

    @Override
    @Transactional
    public void appointModerator(String fortName, AppointModeratorRequest request, String creatorEmail) {
        Fort fort = getFortByName(fortName);
        assertFortCreator(fort, creatorEmail);
        User creator = getUserByEmail(creatorEmail);

        User targetUser = userRepository.findByUserName(request.getUsername())
                .orElseThrow(() -> new ApiException("User not found: " + request.getUsername(), HttpStatus.NOT_FOUND));

        FortMember member = memberRepository.findByFortIdAndUserId(fort.getId(), targetUser.getId())
                .orElseThrow(() -> new ApiException("User is not a member of this fort", HttpStatus.NOT_FOUND));

        member.setRole(MemberRole.MODERATOR);
        memberRepository.save(member);

        logAction(ModerationActionType.APPOINT_MODERATOR, creator, fort,
                ReportType.USER, targetUser.getId(), "Appointed as moderator", null, null);
    }

    @Override
    @Transactional
    public void removeModerator(String fortName, Long userId, String creatorEmail) {
        Fort fort = getFortByName(fortName);
        assertFortCreator(fort, creatorEmail);
        User creator = getUserByEmail(creatorEmail);

        FortMember member = memberRepository.findByFortIdAndUserId(fort.getId(), userId)
                .orElseThrow(() -> new ApiException("User is not a member of this fort", HttpStatus.NOT_FOUND));

        member.setRole(MemberRole.MEMBER);
        memberRepository.save(member);

        logAction(ModerationActionType.REMOVE_MODERATOR, creator, fort,
                ReportType.USER, userId, "Moderator role removed", null, null);
    }

    // ─── Fort settings ────────────────────────────────────────────────────────

    @Override
    @Transactional
    public void updateFortSettings(String fortName, UpdateFortSettingsRequest request, String userEmail) {
        Fort fort = getFortByName(fortName);
        assertFortCreatorOrModerator(fort, userEmail);

        boolean isCreator = fort.getCreator().getEmail().equals(userEmail);

        if (request.getDisplayName() != null) fort.setDisplayName(request.getDisplayName());
        if (request.getDescription() != null) fort.setDescription(request.getDescription());
        if (request.getRulesSummary() != null) fort.setRulesSummary(request.getRulesSummary());
        if (request.getIconUrl() != null) fort.setIconUrl(request.getIconUrl());
        if (request.getBannerUrl() != null) fort.setBannerUrl(request.getBannerUrl());
        // Cover image and rules only editable by creator
        if (isCreator) {
            if (request.getCoverImageUrl() != null) fort.setCoverImageUrl(request.getCoverImageUrl());
            if (request.getRules() != null) {
                ruleRepository.deleteByFortId(fort.getId());
                List<FortRule> rules = request.getRules().stream()
                        .map(r -> FortRule.builder()
                                .fort(fort)
                                .ruleNumber(r.getRuleNumber())
                                .title(r.getTitle())
                                .description(r.getDescription())
                                .build())
                        .collect(java.util.stream.Collectors.toList());
                ruleRepository.saveAll(rules);
            }
        }

        fortRepository.save(fort);
    }

    // ─── Dashboard ────────────────────────────────────────────────────────────

    @Override
    public ModDashboardStatsResponse getModStats(String fortName, String userEmail) {
        Fort fort = getFortByName(fortName);
        assertModeratorOrAdmin(fort, userEmail);

        long openReports = reportRepository.countByFortIdAndStatus(fort.getId(), ReportStatus.OPEN);
        long urgentReports = reportRepository
                .findByFortIdAndStatusOrderByPriorityScoreDescCreatedAtAsc(
                        fort.getId(), ReportStatus.OPEN,
                        org.springframework.data.domain.PageRequest.of(0, 100))
                .stream()
                .filter(r -> r.getPriorityScore() >= REPORT_URGENT_THRESHOLD)
                .count();
        long activeBans = banRepository.findByFortIdAndIsActiveTrueOrderByCreatedAtDesc(
                fort.getId(), org.springframework.data.domain.PageRequest.of(0, 1)).getTotalElements();
        long totalMembers = memberRepository.countByFortId(fort.getId());

        return ModDashboardStatsResponse.builder()
                .openReports(openReports)
                .urgentReports(urgentReports)
                .activeBans(activeBans)
                .totalMembers(totalMembers)
                .removedPostsThisWeek(0L)
                .build();
    }

    @Override
    public Page<ModerationActionResponse> getAuditLog(String fortName, Pageable pageable, String userEmail) {
        Fort fort = getFortByName(fortName);
        assertModeratorOrAdmin(fort, userEmail);
        return actionRepository.findByFortIdOrderByCreatedAtDesc(fort.getId(), pageable)
                .map(this::mapToActionResponse);
    }

    @Override
    public Page<ModerationActionResponse> getPlatformAuditLog(Pageable pageable) {
        return actionRepository.findAllByOrderByCreatedAtDesc(pageable)
                .map(this::mapToActionResponse);
    }

    // ─── Private helpers ──────────────────────────────────────────────────────

    private UserBan performFortBan(Fort fort, User target, User bannedBy,
                                   String reason, java.time.LocalDateTime expiresAt, Report relatedReport) {
        UserBan ban = UserBan.builder()
                .user(target)
                .bannedBy(bannedBy)
                .banType(BanType.FORT)
                .fort(fort)
                .reason(reason)
                .expiresAt(expiresAt)
                .isActive(true)
                .relatedReport(relatedReport)
                .build();
        ban = banRepository.save(ban);

        memberRepository.findByFortIdAndUserId(fort.getId(), target.getId())
                .ifPresent(m -> { m.setIsBanned(true); m.setBanReason(reason); memberRepository.save(m); });

        return ban;
    }

    private void logAction(ModerationActionType type, User performer, Fort fort,
                           ReportType targetType, Long targetId, String reason,
                           String notes, Report relatedReport) {
        actionRepository.save(ModerationAction.builder()
                .actionType(type)
                .performedBy(performer)
                .fort(fort)
                .targetType(targetType)
                .targetId(targetId)
                .reason(reason)
                .notes(notes)
                .relatedReport(relatedReport)
                .build());
    }

    private Fort resolveFortFromTarget(ReportType type, Long targetId) {
        return switch (type) {
            case POST -> postRepository.findById(targetId)
                    .map(Post::getFort).orElse(null);
            case COMMENT -> commentRepository.findById(targetId)
                    .map(c -> c.getPost().getFort()).orElse(null);
            case USER -> null; // User reports are not fort-scoped
        };
    }

    private void assertModeratorOrAdmin(Fort fort, String email) {
        User user = getUserByEmail(email);
        if (user.getRole() == Role.ADMIN) return;
        if (fort == null) throw new ApiException("Insufficient permissions", HttpStatus.FORBIDDEN);
        memberRepository.findByFortIdAndUserId(fort.getId(), user.getId())
                .filter(m -> m.getRole() == MemberRole.MODERATOR || fort.getCreator().getId().equals(user.getId()))
                .orElseThrow(() -> new ApiException("You are not a moderator of this fort", HttpStatus.FORBIDDEN));
    }

    private void assertFortCreator(Fort fort, String email) {
        User user = getUserByEmail(email);
        if (!fort.getCreator().getId().equals(user.getId()) && user.getRole() != Role.ADMIN) {
            throw new ApiException("Only the fort creator can perform this action", HttpStatus.FORBIDDEN);
        }
    }

    private void assertFortCreatorOrModerator(Fort fort, String email) {
        User user = getUserByEmail(email);
        if (user.getRole() == Role.ADMIN) return;
        if (fort.getCreator().getId().equals(user.getId())) return;
        memberRepository.findByFortIdAndUserId(fort.getId(), user.getId())
                .filter(m -> m.getRole() == MemberRole.MODERATOR)
                .orElseThrow(() -> new ApiException("Insufficient permissions", HttpStatus.FORBIDDEN));
    }

    private void assertAdmin(String email) {
        User user = getUserByEmail(email);
        if (user.getRole() != Role.ADMIN) {
            throw new ApiException("Admin access required", HttpStatus.FORBIDDEN);
        }
    }

    private User getUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
    }

    private User getUserById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
    }

    private Fort getFortByName(String fortName) {
        return fortRepository.findByName(fortName)
                .orElseThrow(() -> new ApiException("Fort not found", HttpStatus.NOT_FOUND));
    }

    private Post getActivePost(Long postId) {
        return postRepository.findActivePost(postId)
                .orElseThrow(() -> new ApiException("Post not found", HttpStatus.NOT_FOUND));
    }

    // ─── Mappers ──────────────────────────────────────────────────────────────

    private ReportResponse mapToReportResponse(Report r) {
        return ReportResponse.builder()
                .id(r.getId())
                .reporterId(r.getReporter().getId())
                .reporterName(r.getReporter().getUserName())
                .fortId(r.getFort() != null ? r.getFort().getId() : null)
                .fortName(r.getFort() != null ? r.getFort().getName() : null)
                .reportType(r.getReportType())
                .targetId(r.getTargetId())
                .reason(r.getReason())
                .description(r.getDescription())
                .status(r.getStatus())
                .priorityScore(r.getPriorityScore())
                .resolvedByName(r.getResolvedBy() != null ? r.getResolvedBy().getUserName() : null)
                .resolutionNote(r.getResolutionNote())
                .createdAt(r.getCreatedAt())
                .build();
    }

    private UserStrikeResponse mapToStrikeResponse(UserStrike s) {
        return UserStrikeResponse.builder()
                .id(s.getId())
                .userId(s.getUser().getId())
                .userName(s.getUser().getUserName())
                .issuedByName(s.getIssuedBy().getUserName())
                .fortName(s.getFort() != null ? s.getFort().getName() : null)
                .reason(s.getReason())
                .description(s.getDescription())
                .isActive(s.getIsActive())
                .createdAt(s.getCreatedAt())
                .build();
    }

    private UserBanResponse mapToBanResponse(UserBan b) {
        return UserBanResponse.builder()
                .id(b.getId())
                .userId(b.getUser().getId())
                .userName(b.getUser().getUserName())
                .bannedByName(b.getBannedBy().getUserName())
                .banType(b.getBanType())
                .fortName(b.getFort() != null ? b.getFort().getName() : null)
                .reason(b.getReason())
                .expiresAt(b.getExpiresAt())
                .isActive(b.getIsActive())
                .createdAt(b.getCreatedAt())
                .build();
    }

    private ModerationActionResponse mapToActionResponse(ModerationAction a) {
        return ModerationActionResponse.builder()
                .id(a.getId())
                .actionType(a.getActionType())
                .performedById(a.getPerformedBy().getId())
                .performedByName(a.getPerformedBy().getUserName())
                .fortId(a.getFort() != null ? a.getFort().getId() : null)
                .fortName(a.getFort() != null ? a.getFort().getName() : null)
                .targetType(a.getTargetType())
                .targetId(a.getTargetId())
                .reason(a.getReason())
                .notes(a.getNotes())
                .createdAt(a.getCreatedAt())
                .build();
    }
}