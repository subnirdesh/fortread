package com.fortread.backend.auth.service.impl;


import com.fortread.backend.auth.dto.LoginResponse;
import com.fortread.backend.auth.dto.RefreshTokenRequest;
import com.fortread.backend.auth.service.AuthService;
import com.fortread.backend.auth.service.JwtService;
import com.fortread.backend.common.exception.ApiException;
import com.fortread.backend.domain.user.entity.RefreshToken;
import com.fortread.backend.domain.user.entity.User;
import com.fortread.backend.domain.user.enums.AuthProvider;
import com.fortread.backend.domain.user.enums.Role;
import com.fortread.backend.domain.user.repository.RefreshTokenRepository;
import com.fortread.backend.domain.user.repository.UserRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private final  UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final JwtService jwtService;

    /**
     * Processes OAuth2 user - creates or updates user
     */
    @Override
    public LoginResponse processOAuthUser(OAuth2User oAuth2User) {

        String email= oAuth2User.getAttribute("email");
        String name=oAuth2User.getAttribute("name");
        String googleId=oAuth2User.getAttribute("sub");

        // Finding or else creating  user
        User user = userRepository.findByEmail(email)
                .orElseGet(() -> createNewUser(email, name, googleId));

        user.setLastLogin(LocalDateTime.now());

        // saving user
        userRepository.save(user);

        // Generating access and refresh token
        String accessToken= jwtService.generateAccessToken(user);
        String refreshToken=jwtService.generateRefreshToken(user);

        // saving refresh token
        saveRefreshToken(user,refreshToken);

        // returning both tokens
        return LoginResponse.builder()
                .email(user.getEmail())
                .username(user.getUserName())
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .tokenType("Bearer")
                .role(user.getRole().name())
                .build();

    }

    /**
     * Refresh access token using refresh token
     */
    @Override
    @Transactional
    public Map<String, String> refreshAccessToken(RefreshTokenRequest refreshTokenRequest) {

        //Finding refresh token in database
        RefreshToken refreshToken = refreshTokenRepository.findByToken(refreshTokenRequest.getRefreshToken())
                .orElseThrow(() -> new ApiException(
                        "Invalid refresh token",
                        HttpStatus.UNAUTHORIZED
                ));

        // Checking for expiration
        if (refreshToken.isExpired()) {
            refreshTokenRepository.delete(refreshToken);
            throw new ApiException(
                    "Refresh token expired. Please login again.",
                    HttpStatus.UNAUTHORIZED
            );
        }


            // Generate new access token
        User user = userRepository.findById(refreshToken.getUser().getId())
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        String newAccessToken = jwtService.generateAccessToken(user);
        System.out.println("REFRESH HIT for user: " + user.getEmail() + " role: " + user.getRole());


        Map<String, String> response = new HashMap<>();
            response.put("accessToken", newAccessToken);

            return response;
    }


    /**
     * Logouts user - invalidating refresh token
     */
    @Override
    @Transactional
    public void logout(String email) {
        User user=userRepository.findByEmail(email)
                .orElseThrow(() -> new ApiException(
                "User not found",
                HttpStatus.NOT_FOUND
        ));

        // Deleting all refresh tokens for this user
        refreshTokenRepository.deleteByUser(user);
    }


    /**
     * Creates new OAuth user
     */
    private User createNewUser(String email, String name, String googleId) {
        User user= new User();
        user.setEmail(email);
        user.setUserName(name);
        user.setProvider(AuthProvider.GOOGLE);
        user.setProviderId(googleId);
        user.setRole(Role.USER);
        user.setAccountLocked(false);
        user.setLastLogin(LocalDateTime.now());

        return userRepository.save(user);
    }


    /**
     * Save refresh token to database
     */
    @Override
    @Transactional
    public void saveRefreshToken(User user, String token){

        List<RefreshToken> existingTokens = refreshTokenRepository.findAllByUser(user);
        if (!existingTokens.isEmpty()) {
            refreshTokenRepository.deleteAll(existingTokens);
        }

        RefreshToken refreshToken=RefreshToken.builder()
                .token(token)
                .user(user)
                .expiryDate(LocalDateTime.now().plusDays(7))
                .build();

        refreshTokenRepository.save(refreshToken);
    }


}