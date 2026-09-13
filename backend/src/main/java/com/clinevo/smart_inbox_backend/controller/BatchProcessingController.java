package com.clinevo.smart_inbox_backend.controller;

import com.clinevo.smart_inbox_backend.entity.InboxItem;
import com.clinevo.smart_inbox_backend.service.PdfProcessingQueueService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/batch")
@CrossOrigin(origins = "http://localhost:4200")
public class BatchProcessingController {

    private final PdfProcessingQueueService processingQueue;

    public BatchProcessingController(
            PdfProcessingQueueService processingQueue
    ) {
        this.processingQueue = processingQueue;
    }

    /**
     * Queue and process 1-15 PDFs through the shared in-process worker.
     *
     * The request preserves the existing response contract, while the
     * actual PDF/OCR/AI pipeline runs inside PdfProcessingQueueService.
     */
    @PostMapping(
            value = "/process-pdfs",
            consumes = "multipart/form-data"
    )
    public ResponseEntity<?> processBatch(
            @RequestParam("files")
            MultipartFile[] files
    ) {

        if (files == null || files.length == 0) {
            return ResponseEntity
                    .badRequest()
                    .body(
                            Map.of(
                                    "error",
                                    "At least one PDF file is required."
                            )
                    );
        }

        if (files.length > 15) {
            return ResponseEntity
                    .badRequest()
                    .body(
                            Map.of(
                                    "error",
                                    "Maximum 15 documents can be processed in one batch."
                            )
                    );
        }

        long batchStart = System.nanoTime();

        int queueDepthAtStart =
                processingQueue.getQueueDepth();

        List<Map<String, Object>> results =
                new ArrayList<>();

        int successful = 0;
        int failed = 0;

        for (MultipartFile file : files) {

            Map<String, Object> result =
                    new LinkedHashMap<>();

            String fileName =
                    file == null
                            ? "unnamed-document.pdf"
                            : file.getOriginalFilename();

            if (fileName == null || fileName.isBlank()) {
                fileName = "unnamed-document.pdf";
            }

            long documentStart =
                    System.nanoTime();

            result.put("fileName", fileName);
            result.put(
                    "queueDepthAtSubmit",
                    processingQueue.getQueueDepth()
            );

            try {

                validatePdf(file, fileName);

                InboxItem savedItem =
                        processingQueue.submitAndWait(
                                file.getBytes(),
                                fileName,
                                "Batch Upload",
                                "Batch PDF Processing",
                                "Synthetic batch test document.",
                                new java.util.Date()
                        );

                long elapsedMillis =
                        (
                                System.nanoTime()
                                        - documentStart
                        ) / 1_000_000;

                result.put("status", "SUCCESS");
                result.put("inboxItemId", savedItem.getId());
                result.put("classification", savedItem.getClassification());
                result.put(
                        "confidence",
                        savedItem.getClassificationConfidence()
                );
                result.put("processingTimeMs", elapsedMillis);

                successful++;

            } catch (Exception e) {

                long elapsedMillis =
                        (
                                System.nanoTime()
                                        - documentStart
                        ) / 1_000_000;

                result.put("status", "FAILED");
                result.put("processingTimeMs", elapsedMillis);
                result.put(
                        "error",
                        e.getMessage() != null
                                ? e.getMessage()
                                : "Unknown processing error."
                );

                failed++;
            }

            results.add(result);
        }

        long totalBatchTimeMs =
                (
                        System.nanoTime()
                                - batchStart
                ) / 1_000_000;

        Map<String, Object> response =
                new LinkedHashMap<>();

        response.put(
                "batchStatus",
                failed == 0
                        ? "SUCCESS"
                        : successful == 0
                                ? "FAILED"
                                : "PARTIAL_SUCCESS"
        );

        response.put("totalDocuments", files.length);
        response.put("successfulDocuments", successful);
        response.put("failedDocuments", failed);
        response.put("totalProcessingTimeMs", totalBatchTimeMs);
        response.put(
                "averageProcessingTimeMs",
                files.length > 0
                        ? Math.round(
                                (double) totalBatchTimeMs
                                        / files.length
                        )
                        : 0
        );
        response.put(
                "queueDepthAtStart",
                queueDepthAtStart
        );
        response.put(
                "queueDepthAtEnd",
                processingQueue.getQueueDepth()
        );
        response.put(
                "workerBusy",
                processingQueue.isWorkerBusy()
        );
        response.put("documents", results);

        return ResponseEntity
                .status(
                        failed == files.length
                                ? HttpStatus.INTERNAL_SERVER_ERROR
                                : HttpStatus.OK
                )
                .body(response);
    }

    private void validatePdf(
            MultipartFile file,
            String fileName
    ) {

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException(
                    "File is empty."
            );
        }

        String contentType =
                file.getContentType();

        boolean pdfFile =
                (
                        contentType != null
                                && contentType.equalsIgnoreCase(
                                        "application/pdf"
                                )
                )
                || fileName
                .toLowerCase()
                .endsWith(".pdf");

        if (!pdfFile) {
            throw new IllegalArgumentException(
                    "Only PDF files are supported."
            );
        }
    }
}
