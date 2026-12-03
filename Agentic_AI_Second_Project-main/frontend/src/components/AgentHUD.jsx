import React, { useState } from 'react';
import { 
  IconShieldAlert, 
  IconTicket, 
  IconBook, 
  IconActivity, 
  IconChevronDown, 
  IconExternalLink,
  IconCopy,
  IconCheck
} from './Icons';

const DECISION_CONFIG = {
  RESOLVE_DIRECTLY: {
    label: 'Resolve Directly',
    icon: '✅',
    color: '#10b981',
    bg: 'rgba(16, 185, 129, 0.12)',
    border: 'rgba(16, 185, 129, 0.35)',
    description: 'Agent resolved the issue autonomously via standard policy execution.',
  },
  PROVIDE_INSTRUCTIONS: {
    label: 'Provide Instructions',
    icon: '📋',
    color: '#06b6d4',
    bg: 'rgba(6, 182, 212, 0.12)',
    border: 'rgba(6, 182, 212, 0.35)',
    description: 'Self-service troubleshooting instructions provided to employee.',
  },
  REQUEST_MORE_INFORMATION: {
    label: 'Request More Info',
    icon: '❓',
    color: '#f59e0b',
    bg: 'rgba(245, 158, 11, 0.12)',
    border: 'rgba(245, 158, 11, 0.35)',
    description: 'Additional operational details requested (asset tag, error code).',
  },
  ROUTE_TO_DEPARTMENT: {
    label: 'Route to Department',
    icon: '↗️',
    color: '#8b5cf6',
    bg: 'rgba(139, 92, 246, 0.12)',
    border: 'rgba(139, 92, 246, 0.35)',
    description: 'Action redirected to responsible department (Finance, HR, Manager).',
  },
  CREATE_TICKET: {
    label: 'Create Ticket',
    icon: '🎫',
    color: '#f97316',
    bg: 'rgba(249, 115, 22, 0.12)',
    border: 'rgba(249, 115, 22, 0.35)',
    description: 'Official IT Support queue ticket opened for technician resolution.',
  },
  ESCALATE_TO_HUMAN: {
    label: 'Escalate to Human',
    icon: '👤',
    color: '#ef4444',
    bg: 'rgba(239, 68, 68, 0.12)',
    border: 'rgba(239, 68, 68, 0.35)',
    description: 'Policy violation, edge case, or physical intervention escalated.',
  },
  SECURITY_ESCALATION: {
    label: 'Security Escalation',
    icon: '🚨',
    color: '#ef4444',
    bg: 'rgba(239, 68, 68, 0.2)',
    border: '#ef4444',
    description: 'CRITICAL: Security threat detected. Sent to security@veridian-corp.example.',
  },
};

