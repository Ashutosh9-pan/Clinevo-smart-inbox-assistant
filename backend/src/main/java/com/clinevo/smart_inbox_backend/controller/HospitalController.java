package com.clinevo.smart_inbox_backend.controller;

import java.util.Map;

import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;
import org.springframework.web.multipart.MultipartFile;

import com.clinevo.smart_inbox_backend.service.PdfTextExtractorService;

@RestController
@CrossOrigin(origins = "http://localhost:4200")
public class HospitalController {

    private final PdfTextExtractorService extractor;
    private final RestClient ai = RestClient.create("http://localhost:5000");

    public HospitalController(PdfTextExtractorService extractor) {
        this.extractor = extractor;
    }

    @PostMapping("/api/hospital")
    public Object analyze(
            @RequestParam(required = false) MultipartFile file,
            @RequestParam(defaultValue = "") String text) throws Exception {
        String content = file != null ? extractor.extractTextWithPages(file) : text;
        return ai.post().uri("/hospital")
                .header("Content-Type", "application/json")
                .body(Map.of("text", content))
                .retrieve()
                .body(Map.class);
    }

    @PostMapping("/api/ai")
    public Object draft(@RequestParam String text) {
        return ai.post().uri("/ai")
                .header("Content-Type", "application/json")
                .body(Map.of("text", text))
                .retrieve()
                .body(Map.class);
    }
}
