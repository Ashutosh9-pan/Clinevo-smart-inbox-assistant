package com.clinevo.smart_inbox_backend.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.rendering.PDFRenderer;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.pdfbox.pdmodel.graphics.PDXObject;
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class PdfTextExtractorService {

    private static final String TESSERACT_PATH =
            System.getenv().getOrDefault(
                    "TESSERACT_PATH",
                    "C:\\Program Files\\Tesseract-OCR\\tesseract.exe");

    private static final String OCR_LANGUAGE =
            "hin+eng";

    private final ObjectMapper objectMapper =
            new ObjectMapper();

    // =========================================================
    // NORMAL PDF TEXT EXTRACTION
    // =========================================================
    public String extractText(
            MultipartFile file
    ) throws IOException {

        byte[] pdfBytes = file.getBytes();

        try (PDDocument document =
                     Loader.loadPDF(pdfBytes)) {

            PDFTextStripper stripper =
                    new PDFTextStripper();

            return stripper.getText(document);
        }
    }

    // =========================================================
    // PAGE-WISE EXTRACTION
    //
    // Digital:
    //     --- PDF Page X ---
    //
    // Scanned:
    //     --- PDF Page X (OCR) ---
    // =========================================================
    public String extractTextWithPages(
            MultipartFile file
    ) throws IOException {

        byte[] pdfBytes =
                file.getBytes();

        try (PDDocument document =
                     Loader.loadPDF(pdfBytes)) {

            PDFTextStripper stripper =
                    new PDFTextStripper();

            PDFRenderer renderer =
                    new PDFRenderer(document);

            StringBuilder result =
                    new StringBuilder();

            int totalPages =
                    document.getNumberOfPages();

            for (int page = 1;
                 page <= totalPages;
                 page++) {

                // -------------------------------------------------
                // Try normal PDF extraction first
                // -------------------------------------------------
                stripper.setStartPage(page);
                stripper.setEndPage(page);

                String pageText =
                        stripper
                                .getText(document)
                                .trim();

                // -------------------------------------------------
                // Digital PDF
                // -------------------------------------------------
                if (isMeaningfulText(pageText)) {

                    result.append(
                            "--- PDF Page "
                    )
                    .append(page)
                    .append(" ---\n");

                    result.append(
                            pageText
                    )
                    .append("\n");

                } else {

                    // -------------------------------------------------
                    // Scanned / image PDF -> OCR
                    // -------------------------------------------------
                    BufferedImage image =
                            renderer.renderImageWithDPI(
                                    page - 1,
                                    300
                            );

                    String ocrText =
                            performOcr(image);

                    result.append(
                            "--- PDF Page "
                    )
                    .append(page)
                    .append(" (OCR) ---\n");

                    if (!ocrText.isBlank()) {

                        result.append(
                                ocrText
                        )
                        .append("\n");

                    } else {

                        result.append(
                                "[No readable text detected on this page]\n"
                        );
                    }
                }
            }

            return result.toString();
        }
    }

    // =========================================================
    // PUBLISHED ARTICLE DETECTION
    //
    // Detect likely published clinical articles,
    // isolate patient/case material, and remove
    // references/general discussion where possible.
    // =========================================================
    public Map<String, Object> extractPublishedArticleContent(
            MultipartFile file
    ) throws IOException {

        Map<String, Object> result =
                new LinkedHashMap<>();

        String fullText =
                extractTextWithPages(file);

        String normalized =
                fullText == null
                        ? ""
                        : fullText.trim();

        String lower =
                normalized.toLowerCase();

        // ---------------------------------------------------------
        // Article indicators
        // ---------------------------------------------------------
        boolean hasCaseReportSignal =
                lower.contains("case report") ||
                lower.contains("case presentation") ||
                lower.contains("case description") ||
                lower.contains("clinical case") ||
                lower.contains("patient case") ||
                lower.contains("case study");

        boolean hasAcademicStructure =
                lower.contains("abstract") &&
                (
                    lower.contains("introduction") ||
                    lower.contains("background")
                ) &&
                (
                    lower.contains("discussion") ||
                    lower.contains("conclusion")
                ) &&
                (
                    lower.contains("references") ||
                    lower.contains("bibliography")
                );

        boolean hasPatientSignal =
                lower.contains("patient") ||
                lower.contains("female") ||
                lower.contains("male") ||
                lower.contains("symptoms") ||
                lower.contains("adverse event") ||
                lower.contains("treatment") ||
                lower.contains("diagnosis");

        boolean isPublishedArticle =
                hasPatientSignal &&
                (
                    hasCaseReportSignal ||
                    hasAcademicStructure
                );

        result.put(
                "isPublishedArticle",
                isPublishedArticle
        );

        // ---------------------------------------------------------
        // Non-article document
        // ---------------------------------------------------------
        if (!isPublishedArticle) {

            result.put(
                    "caseText",
                    normalized
            );

            result.put(
                    "caseSource",
                    "Full PDF text"
            );

            result.put(
                    "reason",
                    "No strong published clinical article "
                            + "pattern detected."
            );

            result.put(
                    "referencesRemoved",
                    false
            );

            return result;
        }

        // ---------------------------------------------------------
        // Remove reference/bibliography section first
        // ---------------------------------------------------------
        String withoutReferences =
                removeReferencesSection(
                        normalized
                );

        boolean referencesRemoved =
                !withoutReferences.equals(
                        normalized
                );

        // ---------------------------------------------------------
        // Extract case/patient-oriented section
        // ---------------------------------------------------------
        String patientCase =
                extractCaseSection(
                        withoutReferences
                );

        // ---------------------------------------------------------
        // Fallback if no specific case heading found
        // ---------------------------------------------------------
        if (patientCase == null ||
                patientCase.isBlank()) {

            patientCase =
                    withoutReferences;
        }

        result.put(
                "caseText",
                patientCase.trim()
        );

        result.put(
                "caseSource",
                "Published article patient/case section"
        );

        result.put(
                "reason",
                "Published clinical article detected; "
                        + "patient/case content isolated and "
                        + "reference material excluded where possible."
        );

        result.put(
                "referencesRemoved",
                referencesRemoved
        );

        return result;
    }

    // =========================================================
    // REMOVE REFERENCES / BIBLIOGRAPHY
    // =========================================================
    private String removeReferencesSection(
            String text
    ) {

        if (text == null ||
                text.isBlank()) {

            return "";
        }

        String lower =
                text.toLowerCase();

        String[] markers = {
                "\nreferences\n",
                "\nreferences:",
                "\nreference\n",
                "\nbibliography\n",
                "\nbibliography:",
                "\nliterature cited\n"
        };

        int cutPosition =
                -1;

        for (String marker :
                markers) {

            int index =
                    lower.indexOf(marker);

            if (index >= 0 &&
                    (
                        cutPosition < 0 ||
                        index < cutPosition
                    )
            ) {

                cutPosition =
                        index;
            }
        }

        if (cutPosition >= 0) {

            return text.substring(
                    0,
                    cutPosition
            ).trim();
        }

        return text;
    }

    // =========================================================
// EXTRACT CASE / PATIENT SECTION
//
// Uses heading-based boundaries so page markers such as:
//
// --- PDF Page 2 ---
// Discussion
//
// are also handled correctly.
// =========================================================
private String extractCaseSection(
        String text
) {

    if (text == null ||
            text.isBlank()) {

        return "";
    }

    String normalized =
            text.replace("\r\n", "\n")
                .replace("\r", "\n");

    String[] lines =
            normalized.split("\n");

    StringBuilder caseText =
            new StringBuilder();

    boolean insideCase =
            false;

    for (String rawLine : lines) {

        String line =
                rawLine.trim();

        if (line.isBlank()) {
            continue;
        }

        // -----------------------------------------------------
        // Remove PDF page markers
        // -----------------------------------------------------
        String cleanedLine =
                line.replaceFirst(
                        "(?i)^---\\s*PDF\\s*Page\\s+\\d+"
                                + "(?:\\s*\\(OCR\\))?\\s*---\\s*",
                        ""
                )
                .trim();

        if (cleanedLine.isBlank()) {
            continue;
        }

        String lower =
                cleanedLine.toLowerCase();

        // -----------------------------------------------------
        // START ONLY ON AN ACTUAL SECTION HEADING
        //
        // This avoids matching phrases like:
        // "actual patient case when present"
        // -----------------------------------------------------
        boolean isCaseHeading =
                lower.matches(
                        "^(case presentation|"
                                + "case report|"
                                + "case description|"
                                + "clinical case|"
                                + "patient case|"
                                + "case study|"
                                + "patient presentation)\\s*:?$"
                );

        if (!insideCase &&
                isCaseHeading) {

            insideCase = true;
            continue;
        }

        // -----------------------------------------------------
        // If no explicit case heading yet, skip article intro
        // -----------------------------------------------------
        if (!insideCase) {
            continue;
        }

        // -----------------------------------------------------
        // STOP AT NEXT GENERAL SECTION
        // -----------------------------------------------------
        boolean isEndHeading =
                lower.matches(
                        "^(discussion|"
                                + "conclusion|"
                                + "references|"
                                + "reference|"
                                + "bibliography|"
                                + "acknowledgment|"
                                + "acknowledgments)"
                                + "\\s*:?"
                );

        if (isEndHeading) {
            break;
        }

        // -----------------------------------------------------
        // Skip laboratory section heading, but keep actual
        // patient-case narrative before it.
        // -----------------------------------------------------
        boolean isLabHeading =
                lower.matches(
                        "^(laboratory findings|"
                                + "laboratory results|"
                                + "lab findings|"
                                + "lab results)"
                                + "\\s*:?"
                );

        if (isLabHeading) {
            continue;
        }

        // -----------------------------------------------------
        // Stop at laboratory section because the structured
        // table extractor handles those values separately.
        // -----------------------------------------------------
        if (
                lower.startsWith("laboratory findings")
                ||
                lower.startsWith("laboratory results")
                ||
                lower.startsWith("lab findings")
                ||
                lower.startsWith("lab results")
        ) {
            break;
        }

        if (caseText.length() > 0) {
            caseText.append(" ");
        }

        caseText.append(cleanedLine);
    }

    return caseText
            .toString()
            .trim();
}

    // =========================================================
    // PATIENT-FOCUSED FALLBACK
    //
    // Used when an article contains patient content but
    // does not have a standard "Case Presentation" heading.
    // =========================================================
    private String extractPatientFocusedParagraphs(
            String text
    ) {

        if (text == null ||
                text.isBlank()) {

            return "";
        }

        String[] paragraphs =
                text.split(
                        "\\R\\s*\\R"
                );

        StringBuilder result =
                new StringBuilder();

        for (String paragraph :
                paragraphs) {

            String p =
                    paragraph.trim();

            if (p.isBlank()) {
                continue;
            }

            String lower =
                    p.toLowerCase();

            boolean patientFocused =
                    lower.contains("patient") ||
                    lower.contains("case") ||
                    lower.contains("female") ||
                    lower.contains("male") ||
                    lower.contains("symptom") ||
                    lower.contains("diagnosis") ||
                    lower.contains("treatment") ||
                    lower.contains("adverse event");

            boolean generalSection =
                    lower.startsWith(
                            "references"
                    ) ||
                    lower.startsWith(
                            "bibliography"
                    ) ||
                    lower.startsWith(
                            "discussion"
                    ) ||
                    lower.startsWith(
                            "conclusion"
                    );

            if (patientFocused &&
                    !generalSection) {

                if (result.length() > 0) {
                    result.append("\n\n");
                }

                result.append(p);
            }
        }

        if (result.length() == 0) {

            return text.trim();
        }

        return result.toString().trim();
    }

    // =========================================================
    // TABLE EXTRACTION
    //
    // Detects simple PDF tables represented through:
    // 1. Pipe separators
    // 2. Tab separators
    // 3. Multiple-space columns
    // 4. Healthcare lab table format
    // =========================================================
    public List<Map<String, Object>> extractTables(
            MultipartFile file
    ) throws IOException {

        List<Map<String, Object>> tables =
                new ArrayList<>();

        byte[] pdfBytes =
                file.getBytes();

        try (PDDocument document =
                     Loader.loadPDF(pdfBytes)) {

            PDFTextStripper stripper =
                    new PDFTextStripper();

            int totalPages =
                    document.getNumberOfPages();

            for (int page = 1;
                 page <= totalPages;
                 page++) {

                stripper.setStartPage(page);
                stripper.setEndPage(page);

                String pageText =
                        stripper
                                .getText(document)
                                .trim();

                boolean ocrPage =
                        !isMeaningfulText(pageText);

                if (ocrPage) {

                    PDFRenderer renderer =
                            new PDFRenderer(document);

                    BufferedImage image =
                            renderer.renderImageWithDPI(
                                    page - 1,
                                    300
                            );

                    pageText =
                            performOcr(image);
                }

                if (pageText == null ||
                        pageText.isBlank()) {

                    continue;
                }

                List<Map<String, Object>> pageTables =
                        parseTablesFromText(
                                pageText,
                                ocrPage
                                        ? "PDF Page "
                                        + page
                                        + " (OCR)"
                                        : "PDF Page "
                                        + page
                        );

                tables.addAll(
                        pageTables
                );
            }
        }

        return tables;
    }

    // =========================================================
    // PARSE TABLES FROM PAGE TEXT
    // =========================================================
    private List<Map<String, Object>> parseTablesFromText(
            String text,
            String source
    ) {

        List<Map<String, Object>> tables =
                new ArrayList<>();

        String[] lines =
                text.split("\\R");

        List<String[]> currentRows =
                new ArrayList<>();

        for (String rawLine :
                lines) {

            String line =
                    rawLine.trim();

            if (line.isBlank()) {

                flushCurrentTable(
                        currentRows,
                        source,
                        tables
                );

                continue;
            }

            String[] columns =
                    splitTableLine(line);

            if (columns == null ||
                    columns.length < 2) {

                flushCurrentTable(
                        currentRows,
                        source,
                        tables
                );

                continue;
            }

            currentRows.add(
                    columns
            );
        }

        flushCurrentTable(
                currentRows,
                source,
                tables
        );

        return tables;
    }

    // =========================================================
    // DETECT TABLE LINE
    // =========================================================
    private String[] splitTableLine(
            String line
    ) {

        if (line == null ||
                line.isBlank()) {

            return null;
        }

        String trimmed =
                line.trim();

        // -----------------------------------------------------
        // Pipe-separated table
        // -----------------------------------------------------
        if (trimmed.contains("|")) {

            String[] parts =
                    trimmed.split(
                            "\\s*\\|\\s*"
                    );

            List<String> cleaned =
                    new ArrayList<>();

            for (String part :
                    parts) {

                String value =
                        part.trim();

                if (!value.isBlank()) {
                    cleaned.add(value);
                }
            }

            if (cleaned.size() >= 2) {

                return cleaned.toArray(
                        new String[0]
                );
            }
        }

        // -----------------------------------------------------
        // Tab-separated table
        // -----------------------------------------------------
        if (trimmed.contains("\t")) {

            String[] parts =
                    trimmed.split(
                            "\\t+"
                    );

            List<String> cleaned =
                    new ArrayList<>();

            for (String part :
                    parts) {

                String value =
                        part.trim();

                if (!value.isBlank()) {
                    cleaned.add(value);
                }
            }

            if (cleaned.size() >= 2) {

                return cleaned.toArray(
                        new String[0]
                );
            }
        }

        // -----------------------------------------------------
        // Standard healthcare lab table header
        // -----------------------------------------------------
        if (trimmed.matches(
                "(?i)^date\\s+test\\s+result\\s+unit$"
        )) {

            return new String[]{
                    "Date",
                    "Test",
                    "Result",
                    "Unit"
            };
        }

        // -----------------------------------------------------
        // Standard healthcare lab table row
        //
        // Example:
        // 2026-09-02 Hemoglobin 12.8 g/dL
        // -----------------------------------------------------
        java.util.regex.Matcher labMatcher =
                java.util.regex.Pattern
                        .compile(
                                "^(\\d{4}-\\d{2}-\\d{2})\\s+(.+?)\\s+([-+]?\\d+(?:\\.\\d+)?)\\s+([A-Za-zµ/%]+)$"
                        )
                        .matcher(trimmed);

        if (labMatcher.matches()) {

            return new String[]{
                    labMatcher.group(1),
                    labMatcher.group(2).trim(),
                    labMatcher.group(3),
                    labMatcher.group(4)
            };
        }

        // -----------------------------------------------------
        // Multiple-space columns
        // -----------------------------------------------------
        if (trimmed.matches(
                ".*\\S\\s{2,}\\S.*"
        )) {

            String[] parts =
                    trimmed.split(
                            "\\s{2,}"
                    );

            List<String> cleaned =
                    new ArrayList<>();

            for (String part :
                    parts) {

                String value =
                        part.trim();

                if (!value.isBlank()) {
                    cleaned.add(value);
                }
            }

            if (cleaned.size() >= 2) {

                boolean likelyTable =
                        cleaned.size() >= 3 ||
                        hasNumericColumn(cleaned);

                if (likelyTable) {

                    return cleaned.toArray(
                            new String[0]
                    );
                }
            }
        }

        return null;
    }

    // =========================================================
    // NUMERIC COLUMN CHECK
    // =========================================================
    private boolean hasNumericColumn(
            List<String> values
    ) {

        for (String value :
                values) {

            String normalized =
                    value
                            .replace(",", "")
                            .replace("%", "")
                            .trim();

            if (normalized.matches(
                    "[-+]?\\d+(\\.\\d+)?"
            )) {

                return true;
            }
        }

        return false;
    }

    // =========================================================
    // BUILD TABLE OBJECT
    // =========================================================
    private void flushCurrentTable(
            List<String[]> rows,
            String source,
            List<Map<String, Object>> tables
    ) {

        if (rows.size() < 2) {

            rows.clear();
            return;
        }

        String[] header =
                rows.get(0);

        int columnCount =
                header.length;

        if (columnCount < 2) {

            rows.clear();
            return;
        }

        List<String> columns =
                new ArrayList<>();

        for (String column :
                header) {

            String cleanColumn =
                    column.trim();

            if (cleanColumn.isBlank()) {
                cleanColumn = "Column";
            }

            columns.add(
                    cleanColumn
            );
        }

        List<List<String>> tableRows =
                new ArrayList<>();

        for (int i = 1;
             i < rows.size();
             i++) {

            String[] row =
                    rows.get(i);

            if (Math.abs(
                    row.length -
                            columnCount
            ) > 1) {

                continue;
            }

            List<String> normalizedRow =
                    new ArrayList<>();

            for (int c = 0;
                 c < columnCount;
                 c++) {

                if (c < row.length) {

                    normalizedRow.add(
                            row[c].trim()
                    );

                } else {

                    normalizedRow.add(
                            "Not stated"
                    );
                }
            }

            tableRows.add(
                    normalizedRow
            );
        }

        if (tableRows.isEmpty()) {

            rows.clear();
            return;
        }

        Map<String, Object> table =
                new LinkedHashMap<>();

        table.put(
                "columns",
                columns
        );

        table.put(
                "rows",
                tableRows
        );

        table.put(
                "rowCount",
                tableRows.size()
        );

        table.put(
                "columnCount",
                columns.size()
        );

        table.put(
                "source",
                source
        );

        tables.add(
                table
        );

        rows.clear();
    }

    // =========================================================
    // TABLES AS JSON
    // =========================================================
    public String extractTablesAsJson(
            MultipartFile file
    ) throws IOException {

        List<Map<String, Object>> tables =
                extractTables(file);

        try {

            return objectMapper.writeValueAsString(
                    tables
            );

        } catch (Exception e) {

            throw new IOException(
                    "Unable to serialize extracted tables.",
                    e
            );
        }
    }

    // =========================================================
    // DETECT USABLE PDF TEXT
    // =========================================================
    private boolean isMeaningfulText(String text) {

        if (text == null || text.isBlank()) {
            return false;
        }

        int total = text.length();
        int badCharacters = 0;
        int replacementGlyphs = 0;

        for (char c : text.toCharArray()) {

            if (c == '\u0000' || Character.isISOControl(c)) {
                badCharacters++;
            }

            // PDFBox may return missing-font glyphs as square boxes
            // or the Unicode replacement character. Treat these as
            // broken extraction so the OCR fallback is triggered.
            if (c == '\u25A1' || c == '\u25A0' || c == '\uFFFD') {
                replacementGlyphs++;
            }
        }

        double badRatio = (double) badCharacters / total;
        double replacementRatio = (double) replacementGlyphs / total;

        // Force OCR when extracted text contains broken/missing glyphs.
        if (replacementRatio >= 0.05) {
            return false;
        }

        return badRatio < 0.10;
    }

    // =========================================================
    // MEANINGFUL IMAGE DETECTION
    //
    // Detect embedded raster images in PDF pages.
    // A short heuristic description is generated from
    // nearby page text, and human review is always required.
    // =========================================================
    public List<Map<String, Object>> detectImages(
            MultipartFile file
    ) throws IOException {

        List<Map<String, Object>> images =
                new ArrayList<>();

        byte[] pdfBytes =
                file.getBytes();

        try (PDDocument document =
                     Loader.loadPDF(pdfBytes)) {

            PDFTextStripper stripper =
                    new PDFTextStripper();

            int totalPages =
                    document.getNumberOfPages();

            for (int page = 1;
                 page <= totalPages;
                 page++) {

                stripper.setStartPage(page);
                stripper.setEndPage(page);

                String pageText =
                        stripper
                                .getText(document)
                                .trim();

                if (pageText == null) {
                    pageText = "";
                }

                var pageResources =
                        document
                                .getPage(page - 1)
                                .getResources();

                if (pageResources == null) {
                    continue;
                }

                for (var xObjectName :
                        pageResources.getXObjectNames()) {

                    PDXObject xObject =
                            pageResources.getXObject(
                                    xObjectName
                            );

                    if (!(xObject instanceof PDImageXObject)) {
                        continue;
                    }

                    PDImageXObject image =
                            (PDImageXObject) xObject;

                    int width =
                            image.getWidth();

                    int height =
                            image.getHeight();

                    Map<String, Object> imageInfo =
                            new LinkedHashMap<>();

                    imageInfo.put(
                            "page",
                            page
                    );

                    imageInfo.put(
                            "source",
                            "PDF Page " + page
                    );

                    imageInfo.put(
                            "width",
                            width
                    );

                    imageInfo.put(
                            "height",
                            height
                    );

                    imageInfo.put(
                            "description",
                            buildImageDescription(
                                    pageText
                            )
                    );

                    imageInfo.put(
                            "humanReviewRequired",
                            true
                    );

                    imageInfo.put(
                            "reviewReason",
                            "Embedded image detected; "
                                    + "visual content should be "
                                    + "verified by a human reviewer."
                    );

                    images.add(
                            imageInfo
                    );
                }
            }
        }

        return images;
    }

    // =========================================================
    // HEURISTIC IMAGE DESCRIPTION
    // =========================================================
    private String buildImageDescription(
            String pageText
    ) {

        String text =
                pageText == null
                        ? ""
                        : pageText.toLowerCase();

        if (
                text.contains("damaged") ||
                text.contains("damage") ||
                text.contains("packaging") ||
                text.contains("carton") ||
                text.contains("product photo") ||
                text.contains("product image")
        ) {

            return "Image associated with a potentially "
                    + "damaged product or packaging; human "
                    + "review is required.";
        }

        if (
                text.contains("rash") ||
                text.contains("skin") ||
                text.contains("lesion") ||
                text.contains("swelling") ||
                text.contains("redness")
        ) {

            return "Image may show a patient-related "
                    + "clinical finding such as a skin or "
                    + "visible reaction; human review is required.";
        }

        if (
                text.contains("checkbox") ||
                text.contains("check box") ||
                text.contains("form") ||
                text.contains("tick")
        ) {

            return "Image appears to be associated with "
                    + "a form or checkbox field; human review "
                    + "is required.";
        }

        return "Embedded image detected in the PDF; "
                + "visual content was not deeply analyzed, "
                + "so human review is required.";
    }

    // =========================================================
    // OCR USING TESSERACT
    // Hindi + English
    // =========================================================
    private String performOcr(
            BufferedImage image
    ) throws IOException {

        File tempImage =
                File.createTempFile(
                        "smart-inbox-ocr-",
                        ".png"
                );

        File tempOutputBase =
                File.createTempFile(
                        "smart-inbox-ocr-output-",
                        ""
                );

        String outputBase =
                tempOutputBase.getAbsolutePath();

        if (!tempOutputBase.delete()) {

            throw new IOException(
                    "Unable to prepare OCR output file."
            );
        }

        try {

            ImageIO.write(
                    image,
                    "png",
                    tempImage
            );

            ProcessBuilder processBuilder =
                    new ProcessBuilder(
                            TESSERACT_PATH,
                            tempImage.getAbsolutePath(),
                            outputBase,
                            "-l",
                            OCR_LANGUAGE,
                            "--psm",
                            "6"
                    );

            processBuilder.redirectErrorStream(
                    true
            );

            Process process =
                    processBuilder.start();

            String processOutput;

            try (InputStream inputStream =
                         process.getInputStream()) {

                processOutput =
                        new String(
                                inputStream.readAllBytes(),
                                StandardCharsets.UTF_8
                        );
            }

            int exitCode =
                    process.waitFor();

            File outputText =
                    new File(
                            outputBase + ".txt"
                    );

            if (exitCode != 0 ||
                    !outputText.exists()) {

                throw new IOException(
                        "Tesseract OCR failed. "
                                + processOutput
                );
            }

            return java.nio.file.Files.readString(
                    outputText.toPath(),
                    StandardCharsets.UTF_8
            ).trim();

        } catch (InterruptedException e) {

            Thread.currentThread().interrupt();

            throw new IOException(
                    "OCR process was interrupted.",
                    e
            );

        } finally {

            if (tempImage.exists()) {
                tempImage.delete();
            }

            File outputText =
                    new File(
                            outputBase + ".txt"
                    );

            if (outputText.exists()) {
                outputText.delete();
            }

            File outputFile =
                    new File(
                            outputBase
                    );

            if (outputFile.exists()) {
                outputFile.delete();
            }
        }
    }
}