import React, { useCallback, useEffect, useState } from 'react';
import { expenseApi } from '../api/client';
import { IconRefresh, IconSearch, IconShieldAlert } from '../components/Icons';
import ReceiptDetailModal from '../components/ReceiptDetailModal';

export default function ExpenseReview() {
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('NEEDS_REVIEW');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  const loadReceipts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await expenseApi.getReceipts(200);
      setReceipts(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Failed to load expense receipts.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReceipts();
  }, [loadReceipts]);

  const inspectReceipt = async (receiptId) => {
    try {
      const full = await expenseApi.getReceipt(receiptId);
      setSelectedReceipt(full);
    } catch (err) {
      setError(err.message || 'Failed to load receipt details.');
    }
  };

  const filtered = receipts.filter((r) => {
    const matchesStatus =
      statusFilter === 'ALL'
        ? true
        : statusFilter === 'FLAGGED'
        ? r.status !== 'APPROVED'
        : r.status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (r.receipt_id || '').toLowerCase().includes(q) ||
      (r.employee_id || '').toLowerCase().includes(q) ||
      (r.vendor || '').toLowerCase().includes(q) ||
      (r.category || '').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const needsReviewCount = receipts.filter((r) => r.status === 'NEEDS_REVIEW').length;
  const rejectedCount = receipts.filter((r) => r.status === 'REJECTED').length;
  const approvedCount = receipts.filter((r) => r.status === 'APPROVED').length;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="eyebrow">AGENT 1 — COMPLIANCE &amp; HUMAN REVIEW</span>
          <h1 className="page-title">Expense Review &amp; Receipt Explorer</h1>
          <p className="page-subtitle">
            Inspect flagged, rejected, and historical receipts. Recommendations require human sign-off and never execute real payouts.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={loadReceipts} disabled={loading}>
          <IconRefresh size={15} className={loading ? 'spin' : ''} />
          <span>Refresh Queue</span>
        </button>
      </div>

      {error && (
        <div className="banner banner-error">
          <IconShieldAlert size={16} />
          <span>{error}</span>
        </div>
      )}

      <div className="grid-4" style={{ marginBottom: '1rem' }}>
        <div className="info-tile">
          <span className="tile-label">Total Stored</span>
          <span className="tile-value">{receipts.length}</span>
        </div>
        <div className="info-tile">
          <span className="tile-label">Needs Review</span>
          <span className="tile-value text-amber">{needsReviewCount}</span>
        </div>
        <div className="info-tile">
          <span className="tile-label">Policy Rejected</span>
          <span className="tile-value text-crimson">{rejectedCount}</span>
        </div>
        <div className="info-tile">
          <span className="tile-label">Auto-Approved</span>
          <span className="tile-value text-emerald">{approvedCount}</span>
        </div>
      </div>

      <section className="card">
        <div className="controls-bar">
          <div className="search-field">
            <IconSearch size={15} />
            <input
              type="text"
              placeholder="Search by Receipt ID, Employee ID, Vendor, or Category…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="filter-row">
            {[
              { id: 'NEEDS_REVIEW', label: 'Needs Review' },
              { id: 'REJECTED', label: 'Rejected' },
              { id: 'FLAGGED', label: 'All Flagged' },
              { id: 'ALL', label: 'All History' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`pill-btn ${statusFilter === tab.id ? 'active' : ''}`}
                onClick={() => setStatusFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Receipt ID</th>
                <th>Employee</th>
                <th>Vendor</th>
                <th>Amount</th>
                <th>Category</th>
                <th>Status</th>
                <th>Recommendation</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="table-empty">Loading receipts…</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="table-empty">No receipts match the current filter.</td>
                </tr>
              ) : (
                filtered.map((r) => (
                  <tr key={r.receipt_id}>
                    <td className="font-mono">{r.receipt_id}</td>
                    <td>{r.employee_id}</td>
                    <td>{r.vendor}</td>
                    <td>${Number(r.amount || 0).toFixed(2)}</td>
                    <td>{r.category}</td>
                    <td>
                      <span
                        className={`badge ${
                          r.status === 'APPROVED'
                            ? 'badge-emerald'
                            : r.status === 'REJECTED'
                            ? 'badge-crimson'
                            : 'badge-amber'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td>{r.recommendation}</td>
                    <td>
                      <button type="button" className="btn btn-sm btn-secondary" onClick={() => inspectReceipt(r.receipt_id)}>
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ReceiptDetailModal
        receipt={selectedReceipt}
        onClose={() => setSelectedReceipt(null)}
        onReviewed={(updated) => {
          setSelectedReceipt(updated);
          loadReceipts();
        }}
      />
    </div>
  );
}
