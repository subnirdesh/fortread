package com.fortread.backend.auth.controller;


import com.fortread.backend.auth.dto.LoginResponse;
import com.fortread.backend.auth.dto.RefreshTokenRequest;
import com.fortread.backend.auth.service.AuthService;
import com.fortread.backend.common.dto.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@CrossOrigin(origins = "http://localhost:5173")
public class AuthController {

    private final AuthService authService;

    /**
     * OAuth2 callback endpoint
     * Spring Security redirects here after successful Google login
     */
    @GetMapping("/oauth2/success")
    public ResponseEntity<ApiResponse<LoginResponse>> oauth2LoginSuccess(@AuthenticationPrincipal OAuth2User oAuth2User){

         LoginResponse tokenswithData =authService.processOAuthUser(oAuth2User);

         ApiResponse<LoginResponse>  response=ApiResponse.success(
                 tokenswithData,
                 "Login successful "
         );

         return ResponseEntity.ok(response);
    }

    /**
     * Refresh access token endpoint
     */
    @PostMapping("/refresh")
    public ResponseEntity<ApiResponse<Map<String,String>>>  refreshToken(@RequestBody RefreshTokenRequest refreshToken){

        Map<String,String> tokenResponse=authService.refreshAccessToken(refreshToken);

        ApiResponse<Map<String,String>> response=ApiResponse.success(
                tokenResponse,
                "Token refreshed successfully"
        );

        return ResponseEntity.ok(response);
    }

    /**
     * Logout endpoint
     */
    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(Authentication authentication){

        if (authentication == null) {
            return ResponseEntity.ok(ApiResponse.success("User already logged out"));
        }

        String email = authentication.getName();

        authService.logout(email);

        return ResponseEntity.ok(ApiResponse.success("Logged out successfully"));
    }










}
