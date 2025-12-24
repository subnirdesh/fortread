package com.fortread.backend.auth.service;

import com.fortread.backend.auth.dto.RegistrationRequest;
import com.fortread.backend.auth.dto.RegistrationResponse;
import com.fortread.backend.domain.user.entity.User;

public interface RegistrationService {

    RegistrationResponse registerUser(RegistrationRequest request);
    String verifyEmail(String token);
    String resendVerificationEmail(String email);


}
