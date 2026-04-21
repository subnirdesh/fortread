package com.fortread.backend.forts.service;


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
import com.fortread.backend.forts.service.impl.FortServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.*;
import org.springframework.http.HttpStatus;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("FortServiceImpl")
public class FortServiceTest {

    @Mock FortRepository fortRepository;
    @Mock FortMemberRepository fortMemberRepository;
    @Mock UserRepository userRepository;

    @InjectMocks
    FortServiceImpl fortService;

    private User user;
    private User admin;
    private Fort fort;
    private FortMember creatorMember;
    private FortMember regularMember;

    @BeforeEach
    void setUp() {
        user = User.builder()
                .id(1L)
                .email("user@test.com")
                .userName("testUser")
                .build();

        admin = User.builder()
                .id(2L)
                .email("admin@test.com")
                .userName("adminUser")
                .build();

        fort = Fort.builder()
                .id(10L)
                .name("fort-fantasy")
                .displayName("Fantasy Fortress")
                .description("All things fantasy")
                .fortType(FortType.GENRE)
                .creator(user)
                .status(FortStatus.APPROVED)
                .memberCount(1)
                .postCount(0)
                .build();

        creatorMember = FortMember.builder()
                .id(1L)
                .fort(fort)
                .user(user)
                .role(MemberRole.CREATOR)
                .build();

        regularMember = FortMember.builder()
                .id(2L)
                .fort(fort)
                .user(admin)
                .role(MemberRole.MEMBER)
                .build();
    }

    @Nested
    class CreateFortTests {

        private CreateFortRequest buildRequest() {
            return CreateFortRequest.builder()
                    .name("fantasy")
                    .displayName("Fantasy Fortress")
                    .description("All things fantasy")
                    .fortType(FortType.GENRE)
                    .isPrivate(false)
                    .build();
        }

        @Test
        void createFort_success() {
            when(userRepository.findByEmail("user@test.com")).thenReturn(Optional.of(user));
            when(fortRepository.existsByName("fort-fantasy")).thenReturn(false);
            when(fortRepository.save(any())).thenReturn(fort);
            when(fortMemberRepository.save(any())).thenReturn(creatorMember);
            when(fortMemberRepository.findByFortIdAndUserId(10L, 1L))
                    .thenReturn(Optional.of(creatorMember));

            FortResponse response = fortService.createFort(buildRequest(), "user@test.com");

            assertThat(response.getName()).isEqualTo("fort-fantasy");

            ArgumentCaptor<Fort> fortCaptor = ArgumentCaptor.forClass(Fort.class);
            verify(fortRepository).save(fortCaptor.capture());
            assertThat(fortCaptor.getValue().getStatus()).isEqualTo(FortStatus.PENDING);

            ArgumentCaptor<FortMember> memberCaptor = ArgumentCaptor.forClass(FortMember.class);
            verify(fortMemberRepository).save(memberCaptor.capture());
            assertThat(memberCaptor.getValue().getRole()).isEqualTo(MemberRole.CREATOR);
        }

        @Test
        void createFort_duplicateName() {
            when(userRepository.findByEmail("user@test.com")).thenReturn(Optional.of(user));
            when(fortRepository.existsByName("fort-fantasy")).thenReturn(true);

            assertThatThrownBy(() -> fortService.createFort(buildRequest(), "user@test.com"))
                    .isInstanceOf(ApiException.class)
                    .hasMessageContaining("Fort name already exists");
        }

        @Test
        void createFort_userNotFound() {
            when(userRepository.findByEmail("unknown@test.com")).thenReturn(Optional.empty());

            assertThatThrownBy(() -> fortService.createFort(buildRequest(), "unknown@test.com"))
                    .isInstanceOf(ApiException.class)
                    .hasMessageContaining("User not found");
        }
    }

    @Nested
    class JoinFortTests {

        @Test
        void joinFort_success() {
            when(fortRepository.findByName("fort-fantasy")).thenReturn(Optional.of(fort));
            when(userRepository.findByEmail("admin@test.com")).thenReturn(Optional.of(admin));
            when(fortMemberRepository.existsByFortIdAndUserId(10L, 2L)).thenReturn(false);

            fortService.joinFort("fort-fantasy", "admin@test.com");

            verify(fortMemberRepository).save(any());
            verify(fortRepository).save(any());
        }

