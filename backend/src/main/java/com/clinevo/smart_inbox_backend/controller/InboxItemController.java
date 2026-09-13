package com.clinevo.smart_inbox_backend.controller;

import com.clinevo.smart_inbox_backend.entity.AuditLog;
import com.clinevo.smart_inbox_backend.entity.InboxItem;
import com.clinevo.smart_inbox_backend.repository.AuditLogRepository;
import com.clinevo.smart_inbox_backend.repository.InboxItemRepository;
import com.clinevo.smart_inbox_backend.service.AiServiceClient;
import com.clinevo.smart_inbox_backend.service.PdfProcessingQueueService;
import com.clinevo.smart_inbox_backend.service.PdfTextExtractorService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/inbox")
@CrossOrigin(origins = "http://localhost:4200")
public class InboxItemController {

    private final InboxItemRepository repository;
    private final AuditLogRepository auditLogRepository;
    private final PdfTextExtractorService pdfTextExtractorService;
    private final AiServiceClient aiServiceClient;
    private final PdfProcessingQueueService processingQueue;

    private final ObjectMapper objectMapper =
            new ObjectMapper();

    public InboxItemController(
            InboxItemRepository repository,
            AuditLogRepository auditLogRepository,
            PdfTextExtractorService pdfTextExtractorService,
            AiServiceClient aiServiceClient,
            PdfProcessingQueueService processingQueue
    ) {
        this.repository = repository;
        this.auditLogRepository = auditLogRepository;
        this.pdfTextExtractorService = pdfTextExtractorService;
        this.aiServiceClient = aiServiceClient;
        this.processingQueue = processingQueue;
    }

    // =========================================================
    // GET ALL INBOX ITEMS
    // =========================================================

    @GetMapping
    public List<InboxItem> getAllItems() {
        return repository.findAll();
    }

    // =========================================================
    // GET SINGLE INBOX ITEM
    // =========================================================

    @GetMapping("/{id}")
    public InboxItem getItem(@PathVariable Long id) {
        return repository.findById(id)
                .orElseThrow(
                        () -> new RuntimeException(
                                "Inbox item not found"
                        )
                );
    }

    // =========================================================
    // CREATE INBOX ITEM
    // =========================================================

    @PostMapping
    public InboxItem createItem(@RequestBody InboxItem item) {
        return repository.save(item);
    }

    // =========================================================
    // PDF UPLOAD
    // =========================================================

    @PostMapping(
            value = "/upload-pdf",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public InboxItem uploadPdf(
            @RequestParam("file") MultipartFile file
    ) {

        if (file == null || file.isEmpty()) {
            throw new RuntimeException(
                    "PDF file is empty."
            );
        }

        String contentType =
                file.getContentType();

        String fileName =
                file.getOriginalFilename();

        if (fileName == null || fileName.isBlank()) {
            fileName = "uploaded-document.pdf";
        }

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
            throw new RuntimeException(
                    "Only PDF files are supported."
            );
        }

        try {

            /*
             * Important queue boundary:
             * copy the MultipartFile bytes before the request returns,
             * then let the dedicated queue worker perform PDF/OCR/AI work.
             */
            byte[] pdfBytes =
                    file.getBytes();

            return processingQueue.submitAndWait(
                    pdfBytes,
                    fileName,
                    "PDF Upload",
                    fileName,
                    "",
                    new Date()
            );

        } catch (Exception e) {

            throw new RuntimeException(
                    "Failed to queue/process PDF with AI: "
                            + e.getMessage(),
                    e
            );
        }
    }

    // =========================================================
    // PDF PAGE EXTRACTION TEST
    // =========================================================

