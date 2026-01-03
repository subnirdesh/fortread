package com.fortread.backend.auth.service;


import com.fortread.backend.auth.dto.LoginResponse;
import com.fortread.backend.auth.service.impl.AuthServiceImpl;
import com.fortread.backend.common.exception.ApiException;
import com.fortread.backend.domain.user.entity.RefreshToken;
import com.fortread.backend.domain.user.entity.User;
import com.fortread.backend.domain.user.enums.AuthProvider;
import com.fortread.backend.domain.user.enums.Role;
import com.fortread.backend.domain.user.repository.RefreshTokenRepository;
import com.fortread.backend.domain.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.security.oauth2.core.user.OAuth2User;

import java.time.LocalDateTime;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/**
 * Unit tests for AuthService
 *
 * Testing strategy:
 * 1. Test OAuth user processing (create new user)
 * 2. Test OAuth user processing (update existing user)
 * 3. Test token refresh logic
 * 4. Test logout logic
 */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
public class AuthServiceTest {


    @Mock
    private UserRepository userRepository;

    @Mock
    private RefreshTokenRepository refreshTokenRepository;

    @Mock
    private JwtService jwtService;

    @InjectMocks
    private AuthServiceImpl authService;

    private OAuth2User mockOAuth2User;
    private User testUser;



    @BeforeEach
    void setUp() {
        // Creating a mock OAuth2User (what Google sends us)
        mockOAuth2User = mock(OAuth2User.class);
        when(mockOAuth2User.getAttribute("email")).thenReturn("test@example.com");
        when(mockOAuth2User.getAttribute("name")).thenReturn("Test User");
        when(mockOAuth2User.getAttribute("sub")).thenReturn("google-id-123");

        // Creating a test user
        testUser = new User();
        testUser.setId(1L);
        testUser.setEmail("test@example.com");
        testUser.setUserName("Test User");
        testUser.setRole(Role.USER);
        testUser.setProvider(AuthProvider.GOOGLE);
        testUser.setProviderId("google-id-123");
    }

        /**
         * Test 1: Processes OAuth user - NEW user (should create user)
         */
        @Test
        void shouldCreateNewUserFromOAuth() {
            // Given: User doesn't exist in database
            when(userRepository.findByEmail("test@example.com"))
                    .thenReturn(Optional.empty());

            // User will be saved
            when(userRepository.save(any(User.class)))
                    .thenReturn(testUser);

            // Tokens will be generated
            when(jwtService.generateAccessToken(any(User.class)))
                    .thenReturn("access-token-123");
            when(jwtService.generateRefreshToken(any(User.class)))
                    .thenReturn("refresh-token-456");

            // Refresh tokens will be found and deleted (empty list)
            when(refreshTokenRepository.findAllByUser(any(User.class)))
                    .thenReturn(Collections.emptyList());

            // When: Process OAuth user
            LoginResponse tokens = authService.processOAuthUser(mockOAuth2User);

            // Then: Verifying results
            assertNotNull(tokens);
            assertEquals("access-token-123", tokens.accessToken());
            assertEquals("refresh-token-456", tokens.refreshToken());
            assertEquals("test@example.com", tokens.email());
            assertEquals("Test User", tokens.username());

            // Verifying interactions
            verify(userRepository, times(1)).findByEmail("test@example.com");
            verify(userRepository, times(2)).save(any(User.class)); // Once for create, once for lastLogin update
            verify(jwtService, times(1)).generateAccessToken(any(User.class));
            verify(jwtService, times(1)).generateRefreshToken(any(User.class));
            verify(refreshTokenRepository, times(1)).save(any(RefreshToken.class));
        }

    /**
     * Test 2: Processes OAuth user - EXISTING user (should update user)
     */
    @Test
    void shouldUpdateExistingUserFromOAuth() {
        // Given: User already exists in database
        when(userRepository.findByEmail("test@example.com"))
                .thenReturn(Optional.of(testUser));

        when(userRepository.save(any(User.class)))
                .thenReturn(testUser);

        when(jwtService.generateAccessToken(any(User.class)))
                .thenReturn("access-token-123");
        when(jwtService.generateRefreshToken(any(User.class)))
                .thenReturn("refresh-token-456");

        when(refreshTokenRepository.findAllByUser(any(User.class)))
                .thenReturn(Collections.emptyList());

        // When: Process OAuth user
        LoginResponse tokens = authService.processOAuthUser(mockOAuth2User);

        // Then: Verifying results
        assertNotNull(tokens);
        assertEquals("access-token-123", tokens.accessToken());

        // Verifying: User was NOT created again (only saved once for lastLogin update)
        verify(userRepository, times(1)).findByEmail("test@example.com");
        verify(userRepository, times(1)).save(any(User.class)); // Only for lastLogin update
    }

