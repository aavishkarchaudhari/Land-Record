import { useEffect, useState } from 'react';

const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:4000/api';
const types = ['Khatauni', 'RoR', 'Patta', 'Jamabandi'];

function Metric({ label, value, detail }) {
    return <article className="metric"><span>{label}</span><strong>{value}</strong><small>{detail}</small></article>;
}

function App() {
    const [view, setView] = useState('dashboard');
    const [dashboard, setDashboard] = useState({ processed: 0, approvedPercent: 0, pending: 0, confidence: 0, flagRate: 0 });
    const [records, setRecords] = useState([]);
    const [documentType, setDocumentType] = useState(types[0]);
    const [file, setFile] = useState(null);
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const [selected, setSelected] = useState(null);
    const [audit, setAudit] = useState([]);

    async function refresh() {
        const [dashboardResponse, recordsResponse] = await Promise.all([fetch(`${API}/dashboard`), fetch(`${API}/records`)]);
        if (dashboardResponse.ok) setDashboard(await dashboardResponse.json());
        if (recordsResponse.ok) setRecords(await recordsResponse.json());
    }

    useEffect(() => { refresh().catch(() => setMessage('Backend is not connected yet. Start MongoDB and the API.')); }, []);

    useEffect(() => {
        if (view !== 'dashboard') refresh().catch(() => { });
        const timer = setInterval(() => refresh().catch(() => { }), 2500);
        return () => clearInterval(timer);
    }, [view]);

    async function upload(event) {
        event.preventDefault();
        if (!file) return setMessage('Choose a PDF, JPEG, or PNG document first.');
        const body = new FormData();
        body.append('document', file);
        body.append('documentType', documentType);
        setLoading(true); setMessage('Uploading document metadata...');
        const response = await fetch(`${API}/uploads`, { method: 'POST', body });
        const result = await response.json();
        setLoading(false);
        setMessage(response.ok ? `Record ${result.id} created. Processing orchestration is next.` : result.error);
        if (response.ok) { setFile(null); setView('queue'); await refresh(); }
    }

    async function openRecord(record) {
        const [recordResponse, auditResponse] = await Promise.all([fetch(`${API}/records/${record._id}`), fetch(`${API}/records/${record._id}/audit`)]);
        if (recordResponse.ok) setSelected(await recordResponse.json());
        if (auditResponse.ok) setAudit(await auditResponse.json());
        setView('review');
    }

    async function updateField(field, value, action = 'edit') {
        if (!selected) return;
        await fetch(`${API}/records/${selected._id}/fields`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ field, value, action }) });
        await openRecord(selected); await refresh();
    }

    async function integrate() {
        const response = await fetch(`${API}/records/${selected._id}/integrate`, { method: 'POST' });
        const result = await response.json();
        setMessage(response.ok ? `Mock LRMS accepted ${result.reference}.` : result.error);
        await openRecord(selected);
    }

    return <div className="app-shell">
        <aside className="sidebar">
            <div className="brand"><div className="brand-mark">LR</div><div><strong>Land Record</strong><span>Digitization desk</span></div></div>
            <nav><a className={view === 'upload' ? 'active' : ''} href="#upload" onClick={() => setView('upload')}>Upload</a><a className={view === 'queue' || view === 'review' ? 'active' : ''} href="#queue" onClick={() => setView('queue')}>Review queue</a><a className={view === 'dashboard' ? 'active' : ''} href="#dashboard" onClick={() => setView('dashboard')}>Dashboard</a></nav>
            <div className="sidebar-note"><span className="live-dot" />Local prototype<br /><small>MongoDB connected through API</small></div>
        </aside>
        <main className="content">
            <header className="topbar"><div><p className="eyebrow">NEXUS / SIH 2026</p><h1>{view === 'review' ? 'Record review' : view === 'queue' ? 'Review queue' : view === 'upload' ? 'Upload a record' : 'Land record operations'}</h1><p className="subhead">Turn archival documents into records a reviewer can trust.</p></div><div className="system-status"><span className="live-dot" /> Prototype workspace</div></header>
            {view !== 'review' && <section id="dashboard" className="metrics"><Metric label="Documents processed" value={dashboard.processed} detail="from MongoDB" /><Metric label="Auto-approved" value={`${dashboard.approvedPercent}%`} detail="eligible records" /><Metric label="Pending review" value={dashboard.pending} detail="needs attention" /><Metric label="Average confidence" value={`${dashboard.confidence}%`} detail="model or proxy" /></section>}
            {(view === 'dashboard' || view === 'upload') && <section className="workspace-grid">
                <form id="upload" className="panel upload-panel" onSubmit={upload}><div className="panel-heading"><div><p className="eyebrow">01 / INGESTION</p><h2>Upload a land record</h2></div><span className="tag">Real document only</span></div><p className="panel-copy">Start with a scanned PDF or image. The pipeline preserves the source and exposes OCR output for review.</p><label className="dropzone"><input type="file" accept="application/pdf,image/jpeg,image/png" onChange={(event) => setFile(event.target.files?.[0] || null)} /><span className="upload-icon">↑</span><strong>{file ? file.name : 'Choose a document'}</strong><small>PDF, JPEG, or PNG · up to 25 MB</small></label><label className="field-label">Document type<select value={documentType} onChange={(event) => setDocumentType(event.target.value)}>{types.map((type) => <option key={type}>{type}</option>)}</select></label><button className="primary-button" disabled={loading}>{loading ? 'Uploading...' : 'Start processing'} <span>→</span></button>{message && <p className="message">{message}</p>}</form>
                <RecordList records={records} onOpen={openRecord} title="Recent records" />
            </section>}
            {view === 'queue' && <RecordList records={records.filter((record) => record.status === 'Needs Review' || record.status === 'Processing')} onOpen={openRecord} title="Needs review and processing" />}
            {view === 'review' && selected && <ReviewPanel record={selected} audit={audit} onUpdate={updateField} onIntegrate={integrate} message={message} />}
            {view === 'dashboard' && <section className="pipeline"><div><p className="eyebrow">PROCESSING PIPELINE</p><h2>Traceable by design</h2></div><div className="pipeline-steps"><span><b>01</b>Preprocess</span><i>→</i><span><b>02</b>IndicOCR</span><i>→</i><span><b>03</b>Map fields</span><i>→</i><span><b>04</b>Validate</span><i>→</i><span><b>05</b>Review</span></div></section>}
        </main>
    </div>;
}

