# ✨ Clinevo Smart Inbox Assistant

### AI-Powered Healthcare Email & PDF Review Platform

<div align="center">

[![Live Demo](https://img.shields.io/badge/🚀_Live_Demo-Open_App-2563eb?style=for-the-badge)](https://clinevo-smart-inbox-assistant-1.onrender.com).

![Angular](https://img.shields.io/badge/Angular-DD0031?logo=angular&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-6DB33F?logo=springboot&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?logo=python&logoColor=white)
![OCR](https://img.shields.io/badge/OCR-Tesseract-4B5563)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)

[Highlights](#-project-highlights) • [Architecture](#️-system-architecture) • [Local Setup](#️-local-setup) • [Author](#-author)

</div>

> **Stack:** Angular • Spring Boot • Python • AI/ML • OCR • NLP
>
> 📂 [View Repository](https://github.com/Ashutosh9-pan/Clinevo-smart-inbox-assistant)

> 🌐 **Live Demo:** https://clinevo-smart-inbox-assistant-1.onrender.com/
>
> ⏳ Free server: first load may take a minute or more. Demo is public, so upload synthetic data only.

An intelligent healthcare shared-inbox assistant designed to automate email intake, PDF processing, OCR-based extraction, document classification, structured information extraction, summarization, and reviewer validation.

The platform helps healthcare teams identify and review:

* 🛡️ **Safety Reports — ICSR**
* 📦 **Product Quality Complaints — PQC**
* 💬 **Medical Information Requests — MI**
* 📄 **Not Relevant Documents**

The solution combines an Angular frontend, Spring Boot backend, and Python-based AI processing service to provide a modular, scalable, and reviewer-in-the-loop document review workflow.

---

## 🚀 Project Highlights

| Capability                | Description                                                  |
| ------------------------- | ------------------------------------------------------------ |
| 📧 Email Ingestion        | Reads unread messages from an IMAP-compatible mailbox        |
| 📄 PDF Processing         | Processes digital and multi-page PDF documents               |
| 🔍 OCR Support            | Extracts text from scanned documents                         |
| 🌐 Non-English Support    | Includes Hindi and non-English document examples             |
| 🤖 AI Classification      | Classifies documents into four review categories             |
| 🧠 Information Extraction | Extracts structured safety, quality, and medical information |
| 📝 Summarization          | Generates document summaries and classification reasoning    |
| 👨‍⚕️ Reviewer Workflow   | Supports acceptance and classification override              |
| 🧾 Audit Logging          | Records reviewer actions with timestamps                     |
| 📦 Batch Processing       | Processes multiple PDFs in one operation                     |
| 📚 Literature Screening   | Identifies potential safety cases in published articles      |
| 🔒 Synthetic Data         | Uses synthetic data for safe testing and demonstration       |

---

## 🖥️ Application Preview

![Clinevo Smart Inbox Assistant Dashboard](docs/screenshots/dashboard.png)

The dashboard provides a centralized workspace for reviewing inbox items, monitoring processing status, inspecting AI-generated results, and managing document review activities.

---

## 🏗️ System Architecture

![Clinevo Smart Inbox Assistant Architecture](docs/architecture-diagram.png)

### Architecture Components

#### 1. Email Ingestion

The email-ingestion layer:

* Connects to Gmail or another IMAP-compatible mailbox
* Fetches unread messages
* Downloads PDF attachments
* Sends documents to the processing workflow
* Tracks processed messages

#### 2. AI Processing Service

The Python-based AI service is responsible for:

* PDF text extraction
* OCR processing for scanned documents
* Text cleaning and normalization
* Table and image handling
* Document classification
* Structured information extraction
* Summary generation
* Classification reasoning
* Source and page reference generation

#### 3. Spring Boot Backend

The backend provides:

* REST APIs
* Email and document management
* AI service integration
* Processing queue management
* Batch-processing coordination
* Reviewer workflow
* Classification acceptance and override
* Audit logging
* Database persistence
* Literature-screening APIs

#### 4. Database Layer

The prototype uses an **H2 file-based database** for lightweight and reproducible local evaluation.

The persistence layer is separated from the main business logic so that it can be migrated to an enterprise database such as Oracle for production deployment.

#### 5. Angular Frontend

The frontend provides interfaces for:

* Inbox dashboard
* Review queue
* Single PDF upload
* Batch PDF upload
* AI classification results
* Structured extracted information
* Reviewer actions
* Audit history
* Literature screening
* Processing statistics

---

## 🔄 End-to-End Workflow

```text
Email or PDF Upload
        ↓
Email Intake and Attachment Processing
        ↓
PDF Text Extraction / OCR
        ↓
AI Classification
        ↓
Structured Information Extraction
        ↓
Summary and Confidence Reasoning
        ↓
Spring Boot Backend
        ↓
Reviewer Validation
        ↓
Audit Logging and Final Status
```

---

## 🏷️ Document Classification Categories

| Category            | Description                                                                |
| ------------------- | -------------------------------------------------------------------------- |
| `SAFETY_REPORT`     | Potential individual case safety report or adverse-event information       |
| `QUALITY_COMPLAINT` | Product quality issue, defect, packaging problem, or manufacturing concern |
| `INFO_REQUEST`      | Medical or product-related information request                             |
| `NOT_RELEVANT`      | Document outside the intended healthcare review scope                      |

Each classification result can include:

* Predicted category
* Confidence score
* Classification reasoning
* Document summary
* Extracted structured information
* Source and page references
* Reviewer status

---

## 📄 PDF, OCR, and Document Processing

The prototype supports the following document scenarios:

* Digitally generated PDFs
* Scanned PDFs
* Multi-page PDFs
* Multi-column article layouts
* Hindi and non-English documents
* OCR-based text extraction
* Tables and structured content
* Documents containing meaningful images
* Synthetic published articles
* Safety reports
* Product quality complaints
* Medical information requests
* Irrelevant business documents

Documents containing meaningful images can be flagged for additional human review.

---

## 🧠 Structured Information Extraction

Depending on the document category, the system can extract relevant information such as:

### Safety Report Information

* Suspected product
* Dosage information
* Patient-related details from synthetic data
* Adverse events or reactions
* Seriousness indicators
* Reporter information
* Relevant dates
* Source document and page references

### Product Quality Complaint Information

* Product name
* Batch or lot information, where available
* Quality issue description
* Packaging or manufacturing concerns
* Product defect information
* Source document references

### Medical Information Request Information

* Requested medical or product information
* Request category
* Relevant product details
* Requester information, where available
* Source document references

---

## 🏥 Hospital Workflow Features

- **Login and roles:** `admin`, `doctor` and `reception` accounts. Only `admin` can delete or cancel.
- **Task assignment:** assign a case with a due date and track Pending, In Progress and Done.
- **Patient timeline:** search a patient name to see related records, tasks and appointments.
- **Appointment booking:** pick a doctor, date and slot. A slot cannot be booked twice.
- **Email reply:** after review, `admin` or `doctor` can send a reply. Each sent email is added to the audit log.

Set these environment variables (a login exists only if its password is set):

| Variable | Use |
|---|---|
| `ADMIN_PASSWORD`, `DOCTOR_PASSWORD`, `RECEPTION_PASSWORD` | Logins |
| `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` | PostgreSQL (H2 is used if not set) |
| `BREVO_API_KEY`, `MAIL_FROM` | Email replies through the Brevo API (verified sender) |

---

## 👨‍⚕️ Reviewer-in-the-Loop Workflow

The application is designed to assist human reviewers and does not replace qualified human judgment.

Reviewers can:

1. Open a processed inbox item
2. Inspect the original document
3. Review the predicted category
4. Examine confidence and reasoning
5. Inspect extracted structured fields
6. Review document summaries
7. Accept the suggested classification
8. Override the classification
9. Add reviewer comments
10. Review timestamped audit history

---

## 📦 Batch Processing

The batch-processing workflow supports multiple PDF documents in one operation.

The batch result provides:

* Total document count
* Successful document count
* Failed document count
* Total processing time
* Average processing time
* Individual document results
* Classification and confidence for each document

### Batch Processing Input

![Batch Processing Input](docs/screenshots/batch-processing-input.png)

### Batch Processing Result

![Batch Processing Result](docs/screenshots/batch-processing-result.png)

---

## 🛡️ Safety Report Review

The safety-review interface displays AI-generated information for reviewer inspection.

The review screen may include:

* Suspected product
* Dosage information
* Patient-related details from synthetic data
* Adverse events or reactions
* Seriousness indicators
* Reporter information
* Classification confidence
* AI reasoning
* Extracted structured fields
* Source document and page references

### Safety Review Overview

![Safety Review Overview](docs/screenshots/safety-review-top.png)

### Safety Review Details

![Safety Review Details](docs/screenshots/safety-review-details.png)

---

## 🧾 Reviewer Audit and Traceability

Reviewer actions are recorded through timestamped audit logs.

The audit workflow supports:

* Review history
* Classification changes
* Reviewer actions
* Status transitions
* Reviewer comments
* Document history
* Source traceability
* Review accountability

![Reviewer Audit](docs/screenshots/reviewer-audit.png)

---

## 📚 Literature Screening

The prototype includes an optional literature-screening workflow for identifying potential individual safety cases from published articles.

The workflow supports:

* Screening synthetic published articles
* Identifying potential individual cases
* Detecting multiple cases in one article
* Generating case-level summaries
* Displaying relevance reasons
* Separating identified cases for reviewer inspection

### Literature Screening Overview

![Literature Screening Overview](docs/screenshots/literature-screening-overview.png)

### Literature Screening Cases

![Literature Screening Cases](docs/screenshots/literature-screening-cases.png)

---

## 🛠️ Technology Stack

| Layer                    | Technology                     |
| ------------------------ | ------------------------------ |
| Frontend                 | Angular, TypeScript, HTML, CSS |
| Backend                  | Java, Spring Boot, REST APIs   |
| AI Service               | Python, Flask                  |
| PDF Processing           | PyMuPDF                        |
| OCR                      | Tesseract OCR                  |
| Database                 | H2 File-Based Database         |
| Email Integration        | IMAP                           |
| Backend Build Tool       | Maven                          |
| Frontend Package Manager | npm                            |
| Version Control          | Git and GitHub                 |

---

## 📁 Project Structure

```text
clinevo-smart-inbox-assistant/
│
├── ai-service/
│   └── app.py
│
├── backend/
│   ├── src/
│   │   ├── main/
│   │   └── test/
│   ├── pom.xml
│   ├── mvnw
│   └── mvnw.cmd
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   ├── package-lock.json
│   └── angular.json
│
├── docs/
│   ├── architecture-diagram.png
│   ├── Clinevo_Smart_Inbox_Writeup.pdf
│   ├── Clinevo_Smart_Inbox_Writeup.docx
│   └── screenshots/
│       ├── dashboard.png
│       ├── batch-processing-input.png
│       ├── batch-processing-result.png
│       ├── safety-review-top.png
│       ├── safety-review-details.png
│       ├── reviewer-audit.png
│       ├── literature-screening-overview.png
│       └── literature-screening-cases.png
│
├── test-data/
│   ├── articles/
│   ├── normal/
│   ├── non_english/
│   ├── scanned/
│   └── sample_outputs/
│
├── README.md
├── VALIDATION_MATRIX.md
└── .gitignore
```

---

## ⚙️ Local Setup

### Prerequisites

Install the following software:

* Python 3.10 or later
* Java 17 or later
* Maven 3.9 or later
* Node.js and npm
* Angular CLI
* Tesseract OCR

---

### 1. Start the AI Service

Open a terminal:

```bash
cd ai-service
pip install -r requirements.txt
python app.py
```

The AI service runs on:

```text
http://localhost:5000
```

---

### 2. Start the Backend

Open a second terminal:

```bash
cd backend
mvn spring-boot:run
```

The backend runs on:

```text
http://localhost:8080
```

---

### 3. Start the Frontend

Open a third terminal:

```bash
cd frontend
npm install
npm start
```

The frontend runs on:

```text
http://localhost:4200
```

Open the application in your browser:

```text
http://localhost:4200
```

---

## 📧 IMAP Mailbox Configuration

For mailbox testing, configure the IMAP settings locally in the backend configuration.

Use placeholders for credentials:

```properties
mail.imap.username=YOUR_TEST_GMAIL
mail.imap.password=YOUR_GMAIL_APP_PASSWORD
```

Do not commit real email credentials, passwords, API keys, or confidential information to GitHub.

For Gmail testing, an App Password may be required when two-factor authentication is enabled.

---

## 🗄️ Database Decision: H2 Instead of Oracle

The local prototype currently uses **H2 file-based storage** to keep the setup lightweight, self-contained, and reproducible.

Oracle was not used in this prototype because the assignment is evaluated as a locally runnable prototype and does not require an Oracle server installation. H2 allows the application to be evaluated without additional database infrastructure.

The persistence boundary is kept separate from the main application logic, allowing the prototype to be migrated to an enterprise database such as Oracle for production deployment.

Production credentials and secrets should always be managed outside source control.

---

## 🧪 Validation

The prototype was tested using synthetic documents covering:

* Safety report classification
* Product quality complaint classification
* Medical information request classification
* Not-relevant document classification
* Digital PDF processing
* Scanned PDF processing
* OCR extraction
* Hindi and non-English documents
* Multi-page PDFs
* Multi-column articles
* Table handling
* Image-containing PDFs
* Batch processing
* Reviewer acceptance
* Classification override
* Audit logging
* IMAP mailbox processing
* Literature screening
* Multi-case article screening

Detailed validation information is available in:

[View the Validation Matrix](VALIDATION_MATRIX.md)

---

## 🔐 Data Privacy and Safety

This project is a prototype and uses synthetic data for testing and demonstration.

* No real patient data is included.
* No real client data is included.
* No confidential mailbox content is included.
* Credentials must be configured locally.
* Secrets must not be committed to source control.
* AI-generated results must be reviewed by qualified human reviewers.
* The prototype is not intended to make autonomous clinical or regulatory decisions.

---

## 📚 Documentation

Additional documentation is available in the `docs` directory:

* [Project Write-up — PDF](docs/Clinevo_Smart_Inbox_Writeup.pdf)
* [Project Write-up — DOCX](docs/Clinevo_Smart_Inbox_Writeup.docx)
* [System Architecture Diagram](docs/architecture-diagram.png)
* Application screenshots
* [Validation Matrix](VALIDATION_MATRIX.md)

---

## 📌 Project Status

**Status:** Working Prototype

The Clinevo Smart Inbox Assistant demonstrates an end-to-end workflow for healthcare shared-inbox processing, PDF and OCR review, AI-assisted classification, structured extraction, reviewer validation, audit logging, batch processing, and literature screening.

---

## 👤 Author

### Ashutosh Panwar

**B.Tech Computer Science & Engineering Graduate**

AI/ML Developer | Data Analyst | Android Developer

### Technical Interests

* Artificial Intelligence and Machine Learning
* Python Development
* Java and Spring Boot
* Angular Development
* Data Analytics
* Document Intelligence
* Healthcare Automation
* REST API Development

### Connect With Me

* **GitHub:** [Ashutosh9-pan](https://github.com/Ashutosh9-pan)
* **Portfolio:** [ashutosh-panwar-portfolio.vercel.app](https://ashutosh-panwar-portfolio.vercel.app/)

---

<p align="center">
  <b>Built with dedication to smarter healthcare communication and reviewer-assisted document intelligence.</b>
</p>
