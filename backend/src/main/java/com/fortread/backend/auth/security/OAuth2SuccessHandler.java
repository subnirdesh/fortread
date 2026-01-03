package com.fortread.backend.auth.security;


import com.fortread.backend.auth.dto.LoginResponse;
import com.fortread.backend.auth.service.AuthService;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.IOException;
import java.util.Map;

/**
 * Custom OAuth2 success handler
 */
@Component
@RequiredArgsConstructor
 public class OAuth2SuccessHandler extends SimpleUrlAuthenticationSuccessHandler {

    private final AuthService authService;

    @Value("${app.oauth2.redirect-uri:http://localhost:5173/oauth2/redirect}")
    private String  redirectUri;


    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response,
                                        Authentication authentication) throws IOException, ServletException {

    // Extracting OAuth2 user inf0 (fromm google)
        OAuth2User oAuth2User= (OAuth2User) authentication.getPrincipal();

        // Processing User and generating JWT tokens
        LoginResponse tokens=authService.processOAuthUser(oAuth2User);

        // Buildling redirect URL with tokens
        String  targetUrl= UriComponentsBuilder.fromUriString(redirectUri)
                .queryParam("accessToken",tokens.accessToken())
                .queryParam("refreshToken",tokens.refreshToken())
                .queryParam("email",tokens.email())
                .queryParam("userName",tokens.username())
                .build()
                .toUriString();

        // Redirecting to React
        getRedirectStrategy().sendRedirect(request,response,targetUrl);


    }
    {



    }

}
