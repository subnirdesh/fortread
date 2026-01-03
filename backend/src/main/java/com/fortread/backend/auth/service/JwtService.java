package com.fortread.backend.auth.service;

import com.fortread.backend.domain.user.entity.User;
import io.jsonwebtoken.Claims;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

import java.util.Date;
import java.util.function.Function;


public interface JwtService {


    String generateAccessToken(User user);
    String generateRefreshToken(User user);
    String extractUserName(String token);
    Date extractExpiration(String token);
    <T> T extractClaim(String token, Function<Claims,T> claimsResolver);
    boolean isTokenExpired(String token);
    boolean isTokenValid(String token,User user);
    boolean isTokenValid(String token, UserDetails userDetails);
}
