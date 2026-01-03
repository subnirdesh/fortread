package com.fortread.backend.integration.googlebooks.config;


import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;

/**
 * Configuration for Google Books API
 */
@Configuration
@ConfigurationProperties(prefix = "app.google-books")
@Getter
@Setter
public class GoogleBooksConfig {

    private String baseUrl="https://www.googleapis.com/books/v1";
    private String apiKey;

    @Bean
    public RestClient googleBookRestClient(){
        return RestClient.builder()
                .baseUrl(baseUrl)
                .build();
    }


}
