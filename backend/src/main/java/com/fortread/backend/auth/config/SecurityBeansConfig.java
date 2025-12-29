package com.fortread.backend.auth.config;

import com.fortread.backend.auth.security.CustomUserDetailsService;
import com.fortread.backend.auth.security.JwtAuthenticationFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityBeansConfig {

    private final CustomUserDetailsService customUserDetailsService;

    /**
     * Password encoder - BCrypt is industry standard
     */
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }


    /**
     * Security filter chain - defines security rules
     */
    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http,
    JwtAuthenticationFilter jwtAuthFilter) throws Exception{


        http

                // Disables CSRF (not needed for JWT-based stateless auth
                .csrf(csrf -> csrf.disable())

                // Configure endpoint access rule
                .authorizeHttpRequests(auth -> auth
                        //Public endpoints (no authentication required)
                        .requestMatchers("/api/auth/**").permitAll() // login register

                        // All other endpoints require authentication
                        .anyRequest().authenticated()
                )


                // Stateless session( no cookies , no server-side sessions)
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS))



                // Adds JWT filter before Spring Security's authentication filter
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);


                return http.build();

    }



    /**
     * Authentication manager - required for authentication
     */
    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception{
        return config.getAuthenticationManager();
    }






}
