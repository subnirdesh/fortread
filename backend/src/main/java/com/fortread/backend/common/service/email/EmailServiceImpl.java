package com.fortread.backend.common.service.email;


import lombok.RequiredArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
@Slf4j
@RequiredArgsConstructor
public class EmailServiceImpl implements EmailService {

    private final JavaMailSender mailSender;

    @Value("${app.email.from}")
    private String fromEmail;

    @Value("${app.email.enabled:false}")
    private boolean emailEnabled;


    @Override
    public void sendVerificationEmail(String to, String username, String verificationLink) {

        // If email disabled, just printing to console
        if (!emailEnabled) {
            log.info("=== EMAIL (Console Only) ===");
            log.info("To: {}", to);
            log.info("Subject: Verify Your Email");
            log.info("Link: {}", verificationLink);
            log.info("============================");
            return;
        }

        try{
            SimpleMailMessage message=new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(to);
            message.setSubject("Verify your Email : fortread");
            message.setText(buildEmailText(username,verificationLink));

            mailSender.send(message);
            log.info("Email sent to: {}", to);
        }catch (Exception e){
            log.error("Failed to send email: {}", e.getMessage());
        }

    }

    private String buildEmailText(String username, String verificationLink) {
        return """
            Hi %s,
            
            Welcome to Fortead! 
            
            Click this link to verify your email:
            %s
            
            This link expires in 24 hours.
            
            If you didn't sign up, ignore this email.
            
            Happy reading!
            Fprtread Team
            """.formatted(username, verificationLink);
    }
}