export default function AgentHUD({ 
  lastResponse, 
  employeeName, 
  employeeEmail, 
  sessionId, 
  kbEntries, 
  onOpenKB 
}) {
  const [copiedTicket, setCopiedTicket] = useState(false);
  const [sectionsOpen, setSectionsOpen] = useState({
    decision: true,
    grounding: true,
    context: true,
  });

  const toggleSection = (sec) => {
    setSectionsOpen(prev => ({ ...prev, [sec]: !prev[sec] }));
  };

  const handleCopyTicket = (ticketId) => {
    navigator.clipboard.writeText(ticketId);
    setCopiedTicket(true);
    setTimeout(() => setCopiedTicket(false), 2000);
  };

  const decisionKey = lastResponse?.decision;
  const decisionMeta = DECISION_CONFIG[decisionKey] || {
    label: decisionKey ? decisionKey.replace(/_/g, ' ') : 'Standby / Awaiting Input',
    icon: '⚡',
    color: '#94a3b8',
    bg: 'rgba(148, 163, 184, 0.1)',
    border: 'rgba(148, 163, 184, 0.2)',
    description: 'Ready for employee query.',
  };

  return (
    <aside className="agent-hud">
      <div className="hud-header">
        <div className="hud-header-title">
          <IconActivity size={17} className="hud-title-icon" />
          <span>Neural Telemetry HUD</span>
        </div>
        <span className="hud-live-tag">LIVE GATE</span>
      </div>

      <div className="hud-scrollable-content">
        {/* Section 1: Decision Gating */}
        <div className="hud-card">
          <div className="hud-card-header" onClick={() => toggleSection('decision')}>
            <span className="hud-card-label">Deterministic Decision State</span>
            <IconChevronDown size={14} className={`hud-toggle ${sectionsOpen.decision ? 'open' : ''}`} />
          </div>

          {sectionsOpen.decision && (
            <div className="hud-card-body">
              {/* Large Decision Pill */}
              <div 
                className={`hud-decision-badge ${lastResponse?.escalated ? 'escalated-pulse' : ''}`}
                style={{
                  background: decisionMeta.bg,
                  borderColor: decisionMeta.border,
                  color: decisionMeta.color,
                }}
              >
                <span className="hud-decision-icon">{decisionMeta.icon}</span>
                <span className="hud-decision-text">{decisionMeta.label}</span>
              </div>

              <p className="hud-decision-desc">{decisionMeta.description}</p>

              {/* Status Grid */}
              <div className="hud-meta-grid">
                <div className="hud-meta-item">
                  <span className="hud-meta-key">Detected Intent</span>
                  <span className="hud-meta-val highlight">
                    {lastResponse?.intent ? lastResponse.intent : '—'}
                  </span>
                </div>

                <div className="hud-meta-item">
                  <span className="hud-meta-key">Escalation Status</span>
                  <span className={`hud-meta-val ${lastResponse?.escalated ? 'flag-red' : 'flag-green'}`}>
                    {lastResponse ? (lastResponse.escalated ? '🚨 Triggered' : '✓ Normal') : '—'}
                  </span>
                </div>

                <div className="hud-meta-item">
                  <span className="hud-meta-key">Ticket Action</span>
                  <span className="hud-meta-val">
                    {lastResponse?.ticket_created ? (
                      <span className="hud-ticket-link" onClick={() => handleCopyTicket(lastResponse.ticket_id)}>
                        <IconTicket size={12} />
                        {lastResponse.ticket_id}
                        {copiedTicket ? <IconCheck size={11} /> : <IconCopy size={11} />}
                      </span>
                    ) : (
                      <span className="text-muted">{lastResponse ? 'Not required' : '—'}</span>
                    )}
                  </span>
                </div>

                <div className="hud-meta-item">
                  <span className="hud-meta-key">Audit Record ID</span>
                  <span className="hud-meta-val text-mono">
                    {lastResponse?.audit_id ? lastResponse.audit_id.slice(0, 10) + '…' : '—'}
                  </span>
                </div>
              </div>

              {/* Escalation Warning Callout */}
              {lastResponse?.escalation_reason && (
                <div className="hud-escalation-alert">
                  <IconShieldAlert size={15} className="alert-icon-svg" />
                  <div className="alert-text-wrap">
                    <strong>Reason for Escalation:</strong>
                    <div>{lastResponse.escalation_reason}</div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Section 2: Policy Grounding Sources */}
        <div className="hud-card">
          <div className="hud-card-header" onClick={() => toggleSection('grounding')}>
            <span className="hud-card-label">Policy Grounding ({lastResponse?.sources?.length || 0})</span>
            <IconChevronDown size={14} className={`hud-toggle ${sectionsOpen.grounding ? 'open' : ''}`} />
          </div>

          {sectionsOpen.grounding && (
            <div className="hud-card-body">
              {lastResponse?.sources && lastResponse.sources.length > 0 ? (
                <div className="hud-sources-list">
                  {lastResponse.sources.map((srcId) => {
                    const kbItem = kbEntries[srcId];
                    return (
                      <div 
                        key={srcId} 
                        className="hud-source-item"
                        onClick={() => kbItem && onOpenKB(kbItem)}
                      >
                        <div className="hud-source-top">
                          <span className="hud-src-badge">{srcId}</span>
                          <span className="hud-src-title">{kbItem ? kbItem.title : 'Grounding Policy'}</span>
                          <IconExternalLink size={12} className="hud-src-link" />
                        </div>
                        {kbItem && (
                          <p className="hud-src-snippet">
                            {kbItem.policy.slice(0, 80)}…
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="hud-empty-box">
                  <IconBook size={20} className="empty-icon" />
                  <span>No policy retrieved for current turn.</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Section 3: Session & Employee Context */}
        <div className="hud-card">
          <div className="hud-card-header" onClick={() => toggleSection('context')}>
            <span className="hud-card-label">Context & Credentials</span>
            <IconChevronDown size={14} className={`hud-toggle ${sectionsOpen.context ? 'open' : ''}`} />
          </div>

          {sectionsOpen.context && (
            <div className="hud-card-body">
              <div className="hud-context-row">
                <span className="ctx-k">Session ID</span>
                <span className="ctx-v text-muted font-mono" style={{ fontSize: '10px' }}>{sessionId}</span>
              </div>
              <div className="hud-context-row">
                <span className="ctx-k">Employee</span>
                <span className="ctx-v">{employeeName || 'Anonymous / Unspecified'}</span>
              </div>
              <div className="hud-context-row">
                <span className="ctx-k">Work Email</span>
                <span className="ctx-v text-cyan">{employeeEmail || 'None provided'}</span>
              </div>
              <div className="hud-context-row">
                <span className="ctx-k">Organization</span>
                <span className="ctx-v">Apex Enterprises (Internal)</span>
              </div>
              <div className="hud-context-row">
                <span className="ctx-k">Policy Engine</span>
                <span className="ctx-v text-violet">Gemini Flash (Grounding Gated)</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
