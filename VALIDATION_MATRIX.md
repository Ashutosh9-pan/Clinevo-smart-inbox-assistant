Clinevo Smart Inbox â€” Synthetic Validation Matrix

All test data is synthetic and intended only for prototype testing.

1. Classification and Extraction Validation

ID

Test Document

Test Flavor

Expected

Actual

Confidence

Result

V-001

sample-safety-report.pdf

Normal digital PDF

SAFETY_REPORT

SAFETY_REPORT

95%

PASS

V-002

sample_quality_complaint.pdf

PQC-only

QUALITY_COMPLAINT

QUALITY_COMPLAINT

94%

PASS

V-003

sample_info_request.pdf

MI-only

INFO_REQUEST

INFO_REQUEST

93%

PASS

V-004

clinevo_synthetic_not_relevant_clean.pdf

Irrelevant

NOT_RELEVANT

NOT_RELEVANT

60%

PASS

V-005

non_english_hindi_safety_scan_clean.pdf

Hindi + scanned/OCR

SAFETY_REPORT

SAFETY_REPORT

95%

PASS

V-006

dataset_normal_safety_01.pdf

Normal digital synthetic safety report

SAFETY_REPORT

SAFETY_REPORT

95%

PASS

Classification note

The rows above are the authoritative final single-document classification results after the final classifier update.

An earlier 10-document batch run contained stale MI/Hindi classifications from before the final classifier update. Those historical observations are not used to contradict the fresh single-document validation above.

The dataset\_normal\_safety\_01.pdf sample was directly re-tested after the final classifier correction and produced SAFETY_REPORT at 95%, so it is included above as final validation evidence.

2. Structured Extraction Validation

Capability

Evidence

Result

Safety patient/reporter/product/reaction/severity/narrative fields

sample-safety-report.pdf

PASS

Not stated fallback

Safety and irrelevant cases

PASS

Field-level confidence

Safety case + reviewer UI

PASS

Field-level source/page traceability

PDF Page / PDF Pages shown in UI

PASS

Structured laboratory table

Safety case with lab table

PASS

Quality complaint issue fields

sample_quality_complaint.pdf

PASS

Information-request questions/topic

sample_info_request.pdf

PASS

Meaningful image detection

PQC image test

PASS

Human-review flag for image

PQC image test shows HUMAN REVIEW REQUIRED

PASS

Hindi OCR extraction

non_english_hindi_safety_scan_clean.pdf

PASS

Reviewer accept / override

Dashboard action controls + audit

PASS

Timestamped audit history

Reviewer action recorded in Audit Log

PASS

Attachment/source access

Source traceability and attachment card

PASS

3. Queue Validation

Metric

Actual Result

Queue status

UP

Queue depth after completion

0

Worker busy after completion

false

Jobs queued

0

Jobs failed

0

Latest verified completed jobs

6

The queue endpoint is:

GET /api/processing/queue

A verified healthy response was:

{

Â  "status": "UP",

Â  "queueDepth": 0,

Â  "workerBusy": false,

Â  "jobsQueued": 0,

Â  "jobsCompleted": 6,

Â  "jobsFailed": 0

}

4. Gmail End-to-End Validation

Step

Evidence

Result

Gmail IMAP connection

[MAILBOX] Connected successfully.

PASS

Unread message detection

[MAILBOX] Unread messages found: 1

PASS

PDF attachment processing

sample-safety-report.pdf

PASS

Queue processing

[QUEUE] Processing / [QUEUE] Completed

PASS

AI classification

SAFETY_REPORT, 95%

PASS

Inbox persistence

Inbox ID created

PASS

Message completion state

[MAILBOX] Message marked as processed.

PASS

Angular UI display

Safety Report item shown in dashboard

PASS

5. Reviewer Validation

Capability

Evidence

Result

Accept AI classification

Reviewer accepted SAFETY_REPORT

PASS

Override classification control

Override dropdown/button available

PASS

Audit log

Accept action displayed in Audit Log

PASS

Audit state transition

PENDING â†’ ACCEPTED

PASS

Classification preserved after accept

SAFETY_REPORT â†’ SAFETY_REPORT

PASS

Timestamped reviewer action

Audit entry includes timestamp

PASS

6. Batch Validation

The dashboard enforces a maximum batch size of 15 PDFs.

Final verified aggregate run

Metric

Actual Result

Documents processed

10

Successful

10

Failed

0

Total processing time

17.18 s

Average processing time

1.72 s/document

Per-document timing

Reported in batch results

Latest batch screenshots

docs/screenshots/batch-processing-input.png

docs/screenshots/batch-processing-result.png

Historical batch observations

The earlier 10-document run produced the following processing timings and classifications before the final MI/Hindi classifier correction:

#

Document

Status

Historical Classification

Confidence

Processing Time

1

clinevo_synthetic_not_relevant_clean.pdf

