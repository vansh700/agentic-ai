import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../api';
import { 
  IconActivity, 
  IconRefresh, 
  IconShield, 
  IconCpu, 
  IconTerminal, 
  IconBook, 
  IconTicket,
  IconShieldAlert
} from './Icons';

export default function SystemHealth() {
  const [healthData, setHealthData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [latency, setLatency] = useState(null);
  const [error, setError] = useState(null);

  const checkHealth = useCallback(async () => {
    setLoading(true);
    setError(null);
    const start = performance.now();
    try {
      const data = await api.health();
      const end = performance.now();
      setLatency(Math.round(end - start));
      setHealthData(data);
    } catch (err) {
      setError(err.message || 'Failed to reach FastAPI backend');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  return (
    <div className="view-container">
      {/* View Header */}
      <div className="view-header">
        <div>
          <div className="view-breadcrumb">
            <span>SYSTEM</span> / <span>TELEMETRY</span>
          </div>
          <h1 className="view-title">Engine Health & Pipeline Telemetry</h1>
          <p className="view-subtitle">Live status of FastAPI orchestrator, Gemini Flash grounding gating, and local data stores</p>
        </div>
        <div className="view-header-actions">
          <button className="btn-secondary-glow" onClick={checkHealth} disabled={loading}>
            <IconRefresh size={15} className={loading ? 'spin' : ''} />
            <span>Run Diagnostics</span>
          </button>
        </div>
      </div>

      {/* Latency & Main Status Grid */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-title">FastAPI Backend Status</span>
            <div className={`kpi-dot-pulse ${error ? 'red' : 'green'}`} />
          </div>
          <div className={`kpi-val ${error ? 'text-red' : 'text-green'}`}>
            {error ? 'OFFLINE' : (healthData?.status || 'HEALTHY').toUpperCase()}
          </div>
          <span className="kpi-foot">
            {healthData ? `Version: ${healthData.version}` : 'Connecting…'}
          </span>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-title">API Response Latency</span>
            <IconActivity size={18} className="kpi-icon text-cyan" />
          </div>
          <div className="kpi-val text-cyan">
            {latency !== null ? `${latency} ms` : '—'}
          </div>
          <span className="kpi-foot">Local loopback latency</span>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-title">Reasoning LLM Engine</span>
            <IconCpu size={18} className="kpi-icon text-violet" />
          </div>
          <div className="kpi-val text-violet">Gemini Flash</div>
          <span className="kpi-foot">Temperature: 0.1 (Deterministic)</span>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-title">Environment</span>
            <IconShield size={18} className="kpi-icon text-green" />
          </div>
          <div className="kpi-val text-primary">
            {healthData?.environment || 'development'}
          </div>
          <span className="kpi-foot">Policy Grounding Enforced</span>
        </div>
      </div>

      {error && (
        <div className="chat-error-banner" style={{ margin: '16px 0' }}>
          <IconShieldAlert size={18} />
          <span>{error}. Please ensure FastAPI backend is running on http://127.0.0.1:8001.</span>
        </div>
      )}

      {/* Data Store Status */}
      <div className="telemetry-section-card">
        <h2 className="telemetry-sec-title">Operational Data Stores</h2>
        <div className="data-stores-grid">
          <div className="store-metric-item">
            <div className="s-icon text-cyan"><IconBook size={20} /></div>
            <div className="s-details">
              <span className="s-count">{healthData?.data_loaded?.knowledge_base_entries ?? 11}</span>
              <span className="s-name">KB Policies Loaded (KB-01 to KB-10, ASSET-01)</span>
            </div>
            <span className="s-status-badge">Anchored</span>
          </div>

          <div className="store-metric-item">
            <div className="s-icon text-violet"><IconTerminal size={20} /></div>
            <div className="s-details">
              <span className="s-count">{healthData?.data_loaded?.employee_requests ?? 15}</span>
              <span className="s-name">Historical Requests Indexed</span>
            </div>
            <span className="s-status-badge">Indexed</span>
          </div>

          <div className="store-metric-item">
            <div className="s-icon text-orange"><IconTicket size={20} /></div>
            <div className="s-details">
              <span className="s-count">{healthData?.data_loaded?.tickets ?? 8}</span>
              <span className="s-name">Operational Queue Tickets</span>
            </div>
            <span className="s-status-badge">Active</span>
          </div>
        </div>
      </div>

      {/* Architectural Pipeline Infographic */}
      <div className="telemetry-section-card">
        <h2 className="telemetry-sec-title">7-Stage Policy Agent Pipeline</h2>
        <div className="pipeline-flow-container">
          <div className="pipeline-step">
            <div className="step-number">1</div>
            <div className="step-title">Input Validation</div>
            <p className="step-desc">Sanitizes natural language query & validates employee session payload.</p>
          </div>
          <div className="pipeline-arrow">➔</div>

          <div className="pipeline-step">
            <div className="step-number">2</div>
            <div className="step-title">Multi-Signal Retriever</div>
            <p className="step-desc">Retrieves relevant KB entries using token & semantic keyword scoring.</p>
          </div>
          <div className="pipeline-arrow">➔</div>

          <div className="pipeline-step">
            <div className="step-number">3</div>
            <div className="step-title">Grounding System Prompt</div>
            <p className="step-desc">Injects rigid anti-hallucination constraints and target policy text.</p>
          </div>
          <div className="pipeline-arrow">➔</div>

          <div className="pipeline-step">
            <div className="step-number">4</div>
            <div className="step-title">Gemini Flash Reasoning</div>
            <p className="step-desc">Executes low-temperature structured JSON reasoning.</p>
          </div>
          <div className="pipeline-arrow">➔</div>

          <div className="pipeline-step">
            <div className="step-number">5</div>
            <div className="step-title">Decision Gating</div>
            <p className="step-desc">Enforces one of 7 predefined operational states.</p>
          </div>
          <div className="pipeline-arrow">➔</div>

          <div className="pipeline-step">
            <div className="step-number">6</div>
            <div className="step-title">Ticket & Audit Ledger</div>
            <p className="step-desc">Auto-creates support ticket and logs nanosecond audit record.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
