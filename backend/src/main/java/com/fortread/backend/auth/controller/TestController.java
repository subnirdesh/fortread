package com.fortread.backend.auth.controller;

import com.fortread.backend.common.dto.ApiResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

// In a new controller or existing one
@RestController
@RequestMapping("/api/test")
public class TestController {

    @GetMapping("/protected")
    public ResponseEntity<ApiResponse<Map<String, String>>> testProtected(
            @AuthenticationPrincipal UserDetails userDetails) {

        Map<String, String> data = Map.of(
                "message", "You are authenticated!",
                "email", userDetails.getUsername()
        );

        ApiResponse<Map<String, String>> response = ApiResponse.<Map<String, String>>builder()
                .success(true)
                .status(200)
                .message("Protected endpoint accessed")
                .data(data)
                .build();

        return ResponseEntity.ok(response);
    }
}
