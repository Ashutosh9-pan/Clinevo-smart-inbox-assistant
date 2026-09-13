Clinevo Smart Inbox Assistant

Healthcare shared-mailbox review prototype for synthetic pharmacovigilance, product-quality, and medical-information documents.

1. Overview

The prototype accepts healthcare email/PDF inputs, extracts text page-by-page, falls back to OCR for scanned documents, and classifies content into:

Safety Report (ICSR)

Quality Complaint (PQC)

Info Request (MI)

Not Relevant

The system supports multi-label classification, confidence scoring, structured field extraction, field-level source/page traceability, field-level confidence, document summaries, reviewer accept/override actions, timestamped audit logging, image review flags, table extraction, queue-based processing, batch processing, and optional literature screening.

All test data included with this prototype is synthetic.

2. Architecture

                â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
                â”‚       Test Gmail Mailbox    â”‚
                â”‚     IMAP / Incoming Email   â”‚
                â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¬â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
                               â”‚
                               â–¼
                â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
                â”‚       Spring Boot API       â”‚
                â”‚          Port 8080          â”‚
                â”‚                             â”‚
                â”‚  Mailbox Reader             â”‚
                â”‚  PDF Upload                 â”‚
                â”‚  Batch Processing           â”‚
                â”‚  Queue / Worker             â”‚
                â”‚  Review / Audit API         â”‚
                â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¬â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
                               â”‚
                â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”´â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
                â”‚                             â”‚
                â–¼                             â–¼
   â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”     â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
   â”‚ PDF Processing Pipeline â”‚     â”‚ H2 File Database     â”‚
   â”‚                         â”‚     â”‚ Inbox + Audit Logs   â”‚
   â”‚ PDFBox                  â”‚     â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
   â”‚ Page-aware extraction   â”‚
   â”‚ Tesseract OCR           â”‚
   â”‚ Tables / images         â”‚
   â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¬â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
                â”‚
                â–¼
   â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
   â”‚ Python Flask AI Service â”‚
   â”‚        Port 5000        â”‚
   â”‚                         â”‚
   â”‚ Classification          â”‚
   â”‚ Multi-label routing     â”‚
   â”‚ Summary generation      â”‚
   â”‚ Structured extraction   â”‚
   â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¬â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
                â”‚
                â–¼
   â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
   â”‚ Angular Review Dashboardâ”‚
   â”‚        Port 4200        â”‚
   â”‚                         â”‚
   â”‚ Queue / Search / Filter â”‚
   â”‚ Facts / Traceability    â”‚
   â”‚ Field confidence        â”‚
   â”‚ Reviewer decisions      â”‚
   â”‚ Batch / Literature UI   â”‚
   â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜

3. Architecture Diagram & Screenshots

The complete system architecture is documented in:

`docs/architecture-diagram.png`

The architecture diagram covers the core email/IMAP intake, PDF extraction/OCR, AI classification and structured extraction, Spring Boot orchestration, H2 development database, Angular reviewer dashboard, queue/batch processing, reviewer workflow, and audit logging.

The optional Literature Screening bonus is implemented in the application and demonstrated separately in:

- `docs/screenshots/literature-screening-overview.png`
- `docs/screenshots/literature-screening-cases.png`

Visual evidence is available under `docs/screenshots/`.

Additional reviewer and validation evidence is available in:

- `docs/screenshots/dashboard.png`
- `docs/screenshots/safety-review-top.png`
- `docs/screenshots/safety-review-details.png`
- `docs/screenshots/reviewer-audit.png`
- `docs/screenshots/batch-processing-input.png`
- `docs/screenshots/batch-processing-result.png`

4. Project Structure

