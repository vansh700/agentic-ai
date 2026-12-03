import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../api';
import { 
  IconRefresh, 
  IconSearch, 
  IconDownload, 
  IconCheck, 
  IconCopy, 
  IconClose
} from './Icons';

export default function AuditViewer({ onOpenKB }) {
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [decisionFilter, setDecisionFilter] = useState('ALL');
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [copiedRaw, setCopiedRaw] = useState(false);

  const fetchAudit = useCallback(() => {
    setLoading(true);
    api.getAudit()
      .then(data => {
        setAuditLogs(Array.isArray(data) ? data : []);
      })
      .catch(err => {
        console.error('Failed to load audit logs', err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    fetchAudit();
  }, [fetchAudit]);

  const handleCopyJSON = (data) => {
    navigator.clipboard.writeText(JSON.stringify(data, null, 2));
    setCopiedRaw(true);
    setTimeout(() => setCopiedRaw(false), 2000);
  };

  const exportAudit = () => {
    const jsonStr = JSON.stringify(auditLogs, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `apex-audit-trail-${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Decision distribution count
  const decisionCounts = auditLogs.reduce((acc, curr) => {
    const d = curr.decision || 'UNKNOWN';
    acc[d] = (acc[d] || 0) + 1;
    return acc;
  }, {});

  // Filtered audit list
  const filteredLogs = auditLogs.filter(entry => {
    const matchesDecision = decisionFilter === 'ALL' || entry.decision === decisionFilter;
    const q = searchQuery.toLowerCase();
    const matchesSearch = 
      (entry.audit_id || '').toLowerCase().includes(q) ||
      (entry.user_message || '').toLowerCase().includes(q) ||
      (entry.intent || '').toLowerCase().includes(q) ||
      (entry.employee || '').toLowerCase().includes(q) ||
      (entry.decision || '').toLowerCase().includes(q) ||
      (entry.ticket_id || '').toLowerCase().includes(q);

    return matchesDecision && matchesSearch;
  });

  return (
    <div className="view-container">
      {/* View Header */}
      <div className="view-header">
        <div>
          <div className="view-breadcrumb">
            <span>COMPLIANCE</span> / <span>SECURITY LOGS</span>
          </div>
          <h1 className="view-title">Real-Time Compliance & Audit Intelligence</h1>
          <p className="view-subtitle">Immutable chronological ledger of every AI intent, policy retrieval, and decision gating event</p>
        </div>
        <div className="view-header-actions">
          <button className="btn-secondary-glow" onClick={exportAudit} disabled={auditLogs.length === 0}>
            <IconDownload size={15} />
            <span>Export JSON</span>
          </button>
          <button className="btn-secondary-glow" onClick={fetchAudit} disabled={loading}>
            <IconRefresh size={15} className={loading ? 'spin' : ''} />
            <span>Refresh Ledger</span>
          </button>
        </div>
      </div>

      {/* Decision Distribution Summary Bar */}
      <div className="audit-distribution-card">
        <div className="dist-title-row">
          <span className="dist-title">Decision Gating Distribution</span>
          <span className="dist-count">{auditLogs.length} Total Logged Actions</span>
        </div>
        <div className="dist-chips-grid">
          {Object.entries(decisionCounts).map(([decision, count]) => (
            <div 
              key={decision}
              className={`dist-chip ${decisionFilter === decision ? 'active' : ''}`}
              onClick={() => setDecisionFilter(prev => prev === decision ? 'ALL' : decision)}
            >
              <span className="dist-chip-name">{decision.replace(/_/g, ' ')}</span>
              <span className="dist-chip-val">{count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Controls Bar */}
      <div className="table-controls-bar">
        <div className="search-input-wrap">
          <IconSearch size={16} className="search-icon" />
          <input
            type="text"
            placeholder="Search audit trail by user query, intent, ticket ID, or employee…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-box"
          />
          {searchQuery && (
            <button className="clear-search-btn" onClick={() => setSearchQuery('')}>✕</button>
          )}
        </div>

        <div className="filter-pills-row">
          {['ALL', 'SECURITY_ESCALATION', 'CREATE_TICKET', 'RESOLVE_DIRECTLY', 'PROVIDE_INSTRUCTIONS'].map((d) => (
            <button
              key={d}
              className={`filter-pill-btn ${decisionFilter === d ? 'active' : ''}`}
              onClick={() => setDecisionFilter(d)}
            >
              {d === 'SECURITY_ESCALATION' ? '🚨 Security' : d.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="table-wrapper">
        <table className="custom-table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Employee</th>
              <th>Detected Intent</th>
              <th>User Query</th>
              <th>Decision State</th>
              <th>Sources</th>
              <th>Ticket</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="8" className="table-loading-cell">
                  <div className="loading-spinner" />
                  <span>Loading audit ledger from database…</span>
                </td>
              </tr>
            ) : filteredLogs.length === 0 ? (
              <tr>
                <td colSpan="8" className="table-empty-cell">
                  <span>No audit entries found matching the filter criteria.</span>
                </td>
              </tr>
            ) : (
              filteredLogs.map((entry, index) => {
                const isSec = entry.decision === 'SECURITY_ESCALATION' || entry.escalated;
                const formattedTime = entry.timestamp ? new Date(entry.timestamp).toLocaleTimeString() : '—';

                return (
                  <tr key={entry.audit_id || `audit-${index}`} className={`table-row ${isSec ? 'row-escalated' : ''}`}>
                    <td className="font-mono text-muted text-xs">
                      {formattedTime}
                    </td>
                    <td>
                      <div className="table-user-cell">
                        <span className="user-name">{entry.employee || 'Anonymous'}</span>
                        {entry.employee_email && (
                          <span className="user-email">{entry.employee_email}</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className="intent-badge">{entry.intent || 'unclassified'}</span>
                    </td>
                    <td className="summary-cell" title={entry.user_message}>
                      <span className="summary-text">{entry.user_message}</span>
                    </td>
                    <td>
                      <span className={`decision-pill-tag ${entry.decision?.toLowerCase()}`}>
                        {entry.decision?.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td>
                      <div className="table-policy-chips">
                        {(entry.sources || []).map(s => (
                          <span 
                            key={s} 
                            className="policy-mini-chip"
                            onClick={() => onOpenKB && onOpenKB({ id: s, title: `Policy ${s}` })}
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      {entry.ticket_id ? (
                        <span className="ticket-id-tag font-mono">🎫 {entry.ticket_id}</span>
                      ) : (
                        <span className="text-muted text-xs">—</span>
                      )}
                    </td>
                    <td>
                      <button 
                        className="btn-inspect" 
                        onClick={() => setSelectedEntry(entry)}
                      >
                        Raw JSON
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* JSON Modal */}
      {selectedEntry && (
        <div className="modal-backdrop" onClick={() => setSelectedEntry(null)}>
          <div className="modal-card modal-code" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-header-info">
                <span className="kb-id-pill font-mono">Audit Entry: {selectedEntry.audit_id}</span>
                <h2 className="modal-title">Raw Compliance Audit Record</h2>
              </div>
              <button className="modal-close-btn" onClick={() => setSelectedEntry(null)}>
                <IconClose size={20} />
              </button>
            </div>

            <div className="modal-body">
              <div className="raw-json-block font-mono">
                <pre>{JSON.stringify(selectedEntry, null, 2)}</pre>
              </div>
            </div>

            <div className="modal-footer">
              <button 
                className="btn-secondary-glow"
                onClick={() => handleCopyJSON(selectedEntry)}
              >
                {copiedRaw ? <><IconCheck size={14} /> Copied JSON</> : <><IconCopy size={14} /> Copy JSON</>}
              </button>
              <button className="btn-primary-sm" onClick={() => setSelectedEntry(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
