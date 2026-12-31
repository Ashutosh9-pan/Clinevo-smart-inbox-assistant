<div align="center">

# 🏥 Clinevo — Smart Inbox Assistant

**Healthcare shared-inbox prototype that reads emails and PDFs, sorts them, and helps a team review and act on them.**

<p>
<a href="https://clinevo-smart-inbox-assistant-1.onrender.com/"><img src="https://img.shields.io/badge/Live-Demo-0f766e?style=for-the-badge" alt="Live demo"></a>
<img src="https://img.shields.io/badge/Angular-Frontend-dd0031?style=for-the-badge" alt="Angular">
<img src="https://img.shields.io/badge/Spring_Boot-Backend-6db33f?style=for-the-badge" alt="Spring Boot">
<img src="https://img.shields.io/badge/Python-Flask-3776ab?style=for-the-badge" alt="Python Flask">
<img src="https://img.shields.io/badge/Tesseract-OCR-7c3aed?style=for-the-badge" alt="Tesseract OCR">
<img src="https://img.shields.io/badge/Gemini-AI-f59e0b?style=for-the-badge" alt="Gemini">
<img src="https://img.shields.io/badge/Docker-Deploy-2496ed?style=for-the-badge" alt="Docker">
</p>

</div>

> ⚠️ Prototype for learning, tested with synthetic data. It is not a substitute for medical or regulatory judgement.

## ✨ Overview

Clinevo brings **PDF and email intake, category sorting, human review, follow-up tasks and appointment booking** into one dashboard. Gemini adds summaries, a second opinion and chat.

> ⏳ Free server: the first load can take a minute or two. Sign-in is required.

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
- **Hospital management:** patients, OPD queue, prescriptions, lab, beds, pharmacy and billing, with AI drafts and simple warnings (in Hospital Tools).
- **AI desk:** drafts appointment bookings from mail, missing information emails, Hindi discharge instructions and task notes from voice or text. A person checks each draft.
- **AI auto-triage:** checks new pending cases (up to 5 per run) and creates review tasks. Optional automatic mode works while the app is open.
- **Safety case check:** shows whether patient, reporter, product and adverse event are present, and drafts a follow-up email.
- **Review task:** an AI second opinion that disagrees is saved as a task.
- **Late tasks:** opens an email draft listing them.
- **Tests:** `cd frontend && npx ng test --watch=false --include=src/app/rules.spec.ts`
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

## 👨‍💻 About Me

<div align="center">

### Ashutosh Panwar

I build full-stack and mobile apps that use AI to solve everyday problems.

<a href="https://github.com/Ashutosh9-pan"><img src="https://img.shields.io/badge/GitHub-Ashutosh9--pan-181717?style=for-the-badge" alt="GitHub"></a>

</div>

**My other project:** 🏋️ [VitaFit — AI Fitness Tracker](https://github.com/Ashutosh9-pan/VitaFit-AI-Fitness-Tracker), an Android app built with Java and Firebase.

<div align="center">

⭐ If you like this project, give it a star.

</div>

<div align="center">

**Built by Ashutosh Panwar**

</div>