clinevo-smart-inbox/
â”œâ”€â”€ backend/
â”œâ”€â”€ frontend/
â”œâ”€â”€ ai-service/
â”œâ”€â”€ test-data/
â”‚   â”œâ”€â”€ articles/
â”‚   â”œâ”€â”€ non_english/
â”‚   â”œâ”€â”€ normal/
â”‚   â”œâ”€â”€ scanned/
â”‚   â”œâ”€â”€ sample_emails.json
â”‚   â”œâ”€â”€ dataset_manifest.json
â”‚   â””â”€â”€ sample_outputs/
â”œâ”€â”€ docs/
â”‚   â”œâ”€â”€ architecture-diagram.png
â”‚   â”œâ”€â”€ Clinevo_Smart_Inbox_Writeup.docx
â”‚   â””â”€â”€ Clinevo_Smart_Inbox_Writeup.pdf
â”œâ”€â”€ VALIDATION_MATRIX.md
â””â”€â”€ README.md

5. Prerequisites

Install:

Java 21

Maven 3.9+

Node.js / npm

Python 3.11+

Tesseract OCR with English and Hindi language data

Current local implementation uses:

Spring Boot backend

Angular frontend

Python Flask AI service

H2 file database

Apache PDFBox

Tesseract OCR (hin+eng)

An in-process FIFO queue for PDF/AI processing

6. Run the AI Service

Open Terminal 1:

cd E:\project\clinevo-smart-inbox\ai-service
python app.py

Expected service:

http://localhost:5000

Health endpoint:

http://localhost:5000/health

7. Run the Backend

Open Terminal 2:

cd E:\project\clinevo-smart-inbox\backend
mvn spring-boot:run

Expected service:

http://localhost:8080

The backend exposes PDF upload, mailbox polling, inbox, reviewer, audit, queue, and batch-processing endpoints.

Queue health endpoint:

http://localhost:8080/api/processing/queue

A healthy queue should report status=UP, zero failed jobs, and an idle worker when processing is complete.

8. Run the Frontend

Open Terminal 3:

cd E:\project\clinevo-smart-inbox\frontend
npm start

Open:

http://localhost:4200

9. Test Mailbox Configuration

A dedicated Gmail test account can be configured locally in:

backend/src/main/resources/application.properties

Example:

mail.imap.host=imap.gmail.com
mail.imap.port=993
mail.imap.username=YOUR_TEST_GMAIL
mail.imap.password=YOUR_GMAIL_APP_PASSWORD
mail.imap.folder=INBOX
mail.imap.poll-interval=30000

Use only synthetic test messages/documents. Keep the mailbox password or app password local; do not commit it to source control.

The mailbox reader polls unread messages, reads sender/subject/date/body, recursively collects PDF attachments, sends PDF processing through the same queue/pipeline, stores the resulting inbox record, and marks successfully handled messages as processed.

10. PDF Processing

For every PDF:

PDFBox attempts normal text extraction page-by-page.

A page marker is stored for traceability.

Image-only/scanned pages are rendered and sent through Tesseract OCR.

OCR pages are labelled as PDF Page X (OCR).

Tables are extracted into structured rows where detected.

Meaningful embedded images are detected and can trigger a human-review flag.

AI classification, summary, and structured fact extraction are executed.

Field-level confidence values are produced for extracted fields.

Field-level source references link values back to the relevant PDF page where available.

Unknown information is represented as Not stated rather than being guessed.

11. Classification

The classifier supports:

SAFETY_REPORT
QUALITY_COMPLAINT
INFO_REQUEST
NOT_RELEVANT

Documents may receive multiple labels. The primary label follows the prototype priority rules where applicable.

Authoritative fresh single-document validation results:

Safety Report       â†’ 95%
Quality Complaint   â†’ 94%
Info Request        â†’ 93%
Not Relevant        â†’ 60%
Hindi OCR Safety    â†’ 95%

These are observed prototype test outputs, not production performance claims.

12. Reviewer Workflow

Every inbox item exposes:

AI classification

Confidence

Summary

Classification reason

Structured facts

Field-level confidence

Source/page references

Attachment access