    /**
     * Test 3: Refresh access token - VALID refresh token
     */
    @Test
    void shouldRefreshAccessTokenSuccessfully() {
        // Given: Valid refresh token exists
        RefreshToken refreshToken = RefreshToken.builder()
                .token("refresh-token-456")
                .user(testUser)
                .expiryDate(LocalDateTime.now().plusDays(7))
                .build();

        when(refreshTokenRepository.findByToken("refresh-token-456"))
                .thenReturn(Optional.of(refreshToken));

        when(jwtService.generateAccessToken(any(User.class)))
                .thenReturn("new-access-token-789");

        // When: Refresh token
        Map<String, String> result = authService.refreshAccessToken("refresh-token-456");

        // Then: New access token generated
        assertNotNull(result);
        assertEquals("new-access-token-789", result.get("accessToken"));

        // Verify
        verify(refreshTokenRepository, times(1)).findByToken("refresh-token-456");
        verify(jwtService, times(1)).generateAccessToken(testUser);
    }

    /**
     * Test 4: Refresh access token - EXPIRED refresh token
     */
    @Test
    void shouldRejectExpiredRefreshToken() {
        // Given: Expired refresh token
        RefreshToken expiredToken = RefreshToken.builder()
                .token("expired-token")
                .user(testUser)
                .expiryDate(LocalDateTime.now().minusDays(1)) // Already expired!
                .build();

        when(refreshTokenRepository.findByToken("expired-token"))
                .thenReturn(Optional.of(expiredToken));

        // When & Then: Should throw exception
        ApiException exception = assertThrows(
                ApiException.class,
                () -> authService.refreshAccessToken("expired-token")
        );

        assertEquals("Refresh token expired. Please login again.", exception.getMessage());

        // Verifying: Expired token was deleted
        verify(refreshTokenRepository, times(1)).delete(expiredToken);
    }

    /**
     * Test 5: Refresh access token - INVALID refresh token (not found)
     */
    @Test
    void shouldRejectInvalidRefreshToken() {
        // Given: Token doesn't exist
        when(refreshTokenRepository.findByToken("invalid-token"))
                .thenReturn(Optional.empty());

        // When & Then: Should throw exception
        ApiException exception = assertThrows(
                ApiException.class,
                () -> authService.refreshAccessToken("invalid-token")
        );

        assertEquals("Invalid refresh token", exception.getMessage());
    }

    /**
     * Test 6: Logout - Delete refresh tokens
     */
    @Test
    void shouldLogoutSuccessfully() {
        // Given: User exists
        when(userRepository.findByEmail("test@example.com"))
                .thenReturn(Optional.of(testUser));

        // Existing tokens
        List<RefreshToken> existingTokens = Arrays.asList(
                RefreshToken.builder().token("token1").user(testUser).build(),
                RefreshToken.builder().token("token2").user(testUser).build()
        );

        when(refreshTokenRepository.findAllByUser(testUser))
                .thenReturn(existingTokens);

        // When: Logout
        authService.logout("test@example.com");

        // Then: Verifying tokens were deleted
        verify(userRepository, times(1)).findByEmail("test@example.com");
        verify(refreshTokenRepository, times(1)).deleteByUser(testUser);
    }

    /**
     * Test 7: Logout - User not found
     */
    @Test
    void shouldThrowExceptionWhenLogoutUserNotFound() {
        // Given: User doesn't exist
        when(userRepository.findByEmail("nonexistent@example.com"))
                .thenReturn(Optional.empty());

        // When & Then: Should throw exception
        ApiException exception = assertThrows(
                ApiException.class,
                () -> authService.logout("nonexistent@example.com")
        );

        assertEquals("User not found", exception.getMessage());

        // Verifying : deleteByUser was never called
        verify(refreshTokenRepository, never()).deleteByUser(any());

    }




    /**
     * Test 8: Verifying last login is updated
     */
    @Test
    void shouldUpdateLastLoginTime() {
        // Given: Existing user
        LocalDateTime beforeTest = LocalDateTime.now();

        when(userRepository.findByEmail("test@example.com"))
                .thenReturn(Optional.of(testUser));

        when(userRepository.save(any(User.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        when(jwtService.generateAccessToken(any(User.class)))
                .thenReturn("token");
        when(jwtService.generateRefreshToken(any(User.class)))
                .thenReturn("refresh");

        when(refreshTokenRepository.findAllByUser(any(User.class)))
                .thenReturn(Collections.emptyList());

        // When
        authService.processOAuthUser(mockOAuth2User);

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());

        User savedUser = captor.getValue();
        assertNotNull(savedUser.getLastLogin(), "lastLogin should be updated");
        assertTrue(!savedUser.getLastLogin().isBefore(beforeTest),
                "lastLogin should be after test start");
    }

}


