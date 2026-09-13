package com.clinevo.smart_inbox_backend.controller;

import com.clinevo.smart_inbox_backend.service.LiteratureScreeningService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
@RequestMapping("/api/literature")
@CrossOrigin(origins = "http://localhost:4200")
public class LiteratureScreeningController {

    private final LiteratureScreeningService literatureScreeningService;

    public LiteratureScreeningController(
            LiteratureScreeningService literatureScreeningService
    ) {
        this.literatureScreeningService = literatureScreeningService;
    }

    @PostMapping("/screen")
    public ResponseEntity<?> screenArticle(
            @RequestParam("file") MultipartFile file
    ) {
        try {
            return ResponseEntity.ok(
                    literatureScreeningService.screenArticle(file)
            );
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(
                    Map.of(
                            "status", "FAILED",
                            "error", e.getMessage() == null ? "Literature screening failed." : e.getMessage()
                    )
            );
        }
    }

    @PostMapping("/screen-batch")
    public ResponseEntity<?> screenBatch(
            @RequestParam("files") MultipartFile[] files
    ) {
        try {
            return ResponseEntity.ok(
                    literatureScreeningService.screenBatch(files)
            );
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(
                    Map.of(
                            "status", "FAILED",
                            "error", e.getMessage() == null ? "Literature batch screening failed." : e.getMessage()
                    )
            );
        }
    }
}
