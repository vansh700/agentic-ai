import React from 'react';
import { IconBook, IconClose } from './Icons';

export default function KBModal({ entry, onClose }) {
  if (!entry) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div className="badge-row">
              <span className="badge badge-indigo font-mono">{entry.id}</span>
              {entry.category && <span className="badge badge-neutral">{entry.category}</span>}
              {entry.self_service && <span className="badge badge-emerald">Self-Service</span>}
            </div>
            <h3 className="modal-title">{entry.title}</h3>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <IconClose size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="modal-section">
            <div className="modal-section-label">
              <IconBook size={14} /> Authoritative Policy Statement
            </div>
            <div className="callout-box">{entry.policy}</div>
          </div>

          {Array.isArray(entry.rules) && entry.rules.length > 0 && (
            <div className="modal-section">
              <div className="modal-section-label">Enforced Rules</div>
              <ol className="rules-list">
                {entry.rules.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ol>
            </div>
          )}

          <div className="grid-2">
            {entry.routing && (
              <div className="info-tile">
                <span className="tile-label">Department Routing</span>
                <span className="tile-value">{entry.routing}</span>
              </div>
            )}
            {entry.escalation && (
              <div className="info-tile info-tile-warn">
                <span className="tile-label">Escalation Protocol</span>
                <span className="tile-value">{entry.escalation}</span>
              </div>
            )}
          </div>

          {Array.isArray(entry.keywords) && entry.keywords.length > 0 && (
            <div className="chip-row">
              {entry.keywords.map((kw, i) => (
                <span key={i} className="mini-chip">#{kw}</span>
              ))}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <span className="text-muted text-xs">Source: {entry.source || 'Veridian Corp Data Pack'}</span>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
