import React, { useState } from 'react';
import { expenseApi } from '../api/client';
import { IconClose } from './Icons';

export default function ReceiptDetailModal({ receipt, onClose, onReviewed }) {
  const [reviewer, setReviewer] = useState('Finance Manager');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState(null);

  if (!receipt) return null;

  const parsed = receipt.parsed_response || receipt;
  const ext = parsed.extraction || {};
  const cat = parsed.categorization || {};
  const comp = parsed.compliance || {};
  const app = parsed.approval || {};
  const humanReview = parsed.human_review || null;

  const receiptId = receipt.receipt_id || parsed.receiptId || '—';
  const employeeId = receipt.employee_id || '—';
  const departmentId = receipt.department_id || '—';

  const submitReview = async (action) => {
    setSubmitting(true);
    setReviewError(null);
    try {
      const updated = await expenseApi.reviewReceipt(receiptId, {
        action,
        reviewer: reviewer.trim() || 'Finance Manager',
        notes: notes.trim() || undefined,
      });
      if (onReviewed) onReviewed(updated);
    } catch (err) {
      setReviewError(err.message || 'Failed to save review decision.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div className="badge-row">
              <span className="badge badge-emerald font-mono">{receiptId}</span>
              <span className={`badge ${statusBadgeClass(comp.status || receipt.status)}`}>
                {comp.status || receipt.status || 'UNKNOWN'}
              </span>
              {parsed.isMock && <span className="badge badge-amber">Demo Fallback</span>}
            </div>
            <h3 className="modal-title">{ext.vendor || receipt.vendor || 'Receipt Inspection'}</h3>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <IconClose size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="grid-4">
            <div className="info-tile">
              <span className="tile-label">Employee</span>
              <span className="tile-value font-mono">{employeeId}</span>
            </div>
            <div className="info-tile">
              <span className="tile-label">Department</span>
              <span className="tile-value">{departmentId}</span>
            </div>
            <div className="info-tile">
              <span className="tile-label">Amount</span>
              <span className="tile-value">${Number(ext.amount ?? receipt.amount ?? 0).toFixed(2)}</span>
            </div>
            <div className="info-tile">
              <span className="tile-label">Category</span>
              <span className="tile-value">{cat.category || receipt.category || 'Other'}</span>
            </div>
          </div>

          <div className="modal-section">
            <div className="modal-section-label">Approval Recommendation</div>
            <div className="callout-box">
              <strong>{app.recommendation || receipt.recommendation || 'NEEDS_REVIEW'}</strong>
              {app.requiredApproval ? ` (Required Reviewer: ${app.requiredApproval.toUpperCase()})` : ''}
              <p style={{ marginTop: '0.4rem' }}>{app.reason || 'Policy audit completed.'}</p>
              {app.alternativeAction && (
                <p className="text-muted text-sm" style={{ marginTop: '0.25rem' }}>
                  Suggested Action: {app.alternativeAction}
                </p>
              )}
              <p className="text-xs text-muted" style={{ marginTop: '0.5rem' }}>
                Note: Approval recommendations do not execute real reimbursements or payment transactions.
              </p>
            </div>
          </div>

          {humanReview && (
            <div className="modal-section">
              <div className="modal-section-label">Recorded Human Review</div>
              <div className="banner banner-info">
                <div>
                  <strong>{humanReview.action}</strong> by {humanReview.reviewer}
                  {humanReview.notes ? ` — "${humanReview.notes}"` : ''}
                  <div className="text-xs text-muted">{humanReview.reviewedAt}</div>
                </div>
              </div>
            </div>
          )}

          {Array.isArray(comp.policyChecks) && comp.policyChecks.length > 0 && (
            <div className="modal-section">
              <div className="modal-section-label">Automated Policy Checks</div>
              <div className="checks-stack">
                {comp.policyChecks.map((chk, idx) => (
                  <div key={idx} className={`check-row ${chk.status === 'pass' ? 'check-pass' : 'check-fail'}`}>
                    <span className="check-dot">{chk.status === 'pass' ? 'PASS' : 'FAIL'}</span>
                    <div>
                      <strong>{String(chk.rule || '').replace(/_/g, ' ').toUpperCase()}:</strong>{' '}
                      {chk.message}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {Array.isArray(ext.items) && ext.items.length > 0 && (
            <div className="modal-section">
              <div className="modal-section-label">Line Items</div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Qty</th>
                      <th>Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ext.items.map((itm, idx) => (
                      <tr key={idx}>
                        <td>{itm.name || itm.description || 'Item'}</td>
                        <td>{itm.quantity || 1}</td>
                        <td>${Number(itm.price || 0).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Human Review Controls */}
          <div className="modal-section">
            <div className="modal-section-label">Human Reviewer Decision</div>
            <div className="form-stack">
              <div className="grid-2">
                <input
                  type="text"
                  className="input-control"
                  value={reviewer}
                  onChange={(e) => setReviewer(e.target.value)}
                  placeholder="Reviewer Role / Name"
                />
                <input
                  type="text"
                  className="input-control"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Review justification or resubmission note…"
                />
              </div>
              {reviewError && <div className="banner banner-error">{reviewError}</div>}
              <div className="card-actions">
                <button type="button" className="btn btn-sm btn-primary" disabled={submitting} onClick={() => submitReview('APPROVE')}>
                  Approve Receipt
                </button>
                <button type="button" className="btn btn-sm btn-secondary" disabled={submitting} onClick={() => submitReview('REQUEST_RESUBMISSION')}>
                  Request Resubmission
                </button>
                <button type="button" className="btn btn-sm btn-secondary text-crimson" disabled={submitting} onClick={() => submitReview('REJECT')}>
                  Confirm Rejection
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <span className="text-muted text-xs">
            Confidence: {Math.round(Number(ext.confidence ?? receipt.confidence ?? 0) * 100)}%
          </span>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function statusBadgeClass(status) {
  const s = String(status || '').toUpperCase();
  if (s === 'APPROVED' || s === 'AUTO_APPROVE') return 'badge-emerald';
  if (s === 'REJECTED' || s === 'REJECT') return 'badge-crimson';
  return 'badge-amber';
}
