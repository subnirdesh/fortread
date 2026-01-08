package com.fortread.backend.auth.service;

import com.fortread.backend.auth.dto.LoginRequest;
import com.fortread.backend.auth.dto.LoginResponse;
import com.fortread.backend.auth.dto.RefreshTokenRequest;
import com.fortread.backend.domain.user.entity.User;
import jakarta.transaction.Transactional;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.oauth2.core.user.OAuth2User;

import java.util.Map;

public interface AuthService {

    LoginResponse processOAuthUser(OAuth2User oAuth2User);
    Map<String, String> refreshAccessToken(RefreshTokenRequest refreshTokenRequest);
    void logout(String email);
    void saveRefreshToken(User user, String token);
}
