import React, { useCallback, useEffect, useState } from 'react';
import { platformApi } from '../api/client';
import { IconClose, IconDownload, IconRefresh, IconShieldAlert } from '../components/Icons';

export default function ActivityAuditLogs() {
  const [entries, setEntries] = useState([]);
  const [agentFilter, setAgentFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRaw, setSelectedRaw] = useState(null);

  const loadAudit = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await platformApi.audit(agentFilter, 200);
      setEntries(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Failed to load audit activity.');
    } finally {
      setLoading(false);
    }
  }, [agentFilter]);

  useEffect(() => {
    loadAudit();
  }, [loadAudit]);

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(entries, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ops-hub-audit-${agentFilter}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="eyebrow">EXECUTION HISTORY &amp; GOVERNANCE</span>
          <h1 className="page-title">Agent Activity &amp; Audit Logs</h1>
          <p className="page-subtitle">
            Read-only chronological ledger across Agent 1 (Expense Processing) and Agent 2 (Veridian IT Support).
          </p>
        </div>
        <div className="card-actions">
          <button type="button" className="btn btn-secondary" onClick={exportJson} disabled={entries.length === 0}>
            <IconDownload size={15} />
            <span>Export JSON</span>
          </button>
          <button type="button" className="btn btn-secondary" onClick={loadAudit} disabled={loading}>
            <IconRefresh size={15} className={loading ? 'spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="banner banner-error">
          <IconShieldAlert size={16} />
          <span>{error}</span>
        </div>
      )}

      <section className="card">
        <div className="controls-bar">
          <div className="filter-row">
            {[
              { id: 'all', label: 'All Agents' },
              { id: 'expense', label: 'Agent 1: Expense' },
              { id: 'it_support', label: 'Agent 2: IT Support' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                className={`pill-btn ${agentFilter === f.id ? 'active' : ''}`}
                onClick={() => setAgentFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
          <span className="text-xs text-muted">{entries.length} event(s)</span>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Agent</th>
                <th>Actor</th>
                <th>Summary</th>
                <th>Decision</th>
                <th>Status</th>
                <th>Ref ID</th>
                <th>Raw</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="table-empty">Loading activity logs…</td>
                </tr>
              ) : entries.length === 0 ? (
                <tr>
                  <td colSpan={7} className="table-empty">
                    No activity recorded yet. Run a receipt parse or IT support chat to generate audit records.
                  </td>
                </tr>
              ) : (
                entries.map((item, idx) => (
                  <tr key={`${item.id}-${idx}`}>
                    <td>
                      <span className={`badge ${item.agent === 'expense' ? 'badge-emerald' : 'badge-indigo'}`}>
                        {item.agentLabel}
                      </span>
                    </td>
                    <td>{item.actor}</td>
                    <td className="summary-col">{item.summary}</td>
                    <td className="font-mono text-xs">{item.decision}</td>
                    <td>
                      <span className={`badge ${item.status === 'ESCALATED' || item.status === 'REJECTED' ? 'badge-crimson' : 'badge-neutral'}`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="font-mono text-xs">{item.referenceId || '—'}</td>
                    <td>
                      <button type="button" className="btn btn-sm btn-secondary" onClick={() => setSelectedRaw(item)}>
                        JSON
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selectedRaw && (
        <div className="modal-backdrop" onClick={() => setSelectedRaw(null)}>
          <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Raw Audit Payload ({selectedRaw.id})</h3>
              <button type="button" className="icon-btn" onClick={() => setSelectedRaw(null)}>
                <IconClose size={18} />
              </button>
            </div>
            <div className="modal-body">
              <pre className="json-pre">{JSON.stringify(selectedRaw.raw, null, 2)}</pre>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-primary" onClick={() => setSelectedRaw(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
