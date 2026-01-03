package com.fortread.backend.auth.service;


import com.fortread.backend.auth.security.CustomUserDetailsService;
import com.fortread.backend.auth.service.impl.JwtServiceImpl;
import com.fortread.backend.domain.user.entity.User;
import com.fortread.backend.domain.user.enums.AuthProvider;
import com.fortread.backend.domain.user.enums.Role;
import com.fortread.backend.domain.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Unit tests for JwtService
 *
 * Testing strategy:
 * 1. Token generation works
 * 2. Token validation works
 * 3. Email extraction works
 * 4. Expiration detection works
 */

public class JwtServiceTest {


    @Mock
    private UserRepository userRepository;

    private JwtServiceImpl jwtService;
    private User testUser;
    private CustomUserDetailsService userDetailsService;



    // Test configuration
    private static final String TEST_SECRET = "test-secret-key-that-is-at-least-256-bits-long-for-hmac-sha-algorithm";
    private static final long TEST_EXPIRY = 3600000; // 1 hour

    @BeforeEach
    void setUp(){

        MockitoAnnotations.openMocks(this);
        userDetailsService = new CustomUserDetailsService(userRepository);
        
        
        jwtService = new JwtServiceImpl();


        // Injecting test values using ReflectionTestUtils
        // Because @Value annotations don't work in unit tests
        ReflectionTestUtils.setField(jwtService, "secretKey", TEST_SECRET);
        ReflectionTestUtils.setField(jwtService, "accessTokenExpiry", TEST_EXPIRY);
        ReflectionTestUtils.setField(jwtService, "refreshTokenExpiry", TEST_EXPIRY * 2);


        // Creating  test user
        testUser = new User();
        testUser.setEmail("test@example.com");
        testUser.setUserName("Test User");
        testUser.setRole(Role.USER);
        testUser.setProvider(AuthProvider.GOOGLE);


    }

    /**
     * Test 1: Can we generate an access token?
     */
    @Test
    void shouldGenerateAccessToken() {

        String token = jwtService.generateAccessToken(testUser);

        assertNotNull(token,"Token should not be empty");
        assertFalse(token.isEmpty(),"Token should not be empty");
        assertTrue(token.startsWith("eyJ"),"JWT should start with 'eyJ' (Base64 header)");
    }


    /**
     * Test 2: Can we generate a refresh token?
     */
    @Test
    void shouldGenerateRefreshToken() {

        String token = jwtService.generateRefreshToken(testUser);

        // Token should exist
        assertNotNull(token);
        assertFalse(token.isEmpty());
    }

    /**
     * Test 3: Can we extract email from token?
     */
    @Test
    void shouldExtractEmailFromToken() {
        // Given: A valid token
        String token = jwtService.generateAccessToken(testUser);

        // When: Extract email
        String extractedEmail = jwtService.extractUserName(token);

        // Email should match
        assertEquals("test@example.com", extractedEmail,
                "Extracted email should match original");
    }

    /**
     * Test 4: Is a fresh token valid?
     */
    @Test
    void shouldValidateFreshToken() {
        // Given: A fresh token and UserDetails
        String token = jwtService.generateAccessToken(testUser);
        UserDetails userDetails = createUserDetails(testUser.getEmail());

        // When: Validate token
        boolean isValid = jwtService.isTokenValid(token, userDetails);

        // Then: Should be valid
        assertTrue(isValid, "Fresh token should be valid");
    }


    /**
     * Test 5: Does token validation fail for wrong user?
     */
    @Test
    void shouldRejectTokenForWrongUser() {
        // Given: Token for one user, UserDetails for another
        String token = jwtService.generateAccessToken(testUser);
        UserDetails wrongUserDetails = createUserDetails("wrong@example.com");

        // When: Validate token
        boolean isValid = jwtService.isTokenValid(token, wrongUserDetails);

        // Then: Should be invalid
        assertFalse(isValid, "Token should be invalid for wrong user");
    }


    /**
     * Test 6: Does token validation fail for expired token?
     */
    @Test
    void shouldRejectExpiredToken() throws InterruptedException {
        // Given: JwtService with very short expiry
        JwtServiceImpl shortExpiryService = new JwtServiceImpl();
        ReflectionTestUtils.setField(shortExpiryService, "secretKey", TEST_SECRET);
        ReflectionTestUtils.setField(shortExpiryService, "accessTokenExpiry", 1L); // 1ms

        String token = shortExpiryService.generateAccessToken(testUser);

        // Wait for token to expire
        Thread.sleep(10); // Wait 10ms

        // When: Check if expired
        boolean isExpired = shortExpiryService.isTokenExpired(token);

        // Then: Should be expired
        assertTrue(isExpired, "Token should be expired after 10ms");
    }

    /**
     * Test 7: Can we extract role from token claims?
     */
    @Test
    void shouldIncludeRoleInToken() {
        // Given: Generate token
        String token = jwtService.generateAccessToken(testUser);

        // When: Extract claim (we'd need to add this method to JwtService)
        String role = jwtService.extractClaim(token, claims ->
                claims.get("role", String.class)
        );

        // Then: Role should be USER
        assertEquals("USER", role, "Token should contain user role");
    }

    /**
     * Test 8: Does token have correct structure?
     */
    @Test
    void shouldHaveCorrectJwtStructure() {
        // Given: Generate token
        String token = jwtService.generateAccessToken(testUser);

        // Then: JWT has 3 parts separated by dots
        String[] parts = token.split("\\.");
        assertEquals(3, parts.length, "JWT should have 3 parts: header.payload.signature");
    }

    // Helper method to create UserDetails
    private UserDetails createUserDetails(String email) {
        return org.springframework.security.core.userdetails.User
                .withUsername(email)
                .password("")
                .authorities("ROLE_USER")
                .build();
    }

}
