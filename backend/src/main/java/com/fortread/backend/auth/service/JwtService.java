package com.fortread.backend.auth.service;

import io.jsonwebtoken.Claims;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

import java.util.Date;
import java.util.function.Function;


public interface JwtService {

    String generateAccessToken(UserDetails userDetails);
    String generateRefreshToken(UserDetails userDetails);
    String extractUserName(String token);
    Date extractExpiration(String token);
    <T> T extractClaim(String token, Function<Claims,T> claimsResolver);
    boolean isTokenExpired(String token);
    boolean isTokenValid(String token,UserDetails userDetails);



}