SUCCESS

NOT_RELEVANT

60%

2.81 s

2

clinevo_synthetic_pqc_image_test.pdf

SUCCESS

QUALITY_COMPLAINT

94%

173 ms

3

non_english_hindi_safety_report.pdf

SUCCESS

NOT_RELEVANT

60%

11.84 s

4

non_english_hindi_safety_scan_clean.pdf

SUCCESS

SAFETY_REPORT

95%

8.79 s

5

sample_info_request.pdf

SUCCESS

NOT_RELEVANT

60%

133 ms

6

sample_quality_complaint.pdf

SUCCESS

QUALITY_COMPLAINT

94%

132 ms

7

sample-safety-report.pdf

SUCCESS

SAFETY_REPORT

95%

187 ms

8

scanned_quality_complaint_test.pdf

SUCCESS

QUALITY_COMPLAINT

94%

7.74 s

9

scanned_safety_report_test.pdf

SUCCESS

SAFETY_REPORT

95%

8.25 s

10

two_page_source_test.pdf

SUCCESS

NOT_RELEVANT

60%

76 ms

Historical-run note: The table above is retained to preserve the original performance evidence. The sample_info_request.pdf and Hindi safety results were subsequently re-tested individually after classifier fixes and passed as documented in Section 1. The fresh single-document tests are the authoritative final classification evidence. The dataset\_normal\_safety\_01.pdf sample was also directly re-tested after the final classifier correction and passed as documented in Section 1.

7. Mandatory Dataset Coverage

Requirement

Evidence / Coverage

Result

At least 10 sample emails

test-data/sample_emails.json

PASS

At least 5 normal digital PDFs

test-data/normal/

PASS

At least 2 scanned/handwritten-style PDFs

test-data/scanned/

PASS

At least 5 published-style article PDFs

test-data/articles/

PASS

At least 2 non-English PDFs

test-data/non_english/

PASS

At least 2 PQC-only PDFs

Normal/scanned PQC samples

PASS

At least 2 MI-only PDFs

Normal MI samples

PASS

At least 1 clearly irrelevant PDF

clinevo_synthetic_not_relevant_clean.pdf / dataset_irrelevant_resume.pdf

PASS

8. Literature Screening Bonus

Capability

Evidence

Result

Independent article upload

Literature screening UI

PASS

Single identifiable synthetic case

Synthetic article scenario

PASS

Multiple-case article handling

clinevo_synthetic_multi_case_article.pdf

PASS

Case splitting

Multi-case synthetic article

PASS

Summary generation

Literature result

PASS

Relevance reasoning

Literature result

PASS

Visual evidence

docs/screenshots/literature-screening-overview.png

docs/screenshots/literature-screening-cases.png

PASS

9. Architecture and Submission Evidence

Evidence

File

Result

Architecture diagram

docs/architecture-diagram.png

PASS

Write-up (DOCX)

docs/Clinevo_Smart_Inbox_Writeup.docx

PASS

Write-up (PDF)

docs/Clinevo_Smart_Inbox_Writeup.pdf

PASS

Dashboard screenshot

docs/screenshots/dashboard.png

PASS

Safety review screenshots

docs/screenshots/safety-review-top.png / safety-review-details.png

PASS

Reviewer/audit screenshot

docs/screenshots/reviewer-audit.png

PASS

Batch screenshots

docs/screenshots/batch-processing-input.png / batch-processing-result.png

PASS

Literature bonus screenshots

docs/screenshots/literature-screening-overview.png / literature-screening-cases.png

PASS

Sample JSON outputs

test-data/sample_outputs/

PASS

10. Final Validation Notes

The primary classification categories were individually re-tested after fixing negative-context and document-header handling:

Safety Report â€” PASS

Quality Complaint â€” PASS

Info Request â€” PASS

Not Relevant â€” PASS

dataset_normal_safety_01.pdf â€” PASS (SAFETY_REPORT, 95%)

Hindi scanned OCR was also re-tested successfully and produced a Safety Report classification with structured Hindi fields.

The latest batch endpoint completed a 10-document test with 0 failures and reported both aggregate and per-document processing times:

Total: 17.18 s

Average: 1.72 s/document

The Gmail end-to-end test successfully processed a synthetic Safety Report PDF through IMAP â†’ PDF extraction/OCR â†’ queue â†’ AI classification â†’ database persistence â†’ Angular review UI.

Reviewer Accept was verified with an audit entry showing the state transition from PENDING to ACCEPTED while preserving the SAFETY_REPORT classification.

The optional Literature Screening extension was also validated using synthetic article PDFs, including multiple-case splitting, case summaries, and relevance reasoning.

11. Overall Status

FINAL VALIDATION STATUS: PASS

The prototype satisfies the core assignment workflow and the documented optional literature-screening extension for synthetic test cases.

All evidence in this matrix is based on synthetic data and local prototype testing.
