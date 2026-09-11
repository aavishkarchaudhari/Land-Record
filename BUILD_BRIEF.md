# AI-Powered Land Record Digitization & Validation System

## Prototype Build Brief

**Hackathon:** Smart India Hackathon 2026  
**Problem Statement:** 26018 - AI-Powered Land Record Digitization & Validation System  
**Team:** Nexus

## 1. Build Objective

Build a runnable local prototype that turns a real uploaded land-record document into a reviewable, structured land record. The prototype must make the intelligent bridge visible:

```text
Real document -> preprocessing -> IndicOCR -> field mapping -> validation
              -> confidence scoring -> human review -> local audit/dashboard
              -> integration adapter boundary
```

The prototype demonstrates AI-assisted digitization and validation. It is not a replacement for BhuNaksha, DILRMP, a state LRMS, a cadastral GIS, or a production government data platform.

## 2. Authoritative Context

The source documentation establishes these project principles:

- Historical land records include scanned PDFs, images, faded or damaged pages, handwritten registers, maps, and multilingual content.
- Important extracted attributes include owner details, survey/khasra number, khata number, plot area, village, tehsil, district, land classification, ownership, mutation, and registration information.
- Validation is required before integration because an OCR error in a parcel identifier can associate a record with the wrong land parcel.
- Existing government systems remain the systems of record. Integration should use an approved API/interface and an adapter model for state-specific schemas.
- BhuNaksha and the DILRMP ecosystem are relevant integration targets, but the team must not claim direct access to them without an authorized interface.
- Cadastral-map digitization and georeferencing are recognized concerns but are not the primary prototype feature.

## 3. Prototype Users and Primary Scenario

The prototype has one implied operator/reviewer role. The primary scenario is a land-record office operator who uploads one real document, inspects extracted fields and validation findings, corrects or flags uncertain data, and reviews the resulting audit history and aggregate processing metrics.

Supported document categories in the upload interface:

- Khatauni
- RoR
- Patta
- Jamabandi

Accepted input formats are PDF, JPEG, and PNG. The system must process the actual document supplied by the tester; it must not depend on pre-seeded synthetic records or hardcoded demo output.

## 4. In-Scope Behavior

### 4.1 Ingestion and preprocessing

- Upload a real PDF or image and record document type, filename, upload time, and processing status.
- Convert supported PDF pages to images where necessary.
- Apply practical local preprocessing such as orientation correction, denoising, contrast adjustment, and thresholding where supported by the implementation.
- Preserve the source document and the processed representation locally for review.

### 4.2 OCR and field extraction

- Run IndicOCR as the actual OCR dependency for text extraction, including Indian-script text where the installed model supports it.
- Expose the OCR text and processing errors rather than hiding failures behind fabricated output.
- Map extracted text into the following review fields where detectable: owner name, survey/khasra number, khata number, plot area, village, tehsil, district, land classification, ownership type, and mutation status.
- Treat field parsing as heuristic/prototype parsing. It must show an explicit unknown or empty value when a field cannot be reliably identified.
- Retain raw OCR text and parsed values so a reviewer can understand the source of a field.

### 4.3 Confidence and validation

- Use model-provided confidence values when IndicOCR exposes them.
- Where model confidence is unavailable, calculate a documented proxy from available recognition information and field-level heuristics. Label this as a prototype approximation, not a measured model accuracy score.
- Run deterministic validation checks for:
  - survey/khasra/khata number format;
  - non-empty owner name;
  - positive, parseable plot area;
  - required location fields being present;
  - duplicate survey numbers within the locally processed set;
  - obvious field consistency issues where the available extracted data supports the check.
- Produce field-level findings and an overall status: `Auto-Approved`, `Needs Review`, or `Rejected`.
- A hard validation failure or a low-confidence/unknown critical field must prevent automatic approval.

### 4.4 Human review and audit

- Show extracted fields with confidence, validation findings, and the relevant raw OCR text.
- Allow a reviewer to accept a field, edit it, or flag it for review.
- Provide a review queue for records with `Needs Review`, sortable by confidence, with flagged fields visually identified.
- Persist corrections as audit events containing the record, field, previous value, new value, action, and timestamp.
- Do not implement live model retraining. Corrections are retained as labeled feedback for the future-learning narrative only.

### 4.5 Dashboard and integration boundary

- Compute dashboard values from locally processed records: documents processed, auto-approval percentage, pending review count, average confidence, and flag rate.
- Show a recent-records table and a simple trend or status chart based on stored data.
- Show a per-record audit timeline from upload through OCR, extraction, validation, review, and correction.
- Provide a clearly labeled mock/sandbox "Push to LRMS" action or integration endpoint that accepts only validated structured records and returns a local success response.
- Represent the production destination as an adapter boundary. Do not claim real BhuNaksha, MahaBhuNakasha, DILRMP, GIS, or LRMS connectivity.

