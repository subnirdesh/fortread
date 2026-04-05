package com.fortread.backend.books.recommendation.service;

import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.*;

import java.util.*;

@Component
public class PythonRecommendationClient {

    private final RestTemplate restTemplate = new RestTemplate();
    private final String PYTHON_API_URL = "http://localhost:8000/recommend";

    public List<Map<String, Object>> getRecommendations(String query, int k) {

        Map<String, Object> body = new HashMap<>();
        body.put("query", query);
        body.put("k", k);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        HttpEntity<Map<String, Object>> request =
                new HttpEntity<>(body, headers);

        ResponseEntity<Map> response = restTemplate.postForEntity(
                PYTHON_API_URL,
                request,
                Map.class
        );

        return (List<Map<String, Object>>) response.getBody().get("results");
    }
}
