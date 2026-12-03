import React, { useState } from 'react';
import { expenseApi } from '../api/client';
import { IconReceipt, IconShieldAlert, IconUpload } from '../components/Icons';

const PIPELINE_STEPS = [
  '1. OCR / Extraction',
  '2. Validation & Math',
  '3. Categorization',
  '4. Policy & Duplicate Audit',
  '5. Approval Routing',
];

export default function ExpenseWorkspace({ onNavigate }) {
  const [subMode, setSubMode] = useState('single'); // 'single' | 'bulk'
  const [employeeId, setEmployeeId] = useState('emp_shrishti_19');
  const [departmentId, setDepartmentId] = useState('dept_engineering');

  // Single state
  const [singleFile, setSingleFile] = useState(null);
  const [singleLoading, setSingleLoading] = useState(false);
  const [singleError, setSingleError] = useState(null);
  const [singleResult, setSingleResult] = useState(null);

  // Bulk state
  const [bulkFiles, setBulkFiles] = useState([]);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [bulkError, setBulkError] = useState(null);
  const [bulkResult, setBulkResult] = useState(null);

  const handleSingleSubmit = async (e) => {
    e?.preventDefault();
    if (!singleFile) return;
    await runSingleParse(singleFile);
  };

  const runSingleParse = async (fileToUpload, sampleType = '') => {
    setSingleLoading(true);
    setSingleError(null);
    const fd = new FormData();
    fd.append('employeeId', employeeId.trim() || 'emp_demo');
    fd.append('departmentId', departmentId);
    fd.append('image', fileToUpload);
    if (sampleType) fd.append('sampleType', sampleType);

    try {
      const res = await expenseApi.parseReceipt(fd);
      setSingleResult(res);
    } catch (err) {
      setSingleError(err.message || 'Failed to process receipt.');
    } finally {
      setSingleLoading(false);
    }
  };

  const handleSampleReceipt = async (sampleType = 'clean') => {
    const sampleBlob = new Blob([`DEMO_SAMPLE_RECEIPT_${sampleType}`], { type: 'image/png' });
    const file = new File([sampleBlob], `sample_${sampleType}_receipt.png`, { type: 'image/png' });
    setSingleFile(file);
    await runSingleParse(file, sampleType);
  };

  const handleBulkSubmit = async (e) => {
    e?.preventDefault();
    if (bulkFiles.length === 0) return;
    await runBulkParse(bulkFiles);
  };

  const runBulkParse = async (filesList, sampleMode = '') => {
    setBulkLoading(true);
    setBulkError(null);
    const fd = new FormData();
    fd.append('employeeId', employeeId.trim() || 'emp_batch_ops');
    fd.append('departmentId', departmentId);
    if (sampleMode) fd.append('sampleMode', sampleMode);
    filesList.forEach((f) => fd.append('receipts', f));

    try {
      const res = await expenseApi.bulkParseReceipts(fd);
      setBulkResult(res);
    } catch (err) {
      setBulkError(err.message || 'Failed to process batch.');
    } finally {
      setBulkLoading(false);
    }
  };

  const handleSampleBulk = async () => {
    const files = [1, 2, 3].map(
      (i) => new File([new Blob([`DEMO_BATCH_RECEIPT_${i}`], { type: 'image/png' })], `demo_batch_${i}.png`, { type: 'image/png' })
    );
    setBulkFiles(files);
    await runBulkParse(files, 'mixed');
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="eyebrow">AGENT 1 — EXPENSE PROCESSING &amp; COMPLIANCE</span>
          <h1 className="page-title">Smart Expense Receipt Parser</h1>
          <p className="page-subtitle">
            Upload single or batch receipts for structured extraction, math validation, categorization, duplicate checks, and policy audit.
          </p>
        </div>

        <div className="segmented-tabs">
          <button
            type="button"
            className={`seg-btn ${subMode === 'single' ? 'active' : ''}`}
            onClick={() => setSubMode('single')}
          >
            Single Receipt
          </button>
          <button
            type="button"
            className={`seg-btn ${subMode === 'bulk' ? 'active' : ''}`}
            onClick={() => setSubMode('bulk')}
          >
            Bulk Batch Upload
          </button>
        </div>
      </div>

      {/* Pipeline Stepper */}
      <div className="pipeline-bar">
        {PIPELINE_STEPS.map((step) => (
          <div key={step} className="pipeline-chip">
            {step}
          </div>
        ))}
      </div>

      {subMode === 'single' ? (
        <div className="grid-2" style={{ marginTop: '1rem' }}>
          {/* Upload Card */}
          <section className="card">
            <div className="card-header-row">
              <h2 className="card-title">Submit Receipt</h2>
              <span className="badge badge-neutral">JPG, PNG, PDF</span>
            </div>

            <form onSubmit={handleSingleSubmit} className="form-stack">
              <div className="grid-2">
                <label className="field-label">
                  <span>Employee ID</span>
                  <input
                    type="text"
                    className="input-control"
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    required
                  />
                </label>

                <label className="field-label">
                  <span>Department</span>
                  <select
                    className="input-control"
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                  >
                    <option value="dept_engineering">Engineering</option>
                    <option value="dept_product">Product</option>
                    <option value="dept_sales">Sales &amp; Marketing</option>
                    <option value="dept_finance">Finance &amp; Ops</option>
                    <option value="dept_executive">Executive</option>
                  </select>
                </label>
              </div>

              <label className="dropzone-box">
                <input
                  type="file"
                  accept="image/jpeg,image/png,application/pdf"
                  style={{ display: 'none' }}
                  onChange={(e) => setSingleFile(e.target.files?.[0] || null)}
                />
                <IconUpload size={24} className="text-emerald" />
                <p className="dropzone-title">
                  {singleFile ? singleFile.name : 'Click to select a receipt image (JPG, PNG, PDF)'}
                </p>
                <p className="text-xs text-muted">
                  {singleFile
                    ? `${(singleFile.size / 1024).toFixed(1)} KB ready to process`
                    : 'Files are audited against daily meal ($50), general ($150), and 24h duplicate rules.'}
                </p>
              </label>

              {singleError && (
                <div className="banner banner-error">
                  <IconShieldAlert size={16} />
                  <span>{singleError}</span>
                </div>
              )}

              <div className="card-actions">
                <button type="submit" className="btn btn-primary" disabled={!singleFile || singleLoading}>
                  <IconReceipt size={16} />
                  <span>{singleLoading ? 'Processing…' : 'Parse & Audit Receipt'}</span>
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => handleSampleReceipt('clean')} disabled={singleLoading}>
                  Demo: Clean ($12.99)
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => handleSampleReceipt('problematic')} disabled={singleLoading}>
                  Demo: Flagged ($85 + Wine)
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => handleSampleReceipt('low_confidence')} disabled={singleLoading}>
                  Demo: Low Confidence
                </button>
              </div>
            </form>
          </section>

          {/* Result Card */}
          <section className="card">
            <div className="card-header-row">
              <h2 className="card-title">Audit &amp; Compliance Decision</h2>
              {singleResult && (
                <span className={`badge ${singleResult.isMock ? 'badge-amber' : 'badge-emerald'}`}>
                  {singleResult.isMock ? 'Demo Fallback Data' : singleResult.extractionSource}
                </span>
              )}
            </div>

            {!singleResult && !singleLoading && (
              <div className="empty-state">
                <IconReceipt size={32} className="text-muted" />
                <p>Upload a receipt or run the sample demo receipt to see extraction, policy checks, and approval recommendation.</p>
              </div>
            )}

            {singleLoading && (
              <div className="loading-state">
                <div className="spinner" />
                <span>Running OCR extraction, validation, categorization, and policy audit…</span>
              </div>
            )}

            {singleResult && !singleLoading && (
              <div className="result-stack">
                {singleResult.extractionNote && (
                  <div className={`banner ${singleResult.isMock ? 'banner-warn' : 'banner-info'}`}>
                    <span>{singleResult.extractionNote}</span>
                  </div>
                )}

                <div className={`decision-box ${decisionClass(singleResult.approval?.recommendation)}`}>
                  <div className="decision-box-top">
                    <strong>{singleResult.approval?.recommendation || 'NEEDS_REVIEW'}</strong>
                    <span className="font-mono text-xs">
                      {singleResult.receiptId} • {singleResult.processingTimeMs ?? '—'} ms
                    </span>
                  </div>
                  <p>{singleResult.approval?.reason}</p>
                  {singleResult.approval?.requiredApproval && (
                    <p className="text-xs" style={{ marginTop: '0.25rem' }}>
                      Required Approver: <strong>{singleResult.approval.requiredApproval.toUpperCase()}</strong>
                    </p>
                  )}
                </div>

                <div className="grid-4">
                  <div className="info-tile">
                    <span className="tile-label">Vendor</span>
                    <span className="tile-value">{singleResult.extraction?.vendor || '—'}</span>
                  </div>
                  <div className="info-tile">
                    <span className="tile-label">Amount</span>
                    <span className="tile-value">${Number(singleResult.extraction?.amount || 0).toFixed(2)}</span>
                  </div>
                  <div className="info-tile">
                    <span className="tile-label">Category</span>
                    <span className="tile-value">{singleResult.categorization?.category || 'Other'}</span>
                  </div>
                  <div className="info-tile">
                    <span className="tile-label">Confidence</span>
                    <span className="tile-value">
                      {Math.round(Number(singleResult.extraction?.confidence || 0) * 100)}%
                    </span>
                  </div>
                </div>

                <div>
                  <h3 className="section-heading">Automated Policy Checks</h3>
                  <div className="checks-stack">
                    {(singleResult.compliance?.policyChecks || []).map((chk, idx) => (
                      <div key={idx} className={`check-row ${chk.status === 'pass' ? 'check-pass' : 'check-fail'}`}>
                        <span className="check-dot">{chk.status === 'pass' ? 'PASS' : 'FAIL'}</span>
                        <div>
                          <strong>{String(chk.rule || '').replace(/_/g, ' ').toUpperCase()}:</strong> {chk.message}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="section-heading">Itemized Line Items</h3>
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Description</th>
                          <th>Qty</th>
                          <th>Price</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(singleResult.extraction?.items || []).map((itm, idx) => (
                          <tr key={idx}>
                            <td>{itm.name}</td>
                            <td>{itm.quantity || 1}</td>
                            <td>${Number(itm.price || 0).toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <p className="text-xs text-muted">
                  {singleResult.paymentDisclaimer}
                </p>

                {singleResult.approval?.recommendation !== 'AUTO_APPROVE' && (
                  <button type="button" className="btn btn-secondary" onClick={() => onNavigate('expense-review')}>
                    Open in Expense Review Queue →
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
      ) : (
        <section className="card" style={{ marginTop: '1rem' }}>
          <div className="card-header-row">
            <h2 className="card-title">Batch Receipt Processing</h2>
            <span className="badge badge-neutral">Up to 50 receipts</span>
          </div>

          <form onSubmit={handleBulkSubmit} className="form-stack">
            <div className="grid-2">
              <label className="field-label">
                <span>Submitting Employee ID</span>
                <input
                  type="text"
                  className="input-control"
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  required
                />
              </label>
              <label className="field-label">
                <span>Department</span>
                <select
                  className="input-control"
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                >
                  <option value="dept_sales">Sales &amp; Marketing</option>
                  <option value="dept_engineering">Engineering</option>
                  <option value="dept_finance">Finance</option>
                </select>
              </label>
            </div>

            <label className="dropzone-box">
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,application/pdf"
                style={{ display: 'none' }}
                onChange={(e) => setBulkFiles(Array.from(e.target.files || []))}
              />
              <IconUpload size={24} className="text-emerald" />
              <p className="dropzone-title">
                {bulkFiles.length > 0
                  ? `${bulkFiles.length} receipt file(s) selected`
                  : 'Click to select multiple receipt files'}
              </p>
              <p className="text-xs text-muted">
                Sequential duplicate detection will automatically flag identical receipts in the batch.
              </p>
            </label>

            {bulkError && (
              <div className="banner banner-error">
                <IconShieldAlert size={16} />
                <span>{bulkError}</span>
              </div>
            )}

            <div className="card-actions">
              <button type="submit" className="btn btn-primary" disabled={bulkFiles.length === 0 || bulkLoading}>
                {bulkLoading ? 'Processing Batch…' : 'Process Batch Receipts'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleSampleBulk} disabled={bulkLoading}>
                Simulate 3-Receipt Demo Batch
              </button>
            </div>
          </form>

          {bulkResult && (
            <div style={{ marginTop: '1.5rem' }}>
              <div className="grid-4">
                <div className="info-tile">
                  <span className="tile-label">Batch ID</span>
                  <span className="tile-value font-mono">{bulkResult.batchId}</span>
                </div>
                <div className="info-tile">
                  <span className="tile-label">Processed</span>
                  <span className="tile-value">{bulkResult.processed}</span>
                </div>
                <div className="info-tile">
                  <span className="tile-label">Auto-Approved / Flagged</span>
                  <span className="tile-value">
                    {bulkResult.approved} / {bulkResult.flagged}
                  </span>
                </div>
                <div className="info-tile">
                  <span className="tile-label">Total Batch Amount</span>
                  <span className="tile-value">${Number(bulkResult.totalAmount || 0).toFixed(2)}</span>
                </div>
              </div>

              <div className="table-wrap" style={{ marginTop: '1rem' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Receipt ID</th>
                      <th>Vendor</th>
                      <th>Amount</th>
                      <th>Category</th>
                      <th>Status</th>
                      <th>Recommendation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(bulkResult.results || []).map((r) => (
                      <tr key={r.receiptId}>
                        <td className="font-mono">{r.receiptId}</td>
                        <td>{r.extraction?.vendor}</td>
                        <td>${Number(r.extraction?.amount || 0).toFixed(2)}</td>
                        <td>{r.categorization?.category}</td>
                        <td>
                          <span className={`badge ${r.compliance?.status === 'APPROVED' ? 'badge-emerald' : 'badge-amber'}`}>
                            {r.compliance?.status}
                          </span>
                        </td>
                        <td>{r.approval?.recommendation}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function decisionClass(rec) {
  if (rec === 'AUTO_APPROVE') return 'decision-approve';
  if (rec === 'REJECT') return 'decision-reject';
  return 'decision-review';
}