    @PostMapping(
            value = "/extract-pages-test",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public String extractPagesTest(
            @RequestParam("file") MultipartFile file
    ) {

        try {
            return pdfTextExtractorService
                    .extractTextWithPages(file);

        } catch (Exception e) {

            throw new RuntimeException(
                    "Failed to extract PDF pages: "
                            + e.getMessage(),
                    e
            );
        }
    }

    // =========================================================
    // CLASSIFICATION TEST
    // =========================================================

    @PostMapping(
            value = "/classify-test",
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE
    )
    public Map<String, Object> classifyTest(
            @RequestBody Map<String, String> request
    ) {

        String text = request.get("text");

        if (text == null || text.isBlank()) {

            Map<String, Object> response =
                    new HashMap<>();

            response.put(
                    "error",
                    "text is required"
            );

            return response;
        }

        return aiServiceClient.classifyText(text);
    }

    // =========================================================
    // SUMMARY TEST
    // =========================================================

    @PostMapping(
            value = "/summarize-test",
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE
    )
    public Map<String, Object> summarizeTest(
            @RequestBody Map<String, String> request
    ) {

        String text = request.get("text");

        if (text == null || text.isBlank()) {

            Map<String, Object> response =
                    new HashMap<>();

            response.put(
                    "error",
                    "text is required"
            );

            return response;
        }

        return aiServiceClient.summarizeText(text);
    }

    // =========================================================
    // FACT EXTRACTION TEST
    // =========================================================

    @PostMapping(
            value = "/extract-test",
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE
    )
    public Map<String, Object> extractTest(
            @RequestBody Map<String, String> request
    ) {

        String text = request.get("text");

        if (text == null || text.isBlank()) {

            Map<String, Object> response =
                    new HashMap<>();

            response.put(
                    "error",
                    "text is required"
            );

            return response;
        }

        return aiServiceClient.extractFacts(text);
    }

    // =========================================================
    // ACCEPT AI CLASSIFICATION
    // =========================================================

    @PutMapping("/{id}/accept")
    public InboxItem acceptItem(
            @PathVariable Long id
    ) {

        InboxItem item =
                repository.findById(id)
                        .orElseThrow(
                                () -> new RuntimeException(
                                        "Inbox item not found"
                                )
                        );

        String previousDecision =
                item.getReviewerDecision();

        if ("ACCEPTED".equals(
                item.getReviewerDecision()
        )) {
            return item;
        }

        item.setReviewerDecision("ACCEPTED");

        InboxItem updatedItem =
                repository.save(item);

        AuditLog auditLog =
                AuditLog.builder()
                        .inboxItemId(item.getId())
                        .action("ACCEPT")
                        .previousClassification(
                                item.getClassification()
                        )
                        .newClassification(
                                item.getClassification()
                        )
                        .previousDecision(
                                previousDecision
                        )
                        .newDecision("ACCEPTED")
                        .timestamp(
                                LocalDateTime.now()
                        )
                        .details(
                                "Reviewer accepted the AI classification."
                        )
                        .build();

        auditLogRepository.save(auditLog);

        return updatedItem;
    }

    // =========================================================
    // OVERRIDE AI CLASSIFICATION
    // =========================================================

    @PutMapping("/{id}/override")
    public InboxItem overrideItem(
            @PathVariable Long id,
            @RequestParam String classification
    ) {

        InboxItem item =
                repository.findById(id)
                        .orElseThrow(
                                () -> new RuntimeException(
                                        "Inbox item not found"
                                )
                        );

        String previousClassification =
                item.getClassification();

        String previousDecision =
                item.getReviewerDecision();

        item.setClassification(
                classification
        );

        item.setReviewerDecision(
                "OVERRIDDEN"
        );

        InboxItem updatedItem =
                repository.save(item);

        AuditLog auditLog =
                AuditLog.builder()
                        .inboxItemId(item.getId())
                        .action("OVERRIDE")
                        .previousClassification(
                                previousClassification
                        )
                        .newClassification(
                                classification
                        )
                        .previousDecision(
                                previousDecision
                        )
                        .newDecision("OVERRIDDEN")
                        .timestamp(
                                LocalDateTime.now()
                        )
                        .details(
                                "Reviewer overrode the AI classification."
                        )
                        .build();

        auditLogRepository.save(auditLog);

        return updatedItem;
    }

    // =========================================================
    // AUDIT LOGS
    // =========================================================

    @GetMapping("/{id}/audit")
    public List<AuditLog> getAuditLogs(
            @PathVariable Long id
    ) {

        return auditLogRepository
                .findByInboxItemIdOrderByTimestampDesc(id);
    }

    // =========================================================
    // DELETE SINGLE INBOX ITEM
    // =========================================================

    @DeleteMapping("/{id}")
    public void deleteItem(
            @PathVariable Long id
    ) {

        InboxItem item =
                repository.findById(id)
                        .orElseThrow(
                                () -> new RuntimeException(
                                        "Inbox item not found"
                                )
                        );

        auditLogRepository.deleteAll(
                auditLogRepository
                        .findByInboxItemIdOrderByTimestampDesc(
                                id
                        )
        );

        repository.delete(item);
    }

    // =========================================================
    // DELETE ALL INBOX ITEMS
    // =========================================================

    @DeleteMapping("/clear")
    public void deleteAllItems() {

        auditLogRepository.deleteAll();

        repository.deleteAll();
    }
}
