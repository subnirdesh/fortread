package com.fortread.backend.common.service.password;

/**
 * Service for password operations
 * Provides abstraction over password encoding and validation
 */
public interface PasswordService {

    /**
     * Encodes a raw password using BCrypt
     * @param rawPassword the plain text password
     * @return encoded password
     */
    String encode(String rawPassword);

    /**
     * Checks if raw password matches the encoded password
     * @param rawPassword the plain text password
     * @param encodedPassword the BCrypt encoded password
     * @return true if passwords match
     */
    boolean matches(String rawPassword, String encodedPassword);

    /**
     * Validates password strength
     * @param password the password to validate
     * @return true if password meets requirements
     */
    boolean isValid(String password);



}
