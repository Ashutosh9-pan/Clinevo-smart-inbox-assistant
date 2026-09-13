package com.clinevo.smart_inbox_backend.service;

import com.clinevo.smart_inbox_backend.entity.InboxItem;
import com.clinevo.smart_inbox_backend.repository.InboxItemRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class InboxProcessingService {

    private final InboxItemRepository repository;
    private final PdfTextExtractorService pdfTextExtractorService;
    private final AiServiceClient aiServiceClient;

    private final ObjectMapper objectMapper =
            new ObjectMapper();

    public InboxProcessingService(
            InboxItemRepository repository,
            PdfTextExtractorService pdfTextExtractorService,
            AiServiceClient aiServiceClient
    ) {
        this.repository =
                repository;

        this.pdfTextExtractorService =
                pdfTextExtractorService;

        this.aiServiceClient =
                aiServiceClient;
    }

    // =========================================================
    // PROCESS PDF ATTACHMENT FROM EMAIL
    // =========================================================
    public InboxItem processPdfAttachment(
            byte[] pdfBytes,
            String fileName,
            String sender,
            String subject,
            String emailBody,
            Date receivedDate
    ) throws Exception {

        // -----------------------------------------------------
        // Validate attachment
        // -----------------------------------------------------
        if (pdfBytes == null ||
                pdfBytes.length == 0) {

            throw new IllegalArgumentException(
                    "PDF attachment is empty."
            );
        }

        if (fileName == null ||
                fileName.isBlank()) {

            fileName =
                    "email-attachment.pdf";
        }

        // -----------------------------------------------------
        // Create in-memory MultipartFile
        // -----------------------------------------------------
        MultipartFile multipartFile =
                new ByteArrayMultipartFile(
                        fileName,
                        "application/pdf",
                        pdfBytes
                );

        System.out.println(
                "[PDF] Starting processing: "
                        + fileName
        );

        // =====================================================
        // 1. EXTRACT ORIGINAL PDF TEXT + OCR
        // =====================================================

        String extractedText =
                pdfTextExtractorService
                        .extractTextWithPages(
                                multipartFile
                        );

        if (extractedText == null) {
            extractedText = "";
        }

        // =====================================================
        // 2. PUBLISHED ARTICLE DETECTION
        // =====================================================

        Map<String, Object> articleResult =
                pdfTextExtractorService
                        .extractPublishedArticleContent(
                                multipartFile
                        );

        boolean isPublishedArticle =
                Boolean.TRUE.equals(
                        articleResult.get(
                                "isPublishedArticle"
                        )
                );

        // -----------------------------------------------------
        // Full original text remains preserved.
        // AI may use case-focused text for published articles.
        // -----------------------------------------------------
        String analysisText =
                extractedText;

        if (isPublishedArticle) {

            Object caseText =
                    articleResult.get(
                            "caseText"
                    );

            if (caseText != null) {

                String caseTextString =
                        String.valueOf(
                                caseText
                        ).trim();

                if (!caseTextString.isBlank()) {

                    analysisText =
                            caseTextString;
                }
            }

            System.out.println(
                    "[PDF] Published article detected."
            );

            System.out.println(
                    "[PDF] Using patient/case-focused "
                            + "content for AI analysis."
            );
        }

        // =====================================================
        // 3. AI CLASSIFICATION
        // =====================================================

        System.out.println(
                "[DEBUG] Text sent for classification:\n" + analysisText
        );

        Map<String, Object> aiResult =
                aiServiceClient.classifyText(
                        analysisText
                );

        System.out.println(
                "[DEBUG] AI classification response: " + aiResult
        );

        if (aiResult == null) {

            aiResult =
                    new LinkedHashMap<>();
        }

        String classification =
                safeString(
                        aiResult.get(
                                "classification"
                        ),
                        "NOT_RELEVANT"
                );

        Double confidence =
                parseDouble(
                        aiResult.get(
                                "confidence"
                        )
                );

        String reason =
                safeString(
                        aiResult.get(
                                "reason"
                        ),
                        "AI classification reason not stated."
                );

        // =====================================================
        // 4. AI SUMMARY
        // =====================================================

        Map<String, Object> summaryResult =
                aiServiceClient.summarizeText(
                        analysisText
                );

        if (summaryResult == null) {

            summaryResult =
                    new LinkedHashMap<>();
        }

        String aiSummary =
                safeString(
                        summaryResult.get(
                                "summary"
                        ),
                        "AI summary not available."
                );

        // =====================================================
        // 5. STRUCTURED FACT EXTRACTION
        // =====================================================

        Map<String, Object> extractedFacts =
                aiServiceClient.extractFacts(
                        analysisText
                );

        if (extractedFacts == null) {

            extractedFacts =
                    new LinkedHashMap<>();
        }

        // =====================================================
        // 6. TABLE EXTRACTION
        // =====================================================

        List<Map<String, Object>> extractedTables =
                pdfTextExtractorService.extractTables(
                        multipartFile
                );

        extractedFacts.put(
                "tables",
                extractedTables
        );

        // =====================================================
        // 7. IMAGE DETECTION
        // =====================================================

        List<Map<String, Object>> detectedImages =
                pdfTextExtractorService.detectImages(
                        multipartFile
                );

        extractedFacts.put(
                "images",
                detectedImages
        );

        // =====================================================
        // 8. PUBLISHED ARTICLE METADATA
        // =====================================================

        extractedFacts.put(
                "publishedArticle",
                articleResult
        );

        // =====================================================
        // 9. PROCESSING METADATA
        // =====================================================

        Map<String, Object> processingMetadata =
                new LinkedHashMap<>();

        processingMetadata.put(
                "analysisMode",
                isPublishedArticle
                        ? "PUBLISHED_ARTICLE_CASE_FOCUSED"
                        : "STANDARD_PDF_ANALYSIS"
        );

        processingMetadata.put(
                "ocrSupported",
                true
        );

        processingMetadata.put(
                "tableExtractionSupported",
                true
        );

        processingMetadata.put(
                "imageDetectionSupported",
                true
        );

        processingMetadata.put(
                "humanReviewForImages",
                true
        );

        extractedFacts.put(
                "processing",
                processingMetadata
        );

        // =====================================================
        // 10. SERIALIZE EXTRACTED FACTS AS VALID JSON
        // =====================================================

        String extractedFactsText =
                objectMapper.writeValueAsString(
                        extractedFacts
                );

        // =====================================================
        // 11. SOURCE REFERENCES
        // =====================================================

        int pageCount =
                countPdfPages(
                        extractedText
                );

        String sourceReferences;

        if (pageCount <= 1) {

            sourceReferences =
                    "PDF Page 1";

        } else {

            sourceReferences =
                    "PDF Pages 1-"
                            + pageCount;
        }

        // =====================================================
        // 12. EMAIL RECEIVED DATE
        // =====================================================

        LocalDateTime emailDate =
                null;

        if (receivedDate != null) {

            emailDate =
                    receivedDate
                            .toInstant()
                            .atZone(
                                    ZoneId.systemDefault()
                            )
                            .toLocalDateTime();
        }

        // =====================================================
        // 13. CREATE INBOX ITEM
        // =====================================================

        InboxItem item =
                InboxItem.builder()
                        .sender(
                                sender != null &&
                                        !sender.isBlank()
                                        ? sender
                                        : "Unknown sender"
                        )
                        .subject(
                                subject != null &&
                                        !subject.isBlank()
                                        ? subject
                                        : "(No subject)"
                        )
                        .body(
                                emailBody != null
                                        ? emailBody
                                        : ""
                        )
                        .emailDate(
                                emailDate
                        )
                        .attachmentName(
                                fileName
                        )
                        .attachmentType(
                                "PDF"
                        )
                        .classification(
                                classification
                        )
                        .classificationConfidence(
                                confidence
                        )
                        .classificationReason(
                                reason
                        )
                        .aiSummary(
                                aiSummary
                        )
                        .extractedText(
                                extractedText
                        )
                        .extractedFacts(
                                extractedFactsText
                        )
                        .sourceReferences(
                                sourceReferences
                        )
                        .reviewerDecision(
                                "PENDING"
                        )
                        .build();

        // =====================================================
        // 14. SAVE
        // =====================================================

        InboxItem savedItem =
                repository.save(
                        item
                );

        System.out.println(
                "[PDF] Processing completed."
        );

        System.out.println(
                "[PDF] Inbox ID: "
                        + savedItem.getId()
        );

        System.out.println(
                "[PDF] Classification: "
                        + classification
        );

        System.out.println(
                "[PDF] Confidence: "
                        + confidence
        );

        System.out.println(
                "[PDF] Published article: "
                        + isPublishedArticle
        );

        System.out.println(
                "[PDF] Tables detected: "
                        + extractedTables.size()
        );

        System.out.println(
                "[PDF] Images detected: "
                        + detectedImages.size()
        );

        return savedItem;
    }

    // =========================================================
    // COUNT PDF PAGE MARKERS
    // =========================================================

    private int countPdfPages(
            String extractedText
    ) {

        if (extractedText == null ||
                extractedText.isBlank()) {

            return 1;
        }

        int pages =
                extractedText
                        .split(
                                "--- PDF Page "
                        )
                        .length
                        - 1;

        return Math.max(
                pages,
                1
        );
    }

    // =========================================================
    // SAFE STRING
    // =========================================================

    private String safeString(
            Object value,
            String fallback
    ) {

        if (value == null) {

            return fallback;
        }

        String text =
                String.valueOf(
                        value
                ).trim();

        if (text.isBlank() ||
                "null".equalsIgnoreCase(
                        text
                )) {

            return fallback;
        }

        return text;
    }

    // =========================================================
    // SAFE DOUBLE
    // =========================================================

    private Double parseDouble(
            Object value
    ) {

        if (value == null) {

            return 0.0;
        }

        try {

            return Double.valueOf(
                    String.valueOf(
                            value
                    )
            );

        } catch (Exception e) {

            return 0.0;
        }
    }

    // =========================================================
    // IN-MEMORY MULTIPART FILE
    // =========================================================

    private static class ByteArrayMultipartFile
            implements MultipartFile {

        private final String name;
        private final String contentType;
        private final byte[] content;

        ByteArrayMultipartFile(
                String name,
                String contentType,
                byte[] content
        ) {

            this.name =
                    name;

            this.contentType =
                    contentType;

            this.content =
                    content;
        }

        @Override
        public String getName() {

            return name;
        }

        @Override
        public String getOriginalFilename() {

            return name;
        }

        @Override
        public String getContentType() {

            return contentType;
        }

        @Override
        public boolean isEmpty() {

            return content.length == 0;
        }

        @Override
        public long getSize() {

            return content.length;
        }

        @Override
        public byte[] getBytes() {

            return content;
        }

        @Override
        public InputStream getInputStream() {

            return new ByteArrayInputStream(
                    content
            );
        }

        @Override
        public Resource getResource() {

            return new ByteArrayResource(
                    content
            ) {

                @Override
                public String getFilename() {

                    return name;
                }
            };
        }

        @Override
        public void transferTo(
                File dest
        ) throws IOException {

            Files.write(
                    dest.toPath(),
                    content
            );
        }
    }
}