        @Test
        void joinFort_pending() {
            fort.setStatus(FortStatus.PENDING);

            when(fortRepository.findByName("fort-fantasy")).thenReturn(Optional.of(fort));
            when(userRepository.findByEmail("admin@test.com")).thenReturn(Optional.of(admin));

            assertThatThrownBy(() -> fortService.joinFort("fort-fantasy", "admin@test.com"))
                    .isInstanceOf(ApiException.class)
                    .hasMessageContaining("Cannot join");
        }

        @Test
        void joinFort_alreadyMember() {
            when(fortRepository.findByName("fort-fantasy")).thenReturn(Optional.of(fort));
            when(userRepository.findByEmail("admin@test.com")).thenReturn(Optional.of(admin));
            when(fortMemberRepository.existsByFortIdAndUserId(10L, 2L)).thenReturn(true);

            assertThatThrownBy(() -> fortService.joinFort("fort-fantasy", "admin@test.com"))
                    .isInstanceOf(ApiException.class)
                    .hasMessageContaining("Already a member");
        }
    }

    @Nested
    class LeaveFortTests {

        @Test
        void leaveFort_success() {
            when(fortRepository.findByName("fort-fantasy")).thenReturn(Optional.of(fort));
            when(userRepository.findByEmail("admin@test.com")).thenReturn(Optional.of(admin));
            when(fortMemberRepository.findByFortIdAndUserId(10L, 2L))
                    .thenReturn(Optional.of(regularMember));

            fortService.leaveFort("fort-fantasy", "admin@test.com");

            verify(fortMemberRepository).delete(regularMember);
        }

        @Test
        void leaveFort_creator() {
            when(fortRepository.findByName("fort-fantasy")).thenReturn(Optional.of(fort));
            when(userRepository.findByEmail("user@test.com")).thenReturn(Optional.of(user));
            when(fortMemberRepository.findByFortIdAndUserId(10L, 1L))
                    .thenReturn(Optional.of(creatorMember));

            assertThatThrownBy(() -> fortService.leaveFort("fort-fantasy", "user@test.com"))
                    .isInstanceOf(ApiException.class)
                    .hasMessageContaining("creator cannot leave");
        }

        @Test
        void leaveFort_notMember() {
            when(fortRepository.findByName("fort-fantasy")).thenReturn(Optional.of(fort));
            when(userRepository.findByEmail("admin@test.com")).thenReturn(Optional.of(admin));
            when(fortMemberRepository.findByFortIdAndUserId(10L, 2L))
                    .thenReturn(Optional.empty());

            assertThatThrownBy(() -> fortService.leaveFort("fort-fantasy", "admin@test.com"))
                    .isInstanceOf(ApiException.class)
                    .hasMessageContaining("Not a member");
        }
    }

    @Nested
    class ApproveFortTests {

        @Test
        void approveFort_success() {

            Fort fort = Fort.builder()
                    .id(10L)
                    .name("fort-fantasy")
                    .displayName("Fantasy Fortress")
                    .description("All things fantasy")
                    .fortType(FortType.GENRE)
                    .creator(user)
                    .status(FortStatus.PENDING)
                    .memberCount(1)
                    .postCount(0)
                    .build();

            when(fortRepository.findById(10L)).thenReturn(Optional.of(fort));
            when(userRepository.findByEmail("admin@test.com")).thenReturn(Optional.of(admin));
            when(fortRepository.save(any(Fort.class))).thenReturn(fort);
            when(fortMemberRepository.findByFortIdAndUserId(anyLong(), anyLong()))
                    .thenReturn(Optional.empty());

            fortService.approveFort(10L, "admin@test.com");

            verify(fortRepository).save(any(Fort.class));
        }

        @Test
        void approveFort_notFound() {
            when(fortRepository.findById(999L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> fortService.approveFort(999L, "admin@test.com"))
                    .isInstanceOf(ApiException.class)
                    .hasMessageContaining("Fort not found");
        }
    }

    @Nested
    class GetFortDetailsTests {

        @Test
        void getFortDetails_notFound() {
            when(fortRepository.findByName("fort-unknown")).thenReturn(Optional.empty());

            assertThatThrownBy(() -> fortService.getFortDetails("fort-unknown", null))
                    .isInstanceOf(ApiException.class)
                    .hasMessageContaining("Fort not found");
        }
    }
}