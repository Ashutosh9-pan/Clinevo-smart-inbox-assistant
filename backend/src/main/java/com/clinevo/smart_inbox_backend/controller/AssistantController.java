package com.clinevo.smart_inbox_backend.controller;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;

import java.util.Map;

@RestController
@RequestMapping("/api/assistant")
public class AssistantController {

    private final RestClient ai = RestClient.create("http://localhost:5000");

    @PostMapping("/chat")
    public Map<?, ?> chat(@RequestBody Map<String, Object> body) {
        return forward("/chat", body);
    }

    @PostMapping("/second-opinion")
    public Map<?, ?> secondOpinion(@RequestBody Map<String, Object> body) {
        return forward("/second-opinion", body);
    }

    private Map<?, ?> forward(String path, Map<String, Object> body) {
        return ai.post().uri(path).contentType(MediaType.APPLICATION_JSON)
                .body(body).retrieve().body(Map.class);
    }
}
