import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../api';
import { 
  IconTicket, 
  IconSearch, 
  IconRefresh, 
  IconShieldAlert, 
  IconCheck, 
  IconCopy, 
  IconClose,
  IconBook
} from './Icons';

export default function TicketDesk({ onOpenKB }) {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [copiedId, setCopiedId] = useState(false);

  const fetchTickets = useCallback(() => {
    setLoading(true);
    api.getTickets()
      .then(data => {
        setTickets(Array.isArray(data) ? data : []);
      })
      .catch(err => {
        console.error('Failed to load tickets', err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  // KPI Metrics
  const totalCount = tickets.length;
  const openCount = tickets.filter(t => t.active || t.status === 'OPEN' || t.status === 'IN_PROGRESS').length;
  const escalatedCount = tickets.filter(t => t.escalated || t.status === 'ESCALATED').length;
  const resolvedCount = tickets.filter(t => t.status === 'RESOLVED').length;

  // Filtered tickets
  const filteredTickets = tickets.filter(t => {
    const matchesSearch = 
      (t.ticket_id || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.employee || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.issue_summary || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.category || '').toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = 
      statusFilter === 'ALL' ? true :
      statusFilter === 'ACTIVE' ? (t.active || t.status === 'OPEN') :
      statusFilter === 'ESCALATED' ? (t.escalated || t.status === 'ESCALATED') :
      t.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="view-container">
      {/* View Header */}
      <div className="view-header">
        <div>
          <div className="view-breadcrumb">
            <span>OPERATIONS</span> / <span>CASES</span>
          </div>
          <h1 className="view-title">Enterprise Support Ticket Desk</h1>
          <p className="view-subtitle">Live support queue and automated escalation lifecycle management</p>
        </div>
        <div className="view-header-actions">
          <button className="btn-secondary-glow" onClick={fetchTickets} disabled={loading}>
            <IconRefresh size={15} className={loading ? 'spin' : ''} />
            <span>Refresh Queue</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-title">Total Case Volume</span>
            <IconTicket size={18} className="kpi-icon text-cyan" />
          </div>
          <div className="kpi-val">{totalCount}</div>
          <span className="kpi-foot">All tracked issues</span>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-title">Active / In Progress</span>
            <div className="kpi-dot-pulse orange" />
          </div>
          <div className="kpi-val text-orange">{openCount}</div>
          <span className="kpi-foot">Awaiting IT resolution</span>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-title">Escalated Incidents</span>
            <IconShieldAlert size={18} className="kpi-icon text-red" />
          </div>
          <div className="kpi-val text-red">{escalatedCount}</div>
          <span className="kpi-foot">Requires senior intervention</span>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-title">Resolved Rate</span>
            <IconCheck size={18} className="kpi-icon text-green" />
          </div>
          <div className="kpi-val text-green">{totalCount ? Math.round((resolvedCount / totalCount) * 100) : 100}%</div>
          <span className="kpi-foot">{resolvedCount} cases closed</span>
        </div>
      </div>

      {/* Table Filter & Search Controls */}
      <div className="table-controls-bar">
        <div className="search-input-wrap">
          <IconSearch size={16} className="search-icon" />
          <input
            type="text"
            placeholder="Search tickets by ID, employee, category, or keywords…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-box"
          />
          {searchQuery && (
            <button className="clear-search-btn" onClick={() => setSearchQuery('')}>✕</button>
          )}
        </div>

        <div className="filter-pills-row">
          {['ALL', 'ACTIVE', 'ESCALATED', 'RESOLVED'].map((f) => (
            <button
              key={f}
              className={`filter-pill-btn ${statusFilter === f ? 'active' : ''}`}
              onClick={() => setStatusFilter(f)}
            >
              {f === 'ESCALATED' && '🚨 '}
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Tickets Table / List */}
      <div className="table-wrapper">
        <table className="custom-table">
          <thead>
            <tr>
              <th>Ticket ID</th>
              <th>Employee</th>
              <th>Category</th>
              <th>Issue Summary</th>
              <th>Assigned Team</th>
              <th>Status</th>
              <th>Policies</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="8" className="table-loading-cell">
                  <div className="loading-spinner" />
                  <span>Loading support tickets from backend…</span>
                </td>
              </tr>
            ) : filteredTickets.length === 0 ? (
              <tr>
                <td colSpan="8" className="table-empty-cell">
                  <span>No tickets match the selected filters or search query.</span>
                </td>
              </tr>
            ) : (
              filteredTickets.map((t) => {
                const isEscalated = t.escalated || t.status === 'ESCALATED';
                return (
                  <tr key={t.ticket_id} className={`table-row ${isEscalated ? 'row-escalated' : ''}`}>
                    <td>
                      <span className="ticket-id-tag font-mono">{t.ticket_id}</span>
                    </td>
                    <td>
                      <div className="table-user-cell">
                        <span className="user-name">{t.employee}</span>
                        {t.employee_email && (
                          <span className="user-email">{t.employee_email}</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className="category-badge">{t.category || 'General'}</span>
                    </td>
                    <td className="summary-cell" title={t.issue_summary || t.description}>
                      <span className="summary-text">{t.issue_summary || t.description || '—'}</span>
                    </td>
                    <td>
                      <span className="team-pill">{t.assigned_team || 'IT Support'}</span>
                    </td>
                    <td>
                      <span className={`status-badge ${t.status?.toLowerCase() || 'open'}`}>
                        {isEscalated && '🚨 '}
                        {t.status || (t.active ? 'OPEN' : 'RESOLVED')}
                      </span>
                    </td>
                    <td>
                      <div className="table-policy-chips">
                        {(t.linked_policy || []).map(p => (
                          <span 
                            key={p} 
                            className="policy-mini-chip"
                            onClick={() => onOpenKB && onOpenKB({ id: p, title: `Policy ${p}` })}
                          >
                            {p}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <button 
                        className="btn-inspect" 
                        onClick={() => setSelectedTicket(t)}
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Ticket Details Drawer / Modal */}
      {selectedTicket && (
        <div className="modal-backdrop" onClick={() => setSelectedTicket(null)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-header-info">
                <div className="modal-badge-row">
                  <span className="kb-id-pill font-mono">{selectedTicket.ticket_id}</span>
                  <span className={`status-badge ${selectedTicket.status?.toLowerCase() || 'open'}`}>
                    {selectedTicket.status || 'OPEN'}
                  </span>
                  {selectedTicket.escalated && (
                    <span className="escalation-alert-pill">🚨 Escalated</span>
                  )}
                </div>
                <h2 className="modal-title">{selectedTicket.issue_summary}</h2>
              </div>
              <button className="modal-close-btn" onClick={() => setSelectedTicket(null)}>
                <IconClose size={20} />
              </button>
            </div>

            <div className="modal-body">
              <div className="ticket-detail-grid">
                <div className="detail-box">
                  <span className="detail-key">Employee</span>
                  <span className="detail-val">{selectedTicket.employee}</span>
                </div>
                <div className="detail-box">
                  <span className="detail-key">Email</span>
                  <span className="detail-val text-cyan">{selectedTicket.employee_email || '—'}</span>
                </div>
                <div className="detail-box">
                  <span className="detail-key">Assigned Team</span>
                  <span className="detail-val">{selectedTicket.assigned_team || 'IT Support'}</span>
                </div>
                <div className="detail-box">
                  <span className="detail-key">Category</span>
                  <span className="detail-val">{selectedTicket.category || 'IT Services'}</span>
                </div>
              </div>

              {selectedTicket.description && (
                <div className="modal-section">
                  <div className="modal-section-title">Full Description / Transcript</div>
                  <div className="modal-policy-box">
                    <p>{selectedTicket.description}</p>
                  </div>
                </div>
              )}

              {selectedTicket.notes && (
                <div className="modal-section">
                  <div className="modal-section-title">Operational Notes</div>
                  <div className="modal-policy-box">
                    <p>{selectedTicket.notes}</p>
                  </div>
                </div>
              )}

              {selectedTicket.linked_policy && selectedTicket.linked_policy.length > 0 && (
                <div className="modal-section">
                  <div className="modal-section-title">Associated Policies</div>
                  <div className="modal-keywords-row">
                    {selectedTicket.linked_policy.map(p => (
                      <button 
                        key={p} 
                        className="kw-chip"
                        onClick={() => {
                          setSelectedTicket(null);
                          if (onOpenKB) {
                            onOpenKB({ id: p, title: `Policy ${p}` });
                          }
                        }}
                      >
                        <IconBook size={12} /> {p} (View Policy →)
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button 
                className="btn-secondary-glow"
                onClick={() => handleCopy(selectedTicket.ticket_id)}
              >
                {copiedId ? <><IconCheck size={14} /> Copied ID</> : <><IconCopy size={14} /> Copy Ticket ID</>}
              </button>
              <button className="btn-primary-sm" onClick={() => setSelectedTicket(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
