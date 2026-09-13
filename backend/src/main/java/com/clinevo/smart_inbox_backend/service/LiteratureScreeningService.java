package com.clinevo.smart_inbox_backend.service;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class LiteratureScreeningService {

    private final PdfTextExtractorService pdfTextExtractorService;
    private final AiServiceClient aiServiceClient;

    public LiteratureScreeningService(
            PdfTextExtractorService pdfTextExtractorService,
            AiServiceClient aiServiceClient
    ) {
        this.pdfTextExtractorService = pdfTextExtractorService;
        this.aiServiceClient = aiServiceClient;
    }

    public Map<String, Object> screenArticle(MultipartFile file) throws Exception {
        Map<String, Object> response = new LinkedHashMap<>();

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Article PDF is empty.");
        }

        String fileName = file.getOriginalFilename() == null
                ? "article.pdf"
                : file.getOriginalFilename();

        if (!fileName.toLowerCase(Locale.ROOT).endsWith(".pdf")) {
            throw new IllegalArgumentException("Only PDF files are supported.");
        }

        Map<String, Object> articleMeta =
                pdfTextExtractorService.extractPublishedArticleContent(file);

        boolean articleDetected = Boolean.TRUE.equals(
                articleMeta.get("isPublishedArticle")
        );

        String caseText = String.valueOf(
                articleMeta.getOrDefault("caseText", "")
        ).trim();

        response.put("fileName", fileName);
        response.put("isPublishedArticle", articleDetected);
        response.put(
                "referencesRemoved",
                articleMeta.getOrDefault("referencesRemoved", false)
        );
        response.put(
                "articleReason",
                articleMeta.getOrDefault(
                        "reason",
                        "Article screening reason not stated."
                )
        );

        if (!articleDetected) {
            response.put("screeningDecision", "ARTICLE_NOT_RELEVANT");
            response.put("identifiableCaseCount", 0);
            response.put("cases", List.of());
            return response;
        }

        List<String> caseSections = splitCases(caseText);
        List<Map<String, Object>> cases = new ArrayList<>();

        int caseNumber = 1;

        for (String section : caseSections) {
            String cleaned = section == null ? "" : section.trim();

            if (cleaned.isBlank()) {
                continue;
            }

            Map<String, Object> screeningCase =
                    buildCase(caseNumber, cleaned);

            cases.add(screeningCase);
            caseNumber++;
        }

        response.put("identifiableCaseCount", cases.size());
        response.put("cases", cases);
        response.put(
                "screeningDecision",
                cases.isEmpty()
                        ? "NO_IDENTIFIABLE_CASE"
                        : "IDENTIFIABLE_CASE_FOUND"
        );

        return response;
    }

    public Map<String, Object> screenBatch(MultipartFile[] files)
            throws Exception {

        if (files == null || files.length == 0) {
            throw new IllegalArgumentException(
                    "At least one article PDF is required."
            );
        }

        if (files.length > 10) {
            throw new IllegalArgumentException(
                    "Maximum 10 article PDFs can be screened at once."
            );
        }

        List<Map<String, Object>> results = new ArrayList<>();

        int successful = 0;
        int failed = 0;

        long started = System.nanoTime();

        for (MultipartFile file : files) {
            long documentStarted = System.nanoTime();

            Map<String, Object> item = new LinkedHashMap<>();

            item.put(
                    "fileName",
                    file == null ? "unknown.pdf" : file.getOriginalFilename()
            );

            try {
                Map<String, Object> result = screenArticle(file);

                item.put("status", "SUCCESS");
                item.putAll(result);

                successful++;

            } catch (Exception ex) {
                item.put("status", "FAILED");

                item.put(
                        "error",
                        ex.getMessage() == null
                                ? "Screening failed."
                                : ex.getMessage()
                );

                failed++;
            }

            item.put(
                    "processingTimeMs",
                    (System.nanoTime() - documentStarted) / 1_000_000
            );

            results.add(item);
        }

        long totalMs =
                (System.nanoTime() - started) / 1_000_000;

        Map<String, Object> response = new LinkedHashMap<>();

        response.put(
                "status",
                failed == 0
                        ? "SUCCESS"
                        : successful == 0
                        ? "FAILED"
                        : "PARTIAL_SUCCESS"
        );

        response.put("totalDocuments", files.length);
        response.put("successfulDocuments", successful);
        response.put("failedDocuments", failed);
        response.put("totalProcessingTimeMs", totalMs);

        response.put(
                "averageProcessingTimeMs",
                files.length == 0
                        ? 0
                        : totalMs / (double) files.length
        );

        response.put("documents", results);

        return response;
    }

    private Map<String, Object> buildCase(
            int caseNumber,
            String text
    ) {
        Map<String, Object> item = new LinkedHashMap<>();

        String lower = text.toLowerCase(Locale.ROOT);

        boolean hasPatientIdentitySignal =
                containsAny(
                        lower,
                        "patient",
                        "case",
                        "woman",
                        "man",
                        "female",
                        "male",
                        "participant"
                );

        boolean hasAgeSignal =
                Pattern.compile(
                        "\\b\\d{1,3}[- ]?year[- ]?old\\b"
                )
                .matcher(lower)
                .find();

        boolean hasClinicalEventSignal =
                containsAny(
                        lower,
                        "adverse event",
                        "adverse reaction",
                        "reaction",
                        "developed",
                        "experienced",
                        "symptom",
                        "symptoms",
                        "nausea",
                        "vomiting",
                        "rash",
                        "fever",
                        "pain",
                        "hospital",
                        "hospitalized",
                        "treatment",
                        "diagnosis",
                        "drug",
                        "medication",
                        "medicine",
                        "dose"
                );

        boolean identifiable =
                (hasPatientIdentitySignal && hasClinicalEventSignal)
                        || (hasAgeSignal && hasClinicalEventSignal);

        String summaryText = buildCaseSummary(
                text,
                identifiable
        );

        item.put("caseNumber", caseNumber);
        item.put("identifiablePatientCase", identifiable);

        item.put(
                "screeningDecision",
                identifiable
                        ? "REPORTABLE_CASE_REVIEW"
                        : "NO_IDENTIFIABLE_CASE"
        );

        item.put(
                "relevanceReason",
                identifiable
                        ? "A patient/case is described together with a clinical event or treatment exposure; this article case should be reviewed for reporting relevance."
                        : "The article section does not contain enough patient and clinical-event information to identify a reportable patient case."
        );

        item.put("summary", summaryText);

        item.put(
                "source",
                "Published article patient/case section"
        );

        item.put(
                "caseTextPreview",
                preview(text)
        );

        return item;
    }

    /**
     * Build a case-focused summary without allowing the general inbox
     * classifier wording to create contradictory statements such as
     * "not relevant" for an article case that has already been identified
     * as potentially reportable.
     */
    private String buildCaseSummary(
            String text,
            boolean identifiable
    ) {
        String cleanText =
                stripCaseHeading(text)
                        .replaceAll("\\s+", " ")
                        .trim();

        if (cleanText.isBlank()) {
            return identifiable
                    ? "An identifiable patient case with clinical-event information was detected. Reviewer assessment is recommended."
                    : "No sufficient patient and clinical-event information was identified in this article section.";
        }

        if (identifiable) {
            try {
                Map<String, Object> aiSummary =
                        aiServiceClient.summarizeText(text);

                String candidate =
                        aiSummary == null
                                ? ""
                                : String.valueOf(
                                        aiSummary.getOrDefault(
                                                "summary",
                                                ""
                                        )
                                ).trim();

                if (isUsefulCaseSummary(candidate)) {
                    return normalizeSummary(candidate);
                }

            } catch (Exception ignored) {
                // Deterministic fallback below.
            }

            return buildDeterministicCaseSummary(cleanText);
        }

        try {
            Map<String, Object> aiSummary =
                    aiServiceClient.summarizeText(text);

            String candidate =
                    aiSummary == null
                            ? ""
                            : String.valueOf(
                                    aiSummary.getOrDefault(
                                            "summary",
                                            ""
                                    )
                            ).trim();

            if (isUsefulCaseSummary(candidate)) {
                return normalizeSummary(candidate);
            }

        } catch (Exception ignored) {
            // Deterministic fallback below.
        }

        return "The article section did not provide enough patient and clinical-event detail to identify a reportable case.";
    }

    /**
     * Reject generic summaries produced for the main inbox workflow when
     * they contradict the literature-screening decision.
     */
    private boolean isUsefulCaseSummary(String summary) {
        if (summary == null || summary.isBlank()) {
            return false;
        }

        String normalized =
                summary.toLowerCase(Locale.ROOT);

        String[] contradictoryPhrases = {
                "not relevant",
                "outside the primary smart inbox",
                "outside the healthcare inbox workflow",
                "no patient reaction or adverse event is identified",
                "no safety-report facts are available",
                "no quality-complaint facts are available",
                "no information-request facts are available",
                "therefore classified as not relevant"
        };

        for (String phrase : contradictoryPhrases) {
            if (normalized.contains(phrase)) {
                return false;
            }
        }

        return summary.length() >= 30;
    }

    private String buildDeterministicCaseSummary(
            String text
    ) {
        List<String> sentences =
                splitIntoSentences(text);

        if (sentences.isEmpty()) {
            return preview(text);
        }

        StringBuilder summary = new StringBuilder();

        for (String sentence : sentences) {
            String trimmed = sentence.trim();

            if (trimmed.isBlank()) {
                continue;
            }

            if (summary.length() > 0) {
                summary.append(' ');
            }

            summary.append(trimmed);

            if (summary.length() >= 650) {
                break;
            }

            if (countSentences(summary.toString()) >= 4) {
                break;
            }
        }

        String result = summary.toString().trim();

        if (result.length() > 700) {
            result = result.substring(0, 700).trim() + "...";
        }

        return result.isBlank()
                ? preview(text)
                : result;
    }

    private List<String> splitIntoSentences(
            String text
    ) {
        List<String> sentences = new ArrayList<>();

        String[] raw =
                text.split("(?<=[.!?])\\s+");

        for (String value : raw) {
            String cleaned =
                    value.replaceAll("\\s+", " ").trim();

            if (!cleaned.isBlank()) {
                sentences.add(cleaned);
            }
        }

        return sentences;
    }

    private int countSentences(String text) {
        if (text == null || text.isBlank()) {
            return 0;
        }

        return text
                .split("(?<=[.!?])\\s+")
                .length;
    }

    private String normalizeSummary(
            String summary
    ) {
        String normalized =
                summary.replaceAll("\\s+", " ").trim();

        if (normalized.length() > 900) {
            normalized =
                    normalized.substring(0, 900).trim() + "...";
        }

        return normalized;
    }

    private String stripCaseHeading(
            String text
    ) {
        if (text == null) {
            return "";
        }

        return text.replaceFirst(
                "(?is)^\\s*(?:case|patient)\\s*(?:#|number)?\\s*\\d{1,2}\\s*[:.\\-]?\\s*",
                ""
        ).trim();
    }

    private List<String> splitCases(
            String text
    ) {
        String normalized =
                text == null
                        ? ""
                        : text
                        .replace("\r\n", "\n")
                        .replace("\r", "\n")
                        .trim();

        if (normalized.isBlank()) {
            return List.of();
        }

        Pattern headingPattern =
                Pattern.compile(
                        "(?im)^\\s*(?:case|patient)\\s*(?:#|number)?\\s*(\\d{1,2})\\s*[:.\\-]?\\s*$"
                );

        Matcher matcher =
                headingPattern.matcher(normalized);

        List<Integer> starts =
                new ArrayList<>();

        while (matcher.find()) {
            starts.add(matcher.start());
        }

        /*
         * A plain article section without explicit numbered headings is still
         * treated as one candidate case. This supports single-case reports.
         */
        if (starts.size() < 2) {
            return List.of(normalized);
        }

        List<String> sections =
                new ArrayList<>();

        for (int i = 0; i < starts.size(); i++) {
            int start = starts.get(i);

            int end =
                    i + 1 < starts.size()
                            ? starts.get(i + 1)
                            : normalized.length();

            String section =
                    normalized.substring(start, end).trim();

            if (!section.isBlank()) {
                sections.add(section);
            }
        }

        return sections;
    }

    private boolean containsAny(
            String value,
            String... needles
    ) {
        for (String needle : needles) {
            if (value.contains(needle)) {
                return true;
            }
        }

        return false;
    }

    private String preview(String text) {
        if (text == null) {
            return "";
        }

        String singleLine =
                text.replaceAll("\\s+", " ").trim();

        return singleLine.length() <= 280
                ? singleLine
                : singleLine.substring(0, 280) + "...";
    }
}
