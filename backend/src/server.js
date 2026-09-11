import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import multer from 'multer';
import { MongoClient, ObjectId } from 'mongodb';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');
const uploadDir = path.join(rootDir, 'storage/uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const port = Number(process.env.PORT || 4000);
const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
const databaseName = process.env.MONGODB_DATABASE || 'land_record_digitization';
const client = new MongoClient(mongoUri);
const upload = multer({
    dest: uploadDir,
    limits: { fileSize: 25 * 1024 * 1024 },
    fileFilter: (_request, file, callback) => {
        const accepted = ['application/pdf', 'image/jpeg', 'image/png'];
        callback(null, accepted.includes(file.mimetype));
    }
});

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(uploadDir));

let database;

function serializeRecord(record) {
    return { ...record, _id: record._id?.toString() };
}

async function updateStage(recordId, name, status, extra = {}) {
    await database.collection('land_records').updateOne(
        { _id: recordId, 'stages.name': name },
        { $set: { 'stages.$.status': status, 'stages.$.updatedAt': new Date(), ...extra, updatedAt: new Date() } }
    );
    await database.collection('audit_events').insertOne({ recordId, type: 'stage', stage: name, status, createdAt: new Date() });
}

function parseFields(text) {
    const source = text || '';
    const find = (labels) => {
        const expression = new RegExp(`(?:${labels.join('|')})\\s*[:\\-]?\\s*([^\\n]+)`, 'i');
        return source.match(expression)?.[1]?.trim() || '';
    };
    return {
        ownerName: { value: find(['owner', 'landowner', 'नाम']), confidence: 0 },
        surveyNumber: { value: find(['survey', 'khasra', 'खसरा']), confidence: 0 },
        khataNumber: { value: find(['khata', 'खाता']), confidence: 0 },
        plotArea: { value: find(['area', 'plot area', 'क्षेत्रफल']), confidence: 0 },
        village: { value: find(['village', 'गांव', 'ग्राम']), confidence: 0 },
        tehsil: { value: find(['tehsil', 'तहसील']), confidence: 0 },
        district: { value: find(['district', 'जिला']), confidence: 0 },
        landClassification: { value: find(['land classification', 'land type', 'भूमि']), confidence: 0 },
        ownershipType: { value: find(['ownership', 'स्वामित्व']), confidence: 0 },
        mutationStatus: { value: find(['mutation', 'नामांतरण']), confidence: 0 }
    };
}

function validateFields(fields, existingRecords) {
    const findings = [];
    const owner = fields.ownerName.value;
    const area = Number.parseFloat(fields.plotArea.value.replace(/[^0-9.]/g, ''));
    const survey = fields.surveyNumber.value;
    if (!owner) findings.push({ field: 'ownerName', severity: 'hard', message: 'Owner name was not detected.' });
    if (!survey) findings.push({ field: 'surveyNumber', severity: 'hard', message: 'Survey or khasra number was not detected.' });
    if (!Number.isFinite(area) || area <= 0) findings.push({ field: 'plotArea', severity: 'hard', message: 'Plot area must be a positive number.' });
    for (const field of ['village', 'tehsil', 'district']) {
        if (!fields[field].value) findings.push({ field, severity: 'soft', message: `${field} was not detected.` });
    }
    if (survey && existingRecords.some((record) => record.fields?.surveyNumber?.value === survey)) {
        findings.push({ field: 'surveyNumber', severity: 'hard', message: 'Duplicate survey number found in the local record set.' });
    }
    return findings;
}