## 5. Explicit Prototype Boundary

| Area             | Prototype implementation                                           | Architecture-level or out of scope                                                 |
| ---------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| OCR              | Real IndicOCR inference through a local Python service if required | Model training, broad accuracy claims, guaranteed handwriting accuracy             |
| Field extraction | Heuristic/structured parsing of actual OCR output                  | Production-grade multilingual NER across every state format                        |
| Validation       | Local deterministic rules and duplicate checks                     | Live master databases, LGD/cadastral lookup, cross-database verification           |
| Confidence       | Model output when available, documented proxy otherwise            | Statistically calibrated confidence or benchmarked accuracy                        |
| Review           | Single-user queue, edits, flags, audit events                      | Authentication, RBAC, assignments, notifications                                   |
| Storage          | Locally installed MongoDB for records, stages, and audit events    | PostgreSQL/PostGIS, Elasticsearch, encrypted government repository                 |
| GIS/LRMS         | Mock integration adapter/API response                              | Direct government API, parcel geometry, map rendering, writes to systems of record |
| Learning         | Correction log suitable for future training data                   | Automatic retraining, MLflow, model version rollout                                |
| Operations       | Local sequential processing with visible real stage status         | Kubernetes, cloud deployment, horizontal scale, production monitoring              |
| Documents        | PDF/JPEG/PNG land records                                          | Full cadastral-map vectorization or georeferencing workflow                        |

## 6. Required Technical Shape

- Frontend: React with Vite and Tailwind CSS.
- Backend: Node.js with Express.
- OCR service: IndicOCR, wrapped by a small Python REST service if the model cannot run directly from Node.js.
- Storage: locally installed MongoDB; no cloud database or full production database deployment.
- No external AI APIs.
- Processing status must be driven by real backend stage completion and intermediate results. Do not use fake delays or static progress numbers.
- The README must document Python/runtime prerequisites, IndicOCR dependency installation, model download/cache steps, service startup, and known limitations.

## 7. Required Screens

1. **Upload:** document picker, document type selector, upload action, and recent local submissions.
2. **Processing:** actual stage status for preprocessing, OCR, field parsing, validation, and confidence scoring; show available intermediate OCR output and errors.
3. **Extracted Fields Review:** source document/OCR context, editable fields, confidence, validation findings, and accept/edit/flag actions.
4. **Review Queue:** needs-review records, confidence sorting, and navigation into a flagged record.
5. **Dashboard:** real aggregate metrics, chart, and recent records.
6. **Audit Trail:** chronological events for an individual record.

Use a clean official/government-technology dashboard style: neutral background, restrained single accent, clear typography, and left navigation for Upload, Review Queue, and Dashboard. Avoid a generic AI-startup gradient aesthetic.

## 8. Prototype Success Criteria

The hackathon demo is successful when a tester can:

1. Upload a real supported PDF or image without relying on seeded sample data.
2. Observe the document move through real backend processing stages.
3. Inspect actual IndicOCR output and the fields parsed from it.
4. See confidence values or clearly labeled fallback proxies and validation findings.
5. Edit or flag a field and see the resulting correction in the audit trail.
6. Find the record in the review queue when it needs review.
7. See dashboard metrics change based on the processed records.
8. Send a validated record to the mock integration boundary and see that the action is recorded as a local event.
9. Run the system locally from documented setup instructions, including the IndicOCR model setup.

## 9. Known Gaps and Honest Claims

- IndicOCR model support, model output format, hardware requirements, and handwriting performance must be verified during implementation rather than assumed from the pitch deck.
- A field confidence proxy is not equivalent to extraction accuracy. The prototype must not present it as a validated percentage of correctness.
- Without authorized government endpoints and master data, the prototype cannot prove cross-database verification or real GIS parcel linkage.
- The dashboard's accuracy and progress metrics are limited to locally processed prototype records; they are not state-, district-, or population-level operational statistics.
- The stated 70-80% effort reduction and continuous-learning claims belong to the proposed production impact narrative, not to prototype acceptance criteria.
- Security, DPDP compliance, encryption, RBAC, high-volume scaling, and cloud deployment require production design and testing beyond this prototype.

## 10. Phase 2 Deliverables After Confirmation

Once this brief is confirmed, produce four planning documents grounded in it and the source documentation:

- `PRD.md` - prototype requirements, user flows, screen behavior, non-goals, and demo success criteria.
- `ARCHITECTURE.md` - pipeline diagram with real versus simulated stages and module/service mapping.
- `TECH_STACK.md` - committed stack, IndicOCR setup role, and feasibility rationale.
- `FOLDER_STRUCTURE.md` - proposed frontend, backend, OCR service, storage, and documentation layout.

Implementation begins only after those planning documents are confirmed.
