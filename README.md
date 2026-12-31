# ✨ Clinevo Smart Inbox Assistant

Healthcare shared-inbox prototype: read emails and PDFs, sort them, review them, and act on them.

**Stack:** Angular · Spring Boot · Python (Flask) · Tesseract OCR · Docker

🌐 **Live demo:** https://clinevo-smart-inbox-assistant-1.onrender.com/

> ⏳ Free server: the first load can take a minute or two. Sign-in is required. Use synthetic data only.

## 🔐 Login

![Login page](docs/screenshots/login.png)

Animated sign-in page with show/hide password. There are three roles:

| Role | Extra rights |
|---|---|
| `admin` | Delete, cancel bookings, send email |
| `doctor` | Send email |
| `reception` | General use, no email or delete |

## 🔄 How it works

**PDF upload or email → text extraction / OCR → category and details → human review → task, appointment or reply**

| Category | Meaning |
|---|---|
| `SAFETY_REPORT` | Possible adverse event |
| `QUALITY_COMPLAINT` | Product or packaging problem |
| `INFO_REQUEST` | Question about a product |
| `NOT_RELEVANT` | Outside the review scope |

## 🚀 Features

- **Intake:** single or batch PDF upload (up to 15), plus an IMAP mailbox when configured.
- **OCR:** scanned documents are read with Tesseract.
- **Review:** accept or override the category, with an audit log.
- **Literature screening:** separates patient cases from published articles.
- **Hospital tools:** lab alerts, department view, insurance claim checks, discharge summary and follow-ups.
- **Tasks:** assignee, due date and status.
- **Patient timeline:** records, tasks and appointments in one place.
- **Appointment booking:** one slot cannot be booked twice.
- **Email reply:** sent after review through the Brevo API.
- **AI summary and reply draft:** uses Gemini when a key is set.
- **Search, filters and priority:** filter by text, category, status and date; serious pending safety reports are marked High with a 15-day counter.
- **Analytics:** total, pending, reviewed, overridden and category counts.
- **Duplicate hint:** flags items with exactly the same text.
- **AI second opinion and chat:** Gemini checks the category and answers questions in English, Hindi or Hinglish.
- **Pending report tracker:** finds lines saying a test result is awaited and creates a follow-up task.
- **Shift handover:** urgent cases, pending cases, awaited reports and open tasks on one printable sheet.
- **Export:** CSV, or PDF through the browser print window.
- **Hindi patient summary:** AI-written, to be checked by a doctor before sharing.

### What is AI and what is not

The category and extracted fields come from **keyword rules**, not a trained model. The card summary is assembled from those fields. Gemini, a language model, is used only for the AI summary and reply draft, second opinion, chat and Hindi summary; these send document text to Google. Priority, pending report and duplicate checks are simple text rules. Results can be incomplete or wrong, especially for Hindi documents, so a person must check them.

## 📸 Screenshots

All screenshots use synthetic data.

### Inbox
![Inbox](docs/screenshots/dashboard.png)

### Safety review and reply
![Safety review and reply](docs/screenshots/safety-review.png)
![Safety review and reply](docs/screenshots/review-actions.png)

### Smart Tools
![Smart Tools](docs/screenshots/smart-tools.png)

### Shift handover
![Shift handover](docs/screenshots/shift-handover.png)

### Pending reports and tasks
![Pending reports and tasks](docs/screenshots/pending-reports.png)

### Hospital tools
![Hospital tools](docs/screenshots/hospital-tools.png)

### Appointment booking
![Appointment booking](docs/screenshots/booking.png)

The screens below are from an earlier theme.

### Batch processing
![Batch processing](docs/screenshots/batch-processing-input.png)
![Batch processing](docs/screenshots/batch-processing-result.png)

### Audit log
![Audit log](docs/screenshots/reviewer-audit.png)

### Literature screening
![Literature screening](docs/screenshots/literature-screening-overview.png)
![Literature screening](docs/screenshots/literature-screening-cases.png)

## 🏗 Architecture

![Architecture](docs/architecture-diagram.png)

*The diagram shows the original design. Login, workflow features and email replies were added later.*

## ⚙️ Run locally with Docker

```bash
docker build -t clinevo .
docker run -p 8080:8080 -e ADMIN_PASSWORD=choose-a-password clinevo
```

Open http://localhost:8080 and sign in as `admin`.

## 🔑 Environment variables

| Variable | Use |
|---|---|
| `ADMIN_PASSWORD`, `DOCTOR_PASSWORD`, `RECEPTION_PASSWORD` | Logins (a role works only if its password is set) |
| `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` | PostgreSQL (H2 is used if not set) |
| `BREVO_API_KEY`, `MAIL_FROM` | Email replies (the sender must be verified in Brevo) |
| `GEMINI_API_KEY` | AI summary, reply draft, second opinion, chat, Hindi summary |
| `MAIL_IMAP_USERNAME`, `MAIL_IMAP_PASSWORD` | Mailbox intake |

Never commit passwords or keys. If Brevo returns `unrecognised IP`, authorise the server IP in Brevo security settings.

## ⚠️ Disclaimer

This is a prototype tested with synthetic data. It does not make clinical or regulatory decisions.

## 👤 Author

Ashutosh Panwar · [GitHub](https://github.com/Ashutosh9-pan)
