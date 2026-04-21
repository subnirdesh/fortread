package com.fortread.backend.forts.service;

import com.fortread.backend.common.exception.ApiException;
import com.fortread.backend.domain.fort.entity.*;
import com.fortread.backend.domain.fort.enums.*;
import com.fortread.backend.domain.fort.repository.*;
import com.fortread.backend.domain.user.entity.User;
import com.fortread.backend.domain.user.enums.Role;
import com.fortread.backend.domain.user.repository.UserRepository;
import com.fortread.backend.forts.dto.*;
import com.fortread.backend.forts.service.impl.ModerationServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.data.domain.*;
import org.springframework.http.HttpStatus;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class ModerationServiceTest {

    @Mock private ReportRepository           reportRepository;
    @Mock private UserStrikeRepository       strikeRepository;
    @Mock private UserBanRepository          banRepository;
    @Mock private ModerationActionRepository actionRepository;
    @Mock private FortRuleRepository         ruleRepository;
    @Mock private FortRepository             fortRepository;
    @Mock private FortMemberRepository       memberRepository;
    @Mock private PostRepository             postRepository;
    @Mock private CommentRepository          commentRepository;
    @Mock private UserRepository             userRepository;

    @InjectMocks
    private ModerationServiceImpl moderationService;

    private static final String MOD_EMAIL   = "mod@example.com";
    private static final String ADMIN_EMAIL = "admin@example.com";
    private static final String FORT_NAME   = "testfort";

    private User   modUser;
    private User   adminUser;
    private User   targetUser;
    private Fort   fort;
    private Post   post;

    @BeforeEach
    void setUp() {
        modUser    = User.builder().id(1L).email(MOD_EMAIL).userName("mod").role(Role.USER).build();
        adminUser  = User.builder().id(2L).email(ADMIN_EMAIL).userName("admin").role(Role.ADMIN).build();
        targetUser = User.builder().id(3L).email("user@example.com").userName("target").role(Role.USER).build();

        fort = Fort.builder()
                .id(10L).name(FORT_NAME).displayName("Test Fort")
                .creator(modUser)
                .build();

        post = Post.builder()
                .id(100L).fort(fort).isRemoved(false).isLocked(false).isPinned(false)
                .build();
    }

    // ── stub helpers ─────────────────────────────────────────────────────────

    private void stubFort()       { when(fortRepository.findByName(FORT_NAME)).thenReturn(Optional.of(fort)); }
    private void stubModUser()    { when(userRepository.findByEmail(MOD_EMAIL)).thenReturn(Optional.of(modUser)); }
    private void stubAdminUser()  { when(userRepository.findByEmail(ADMIN_EMAIL)).thenReturn(Optional.of(adminUser)); }
    private void stubTargetUser() { when(userRepository.findById(targetUser.getId())).thenReturn(Optional.of(targetUser)); }
    private void stubActivePost() { when(postRepository.findActivePost(post.getId())).thenReturn(Optional.of(post)); }

    /**
     * assertModeratorOrAdmin always calls memberRepository.findByFortIdAndUserId for the
     * CALLER — even when they are the fort creator, because the creator check lives inside
     * the .filter() that runs after the DB call, not before it.
     * This helper satisfies that lookup for modUser.
     */
    private FortMember stubModAsMember() {
        FortMember m = FortMember.builder()
                .id(50L).fort(fort).user(modUser).role(MemberRole.MODERATOR)
                .strikeCount(0).isBanned(false).build();
        when(memberRepository.findByFortIdAndUserId(fort.getId(), modUser.getId()))
                .thenReturn(Optional.of(m));
        return m;
    }

    /** Stubs targetUser as a regular MEMBER of the fort. */
    private FortMember stubTargetAsMember(int strikes) {
        FortMember m = FortMember.builder()
                .id(51L).fort(fort).user(targetUser).role(MemberRole.MEMBER)
                .strikeCount(strikes).isBanned(false).build();
        when(memberRepository.findByFortIdAndUserId(fort.getId(), targetUser.getId()))
                .thenReturn(Optional.of(m));
        return m;
    }

    private void stubActionSave() {
        when(actionRepository.save(any(ModerationAction.class)))
                .thenAnswer(inv -> inv.getArgument(0));
    }

    // =========================================================================
    // createReport
    // =========================================================================
    @Nested
    @DisplayName("createReport")
    class CreateReport {

        @Test
        @DisplayName("creates a new report and increments priority of an existing open report")
        void createsReportAndIncrementsExisting() {
            when(userRepository.findByEmail(MOD_EMAIL)).thenReturn(Optional.of(modUser));
            when(reportRepository.existsByReporterIdAndReportTypeAndTargetId(
                    modUser.getId(), ReportType.POST, post.getId())).thenReturn(false);
            when(postRepository.findById(post.getId())).thenReturn(Optional.of(post));

            Report existing = Report.builder().id(99L).priorityScore(2).build();
            when(reportRepository.findOpenReportForTarget(ReportType.POST, post.getId()))
                    .thenReturn(Optional.of(existing));
            // save() is called twice: once for the priority bump, once for the new report
            when(reportRepository.save(any(Report.class)))
                    .thenAnswer(inv -> {
                        Report r = inv.getArgument(0);
                        if (r.getId() == null) {
                            return Report.builder().id(1L).reporter(modUser).fort(fort)
                                    .reportType(ReportType.POST).targetId(post.getId())
                                    .reason(r.getReason()).status(ReportStatus.OPEN).priorityScore(1).build();
                        }
                        return r;
                    });

            CreateReportRequest req = new CreateReportRequest();
            req.setReportType(ReportType.POST);
            req.setTargetId(post.getId());
            req.setReason(ReportReason.SPAM);   // reason is a ReportReason enum, not a plain String
            req.setDescription("Spammy content");

            ReportResponse response = moderationService.createReport(req, MOD_EMAIL);

            assertThat(response.getReportType()).isEqualTo(ReportType.POST);
            assertThat(response.getReason()).isEqualTo(ReportReason.SPAM);
            assertThat(existing.getPriorityScore()).isEqualTo(3); // bumped 2 → 3
        }

        @Test
        @DisplayName("throws CONFLICT when user already reported the same target")
        void duplicateReportThrows() {
            when(userRepository.findByEmail(MOD_EMAIL)).thenReturn(Optional.of(modUser));
            when(reportRepository.existsByReporterIdAndReportTypeAndTargetId(
                    modUser.getId(), ReportType.POST, post.getId())).thenReturn(true);

            CreateReportRequest req = new CreateReportRequest();
            req.setReportType(ReportType.POST);
            req.setTargetId(post.getId());

            assertThatThrownBy(() -> moderationService.createReport(req, MOD_EMAIL))
                    .isInstanceOf(ApiException.class)
                    .hasMessageContaining("already reported")
                    .extracting("status").isEqualTo(HttpStatus.CONFLICT);
        }

        @Test
        @DisplayName("fort is null for USER report type")
        void userReportHasNullFort() {
            when(userRepository.findByEmail(MOD_EMAIL)).thenReturn(Optional.of(modUser));

            CreateReportRequest req = new CreateReportRequest();
            req.setReportType(ReportType.USER);
            req.setTargetId(targetUser.getId());
            req.setReason(ReportReason.HARASSMENT);

            when(reportRepository.existsByReporterIdAndReportTypeAndTargetId(
                    modUser.getId(), ReportType.USER, targetUser.getId())).thenReturn(false);
            when(reportRepository.findOpenReportForTarget(ReportType.USER, targetUser.getId()))
                    .thenReturn(Optional.empty());

            Report saved = Report.builder().id(2L).reporter(modUser).fort(null)
                    .reportType(ReportType.USER).targetId(targetUser.getId())
                    .reason(ReportReason.HARASSMENT).status(ReportStatus.OPEN).priorityScore(1).build();
            when(reportRepository.save(any(Report.class))).thenReturn(saved);

            ReportResponse response = moderationService.createReport(req, MOD_EMAIL);

            assertThat(response.getFortId()).isNull();
            assertThat(response.getFortName()).isNull();
        }
    }

    // =========================================================================
    // resolveReport
    // =========================================================================
    @Nested
    @DisplayName("resolveReport")
    class ResolveReport {

        @Test
        @DisplayName("resolves a report and saves it")
        void resolvesSuccessfully() {
            Report report = Report.builder().id(5L).fort(fort)
                    .reporter(targetUser).reportType(ReportType.POST)
                    .targetId(post.getId()).status(ReportStatus.OPEN).priorityScore(1).build();

            when(reportRepository.findById(5L)).thenReturn(Optional.of(report));
            when(userRepository.findByEmail(MOD_EMAIL)).thenReturn(Optional.of(modUser));
            stubModAsMember(); // assertModeratorOrAdmin always calls memberRepository
            when(reportRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
            stubActionSave();

            ResolveReportRequest req = new ResolveReportRequest();
            req.setStatus(ReportStatus.RESOLVED);
            req.setResolutionNote("Handled");

            ReportResponse response = moderationService.resolveReport(5L, req, MOD_EMAIL);

            assertThat(response.getStatus()).isEqualTo(ReportStatus.RESOLVED);
            assertThat(report.getResolvedBy()).isEqualTo(modUser);
            assertThat(report.getResolutionNote()).isEqualTo("Handled");
        }

        @Test
        @DisplayName("throws NOT_FOUND when report does not exist")
        void reportNotFound() {
            when(reportRepository.findById(999L)).thenReturn(Optional.empty());

            assertThatThrownBy(() ->
                    moderationService.resolveReport(999L, new ResolveReportRequest(), MOD_EMAIL))
                    .isInstanceOf(ApiException.class)
                    .hasMessageContaining("Report not found");
        }
    }

    // =========================================================================
    // issueStrike
    // =========================================================================
    @Nested
    @DisplayName("issueStrike")
    class IssueStrike {

        private IssueStrikeRequest strikeRequest() {
            IssueStrikeRequest r = new IssueStrikeRequest();
            r.setReason("Hostile");
            r.setDescription("Being hostile in comments");
            r.setRelatedReportId(null);
            return r;
        }

        @BeforeEach
        void commonStubs() {
            stubFort();
            stubModUser();
            stubTargetUser();
        }

        @Test
        @DisplayName("issues strike and increments member strike count")
        void issuesStrike() {
            stubModAsMember();               // assertModeratorOrAdmin — caller lookup
            FortMember targetMember = stubTargetAsMember(0); // strike count update

            UserStrike saved = UserStrike.builder()
                    .id(1L).user(targetUser).issuedBy(modUser).fort(fort)
                    .reason("Hostile").description("Being hostile in comments").build();
            when(strikeRepository.save(any())).thenReturn(saved);
            when(memberRepository.save(targetMember)).thenReturn(targetMember);
            stubActionSave();

            UserStrikeResponse response = moderationService.issueStrike(
                    FORT_NAME, targetUser.getId(), strikeRequest(), MOD_EMAIL);

            assertThat(response.getReason()).isEqualTo("Hostile");
            assertThat(targetMember.getStrikeCount()).isEqualTo(1);
            verify(banRepository, never()).save(any());
        }

        @Test
        @DisplayName("auto-bans user when strike count reaches threshold (3)")
        void autoBanOnThreshold() {
            // memberRepository is called for both modUser (permission) and targetUser (strike + ban).
            // Use argument-specific stubs — not a shared helper — so strict-stubs sees both as used.
            FortMember modMember = FortMember.builder()
                    .id(50L).fort(fort).user(modUser).role(MemberRole.MODERATOR).build();
            FortMember targetMember = FortMember.builder()
                    .id(51L).fort(fort).user(targetUser).role(MemberRole.MEMBER)
                    .strikeCount(2).isBanned(false).build();

            when(memberRepository.findByFortIdAndUserId(fort.getId(), modUser.getId()))
                    .thenReturn(Optional.of(modMember));
            when(memberRepository.findByFortIdAndUserId(fort.getId(), targetUser.getId()))
                    .thenReturn(Optional.of(targetMember));

            UserStrike saved = UserStrike.builder()
                    .id(2L).user(targetUser).issuedBy(modUser).fort(fort).reason("Hostile").build();
            when(strikeRepository.save(any())).thenReturn(saved);
            when(memberRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

            UserBan autoBan = UserBan.builder().id(9L).user(targetUser).bannedBy(modUser)
                    .banType(BanType.FORT).fort(fort).isActive(true).build();
            when(banRepository.save(any())).thenReturn(autoBan);
            stubActionSave();

            moderationService.issueStrike(FORT_NAME, targetUser.getId(), strikeRequest(), MOD_EMAIL);

            assertThat(targetMember.getStrikeCount()).isEqualTo(3);
            verify(banRepository).save(any(UserBan.class));
            assertThat(targetMember.getIsBanned()).isTrue();
        }

        @Test
        @DisplayName("throws NOT_FOUND when target is not a member of the fort")
        void targetNotMember() {
            stubModAsMember(); // permission check passes for mod
            when(memberRepository.findByFortIdAndUserId(fort.getId(), targetUser.getId()))
                    .thenReturn(Optional.empty());
            when(strikeRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

            assertThatThrownBy(() ->
                    moderationService.issueStrike(FORT_NAME, targetUser.getId(), strikeRequest(), MOD_EMAIL))
                    .isInstanceOf(ApiException.class)
                    .hasMessageContaining("not a member");
        }
    }

    // =========================================================================
    // banUserFromFort / unbanUserFromFort
    // =========================================================================
    @Nested
    @DisplayName("banUserFromFort and unbanUserFromFort")
    class FortBan {

        @Test
        @DisplayName("bans a user from the fort and marks member as banned")
        void bansUser() {
            stubFort();
            stubModUser();
            stubTargetUser();
            stubModAsMember();                      // assertModeratorOrAdmin — caller
            FortMember targetMember = stubTargetAsMember(0); // performFortBan member update

            BanUserRequest req = new BanUserRequest();
            req.setReason("Toxicity");
            req.setExpiresAt(null);
            req.setRelatedReportId(null);

            UserBan ban = UserBan.builder().id(7L).user(targetUser).bannedBy(modUser)
                    .banType(BanType.FORT).fort(fort).reason("Toxicity").isActive(true).build();
            when(banRepository.save(any())).thenReturn(ban);
            when(memberRepository.save(targetMember)).thenReturn(targetMember);
            stubActionSave();

            UserBanResponse response = moderationService.banUserFromFort(
                    FORT_NAME, targetUser.getId(), req, MOD_EMAIL);

            assertThat(response.getBanType()).isEqualTo(BanType.FORT);
            assertThat(response.getReason()).isEqualTo("Toxicity");
            assertThat(targetMember.getIsBanned()).isTrue();
        }

        @Test
        @DisplayName("unbanUserFromFort deactivates the ban and clears member flag")
        void unbansUser() {
            stubFort();
            stubModUser();
            stubModAsMember(); // assertModeratorOrAdmin — caller

            UserBan activeBan = UserBan.builder().id(8L).user(targetUser).bannedBy(modUser)
                    .banType(BanType.FORT).fort(fort).isActive(true).build();
            FortMember targetMember = stubTargetAsMember(0);
            targetMember.setIsBanned(true);

            when(banRepository.findByUserIdAndFortIdAndIsActive(targetUser.getId(), fort.getId(), true))
                    .thenReturn(Optional.of(activeBan));
            when(banRepository.save(activeBan)).thenReturn(activeBan);
            when(memberRepository.save(targetMember)).thenReturn(targetMember);
            stubActionSave();

            moderationService.unbanUserFromFort(FORT_NAME, targetUser.getId(), MOD_EMAIL);

            assertThat(activeBan.getIsActive()).isFalse();
            assertThat(targetMember.getIsBanned()).isFalse();
        }

        @Test
        @DisplayName("unbanUserFromFort is a no-op when no active ban or member record exists")
        void unbanNoOpWhenNotBanned() {
            stubFort();
            stubModUser();
            stubModAsMember(); // assertModeratorOrAdmin — caller

            when(banRepository.findByUserIdAndFortIdAndIsActive(targetUser.getId(), fort.getId(), true))
                    .thenReturn(Optional.empty());
            // target has no member record either — both ifPresent blocks are skipped
            when(memberRepository.findByFortIdAndUserId(fort.getId(), targetUser.getId()))
                    .thenReturn(Optional.empty());
            stubActionSave();

            assertThatCode(() ->
                    moderationService.unbanUserFromFort(FORT_NAME, targetUser.getId(), MOD_EMAIL))
                    .doesNotThrowAnyException();

            verify(banRepository, never()).save(any());
        }
    }

    // =========================================================================
    // platformBanUser / platformUnbanUser
    // =========================================================================
    @Nested
    @DisplayName("platformBanUser and platformUnbanUser")
    class PlatformBan {

        @Test
        @DisplayName("admin can issue a platform ban")
        void platformBanSuccess() {
            stubAdminUser();
            stubTargetUser();

            BanUserRequest req = new BanUserRequest();
            req.setReason("TOS violation");
            req.setExpiresAt(LocalDateTime.now().plusDays(30));

            UserBan ban = UserBan.builder().id(20L).user(targetUser).bannedBy(adminUser)
                    .banType(BanType.PLATFORM).reason("TOS violation").isActive(true).build();
            when(banRepository.save(any())).thenReturn(ban);
            stubActionSave();

            UserBanResponse response = moderationService.platformBanUser(targetUser.getId(), req, ADMIN_EMAIL);

            assertThat(response.getBanType()).isEqualTo(BanType.PLATFORM);
            assertThat(response.getReason()).isEqualTo("TOS violation");
        }

        @Test
        @DisplayName("non-admin cannot issue a platform ban")
        void platformBanForbiddenForNonAdmin() {
            when(userRepository.findByEmail(MOD_EMAIL)).thenReturn(Optional.of(modUser));

            assertThatThrownBy(() ->
                    moderationService.platformBanUser(targetUser.getId(), new BanUserRequest(), MOD_EMAIL))
                    .isInstanceOf(ApiException.class)
                    .hasMessageContaining("Admin access required")
                    .extracting("status").isEqualTo(HttpStatus.FORBIDDEN);

            verifyNoInteractions(banRepository);
        }
    }

    // =========================================================================
    // Post moderation actions
    // =========================================================================
    @Nested
    @DisplayName("Post moderation actions")
    class PostModeration {

        @BeforeEach
        void commonStubs() {
            stubModUser();
            stubActivePost();
            stubModAsMember(); // assertModeratorOrAdmin always queries memberRepository for the caller
            stubActionSave();
        }

        @Test
        @DisplayName("removePost sets isRemoved, reason, and removedBy")
        void removesPost() {
            when(postRepository.save(post)).thenReturn(post);

            moderationService.removePost(post.getId(), "Hate speech", MOD_EMAIL);

            assertThat(post.getIsRemoved()).isTrue();
            assertThat(post.getRemovedReason()).isEqualTo("Hate speech");
            assertThat(post.getRemovedBy()).isEqualTo(modUser);
        }

        @Test
        @DisplayName("lockPost sets isLocked to true")
        void locksPost() {
            when(postRepository.save(post)).thenReturn(post);

            moderationService.lockPost(post.getId(), MOD_EMAIL);

            assertThat(post.getIsLocked()).isTrue();
        }

        @Test
        @DisplayName("unlockPost sets isLocked to false")
        void unlocksPost() {
            post.setIsLocked(true);
            when(postRepository.save(post)).thenReturn(post);

            moderationService.unlockPost(post.getId(), MOD_EMAIL);

            assertThat(post.getIsLocked()).isFalse();
        }

        @Test
        @DisplayName("pinPost sets isPinned to true")
        void pinsPost() {
            when(postRepository.save(post)).thenReturn(post);

            moderationService.pinPost(post.getId(), MOD_EMAIL);

            assertThat(post.getIsPinned()).isTrue();
        }

        @Test
        @DisplayName("unpinPost sets isPinned to false")
        void unpinsPost() {
            post.setIsPinned(true);
            when(postRepository.save(post)).thenReturn(post);

            moderationService.unpinPost(post.getId(), MOD_EMAIL);

            assertThat(post.getIsPinned()).isFalse();
        }
    }

    // =========================================================================
    // restorePost
    // =========================================================================
    @Nested
    @DisplayName("restorePost")
    class RestorePost {

        @Test
        @DisplayName("clears isRemoved, reason, and removedBy")
        void restoresPost() {
            post.setIsRemoved(true);
            post.setRemovedReason("Old reason");
            post.setRemovedBy(modUser);

            when(postRepository.findById(post.getId())).thenReturn(Optional.of(post));
            when(userRepository.findByEmail(MOD_EMAIL)).thenReturn(Optional.of(modUser));
            stubModAsMember(); // permission check
            when(postRepository.save(post)).thenReturn(post);

            moderationService.restorePost(post.getId(), MOD_EMAIL);

            assertThat(post.getIsRemoved()).isFalse();
            assertThat(post.getRemovedReason()).isNull();
            assertThat(post.getRemovedBy()).isNull();
        }

        @Test
        @DisplayName("throws NOT_FOUND when post does not exist")
        void postNotFound() {
            when(postRepository.findById(999L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> moderationService.restorePost(999L, MOD_EMAIL))
                    .isInstanceOf(ApiException.class)
                    .hasMessageContaining("Post not found");
        }
    }

    // =========================================================================
    // removeComment
    // =========================================================================
    @Nested
    @DisplayName("removeComment")
    class RemoveComment {

        @Test
        @DisplayName("marks comment as removed with reason and moderator")
        void removesComment() {
            Comment comment = Comment.builder().id(200L).post(post).isRemoved(false).build();

            when(commentRepository.findById(200L)).thenReturn(Optional.of(comment));
            when(userRepository.findByEmail(MOD_EMAIL)).thenReturn(Optional.of(modUser));
            stubModAsMember(); // assertModeratorOrAdmin against comment.getPost().getFort()
            when(commentRepository.save(comment)).thenReturn(comment);
            stubActionSave();

            moderationService.removeComment(200L, "Off-topic", MOD_EMAIL);

            assertThat(comment.getIsRemoved()).isTrue();
            assertThat(comment.getRemovedReason()).isEqualTo("Off-topic");
            assertThat(comment.getRemovedBy()).isEqualTo(modUser);
        }

        @Test
        @DisplayName("throws NOT_FOUND when comment does not exist")
        void commentNotFound() {
            when(commentRepository.findById(999L)).thenReturn(Optional.empty());

            assertThatThrownBy(() ->
                    moderationService.removeComment(999L, "reason", MOD_EMAIL))
                    .isInstanceOf(ApiException.class)
                    .hasMessageContaining("Comment not found");
        }
    }

    // =========================================================================
    // appointModerator / removeModerator
    // =========================================================================
    @Nested
    @DisplayName("appointModerator and removeModerator")
    class ModeratorManagement {

        @Test
        @DisplayName("appointModerator sets target member role to MODERATOR")
        void appointsModerator() {
            stubFort();
            stubModUser(); // assertFortCreator — modUser IS the creator, no member lookup needed

            FortMember targetMember = FortMember.builder()
                    .id(60L).fort(fort).user(targetUser).role(MemberRole.MEMBER).build();
            when(userRepository.findByUserName("target")).thenReturn(Optional.of(targetUser));
            when(memberRepository.findByFortIdAndUserId(fort.getId(), targetUser.getId()))
                    .thenReturn(Optional.of(targetMember));
            when(memberRepository.save(targetMember)).thenReturn(targetMember);
            stubActionSave();

            AppointModeratorRequest req = new AppointModeratorRequest();
            req.setUsername("target");

            moderationService.appointModerator(FORT_NAME, req, MOD_EMAIL);

            assertThat(targetMember.getRole()).isEqualTo(MemberRole.MODERATOR);
        }

        @Test
        @DisplayName("removeModerator resets target member role to MEMBER")
        void removesModerator() {
            stubFort();
            stubModUser(); // assertFortCreator — modUser IS the creator

            FortMember targetMember = FortMember.builder()
                    .id(61L).fort(fort).user(targetUser).role(MemberRole.MODERATOR).build();
            when(memberRepository.findByFortIdAndUserId(fort.getId(), targetUser.getId()))
                    .thenReturn(Optional.of(targetMember));
            when(memberRepository.save(targetMember)).thenReturn(targetMember);
            stubActionSave();

            moderationService.removeModerator(FORT_NAME, targetUser.getId(), MOD_EMAIL);

            assertThat(targetMember.getRole()).isEqualTo(MemberRole.MEMBER);
        }

        @Test
        @DisplayName("appointModerator throws NOT_FOUND when username does not exist")
        void appointUsernameNotFound() {
            stubFort();
            stubModUser();
            when(userRepository.findByUserName("ghost")).thenReturn(Optional.empty());

            AppointModeratorRequest req = new AppointModeratorRequest();
            req.setUsername("ghost");

            assertThatThrownBy(() ->
                    moderationService.appointModerator(FORT_NAME, req, MOD_EMAIL))
                    .isInstanceOf(ApiException.class)
                    .hasMessageContaining("User not found");
        }

        @Test
        @DisplayName("non-creator cannot appoint moderator")
        void nonCreatorCannotAppoint() {
            Fort fortWithOtherCreator = Fort.builder().id(10L).name(FORT_NAME)
                    .creator(targetUser).build();
            when(fortRepository.findByName(FORT_NAME)).thenReturn(Optional.of(fortWithOtherCreator));
            when(userRepository.findByEmail(MOD_EMAIL)).thenReturn(Optional.of(modUser));

            assertThatThrownBy(() ->
                    moderationService.appointModerator(FORT_NAME, new AppointModeratorRequest(), MOD_EMAIL))
                    .isInstanceOf(ApiException.class)
                    .extracting("status").isEqualTo(HttpStatus.FORBIDDEN);
        }
    }

    // =========================================================================
    // updateFortSettings
    // =========================================================================
    @Nested
    @DisplayName("updateFortSettings")
    class UpdateFortSettings {

        @Test
        @DisplayName("creator can update all fields including coverImageUrl and rules")
        void creatorUpdatesAll() {
            stubFort();
            stubModUser();
            // assertFortCreatorOrModerator: creator branch returns early before memberRepository

            UpdateFortSettingsRequest req = new UpdateFortSettingsRequest();
            req.setDisplayName("New Name");
            req.setDescription("New Desc");
            req.setCoverImageUrl("https://example.com/cover.png");

            FortRuleRequest ruleDto = new FortRuleRequest();
            ruleDto.setRuleNumber(1);
            ruleDto.setTitle("Be nice");
            ruleDto.setDescription("Treat others well");
            req.setRules(List.of(ruleDto));


            when(ruleRepository.saveAll(any())).thenReturn(List.of());
            when(fortRepository.save(fort)).thenReturn(fort);

            moderationService.updateFortSettings(FORT_NAME, req, MOD_EMAIL);

            assertThat(fort.getDisplayName()).isEqualTo("New Name");
            assertThat(fort.getDescription()).isEqualTo("New Desc");
            assertThat(fort.getCoverImageUrl()).isEqualTo("https://example.com/cover.png");
            verify(ruleRepository).deleteByFortId(fort.getId());
            verify(ruleRepository).saveAll(any());
        }

        @Test
        @DisplayName("moderator cannot update coverImageUrl or rules")
        void moderatorCannotUpdateCreatorOnlyFields() {
            Fort fortWithOtherCreator = Fort.builder().id(10L).name(FORT_NAME)
                    .creator(targetUser).build();
            when(fortRepository.findByName(FORT_NAME)).thenReturn(Optional.of(fortWithOtherCreator));
            when(userRepository.findByEmail(MOD_EMAIL)).thenReturn(Optional.of(modUser));

            FortMember modMember = FortMember.builder()
                    .id(62L).fort(fortWithOtherCreator).user(modUser).role(MemberRole.MODERATOR).build();
            when(memberRepository.findByFortIdAndUserId(fortWithOtherCreator.getId(), modUser.getId()))
                    .thenReturn(Optional.of(modMember));

            UpdateFortSettingsRequest req = new UpdateFortSettingsRequest();
            req.setDisplayName("New Name");
            req.setCoverImageUrl("https://example.com/cover.png");
            FortRuleRequest ruleDto = new FortRuleRequest();
            ruleDto.setRuleNumber(1); ruleDto.setTitle("Rule"); ruleDto.setDescription("Desc");
            req.setRules(List.of(ruleDto));

            when(fortRepository.save(fortWithOtherCreator)).thenReturn(fortWithOtherCreator);

            moderationService.updateFortSettings(FORT_NAME, req, MOD_EMAIL);

            assertThat(fortWithOtherCreator.getCoverImageUrl()).isNull();
            verify(ruleRepository, never()).deleteByFortId(any());
            verify(ruleRepository, never()).saveAll(any());
            assertThat(fortWithOtherCreator.getDisplayName()).isEqualTo("New Name");
        }

        @Test
        @DisplayName("non-moderator cannot update fort settings")
        void nonModeratorForbidden() {
            Fort fortWithOtherCreator = Fort.builder().id(10L).name(FORT_NAME)
                    .creator(targetUser).build();
            when(fortRepository.findByName(FORT_NAME)).thenReturn(Optional.of(fortWithOtherCreator));
            when(userRepository.findByEmail(MOD_EMAIL)).thenReturn(Optional.of(modUser));
            when(memberRepository.findByFortIdAndUserId(fortWithOtherCreator.getId(), modUser.getId()))
                    .thenReturn(Optional.empty());

            assertThatThrownBy(() ->
                    moderationService.updateFortSettings(FORT_NAME, new UpdateFortSettingsRequest(), MOD_EMAIL))
                    .isInstanceOf(ApiException.class)
                    .extracting("status").isEqualTo(HttpStatus.FORBIDDEN);

            verify(fortRepository, never()).save(any());
        }
    }

    // =========================================================================
    // Permission guards
    // =========================================================================
    @Nested
    @DisplayName("Permission guards")
    class PermissionGuards {

        @Test
        @DisplayName("ADMIN role short-circuits before any memberRepository call")
        void adminBypassesModCheck() {
            stubAdminUser();
            when(postRepository.findActivePost(post.getId())).thenReturn(Optional.of(post));
            when(postRepository.save(post)).thenReturn(post);
            stubActionSave();

            assertThatCode(() ->
                    moderationService.removePost(post.getId(), "Admin removal", ADMIN_EMAIL))
                    .doesNotThrowAnyException();

            verify(memberRepository, never()).findByFortIdAndUserId(any(), any());
        }

        @Test
        @DisplayName("regular user with no member record cannot removePost")
        void nonModCannotRemovePost() {
            User regularUser = User.builder().id(99L).email("rando@x.com").role(Role.USER).build();
            Fort otherFort = Fort.builder().id(20L).name("otherfort").creator(targetUser).build();
            Post postInOtherFort = Post.builder().id(200L).fort(otherFort).build();

            when(postRepository.findActivePost(postInOtherFort.getId()))
                    .thenReturn(Optional.of(postInOtherFort));
            when(userRepository.findByEmail("rando@x.com")).thenReturn(Optional.of(regularUser));
            when(memberRepository.findByFortIdAndUserId(otherFort.getId(), regularUser.getId()))
                    .thenReturn(Optional.empty());

            assertThatThrownBy(() ->
                    moderationService.removePost(postInOtherFort.getId(), "reason", "rando@x.com"))
                    .isInstanceOf(ApiException.class)
                    .extracting("status").isEqualTo(HttpStatus.FORBIDDEN);
        }
    }
}