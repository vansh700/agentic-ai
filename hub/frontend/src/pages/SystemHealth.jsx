import React, { useCallback, useEffect, useState } from 'react';
import { platformApi } from '../api/client';
import { IconRefresh, IconShieldAlert } from '../components/Icons';

export default function SystemHealth({ onHealthUpdate }) {
  const [health, setHealth] = useState(null);
  const [latencyMs, setLatencyMs] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const checkHealth = useCallback(async () => {
    setLoading(true);
    setError(null);
    const t0 = performance.now();
    try {
      const data = await platformApi.health();
      setLatencyMs(Math.round(performance.now() - t0));
      setHealth(data);
      if (onHealthUpdate) onHealthUpdate(data);
    } catch (err) {
      setError(err.message || 'Gateway unreachable.');
    } finally {
      setLoading(false);
    }
  }, [onHealthUpdate]);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  const exp = health?.agents?.expense || {};
  const it = health?.agents?.it_support || {};

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="eyebrow">PLATFORM &amp; AGENT DIAGNOSTICS</span>
          <h1 className="page-title">System Health</h1>
          <p className="page-subtitle">
            Live FastAPI gateway diagnostics, isolated agent store counts, and AI/fallback mode status.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={checkHealth} disabled={loading}>
          <IconRefresh size={15} className={loading ? 'spin' : ''} />
          <span>Run Health Check</span>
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
          <span className="tile-label">Gateway Status</span>
          <span className={`tile-value ${error ? 'text-crimson' : 'text-emerald'}`}>
            {error ? 'OFFLINE' : (health?.status || '…').toUpperCase()}
          </span>
        </div>
        <div className="info-tile">
          <span className="tile-label">Loopback Latency</span>
          <span className="tile-value">{latencyMs !== null ? `${latencyMs} ms` : '—'}</span>
        </div>
        <div className="info-tile">
          <span className="tile-label">Environment</span>
          <span className="tile-value">{health?.environment || 'development'}</span>
        </div>
        <div className="info-tile">
          <span className="tile-label">Gateway Version</span>
          <span className="tile-value font-mono">{health?.version || '1.0.0'}</span>
        </div>
      </div>

      <div className="grid-2">
        <section className="card">
          <h2 className="card-title">Agent 1: Expense Processing &amp; Compliance</h2>
          <div className="kv-list" style={{ marginTop: '0.75rem' }}>
            <div className="kv-row">
              <span>Status</span>
              <span className="badge badge-emerald">{exp.status || 'unknown'}</span>
            </div>
            <div className="kv-row">
              <span>OCR Mode</span>
              <span className={`badge ${exp.ocrMode === 'demo_fallback' ? 'badge-amber' : 'badge-emerald'}`}>
                {exp.ocrMode || '—'}
              </span>
            </div>
            <div className="kv-row">
              <span>Gemini Key Configured</span>
              <span>{exp.geminiConfigured ? 'Yes' : 'No (using fallback)'}</span>
            </div>
            <div className="kv-row">
              <span>Anthropic Key Configured</span>
              <span>{exp.anthropicConfigured ? 'Yes' : 'No'}</span>
            </div>
            <div className="kv-row">
              <span>Stored Receipts</span>
              <strong>{exp.receiptCount ?? 0}</strong>
            </div>
            <div className="kv-row">
              <span>SQLite DB Path</span>
              <span className="font-mono text-xs">{exp.dbPath || '—'}</span>
            </div>
          </div>
        </section>

        <section className="card">
          <h2 className="card-title">Agent 2: Veridian IT Support Agent</h2>
          <div className="kv-list" style={{ marginTop: '0.75rem' }}>
            <div className="kv-row">
              <span>Status</span>
              <span className="badge badge-emerald">{it.status || 'unknown'}</span>
            </div>
            <div className="kv-row">
              <span>Reasoning Mode</span>
              <span className={`badge ${it.llmMode === 'llm_gemini' ? 'badge-emerald' : 'badge-amber'}`}>
                {it.llmMode || '—'}
              </span>
            </div>
            <div className="kv-row">
              <span>Configured Model</span>
              <span className="font-mono text-xs">{it.llmModel || '—'}</span>
            </div>
            <div className="kv-row">
              <span>KB Policies Loaded</span>
              <strong>{it.data_loaded?.knowledge_base ?? 0}</strong>
            </div>
            <div className="kv-row">
              <span>Employee Requests Indexed</span>
              <strong>{it.data_loaded?.employee_requests ?? 0}</strong>
            </div>
            <div className="kv-row">
              <span>Tickets / Audit Entries</span>
              <strong>
                {it.data_loaded?.tickets ?? 0} / {it.data_loaded?.audit_entries ?? 0}
              </strong>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
