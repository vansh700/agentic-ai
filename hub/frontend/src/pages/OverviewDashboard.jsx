import React, { useCallback, useEffect, useState } from 'react';
import { platformApi } from '../api/client';
import {
  IconBot,
  IconCheckSquare,
  IconReceipt,
  IconRefresh,
  IconShieldAlert,
  IconTicket,
} from '../components/Icons';

export default function OverviewDashboard({ onNavigate, health }) {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await platformApi.overview();
      setOverview(data);
    } catch (err) {
      setError(err.message || 'Unable to load platform overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const exp = overview?.expense || {};
  const it = overview?.it_support || {};
  const expHealth = health?.agents?.expense;
  const itHealth = health?.agents?.it_support;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="eyebrow">ENTERPRISE OPERATIONS AUTOMATION</span>
          <h1 className="page-title">Enterprise AI Operations Hub</h1>
          <p className="page-subtitle">
            Unified workspace coordinating two independent AI agents: Expense Processing &amp; Compliance and Veridian IT Support.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={loadOverview} disabled={loading}>
          <IconRefresh size={15} className={loading ? 'spin' : ''} />
          <span>Refresh Live Counts</span>
        </button>
      </div>

      {error && (
        <div className="banner banner-error">
          <IconShieldAlert size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* Two Independent Agent Launch Cards */}
      <div className="grid-2">
        <section className="card agent-card agent-card-expense">
          <div className="card-top-row">
            <div className="agent-badge agent-badge-expense">
              <IconReceipt size={20} />
            </div>
            <span className={`badge ${expHealth?.ocrMode === 'demo_fallback' ? 'badge-amber' : 'badge-emerald'}`}>
              {expHealth?.ocrMode === 'demo_fallback' ? 'Demo Fallback OCR' : (expHealth?.ocrMode || 'Checking...')}
            </span>
          </div>
          <h2 className="card-title">Agent 1: Expense Processing &amp; Compliance</h2>
          <p className="card-desc">
            Extracts receipt fields, validates math and image confidence (&lt;80% check), categorizes into 7 expense buckets, checks 24h duplicates and policy limits, and routes approvals.
          </p>

          <div className="mini-stats-row">
            <div className="mini-stat">
              <span className="mini-stat-label">Receipts Stored</span>
              <span className="mini-stat-val">{loading ? '…' : (exp.totalReceipts ?? 0)}</span>
            </div>
            <div className="mini-stat">
              <span className="mini-stat-label">Pending Review</span>
              <span className="mini-stat-val text-amber">{loading ? '…' : (exp.pendingReviewCount ?? 0)}</span>
            </div>
            <div className="mini-stat">
              <span className="mini-stat-label">Tracked Spend</span>
              <span className="mini-stat-val">${loading ? '…' : Number(exp.totalSpend ?? 0).toFixed(2)}</span>
            </div>
          </div>

          <div className="card-actions">
            <button type="button" className="btn btn-primary" onClick={() => onNavigate('expense')}>
              <IconReceipt size={16} />
              <span>Open Expense Agent</span>
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => onNavigate('expense-review')}>
              <IconCheckSquare size={16} />
              <span>Review Queue</span>
            </button>
          </div>
        </section>

        <section className="card agent-card agent-card-it">
          <div className="card-top-row">
            <div className="agent-badge agent-badge-it">
              <IconBot size={20} />
            </div>
            <span className={`badge ${itHealth?.llmMode === 'llm_gemini' ? 'badge-emerald' : 'badge-amber'}`}>
              {itHealth?.llmMode === 'llm_gemini' ? `Gemini (${itHealth?.llmModel})` : 'Deterministic Policy Fallback'}
            </span>
          </div>
          <h2 className="card-title">Agent 2: Veridian IT Support &amp; Assistance</h2>
          <p className="card-desc">
            Handles natural-language employee IT requests strictly grounded in Veridian policies (KB-01 to KB-10, ASSET-01), cites exact sources, manages tickets, and escalates security incidents.
          </p>

          <div className="mini-stats-row">
            <div className="mini-stat">
              <span className="mini-stat-label">KB Policies</span>
              <span className="mini-stat-val">{loading ? '…' : (it.kbPoliciesCount ?? 11)}</span>
            </div>
            <div className="mini-stat">
              <span className="mini-stat-label">Active Tickets</span>
              <span className="mini-stat-val text-indigo">{loading ? '…' : (it.activeTickets ?? 0)}</span>
            </div>
            <div className="mini-stat">
              <span className="mini-stat-label">Escalated</span>
              <span className="mini-stat-val text-crimson">{loading ? '…' : (it.escalatedTickets ?? 0)}</span>
            </div>
          </div>

          <div className="card-actions">
            <button type="button" className="btn btn-indigo" onClick={() => onNavigate('it-support')}>
              <IconBot size={16} />
              <span>Open IT Support Agent</span>
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => onNavigate('it-tickets')}>
              <IconTicket size={16} />
              <span>IT Ticket Desk</span>
            </button>
          </div>
        </section>
      </div>

      {/* Architecture Isolation & Honesty Notice */}
      <section className="card" style={{ marginTop: '1.25rem' }}>
        <h3 className="section-heading">Platform Isolation &amp; Operational Boundaries</h3>
        <div className="grid-3">
          <div className="info-tile">
            <span className="tile-label">Independent Workflows</span>
            <span className="tile-value text-sm">
              Each agent uses its own tools, prompts, schemas, and API routes (`/api/expense/*` and `/api/it/*`).
            </span>
          </div>
          <div className="info-tile">
            <span className="tile-label">Separated Data Stores</span>
            <span className="tile-value text-sm">
              Expense receipts live in `expenses.db`; Veridian IT policies and tickets are isolated from Expense data.
            </span>
          </div>
          <div className="info-tile">
            <span className="tile-label">Simulated / Prototype Actions</span>
            <span className="tile-value text-sm">
              Expense recommendations never execute real payouts; IT tickets (`TKT-*`) are prototype records with no live ITSM/SMTP link.
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
