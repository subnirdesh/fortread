package com.fortread.backend.auth.service.impl;

import com.fortread.backend.auth.service.JwtService;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtParser;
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
     *Generates access token (short-lived, 15 minutes)
     *
     * @param userDetails the
     * @return the access token string
     */
    @Override
    public String generateAccessToken(UserDetails userDetails) {
        Map<String,Object> extraClaims = new HashMap<>();
        return buildToken(extraClaims,userDetails,accessTokenExpiry);


    }

    /**
     * Generates refresh token (long-lived, 7 days)
     * Used to get new access tokens when they expire
     */
    @Override
    public String generateRefreshToken(UserDetails userDetails) {
        Map<String, Object> extraClaims = new HashMap<>();
        return buildToken(extraClaims, userDetails, refreshTokenExpiry);

    }


    /**
     *  Build JWT token with claims
     */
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

    /**
     * Extracts username (email) from token
     */
    public String extractUserName(String token){
        return extractClaim(token,Claims::getSubject);
    }

    /**
     * Extracts expiration date from token
     */
    public Date extractExpiration(String token){
        return extractClaim(token,Claims::getExpiration);
    }

    /**
     * Extracts specific claim from token
     */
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
   public boolean isTokenExpired(String token) {
        return extractExpiration(token).before(new Date());
   }

    /**
     * Validates token
     * Checks if token belongs to user and hasn't expired
     *
     */
    public boolean isTokenValid(String token,UserDetails userDetails){
        final String userName=extractUserName(token);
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
