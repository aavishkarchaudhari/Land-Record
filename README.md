# AI-Powered Land Record Digitization Prototype

This repository contains the Phase 3 local prototype for Smart India Hackathon 2026, Problem Statement 26018.

## Current implementation

- React/Vite dashboard with upload, processing-aware queue, extracted-field review, audit timeline, dashboard metrics, and mock LRMS action.
- Node.js + Express API with MongoDB connection, upload metadata persistence, processing orchestration, field parsing, validation, dashboard aggregation, review mutations, integration gating, and audit routes.
- Python FastAPI OCR service contract for the actual IndicOCR model.
- Local filesystem storage for uploaded source files.

The local workflow now stores real uploads, runs the OCR service contract, parses returned text, validates fields, routes records for review, records corrections, and gates the mock integration action. It does not fabricate OCR output when IndicOCR is unavailable.

## Prerequisites

- Node.js 20+
- MongoDB running locally on `mongodb://127.0.0.1:27017`
- Python 3.10+ for the OCR service
- The IndicOCR model and its upstream runtime dependencies

## Setup

```powershell
npm install
Copy-Item .env.example .env
npm run build
```

Start the backend and frontend separately during development:

```powershell
npm run dev --workspace backend
npm run dev --workspace frontend
```

The dashboard runs at `http://localhost:5173`; the API runs at `http://localhost:4000`.

Start the OCR service after creating a Python virtual environment:

```powershell
python -m venv ocr-service/.venv
.\ocr-service\.venv\Scripts\Activate.ps1
pip install -r ocr-service/requirements.txt
uvicorn app:app --app-dir ocr-service --host 127.0.0.1 --port 8000
```

## IndicOCR setup

The selected model is `bodhan-ai/indic-ocr` from the project documentation. Confirm the upstream model's current installation and inference instructions before downloading weights. Set `INDICOCR_MODEL_PATH` to the local model directory and implement the model-specific adapter in `ocr-service/app.py`/`model_runner.py` before enabling extraction. The service returns an explicit error while the model is not installed or wired; it never returns hardcoded OCR text.

This prototype defaults to `INDICOCR_DEVICE=cpu` for laptops without a GPU. Set it to `cuda` only when using a compatible CUDA-enabled PyTorch installation. CPU inference can be slow and memory-intensive.

## Storage

MongoDB stores document metadata, processing records, extracted fields, confidence, validation findings, corrections, audit events, and mock integration results. Uploaded files are stored under `storage/uploads/`, which is ignored by Git.

## Scope boundary

The prototype does not include authentication/RBAC, government LRMS/GIS connectivity, cadastral map rendering, live model retraining, production encryption, cloud deployment, or direct BhuNaksha/DILRMP access. See [BUILD_BRIEF.md](BUILD_BRIEF.md), [PRD.md](PRD.md), and [ARCHITECTURE.md](ARCHITECTURE.md) for the agreed boundary.
