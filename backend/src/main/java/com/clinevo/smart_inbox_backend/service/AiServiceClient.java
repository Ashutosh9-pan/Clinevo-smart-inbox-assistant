package com.clinevo.smart_inbox_backend.service;

import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.Map;

@Service
public class AiServiceClient {

    private final RestClient restClient;

    public AiServiceClient() {
        this.restClient = RestClient.builder()
                .baseUrl("http://localhost:5000")
                .build();
    }

    public Map<String, Object> classifyText(String text) {

        Map<String, String> request = Map.of(
                "text", text
        );

        return restClient.post()
                .uri("/classify")
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .body(Map.class);
    }

    public Map<String, Object> summarizeText(String text) {

    Map<String, String> request = Map.of(
            "text", text
    );
    

    return restClient.post()
            .uri("/summarize")
            .contentType(MediaType.APPLICATION_JSON)
            .body(request)
            .retrieve()
            .body(Map.class);
}
public Map<String, Object> extractFacts(String text) {

    Map<String, String> request = Map.of(
            "text", text
    );

    return restClient.post()
            .uri("/extract")
            .contentType(MediaType.APPLICATION_JSON)
            .body(request)
            .retrieve()
            .body(Map.class);
}
}