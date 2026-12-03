import React from 'react';
import { IconBook, IconClose, IconCheck } from './Icons';

export default function KBModal({ entry, onClose }) {
  if (!entry) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={e => e.stopPropagation()}>
        {/* Modal Header */}
        <div className="modal-header">
          <div className="modal-header-info">
            <div className="modal-badge-row">
              <span className="kb-id-pill">{entry.id}</span>
              <span className="kb-category-pill">{entry.category || 'General IT'}</span>
              {entry.self_service && (
                <span className="kb-selfserve-pill">Self-Service</span>
              )}
            </div>
            <h2 className="modal-title">{entry.title}</h2>
          </div>
          <button className="modal-close-btn" onClick={onClose} title="Close Modal">
            <IconClose size={20} />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="modal-body">
          {/* Policy Section */}
          <div className="modal-section">
            <div className="modal-section-header">
              <IconBook size={16} className="modal-sec-icon" />
              <span>Standard Policy Statement</span>
            </div>
            <div className="modal-policy-box">
              <p>{entry.policy}</p>
            </div>
          </div>

          {/* Rules Section */}
          {entry.rules && entry.rules.length > 0 && (
            <div className="modal-section">
              <div className="modal-section-header">
                <IconCheck size={16} className="modal-sec-icon" />
                <span>Enforced Operational Rules</span>
              </div>
              <div className="modal-rules-list">
                {entry.rules.map((rule, idx) => (
                  <div key={idx} className="modal-rule-item">
                    <span className="rule-bullet">{idx + 1}</span>
                    <span className="rule-text">{rule}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Routing & Escalation Grid */}
          <div className="modal-grid-two">
            {entry.routing && (
              <div className="modal-mini-card">
                <div className="mini-card-title">Routing & Approvals</div>
                <div className="mini-card-content">{entry.routing}</div>
              </div>
            )}
            {entry.escalation && (
              <div className="modal-mini-card alert-tint">
                <div className="mini-card-title">Escalation Protocol</div>
                <div className="mini-card-content">{entry.escalation}</div>
              </div>
            )}
          </div>

          {/* Keywords & Metadata */}
          {entry.keywords && entry.keywords.length > 0 && (
            <div className="modal-keywords-row">
              <span className="kw-label">Keywords:</span>
              {entry.keywords.map((kw, i) => (
                <span key={i} className="kw-chip">#{kw}</span>
              ))}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="modal-footer">
          <span className="modal-source-tag">Source: {entry.source || 'Veridian IT Policy Manual'}</span>
          <button className="btn-primary-sm" onClick={onClose}>
            Acknowledge & Close
          </button>
        </div>
      </div>
    </div>
  );
}
