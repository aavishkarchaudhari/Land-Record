# Prototype Technology Stack

## 1. Committed Stack

| Layer        | Technology                            | Prototype role                                                                                                    |
| ------------ | ------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Frontend     | React with Vite                       | Local single-page operator dashboard.                                                                             |
| Styling      | Tailwind CSS                          | Restrained government-tech dashboard styling and responsive layout.                                               |
| Backend      | Node.js + Express                     | REST API, orchestration, validation, review mutations, dashboard queries.                                         |
| OCR          | IndicOCR                              | Actual Indic-script OCR extraction, called through a Python service when required by the model runtime.           |
| OCR service  | Python REST microservice              | Loads the model, receives prepared images, returns OCR text and available metadata.                               |
| Storage      | Locally installed MongoDB             | Document metadata, processing stages, extracted records, corrections, audit events, and mock integration results. |
| File storage | Local filesystem                      | Uploaded source documents and temporary/preprocessed files.                                                       |
| Integration  | Express adapter + local mock endpoint | Demonstrates standardized validated-record handoff without claiming government connectivity.                      |

## 2. Why This Stack Fits the Documentation

The source feasibility notes identify React, Node.js/Express, and Python ML as matching common team skills and suitable for a hackathon prototype. React and Vite provide a quick local UI iteration loop; Express is sufficient for the REST pipeline and adapter abstraction; Python is the practical runtime boundary for IndicOCR if the model is not consumable directly from Node.

The pitch deck lists broader production technologies such as Next.js, PostgreSQL, MongoDB, Elasticsearch, Docker/Kubernetes, Tesseract, TrOCR, OpenCV, spaCy, and cloud infrastructure. This prototype deliberately selects the smallest subset needed to prove the agreed flow: React/Vite, Tailwind, Node/Express, IndicOCR, Python, local MongoDB, and local files. MongoDB is used because it is already installed locally and naturally stores evolving OCR output, field-level findings, and audit events without requiring a full relational deployment.

## 3. IndicOCR Role

IndicOCR is the one real ML dependency. It must process the uploaded document's prepared image and return actual OCR output. The implementation must verify the selected repository/model's API, supported scripts, model download method, and runtime dependencies during setup.

The README must document:

- supported Python version and virtual-environment setup;
- IndicOCR package/repository installation;
- model weights/configuration download and cache location;
- required system libraries and image/PDF dependencies;
- how to start the OCR service;
- expected response shape and known limitations;
- what happens when the model is unavailable or fails.

No external AI API may be used. No hardcoded OCR output or seeded synthetic record may be used as a fallback for a real upload.

## 4. Confidence Strategy

The OCR adapter first consumes model-provided confidence if the selected IndicOCR implementation exposes it. If not, the backend computes a clearly labeled prototype proxy from available recognition metadata and simple field heuristics. This value is useful for routing and demonstration but is not a benchmarked accuracy measurement.

## 5. MongoDB Data Responsibilities

Recommended prototype collections:

- `documents`: source metadata, category, file reference, lifecycle status, and timestamps;
- `processing_runs`: stage states, intermediate OCR text, errors, and model metadata;
- `land_records`: parsed fields, confidence, validation findings, and overall status;
- `audit_events`: lifecycle, review, correction, and integration events;
- `integration_attempts`: outbound payload summary and mock response.

The exact schema may be refined during implementation, but all dashboard figures must be queried from stored records rather than hardcoded.

## 6. Explicitly Not Included

- No Tesseract/TrOCR hybrid is required for this prototype.
- No production NER model, MLflow, retraining, Elasticsearch, PostGIS, GeoServer, QGIS, or cloud deployment.
- No authentication, JWT, RBAC, encryption implementation, or multi-tenant controls.
- No direct BhuNaksha, MahaBhuNakasha, DILRMP, state LRMS, or government GIS integration.
- No external AI APIs.

These technologies remain plausible future architecture options, not hidden prototype dependencies.

## 7. Local Runtime Shape

1. Start MongoDB locally.
2. Start the Python IndicOCR service.
3. Start the Node/Express backend with MongoDB and OCR service URLs configured.
4. Start the Vite frontend.
5. Upload a real document and follow the persisted processing state through review and audit.
