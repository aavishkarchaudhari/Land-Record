# Product Requirements Document

## AI-Powered Land Record Digitization & Validation Prototype

**Hackathon:** Smart India Hackathon 2026  
**Problem Statement:** 26018  
**Team:** Nexus

## 1. Product Summary

This prototype converts real scanned land-record documents into structured, reviewable records. It combines preprocessing, IndicOCR extraction, heuristic field mapping, deterministic validation, confidence-aware routing, human correction, audit history, and a local dashboard.

The product demonstrates the digitization and validation bridge described in the project documentation. It does not replace a government LRMS, BhuNaksha, DILRMP, cadastral GIS, or a production records platform.

## 2. Problem

Land records may be handwritten, faded, damaged, multilingual, inconsistently formatted, or stored as scans and legacy PDFs. Manual transcription is slow and can introduce errors in high-risk identifiers such as survey, khasra, or khata numbers. The prototype reduces blind manual entry by extracting candidate fields and routing uncertain or invalid data to review before a record can cross the integration boundary.

## 3. Target User

The primary user is a land-record office operator or reviewer. The prototype assumes one local user role. Authentication, role-based access, assignments, and notifications are out of scope.

## 4. Supported Inputs

- File types: PDF, JPEG, PNG.
- Document categories: Khatauni, RoR, Patta, Jamabandi.
- Input content: real documents supplied by the tester; no synthetic records or hardcoded extraction results.

## 5. Core User Flows

### Flow A: Upload and process

1. User opens Upload.
2. User selects a supported document and document category.
3. System stores metadata and the source file in the local workspace.
4. Backend runs preprocessing, IndicOCR, field parsing, validation, and confidence scoring.
5. UI displays actual stage state, intermediate OCR text where available, and any processing error.
6. System persists the record and sends the user to review.

### Flow B: Review an extracted record

1. User sees parsed fields, raw OCR context, confidence values, and validation findings.
2. User accepts a field, edits it, or flags it.
3. Corrections are stored with old value, new value, action, timestamp, and actor label.
4. Record status is recalculated.
5. A validated record may be sent to the local mock integration endpoint; rejected or unresolved records cannot be pushed.

### Flow C: Resolve the review queue

1. User opens Review Queue.
2. System lists records with `Needs Review`.
3. User sorts by overall confidence and opens a record.
4. Flagged fields and hard validation failures are highlighted.
5. User corrects or flags fields and returns to the queue.

### Flow D: Monitor operations

1. User opens Dashboard.
2. System calculates metrics from MongoDB records and events.
3. User views processed count, auto-approval percentage, pending review, average confidence, flag rate, a simple chart, and recent records.
4. User opens a record's audit timeline to inspect processing and corrections.

## 6. Functional Requirements by Screen

### Upload

- Show a file picker restricted to PDF/JPEG/PNG.
- Require one document category.
- Reject unsupported type or empty upload with an actionable message.
- Show recent submissions from MongoDB.
- Start processing only after the upload is accepted.

### Processing

- Show these backend-driven stages: preprocessing, IndicOCR extraction, field parsing, validation, confidence scoring.
- Show `pending`, `running`, `completed`, or `failed` for each stage.
- Do not use fake timers or fabricated progress values.
- Show intermediate OCR text and errors when available.
- Allow navigation to the record once processing finishes or fails with details.

### Extracted Fields Review

Display editable values for owner name, survey/khasra number, khata number, plot area, village, tehsil, district, land classification, ownership type, and mutation status.

For each field:

- show the extracted/current value;
- show confidence or a clearly labeled proxy;
- show validation findings;
- provide Accept, Edit, and Flag actions.

Show overall status as `Auto-Approved`, `Needs Review`, or `Rejected`. Provide a clearly labeled mock `Push to LRMS` action only for validated records.

### Review Queue

- List `Needs Review` records.
- Show document category, key identifier if available, overall confidence, status, and upload time.
- Sort by confidence ascending/descending.
- Highlight records with hard validation failures and flagged fields.

### Dashboard

Compute from stored records:

- documents processed;
- auto-approved percentage;
- pending review count;
- average confidence;
- flag rate;
- recent records;
- a simple status or trend chart.

Metrics must not be seeded or hardcoded.

### Audit Trail

- Show a chronological timeline per record.
- Include upload, preprocessing, OCR, parsing, validation, confidence scoring, review, correction, and mock integration events as applicable.
- For corrections show field, previous value, new value, action, and timestamp.

## 7. Validation Requirements

Implement local deterministic checks for:

- non-empty owner name;
- supported survey/khasra/khata syntax where a value exists;
- positive, parseable plot area;
- presence of required location fields;
- duplicate survey number within the locally processed set;
- obvious consistency errors supported by available fields.

A hard failure or unknown/low-confidence critical field must block auto-approval. Live LGD, cadastral, DILRMP, LRMS, and master-data checks are represented as architecture boundaries, not implemented integrations.

## 8. Confidence Requirements

Use IndicOCR-provided confidence when available. Otherwise calculate a documented field-level proxy using available recognition data and simple heuristics. The UI and README must state that this proxy is not benchmarked extraction accuracy.

## 9. Data and Storage Requirements

Use the locally installed MongoDB instance for:

- document metadata and processing state;
- OCR output and parsed fields;
- validation findings and confidence;
- corrections and audit events;
- mock integration results.

Store uploaded files in a local application-managed directory and persist their references in MongoDB. The prototype does not require cloud storage, MongoDB Atlas, a production schema migration system, or encrypted government storage.

## 10. Non-Functional Requirements and Explicit Non-Goals

Optimize for a reliable local hackathon demonstration, explainability, and truthful processing state. Do not optimize for production scale, high availability, distributed processing, calibrated accuracy, every Indian script, complete handwriting recognition, cloud deployment, security certification, DPDP compliance validation, encryption at rest, RBAC, multi-tenancy, live notifications, or model retraining.

The system must not claim direct access to BhuNaksha, MahaBhuNakasha, DILRMP, a state LRMS, or a government cadastral database.

## 11. Success Criteria

The demo is successful when a tester can upload a real document, observe real processing stages, inspect actual IndicOCR output, review parsed fields and validation findings, edit or flag a field, see the correction in the audit trail, find unresolved records in the queue, observe dashboard metrics change, and submit an eligible record to the local mock integration boundary.

## 12. Risks and Mitigations

- IndicOCR setup or hardware limitations: document exact prerequisites and surface model errors clearly.
- Poor handwriting or damaged scans: preserve raw OCR, show unknown fields, and route uncertain records to review.
- Heuristic parsing mistakes: make fields editable and retain audit history.
- No government API access: use a clearly labeled local adapter/mock endpoint.
- Misleading metrics: compute only from local records and label proxy confidence honestly.
