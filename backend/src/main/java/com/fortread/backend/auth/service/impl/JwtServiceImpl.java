package com.fortread.backend.auth.service.impl;

import com.fortread.backend.auth.service.JwtService;
import com.fortread.backend.domain.user.entity.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;
import java.util.function.Function;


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
     *Generates access token from User entity (for OAuth flow)
     */
    @Override
    public String generateAccessToken(User user) {
        Map<String, Object> extraClaims = new HashMap<>();
        extraClaims.put("email",user.getEmail());
        extraClaims.put("role",user.getRole().name());
        return buildToken(extraClaims,user.getEmail(),accessTokenExpiry);
    }

    /**
     * Generates refresh token (long-lived, 7 days)
     * Used to get new access tokens when they expire
     */
    @Override
    public String generateRefreshToken(User user) {
        Map<String, Object> extraClaims = new HashMap<>();
        return buildToken(extraClaims,user.getEmail(),refreshTokenExpiry);

    }


    /**
     *  Builds JWT token with claims
     */
    private String buildToken(Map<String,Object> extraClaims, String subject,
                              long expiration){

        return Jwts.builder()
                .claims(extraClaims)
                .subject(subject)
                .issuedAt(new Date(System.currentTimeMillis()))
                .expiration(new Date(System.currentTimeMillis()+expiration))
                .signWith(getSigningKey())
                .compact();

    }

    /**
     * Extracts username (email) from token
     */
    @Override
    public String extractUserName(String token){ return extractClaim(token,Claims::getSubject);
    }

    /**
     * Extracts expiration date from token
     */
    @Override
    public Date extractExpiration(String token){
        return extractClaim(token,Claims::getExpiration);
    }

    /**
     * Extracts specific claim from token
     */
    @Override
    public <T> T extractClaim(String token, Function<Claims,T> claimsResolver){
        final Claims claims=extractAllClaims(token);
        return claimsResolver.apply(claims);
    }

    /**
     * Extracts all claims from token
     */
    private Claims extractAllClaims(String token){
        return Jwts.parser()
                .verifyWith(getSigningKey())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    /**
     * Checks if token is expired
     *
     */
    @Override
    public boolean isTokenExpired(String token) {
        try {
            Date expiration = extractExpiration(token);
            return expiration.before(new Date());
        } catch (io.jsonwebtoken.ExpiredJwtException e) {
            return true; // token is expired
        }
    }

    /**
     * Validates token
     * Checks if token belongs to user and hasn't expired
     *
     */
    @Override
    public boolean isTokenValid(String token,User user){
        final String userName=extractUserName(token);
        return (userName.equals(user.getEmail())) && !isTokenExpired(token);

    }


    /**
     * Validate token against UserDetails
     */
    @Override
    public boolean isTokenValid(String token, UserDetails userDetails) {
        final String userName = extractUserName(token);
        return (userName.equals(userDetails.getUsername())) && !isTokenExpired(token);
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