Accept AI Classification

Override classification

Audit log

Reviewer actions are persisted as timestamped audit records.

13. Batch Processing

The dashboard supports batches of up to 15 PDFs.

Endpoint:

POST /api/batch/process-pdfs

Latest validated 10-document batch run:

Total documents:        10
Successful:             10
Failed:                  0
Total processing time:  17.18 s
Average/document:        1.72 s

The dashboard reports per-document processing time as well.

The latest measured 10-document run reported 17.18 s total and 1.72 s average/document. The authoritative category evidence is based on the individual checks plus the direct recheck of `dataset_normal_safety_01.pdf`. The captured batch-result screenshot was refreshed after the final classifier correction.

See VALIDATION_MATRIX.md for the detailed validation record.

14. Synthetic Dataset

The test-data directory contains:

10 sample email fixtures

normal digital PDFs

scanned/image PDFs

published-style article PDFs

Hindi/non-English PDFs

PQC-only examples

MI-only examples

an irrelevant document

sample JSON outputs

The exact coverage is listed in:

test-data/dataset_manifest.json

The sample email fixtures are in:

test-data/sample_emails.json

Sample extracted JSON outputs are in:

test-data/sample_outputs/

15. Literature Screening Bonus

The optional literature-screening extension is included for synthetic article PDFs.

It supports:

independent article upload

identifiable patient-case relevance decisions

multiple-case splitting for synthetic multi-case content

case summaries

relevance reasons

This extension reuses the reviewer-oriented UI and AI processing patterns where appropriate.

16. Validation

Detailed actual test results are documented in:

VALIDATION_MATRIX.md

The matrix records:

four-category classification

confidence and reasons

OCR/scanned handling

Hindi/non-English handling

table extraction

image detection and human-review flag

structured extraction

field confidence

source/page traceability

reviewer accept/override

timestamped audit logging

queue health

batch timing

literature screening

dataset coverage

17. Database Note

The local prototype currently uses H2 file storage for simple setup and reproducible evaluation.
Oracle was not used in this prototype because the assignment is evaluated as a local runnable prototype; H2 avoids requiring an Oracle server/installation and keeps setup lightweight, self-contained, and reproducible. The persistence boundary is kept separate so the prototype can be migrated to an enterprise database such as Oracle for production, with credentials and secrets managed outside source control.

18. Queue / Processing Note

The current prototype provides mailbox polling and batch processing with an in-process FIFO queue and dedicated worker.

The HTTP/API path waits for the queued processing result, while PDF/OCR/AI work executes inside the queue worker. A production implementation can replace the in-process queue with durable messaging and a scalable worker pool for stronger retry handling, back-pressure, persistence, and horizontal scaling.

19. Security and Data Handling

Test data is synthetic.

No real patient data is required for evaluation.

Mailbox credentials must remain local and must not be committed to Git.

Reviewer actions are audit logged.

Unknown facts are not invented.

Cloud AI is not required by the local prototype.

20. Suggested Demo Flow

Start AI service.

Start backend.

Start frontend.

Open http://localhost:4200.

Upload a Safety Report PDF.

Review extracted patient/product/reaction/severity facts and field confidence.

Open source traceability and attachment.

Demonstrate Accept or Override and Audit Log.

Upload a PQC-only PDF.

Upload an MI-only PDF.

Upload a scanned Hindi safety PDF to demonstrate OCR.

Run a 10-document batch and show timing results.

Demonstrate the Gmail test mailbox flow with a synthetic email + PDF attachment.

Optionally demonstrate literature screening with a synthetic article.

21. Limitations

This is an evaluation prototype. Classification is rule-based/heuristic rather than a production-trained pharmacovigilance model. Article handling, OCR, table detection, and image review are designed for demonstrable synthetic test cases.

Production deployment would require stronger model evaluation, regulatory validation, enterprise authentication, durable job queues, observability, database infrastructure, and formal security controls.





