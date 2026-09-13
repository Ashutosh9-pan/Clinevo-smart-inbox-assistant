package com.clinevo.smart_inbox_backend.controller;

import com.clinevo.smart_inbox_backend.service.PdfProcessingQueueService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/processing")
@CrossOrigin(origins = "http://localhost:4200")
public class ProcessingQueueController {

    private final PdfProcessingQueueService processingQueue;

    public ProcessingQueueController(
            PdfProcessingQueueService processingQueue
    ) {
        this.processingQueue = processingQueue;
    }

    @GetMapping("/queue")
    public ResponseEntity<Map<String, Object>> queueStatus() {

        Map<String, Object> response =
                new LinkedHashMap<>();

        response.put("status", "UP");
        response.put(
                "queueDepth",
                processingQueue.getQueueDepth()
        );
        response.put(
                "workerBusy",
                processingQueue.isWorkerBusy()
        );
        response.put(
                "jobsQueued",
                processingQueue.getQueuedCount()
        );
        response.put(
                "jobsCompleted",
                processingQueue.getCompletedCount()
        );
        response.put(
                "jobsFailed",
                processingQueue.getFailedCount()
        );

        return ResponseEntity.ok(response);
    }
}
