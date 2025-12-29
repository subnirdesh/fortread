package com.fortread.backend.auth.service.impl;

import com.fortread.backend.auth.service.RegistrationService;
import com.fortread.backend.common.exception.ApiException;
import com.fortread.backend.common.service.email.EmailService;
import com.fortread.backend.auth.security.PasswordService;
import com.fortread.backend.domain.user.entity.User;
import com.fortread.backend.domain.user.repository.UserRepository;
import com.fortread.backend.domain.user.entity.VerificationToken;
import com.fortread.backend.domain.user.repository.VerificationTokenRepository;
import com.fortread.backend.auth.dto.RegistrationRequest;
import com.fortread.backend.auth.dto.RegistrationResponse;
import com.fortread.backend.auth.mapper.RegistrationMapper;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
@Transactional
@RequiredArgsConstructor
public class RegistrationServiceImpl implements RegistrationService {
    private final UserRepository userRepository;
    private final VerificationTokenRepository verificationTokenRepository;
    private final PasswordService passwordService;
    private final EmailService emailService;
    private final RegistrationMapper mapper;

    @Value("${app.base-url:http://localhost:8080}")
    private String baseUrl;

    @Value("${app.verification.expiry-hours:24}")
    private int verificationExpiryHours;


    /**
     * Register a new user and send verification email
     *
     * @param request  RegistrationRequest DTO
     * @return response dto object for registration
     */
    public RegistrationResponse registerUser(RegistrationRequest request){

        // 1. Checks if user already exists ( uses private helper method)
        checkUserExists(request);

        // 2. Encodes  the password
        String encodedPassword=passwordService.encode(request.password());

        // 3. Creates user entity
        User user=mapper.toEntity(request,encodedPassword);
        User savedUser=userRepository.save(user);

        //  4. Generates verification token
        String token = generateVerificationToken(savedUser);

        // 5. Sends verification email
        String verificationLink=baseUrl+"/api/auth/verify?token="+token;
        emailService.sendVerificationEmail(
                savedUser.getEmail(),
                savedUser.getUserName(),
                verificationLink
        );


        return mapper.toResponse(savedUser);

    }

    /**
     * Verify user's email with token
     * @param token the verification token generated
     * @return  success message
     */
    public String verifyEmail(String token) {

        // Finds token
        VerificationToken verificationToken=verificationTokenRepository.findByToken(token)
                .orElseThrow(()-> new ApiException(
                        "Invalid verification token",
                        HttpStatus.UNAUTHORIZED
                        )
                );

        // Checks if already verified
        if(verificationToken.isVerified()){
            return "Email already verified. You can login in now";
        }

        // Checks if token is expired
        if (verificationToken.isExpired()) {
            throw new ApiException(
                    "Verification token has expired. Please request a new one",
                    HttpStatus.UNAUTHORIZED
            );
        }

        // Verifies user
        User user=verificationToken.getUser();
        user.setEnabled(true);
        userRepository.save(user);

        // Marks token as verified
        verificationToken.setVerifiedAt(LocalDateTime.now());
        verificationTokenRepository.save(verificationToken);

        return "Email verified successfully! You can login.";

    }

    /**
     * Resends verification email
     *
     * @param email
     * @return
     */
    public String resendVerificationEmail(String email) {

        // Finds corresponding user
        User user=userRepository.findByEmail(email)
                .orElseThrow(()-> new ApiException(
                        "User not found",
                        HttpStatus.NOT_FOUND
                ));

        // Checks if already verified
        if (user.isEnabled()) {
            return "Email is already verified. You can login now.";
        }

        // Deletes old token if exists
        verificationTokenRepository.findByUser(user).ifPresent(verificationTokenRepository::delete);

        // Generates new token
        String token =generateVerificationToken(user);

        // Sends verification email
        String verificationLink = baseUrl + "/api/auth/verify?token=" + token;
        emailService.sendVerificationEmail(user.getEmail(), user.getUserName(), verificationLink);

        return "Verification email resent successfully. Please check your inbox.";

    }

    private void checkUserExists(RegistrationRequest request) {
        if (userRepository.existsByEmail(request.email())) {
            throw new ApiException(
                    "Email already registered",
                    HttpStatus.CONFLICT
            );
        }

        if (userRepository.existsByUserName(request.userName())) {
            throw new ApiException(
                    "Username already taken",
                    HttpStatus.CONFLICT
            );
        }
    }

    private String generateVerificationToken(User user){
        String token= UUID.randomUUID().toString();

        VerificationToken verificationToken=VerificationToken.builder()
                .token(token)
                .user(user)
                .expiryDate(LocalDateTime.now().plusHours(verificationExpiryHours))
                .build();

        verificationTokenRepository.save(verificationToken);
        return token;
    }


}