async function processRecord(recordId) {
    const record = await database.collection('land_records').findOne({ _id: recordId });
    if (!record) return;
    try {
        await updateStage(recordId, 'Preprocessing', 'running');
        await updateStage(recordId, 'Preprocessing', 'completed');
        await updateStage(recordId, 'IndicOCR extraction', 'running');
        const filePath = path.join(uploadDir, record.storedFilename);
        const payload = new FormData();
        payload.append('document', new Blob([await fs.promises.readFile(filePath)], { type: record.mimeType }), record.filename);
        const ocrResponse = await fetch(`${process.env.OCR_SERVICE_URL || 'http://127.0.0.1:8000'}/ocr`, { method: 'POST', body: payload });
        if (!ocrResponse.ok) throw new Error(`IndicOCR service returned ${ocrResponse.status}: ${await ocrResponse.text()}`);
        const ocrResult = await ocrResponse.json();
        await database.collection('land_records').updateOne({ _id: recordId }, { $set: { ocrText: ocrResult.text || '', ocrMetadata: ocrResult.metadata || {} } });
        await updateStage(recordId, 'IndicOCR extraction', 'completed');
        await updateStage(recordId, 'Field parsing', 'running');
        const fields = parseFields(ocrResult.text || '');
        await database.collection('land_records').updateOne({ _id: recordId }, { $set: { fields } });
        await updateStage(recordId, 'Field parsing', 'completed');
        await updateStage(recordId, 'Validation', 'running');
        const existingRecords = await database.collection('land_records').find({ _id: { $ne: recordId } }).toArray();
        const findings = validateFields(fields, existingRecords);
        await database.collection('land_records').updateOne({ _id: recordId }, { $set: { findings } });
        await updateStage(recordId, 'Validation', 'completed');
        await updateStage(recordId, 'Confidence scoring', 'running');
        const populated = Object.values(fields).filter((field) => field.value).length;
        const overallConfidence = Math.round((populated / Object.keys(fields).length) * 100);
        const status = findings.some((finding) => finding.severity === 'hard') || overallConfidence < 70 ? 'Needs Review' : 'Auto-Approved';
        await database.collection('land_records').updateOne({ _id: recordId }, { $set: { overallConfidence, status, updatedAt: new Date() } });
        await updateStage(recordId, 'Confidence scoring', 'completed');
    } catch (error) {
        await database.collection('land_records').updateOne({ _id: recordId }, { $set: { status: 'Needs Review', processingError: error.message, updatedAt: new Date() } });
        await database.collection('audit_events').insertOne({ recordId, type: 'error', message: error.message, createdAt: new Date() });
    }
}

app.get('/api/health', (_request, response) => {
    response.json({ ok: true, service: 'land-record-backend', mongodb: Boolean(database) });
});

app.get('/api/dashboard', async (_request, response) => {
    const records = database ? await database.collection('land_records').find({}).toArray() : [];
    const processed = records.length;
    const approved = records.filter((record) => record.status === 'Auto-Approved').length;
    const pending = records.filter((record) => record.status === 'Needs Review').length;
    const confidence = processed
        ? Math.round(records.reduce((sum, record) => sum + (record.overallConfidence || 0), 0) / processed)
        : 0;
    response.json({ processed, approvedPercent: processed ? Math.round((approved / processed) * 100) : 0, pending, confidence, flagRate: processed ? Math.round((pending / processed) * 100) : 0 });
});

app.get('/api/records', async (_request, response) => {
    const records = database ? await database.collection('land_records').find({}).sort({ createdAt: -1 }).limit(50).toArray() : [];
    response.json(records.map(serializeRecord));
});

app.get('/api/records/:id', async (request, response) => {
    if (!database || !ObjectId.isValid(request.params.id)) return response.status(404).json({ error: 'Record not found' });
    const record = await database.collection('land_records').findOne({ _id: new ObjectId(request.params.id) });
    if (!record) return response.status(404).json({ error: 'Record not found' });
    response.json(serializeRecord(record));
});

