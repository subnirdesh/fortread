package com.fortread.backend.auth.service.impl;


import com.fortread.backend.auth.dto.LoginResponse;
import com.fortread.backend.auth.service.AuthService;
import com.fortread.backend.auth.service.JwtService;
import com.fortread.backend.domain.user.entity.RefreshToken;
import com.fortread.backend.domain.user.entity.User;
import com.fortread.backend.domain.user.enums.AuthProvider;
import com.fortread.backend.domain.user.enums.Role;
import com.fortread.backend.domain.user.repository.RefreshTokenRepository;
import com.fortread.backend.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.HashMap;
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
                .build();

    }

    @Override
    public Map<String, String> refreshAccessToken(String refreshTokenStr) {

        //Finding refresh token in database

    }

    @Override
    public void logout(String email) {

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
        user.setLastLogin(LocalDateTime.now());

        return userRepository.save(user);
    }


    /**
     * Save refresh token to database
     */
    private void saveRefreshToken(User user,String token){

        refreshTokenRepository.deleteByUser(user);

        RefreshToken refreshToken=RefreshToken.builder()
                .token(token)
                .user(user)
                .expiryDate(LocalDateTime.now().plusDays(7))
                .build();

        refreshTokenRepository.save(refreshToken);
    }


}