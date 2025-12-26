package com.fortread.backend.auth.service.impl;

import com.fortread.backend.auth.dto.LoginRequest;
import com.fortread.backend.auth.dto.LoginResponse;
import com.fortread.backend.auth.security.CustomUserDetailsService;
import com.fortread.backend.auth.security.PasswordService;
import com.fortread.backend.auth.service.AuthService;
import com.fortread.backend.auth.service.JwtService;
import com.fortread.backend.common.exception.ApiException;
import com.fortread.backend.domain.user.entity.User;
import com.fortread.backend.domain.user.repository.UserRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final PasswordService passwordService;
    private final JwtService jwtService;
    private final CustomUserDetailsService customUserDetailsService;



    /**
     * Login user with email and password
     * Returns JWT tokens on success
     *
     * @param loginRequest
     * @return
     */

    @Transactional
    @Override
    public LoginResponse login(LoginRequest loginRequest) {

        // 1. Finds the user by email
        User user=userRepository.findByEmail(loginRequest.email())
                .orElseThrow(()-> new ApiException(
                        "Invalid email or password",
                        HttpStatus.BAD_REQUEST
                ));

        // 2. Checks if user is verified
        if(!user.isEnabled()){
            throw new ApiException(
                    "Please verify your email before logging in. " +
                            "Check your inbox for verification link.",
                    HttpStatus.UNAUTHORIZED
            );
        }

        // 3. Verifies Password
        if(passwordService.matches(loginRequest.password(),user.getPassword())){
            throw new ApiException(
                    "Invalid email or password",
                    HttpStatus.UNAUTHORIZED
            );
        }

        // 4. Creates UserDetails for JWT generation
        UserDetails userDetails=customUserDetailsService.loadUserByUsername(user.getEmail());

        // 5. Generates JWT tokens
        String accessToken = jwtService.generateAccessToken(userDetails);
        String refreshToken = jwtService.generateRefreshToken(userDetails);

        return new LoginResponse(
                user.getId(),
                user.getEmail(),
                user.getUserName(),
                accessToken,
                refreshToken,
                "Login Successful"
        );

    }
}
