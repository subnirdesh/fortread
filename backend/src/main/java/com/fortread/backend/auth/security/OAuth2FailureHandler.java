package com.fortread.backend.auth.security;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationFailureHandler;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.IOException;

@Component
@RequiredArgsConstructor
public class OAuth2FailureHandler extends SimpleUrlAuthenticationFailureHandler {

    @Value("${app.oauth2.failure-uri:http://localhostL5173/login")
    private String failureUrl;

    @Override
    public void onAuthenticationFailure(HttpServletRequest request, HttpServletResponse response,
                                        AuthenticationException exception) throws IOException, ServletException {

        // Building redirect URL with error message
        String targetUrl= UriComponentsBuilder.fromUriString(failureUrl)
                .queryParam("error","true")
                .queryParam("message","Authentication failed. Please try again. ")
                .build()
                .toUriString();

        // Redirecting to React Login Page
        getRedirectStrategy().sendRedirect(request,response,targetUrl);

    }
}
