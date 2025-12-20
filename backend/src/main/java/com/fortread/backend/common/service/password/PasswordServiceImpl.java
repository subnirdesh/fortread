package com.fortread.backend.common.service.password;

import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

/**
 * BCrypt-based implementation of PasswordService
 */

@Service
@RequiredArgsConstructor
public class PasswordServiceImpl implements PasswordService{
    private final PasswordEncoder encoder;




    @Override
    public String encode(String rawPassword) {
        return encoder.encode(rawPassword);
    }

    @Override
    public boolean matches(String rawPassword, String encodedPassword) {

        if (rawPassword == null || encodedPassword == null) {
            return false;
        }

        return encoder.matches(rawPassword,encodedPassword);
    }

    @Override
    public boolean isValid(String password) {

            if (password == null || password.length() < 8) {
                return false;
            }

            // Checks for at least one uppercase letter
            boolean hasUpperCase = password.chars().anyMatch(Character::isUpperCase);

            // Checks for at least one lowercase letter
            boolean hasLowerCase = password.chars().anyMatch(Character::isLowerCase);

            // Checks for at least one digit
            boolean hasDigit = password.chars().anyMatch(Character::isDigit);

            return hasUpperCase && hasLowerCase && hasDigit;
    }
}
