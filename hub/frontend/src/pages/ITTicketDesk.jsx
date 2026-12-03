import React, { useCallback, useEffect, useState } from 'react';
import { itApi } from '../api/client';
import { IconClose, IconRefresh, IconSearch, IconShieldAlert } from '../components/Icons';

export default function ITTicketDesk({ kbMap, onOpenKB }) {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [editStatus, setEditStatus] = useState('Open');
  const [editNotes, setEditNotes] = useState('');
  const [savingTicket, setSavingTicket] = useState(false);

  const openTicketModal = (ticket) => {
    setSelectedTicket(ticket);
    setEditStatus(ticket.status || 'Open');
    setEditNotes(ticket.notes || '');
  };

  const handleSaveTicket = async () => {
    if (!selectedTicket) return;
    setSavingTicket(true);
    try {
      const updated = await itApi.updateTicket(selectedTicket.ticket_id, {
        status: editStatus,
        notes: editNotes,
      });
      setSelectedTicket(updated);
      await loadTickets();
    } catch (err) {
      setError(err.message || 'Failed to update ticket.');
    } finally {
      setSavingTicket(false);
    }
  };

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await itApi.getTickets();
      setTickets(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Failed to load IT tickets.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const activeCount = tickets.filter((t) => t.active).length;
  const escalatedCount = tickets.filter(
    (t) => t.escalated || (t.status || '').toLowerCase().includes('escalat')
  ).length;
  const resolvedCount = tickets.filter((t) => (t.status || '').toLowerCase() === 'resolved').length;

  const filtered = tickets.filter((t) => {
    const statusLower = (t.status || '').toLowerCase();
    const matchesStatus =
      statusFilter === 'ALL'
        ? true
        : statusFilter === 'ACTIVE'
        ? Boolean(t.active)
        : statusFilter === 'ESCALATED'
        ? Boolean(t.escalated) || statusLower.includes('escalat')
        : statusLower === 'resolved';

    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (t.ticket_id || '').toLowerCase().includes(q) ||
      (t.employee || '').toLowerCase().includes(q) ||
      (t.issue_summary || '').toLowerCase().includes(q) ||
      (t.category || '').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="eyebrow">AGENT 2 — PROTOTYPE SUPPORT QUEUE</span>
          <h1 className="page-title">IT Ticket Management</h1>
          <p className="page-subtitle">
            Seeded Veridian operational cases (`TKT-001`–`TKT-008`) and runtime prototype tickets created by the IT Support Agent.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={loadTickets} disabled={loading}>
          <IconRefresh size={15} className={loading ? 'spin' : ''} />
          <span>Refresh Tickets</span>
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
          <span className="tile-label">Total Tickets</span>
          <span className="tile-value">{tickets.length}</span>
        </div>
        <div className="info-tile">
          <span className="tile-label">Active Queue</span>
          <span className="tile-value text-indigo">{activeCount}</span>
        </div>
        <div className="info-tile">
          <span className="tile-label">Escalated</span>
          <span className="tile-value text-crimson">{escalatedCount}</span>
        </div>
        <div className="info-tile">
          <span className="tile-label">Resolved</span>
          <span className="tile-value text-emerald">{resolvedCount}</span>
        </div>
      </div>

      <section className="card">
        <div className="controls-bar">
          <div className="search-field">
            <IconSearch size={15} />
            <input
              type="text"
              placeholder="Search by Ticket ID, employee, category, or issue…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="filter-row">
            {['ALL', 'ACTIVE', 'ESCALATED', 'RESOLVED'].map((f) => (
              <button
                key={f}
                type="button"
                className={`pill-btn ${statusFilter === f ? 'active' : ''}`}
                onClick={() => setStatusFilter(f)}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Ticket ID</th>
                <th>Employee</th>
                <th>Category</th>
                <th>Summary</th>
                <th>Assigned Team</th>
                <th>Status</th>
                <th>Policies</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="table-empty">Loading tickets…</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="table-empty">No tickets match the selected filters.</td>
                </tr>
              ) : (
                filtered.map((t) => (
                  <tr key={t.ticket_id}>
                    <td className="font-mono">{t.ticket_id}</td>
                    <td>{t.employee}</td>
                    <td>{t.category || 'General'}</td>
                    <td className="summary-col">{t.issue_summary}</td>
                    <td>{t.assigned_team || 'IT Support'}</td>
                    <td>
                      <span className={`badge ${ticketBadge(t)}`}>
                        {t.status}
                      </span>
                    </td>
                    <td>
                      <div className="chip-row">
                        {(t.linked_policy || []).map((p) => (
                          <button
                            key={p}
                            type="button"
                            className="mini-chip clickable"
                            onClick={() => onOpenKB(kbMap[p] || { id: p, title: `Policy ${p}`, policy: 'Open Knowledge Base for full text.' })}
                          >
                            {p}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td>
                      <button type="button" className="btn btn-sm btn-secondary" onClick={() => openTicketModal(t)}>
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

      {selectedTicket && (
        <div className="modal-backdrop" onClick={() => setSelectedTicket(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="badge-row">
                  <span className="badge badge-indigo font-mono">{selectedTicket.ticket_id}</span>
                  <span className={`badge ${ticketBadge(selectedTicket)}`}>{selectedTicket.status}</span>
                </div>
                <h3 className="modal-title">{selectedTicket.issue_summary}</h3>
              </div>
              <button type="button" className="icon-btn" onClick={() => setSelectedTicket(null)}>
                <IconClose size={18} />
              </button>
            </div>
            <div className="modal-body">
              <div className="grid-2">
                <div className="info-tile">
                  <span className="tile-label">Employee</span>
                  <span className="tile-value">{selectedTicket.employee}</span>
                </div>
                <div className="info-tile">
                  <span className="tile-label">Assigned Team</span>
                  <span className="tile-value">{selectedTicket.assigned_team || 'IT Support'}</span>
                </div>
              </div>
              {selectedTicket.description && (
                <div className="modal-section">
                  <div className="modal-section-label">Description</div>
                  <div className="callout-box">{selectedTicket.description}</div>
                </div>
              )}
              {selectedTicket.notes && (
                <div className="modal-section">
                  <div className="modal-section-label">Operational Notes</div>
                  <div className="callout-box">{selectedTicket.notes}</div>
                </div>
              )}

              <div className="modal-section">
                <div className="modal-section-label">Update Prototype Ticket Status</div>
                <div className="form-stack">
                  <select className="input-control" value={editStatus} onChange={(e) => setEditStatus(e.target.value)}>
                    <option value="Open">Open</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Pending Finance">Pending Finance</option>
                    <option value="Pending Security Review">Pending Security Review</option>
                    <option value="Escalated to Security">Escalated to Security</option>
                    <option value="Resolved">Resolved</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                  <input
                    type="text"
                    className="input-control"
                    placeholder="Operational notes…"
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                  />
                  <div>
                    <button type="button" className="btn btn-sm btn-indigo" disabled={savingTicket} onClick={handleSaveTicket}>
                      {savingTicket ? 'Saving…' : 'Save Ticket Update'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <span className="text-xs text-muted">Prototype ticket ID (no external ITSM linked)</span>
              <button type="button" className="btn btn-primary" onClick={() => setSelectedTicket(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ticketBadge(t) {
  const s = (t.status || '').toLowerCase();
  if (s === 'resolved' || s === 'approved') return 'badge-emerald';
  if (t.escalated || s.includes('escalat') || s === 'rejected') return 'badge-crimson';
  return 'badge-amber';
}
