package com.fortread.backend.auth.controller;

import com.fortread.backend.auth.dto.LoginRequest;
import com.fortread.backend.auth.dto.LoginResponse;
import com.fortread.backend.auth.service.AuthService;
import com.fortread.backend.common.dto.ApiResponse;
import com.fortread.backend.auth.dto.RegistrationRequest;
import com.fortread.backend.auth.dto.RegistrationResponse;
import com.fortread.backend.auth.service.impl.RegistrationServiceImpl;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final RegistrationServiceImpl registrationService;
    private final AuthService authService;

    /**
     * Registers a new user
     * POST /api/auth/register
     */
    @PostMapping("/register")
    public ResponseEntity<ApiResponse<RegistrationResponse>> register(@Valid @RequestBody RegistrationRequest request){

        RegistrationResponse registrationData=registrationService.registerUser(request);

        ApiResponse<RegistrationResponse> response=ApiResponse.success(
                registrationData,
                "User registered successfully : "+request.email()
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }


    /**
     * Resends verification email
     * POST /api/auth/resend-verification
     */
    @PostMapping("register/resend-verification")
    public ResponseEntity<ApiResponse<Object>> resendVerification(@RequestParam String email) {

        String message = registrationService.resendVerificationEmail(email);

        ApiResponse<Object> response=ApiResponse.success(
                message
        );

        return ResponseEntity.ok(response);

    }

    /**
     * Login endpoint
     * POST /api/auth/login
     */
    @PostMapping("login")
    public ResponseEntity<ApiResponse<LoginResponse>> login(@Valid @RequestBody LoginRequest request){
        LoginResponse loginResponse= authService.login(request);

        ApiResponse<LoginResponse> response=ApiResponse.success(
                loginResponse,
                "User login successful: " +request.email()
        );

        return ResponseEntity.ok(response);

    }



    /**
     * Verifies email with token
     * GET /api/auth/verify?token=xxx
     */
    @GetMapping("register/verify")
    public ResponseEntity<ApiResponse<Object>> verifyEmail(@RequestParam String token){
        String message = registrationService.verifyEmail(token);

        ApiResponse<Object> response=ApiResponse.success(
                message
        );

        return ResponseEntity.ok(response);

    }

/**
 * Get current authenticated user
 * GET /api/auth/me
 */
 @GetMapping("/me")
    public ResponseEntity<String> getCurrentUser(){
     Authentication authentication= SecurityContextHolder.getContext().getAuthentication();
     String email=authentication.getName();
     return ResponseEntity.ok("Current user: "+email);
 }

    /**
     * Health check endpoint
     * GET /api/auth/health
     */
    @GetMapping("/health")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("Authentication API is running with JWT!");
    }






}
