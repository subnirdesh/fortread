package com.fortread.backend.common.service.email;

public interface EmailService {

    void sendVerificationEmail(String to,String username,String verificationLink);


}
