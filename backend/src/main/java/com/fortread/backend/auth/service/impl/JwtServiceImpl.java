package com.fortread.backend.auth.service.impl;

import com.fortread.backend.auth.service.JwtService;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;


/**
 * Service for JWT token operations
 * Handles token generation, validation, and extraction
 */

@Service
public class JwtServiceImpl implements JwtService {

    @Value("${app.jwt.secret}")
    private String secretKey;

    @Value("${app.jwt.access-token-expiry}")
    private long accessTokenExpiry;

    @Value("${app.jwt.refresh-token-expiry}")
    private long refreshTokenExpiry;

    /**
     *Generate access token (short-lived, 15 minutes)
     *
     * @param userDetails the
     * @return the access token string
     */
    @Override
    public String generateAccessToken(UserDetails userDetails) {
        Map<String,Object> extraClaims = new HashMap<>();
        reyrun


    }

    @Override
    public String generateRefreshToken(UserDetails userDetails) {
        return "";
    }


    private String buildToken(Map<String,Object> extraClaims, UserDetails userDetails,
                              long expiration){

        return Jwts.builder()
                .claims(extraClaims)
                .subject(userDetails.getUsername())
                .issuedAt(new Date(System.currentTimeMillis()))
                .expiration(new Date(System.currentTimeMillis()+expiration))
                .signWith(getSigningKey())
                .compact();

    }


    public boolean isTokenValid(String toke,UserDetails userDetails){

    }

    /**
     * Gets signing key from secret
     * Uses HMAC-SHA algorithm
     */
    private SecretKey getSigningKey() {
        byte[] keyBytes = secretKey.getBytes();
        return Keys.hmacShaKeyFor(keyBytes);
    }
}