function RecordList({ records, onOpen, title }) {
    return <section id="queue" className="panel queue-panel full-panel"><div className="panel-heading"><div><p className="eyebrow">02 / REVIEW QUEUE</p><h2>{title}</h2></div><span className="count-badge">{records.length}</span></div><div className="record-list">{records.length === 0 ? <div className="empty-state"><strong>No records yet</strong><span>Uploaded documents will appear here after they are stored.</span></div> : records.map((record) => <button className="record-row record-button" key={record._id} onClick={() => onOpen(record)}><div><strong>{record.filename}</strong><span>{record.documentType} · {new Date(record.createdAt).toLocaleString()}</span></div><span className={`status ${record.status === 'Needs Review' ? 'warning' : 'neutral'}`}>{record.status}</span></button>)}</div></section>;
}

function ReviewPanel({ record, audit, onUpdate, onIntegrate, message }) {
    const fields = Object.entries(record.fields || {});
    return <section className="review-layout"><div className="panel"><div className="panel-heading"><div><p className="eyebrow">03 / EXTRACTED FIELDS</p><h2>{record.filename}</h2></div><span className={`status ${record.status === 'Needs Review' ? 'warning' : ''}`}>{record.status}</span></div><p className="panel-copy">OCR text and field confidence are shown as returned or calculated by the local pipeline.</p>{record.processingError && <p className="finding">Processing error: {record.processingError}</p>}<details className="ocr-output" open><summary>Raw OCR output</summary><pre>{record.ocrText || 'No OCR text returned yet. Check the processing timeline and OCR service status.'}</pre></details><div className="stage-list">{(record.stages || []).map((stage) => <span key={stage.name} className={stage.status}>{stage.name}: {stage.status}</span>)}</div><div className="field-review-list">{fields.map(([name, field]) => <div className="field-review" key={name}><div><strong>{name}</strong><span>{field.confidence || 0}% confidence</span></div><input defaultValue={field.value} onBlur={(event) => onUpdate(name, event.target.value)} /><button className="mini-button" onClick={() => onUpdate(name, field.value, 'flag')}>Flag</button></div>)}</div>{record.findings?.map((finding) => <p className="finding" key={`${finding.field}-${finding.message}`}>{finding.severity}: {finding.message}</p>)}{record.status === 'Auto-Approved' && <button className="primary-button" onClick={onIntegrate}>Push to mock LRMS →</button>}{message && <p className="message">{message}</p>}</div><aside className="panel audit-panel"><p className="eyebrow">04 / AUDIT TRAIL</p><h2>Record timeline</h2><div className="timeline">{audit.map((event) => <div key={event._id}><span>{event.type}</span><strong>{event.message || `${event.stage}: ${event.status}`}</strong><small>{new Date(event.createdAt).toLocaleString()}</small></div>)}</div></aside></section>;
}

export default App;
