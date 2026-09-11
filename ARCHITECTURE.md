# Prototype Architecture

## 1. Architecture Principle

The prototype is an intelligent bridge between legacy documents and an authorized government integration interface. Government LRMS/GIS systems remain external systems of record. No direct production connection is assumed.

## 2. Pipeline

```mermaid
flowchart LR
    U[Operator uploads PDF/JPEG/PNG] --> API[Node.js + Express API]
    API --> FS[(Local file storage)]
    API --> PRE[Preprocessing module\nPDF render, denoise, contrast]
    PRE --> OCR[Python IndicOCR service\nactual text extraction]
    OCR --> PARSE[Field parser\nheuristic mapping]
    PARSE --> VAL[Validation engine\nformat, area, required fields, duplicates]
    PARSE --> CONF[Confidence service\nmodel confidence or documented proxy]
    VAL --> DEC{Record decision}
    CONF --> DEC
    DEC -->|Auto-Approved| STORE[(MongoDB)]
    DEC -->|Needs Review| STORE
    DEC -->|Rejected| STORE
    STORE --> REVIEW[Review Queue + Fields Review]
    REVIEW --> CORR[Correction and flag events]
    CORR --> STORE
    STORE --> DASH[Dashboard and Audit Trail]
    STORE --> ADAPTER[Integration adapter]
    ADAPTER --> MOCK[Local mock LRMS/GIS API]
    MOCK -. production replacement .-> GOV[Authorized state LRMS / GIS / BhuNaksha]
```

## 3. Stage Ownership and Reality

| Stage                  | Module/service                           | Prototype status            | Notes                                                                       |
| ---------------------- | ---------------------------------------- | --------------------------- | --------------------------------------------------------------------------- |
| Ingestion              | Express upload route                     | Real                        | Accepts real PDF/JPEG/PNG and document type.                                |
| File persistence       | Local upload directory                   | Real                        | MongoDB stores metadata and file reference.                                 |
| Preprocessing          | Node or Python preprocessing module      | Real, limited               | Implements only practical local transformations supported by dependencies.  |
| OCR                    | Python IndicOCR service                  | Real                        | Runs the selected IndicOCR model; failures are surfaced.                    |
| Field extraction       | Backend parser                           | Real, heuristic             | Parses actual OCR output; unknown values remain unknown.                    |
| Validation             | Node validation module                   | Real                        | Local business rules and duplicate checks.                                  |
| Confidence scoring     | OCR adapter plus proxy calculator        | Real with limitation        | Uses model confidence when available; otherwise a documented approximation. |
| Human review           | React review screens and Express routes  | Real                        | Single implied role; edits and flags are persisted.                         |
| Audit                  | MongoDB audit event collection           | Real                        | Records lifecycle events and corrections.                                   |
| Dashboard              | Express aggregation routes + React views | Real                        | Metrics are computed from processed records.                                |
| LRMS/GIS integration   | Adapter plus mock endpoint               | Simulated boundary          | No government endpoint or parcel geometry is used.                          |
| Master database checks | Validation extension point               | Not implemented             | Would require authorized LGD/cadastral/state data.                          |
| Continuous learning    | Correction log                           | Simulated future capability | No live retraining occurs.                                                  |
| RBAC/security layer    | Architectural concern                    | Out of scope                | Single local operator only.                                                 |

## 4. Service Responsibilities

### React frontend

Provides Upload, Processing, Extracted Fields Review, Review Queue, Dashboard, and Audit Trail views. It polls or subscribes to backend processing status and renders the actual persisted state.

### Node.js + Express backend

Owns upload validation, orchestration, processing records, field parsing, validation, confidence fallback, review mutations, dashboard aggregation, audit event creation, and the mock integration endpoint.

### IndicOCR microservice

Loads the IndicOCR model and exposes a local REST endpoint accepting a prepared image and returning OCR text plus model metadata/confidence where available. The Node backend treats the service as a replaceable OCR adapter and records errors instead of returning fake output.

### MongoDB

Stores documents, processing stages, OCR results, extracted fields, validation findings, corrections, audit events, and integration attempts. Collections may be kept simple for the prototype; production indexing, retention, encryption, and access controls are not part of this build.

### Integration adapter

Maps the validated internal record to a standardized outbound payload and calls a local mock LRMS/GIS endpoint. This adapter is the seam where an authorized, state-specific interface could be added later without changing OCR or review logic.

## 5. Processing State Model

A document record should expose stage states such as `pending`, `running`, `completed`, and `failed`, with timestamps and error details. The UI must derive its processing display from these states. A failed OCR or preprocessing stage must remain visible and must not be represented as successful extraction.

## 6. Decision Rules

- `Auto-Approved`: required fields pass local validation and no critical field is unknown or below the configured confidence threshold.
- `Needs Review`: low-confidence/unknown critical field, soft validation finding, duplicate candidate, or reviewer flag.
- `Rejected`: hard validation failure or unusable processing result.

The exact thresholds should be configuration values documented in the implementation, not hidden constants in the UI.

## 7. External System Boundary

The source documentation describes eventual adapters for state LRMS, DILRMP, cadastral GIS, and BhuNaksha/MahaBhuNakasha. The prototype uses no external government API, GIS map, or production database. The mock response demonstrates contract shape and auditability only.
