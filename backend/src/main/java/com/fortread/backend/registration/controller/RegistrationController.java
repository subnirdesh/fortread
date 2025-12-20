package com.fortread.backend.registration.controller;

import com.fortread.backend.common.dto.ApiResponse;
import com.fortread.backend.registration.dto.RegistrationRequest;
import com.fortread.backend.registration.dto.RegistrationResponse;
import com.fortread.backend.registration.service.RegistrationService;
import jakarta.validation.Valid;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class RegistrationController {

    private final RegistrationService registrationService;

    /**
     * Registers a new user
     * POST /api/auth/register
     */
    @PostMapping("/register")
    public ResponseEntity<ApiResponse<RegistrationResponse>> register(@Valid @RequestBody RegistrationRequest request){

        RegistrationResponse registrationData=registrationService.registerUser(request);

        ApiResponse<RegistrationResponse> response=ApiResponse.success(
                registrationData,
                "User registered successfully : "+request.userName()
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    /**
     * Verify email with token
     * GET /api/auth/verify?token=xxx
     */
    @GetMapping("/verify")
    public ResponseEntity<ApiResponse<Object>> verifyEmail(@RequestParam String token){
        String message = registrationService.verifyEmail(token);

        ApiResponse<Object> response=ApiResponse.success(
                message
        );

        return ResponseEntity.ok(response);

    }


    /**
     * Resend verification email
     * POST /api/auth/resend-verification
     */
    @PostMapping("/resend-verification")
    public ResponseEntity<ApiResponse<Object>> resendVerification(@RequestParam String email) {

        String message = registrationService.resendVerificationEmail(email);

        ApiResponse<Object> response=ApiResponse.success(
                message
        );

        return ResponseEntity.ok(response);

    }







}
