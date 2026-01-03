package com.fortread.backend.auth.security;

import com.fortread.backend.common.exception.ApiException;
import com.fortread.backend.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Collections;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {

        com.fortread.backend.domain.user.entity.User user=userRepository.findByEmail(email)
                .orElseThrow(()-> new ApiException(
                        "User not found with email: "+email,
                        HttpStatus.NOT_FOUND
                ));

        return new org.springframework.security.core.userdetails.User(
                user.getEmail(),
                "",
                Collections.singletonList(
                        new SimpleGrantedAuthority("ROLE_" + user.getRole().name())
                )
        );
    }
}