app.post('/api/uploads', upload.single('document'), async (request, response) => {
    if (!request.file) return response.status(400).json({ error: 'Upload a PDF, JPEG, or PNG document.' });
    if (!request.body.documentType) return response.status(400).json({ error: 'Select a document type.' });
    if (!database) return response.status(503).json({ error: 'MongoDB is not connected.' });

    const now = new Date();
    const documentRecord = {
        filename: request.file.originalname,
        storedFilename: request.file.filename,
        mimeType: request.file.mimetype,
        documentType: request.body.documentType,
        status: 'Processing',
        stages: [
            { name: 'Preprocessing', status: 'pending' },
            { name: 'IndicOCR extraction', status: 'pending' },
            { name: 'Field parsing', status: 'pending' },
            { name: 'Validation', status: 'pending' },
            { name: 'Confidence scoring', status: 'pending' }
        ],
        fields: {},
        findings: [],
        overallConfidence: null,
        createdAt: now,
        updatedAt: now
    };
    const result = await database.collection('land_records').insertOne(documentRecord);
    await database.collection('audit_events').insertOne({ recordId: result.insertedId, type: 'upload', message: 'Document uploaded', createdAt: now });
    processRecord(result.insertedId).catch((error) => console.error('Processing failed:', error.message));
    response.status(201).json({ id: result.insertedId.toString(), status: documentRecord.status });
});

app.patch('/api/records/:id/fields', async (request, response) => {
    if (!database || !ObjectId.isValid(request.params.id)) return response.status(404).json({ error: 'Record not found' });
    const { field, value, action = 'edit' } = request.body;
    if (!field) return response.status(400).json({ error: 'Field is required.' });
    const id = new ObjectId(request.params.id);
    const record = await database.collection('land_records').findOne({ _id: id });
    if (!record) return response.status(404).json({ error: 'Record not found' });
    const previousValue = record.fields?.[field]?.value ?? null;
    await database.collection('land_records').updateOne({ _id: id }, { $set: { [`fields.${field}.value`]: value, updatedAt: new Date(), status: action === 'flag' ? 'Needs Review' : record.status } });
    await database.collection('audit_events').insertOne({ recordId: id, type: 'correction', field, previousValue, value, action, createdAt: new Date() });
    response.json({ ok: true });
});

app.get('/api/records/:id/audit', async (request, response) => {
    if (!database || !ObjectId.isValid(request.params.id)) return response.status(404).json({ error: 'Record not found' });
    const events = await database.collection('audit_events').find({ recordId: new ObjectId(request.params.id) }).sort({ createdAt: 1 }).toArray();
    response.json(events.map(serializeRecord));
});

app.post('/api/records/:id/integrate', async (request, response) => {
    if (!database || !ObjectId.isValid(request.params.id)) return response.status(404).json({ error: 'Record not found' });
    const id = new ObjectId(request.params.id);
    const record = await database.collection('land_records').findOne({ _id: id });
    if (!record) return response.status(404).json({ error: 'Record not found' });
    if (record.status !== 'Auto-Approved') return response.status(409).json({ error: 'Only auto-approved records can be pushed to the mock LRMS.' });
    const payload = {
        survey_number: record.fields?.surveyNumber?.value || '',
        owner: record.fields?.ownerName?.value || '',
        khata_number: record.fields?.khataNumber?.value || '',
        plot_area: record.fields?.plotArea?.value || '',
        village: record.fields?.village?.value || '',
        tehsil: record.fields?.tehsil?.value || '',
        district: record.fields?.district?.value || ''
    };
    const result = { destination: 'mock-lrms', status: 'accepted', reference: `MOCK-${Date.now()}` };
    await database.collection('integration_attempts').insertOne({ recordId: id, payload, result, createdAt: new Date() });
    await database.collection('audit_events').insertOne({ recordId: id, type: 'integration', message: `Accepted by mock LRMS as ${result.reference}`, createdAt: new Date() });
    response.json(result);
});

async function start() {
    try {
        await client.connect();
        database = client.db(databaseName);
        await database.collection('land_records').createIndex({ createdAt: -1 });
        await database.collection('audit_events').createIndex({ recordId: 1, createdAt: 1 });
        app.listen(port, () => console.log(`Backend listening on http://127.0.0.1:${port}`));
    } catch (error) {
        console.error('MongoDB connection failed:', error.message);
        process.exitCode = 1;
    }
}

start();
