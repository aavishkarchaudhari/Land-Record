# Proposed Folder Structure

```text
Land_Record_Digitization/
├── README.md
├── BUILD_BRIEF.md
├── PRD.md
├── ARCHITECTURE.md
├── TECH_STACK.md
├── FOLDER_STRUCTURE.md
├── .env.example
├── .gitignore
├── package.json                         # optional root scripts for local orchestration
├── frontend/
│   ├── package.json
│   ├── vite.config.*
│   ├── index.html
│   └── src/
│       ├── main.*
│       ├── App.*
│       ├── api/
│       │   └── client.*                 # backend HTTP client
│       ├── components/
│       │   ├── AppShell.*
│       │   ├── Sidebar.*
│       │   ├── StatusBadge.*
│       │   ├── ConfidenceBar.*
│       │   ├── ProcessingStages.*
│       │   ├── FieldReviewRow.*
│       │   ├── ValidationPanel.*
│       │   └── AuditTimeline.*
│       ├── pages/
│       │   ├── UploadPage.*
│       │   ├── ProcessingPage.*
│       │   ├── RecordReviewPage.*
│       │   ├── ReviewQueuePage.*
│       │   ├── DashboardPage.*
│       │   └── AuditPage.*
│       └── styles/
│           └── index.css
├── backend/
│   ├── package.json
│   └── src/
│       ├── server.*
│       ├── app.*
│       ├── config.*
│       ├── routes/
│       │   ├── upload.routes.*
│       │   ├── processing.routes.*
│       │   ├── records.routes.*
│       │   ├── dashboard.routes.*
│       │   ├── audit.routes.*
│       │   └── integration.routes.*
│       ├── controllers/
│       ├── services/
│       │   ├── processing.service.*
│       │   ├── preprocessing.service.*
│       │   ├── ocr-client.service.*
│       │   ├── field-parser.service.*
│       │   ├── validation.service.*
│       │   ├── confidence.service.*
│       │   ├── review.service.*
│       │   ├── dashboard.service.*
│       │   └── integration-adapter.service.*
│       ├── models/
│       │   ├── document.model.*
│       │   ├── processing-run.model.*
│       │   ├── land-record.model.*
│       │   ├── audit-event.model.*
│       │   └── integration-attempt.model.*
│       ├── repositories/
│       │   └── mongo/
│       ├── validators/
│       ├── middleware/
│       └── utils/
├── ocr-service/
│   ├── README.md                         # IndicOCR setup and model download
│   ├── requirements.txt
│   ├── .env.example
│   ├── app.py
│   ├── model_runner.py                   # IndicOCR loading/inference adapter
│   ├── image_preprocessing.py
│   └── schemas.py
├── storage/
│   ├── uploads/.gitkeep
│   ├── processed/.gitkeep
│   └── README.md                         # local file retention notes
└── tests/
    ├── backend/
    │   ├── validation.test.*
    │   ├── field-parser.test.*
    │   └── integration-adapter.test.*
    └── frontend/
        └── review-flow.test.*
```

## Structure Notes

- `frontend` owns presentation and user interactions only; it does not run OCR or validation rules.
- `backend` owns orchestration, persistence, business rules, audit events, and the government-integration abstraction.
- `ocr-service` isolates Python/model dependencies from the Node process and makes the real OCR boundary explicit.
- `storage/uploads` contains user-provided source files and must be ignored by Git except for its placeholder file.
- MongoDB is external to the repository and is configured through environment variables such as `MONGODB_URI` and `MONGODB_DATABASE`.
- The mock LRMS/GIS adapter belongs in the backend because it is a contract boundary, not a frontend simulation.
- Tests focus on deterministic validation, parsing, integration gating, and review behavior; OCR model quality is documented and manually demonstrated with real documents.
