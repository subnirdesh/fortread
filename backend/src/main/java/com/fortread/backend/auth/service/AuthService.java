package com.fortread.backend.auth.service;

import com.fortread.backend.auth.dto.LoginRequest;
import com.fortread.backend.auth.dto.LoginResponse;
import jakarta.transaction.Transactional;
import org.springframework.security.core.userdetails.UserDetailsService;

public interface AuthService {

    LoginResponse login( LoginRequest loginRequest);


}
