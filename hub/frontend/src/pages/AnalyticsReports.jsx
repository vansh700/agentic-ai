import React, { useCallback, useEffect, useState } from 'react';
import { expenseApi, itApi } from '../api/client';
import { IconRefresh, IconShieldAlert } from '../components/Icons';

export default function AnalyticsReports() {
  const [dashboard, setDashboard] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [expData, tktData] = await Promise.all([
        expenseApi.getDashboard(),
        itApi.getTickets(),
      ]);
      setDashboard(expData);
      setTickets(Array.isArray(tktData) ? tktData : []);
    } catch (err) {
      setError(err.message || 'Failed to load analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const summary = dashboard?.summary || {};
  const byCategory = dashboard?.trends?.byCategory || [];
  const byDepartment = dashboard?.trends?.byDepartment || [];
  const maxCatTotal = Math.max(1, ...byCategory.map((c) => Number(c.total || 0)));
  const maxDeptTotal = Math.max(1, ...byDepartment.map((d) => Number(d.total || 0)));

  const ticketsByCategory = tickets.reduce((acc, t) => {
    const cat = t.category || 'Uncategorized';
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="eyebrow">REAL-TIME OPERATIONAL METRICS</span>
          <h1 className="page-title">Analytics &amp; Reports</h1>
          <p className="page-subtitle">
            Live database-backed expense spend breakdowns and IT ticket distribution (no fabricated metrics).
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={loadAnalytics} disabled={loading}>
          <IconRefresh size={15} className={loading ? 'spin' : ''} />
          <span>Refresh Analytics</span>
        </button>
      </div>

      {error && (
        <div className="banner banner-error">
          <IconShieldAlert size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* Expense KPIs */}
      <div className="grid-4" style={{ marginBottom: '1rem' }}>
        <div className="info-tile">
          <span className="tile-label">Total Receipts</span>
          <span className="tile-value">{loading ? '…' : (summary.totalReceipts ?? 0)}</span>
        </div>
        <div className="info-tile">
          <span className="tile-label">Today&apos;s Expenses</span>
          <span className="tile-value text-emerald">${loading ? '…' : Number(summary.todayExpenses ?? 0).toFixed(2)}</span>
        </div>
        <div className="info-tile">
          <span className="tile-label">Avg Processing Time</span>
          <span className="tile-value text-emerald">
            {loading ? '…' : (summary.averageApprovalTime || 'N/A')}
          </span>
        </div>
        <div className="info-tile">
          <span className="tile-label">Anomaly Rate</span>
          <span className="tile-value text-amber">{loading ? '…' : (summary.anomalyRate || '0.0%')}</span>
        </div>
      </div>

      <div className="grid-2">
        <section className="card">
          <h2 className="card-title">Expense Spend by Category</h2>
          {byCategory.length === 0 ? (
            <p className="text-muted text-sm" style={{ marginTop: '0.75rem' }}>
              No expense receipts recorded yet. Upload a receipt in the Expense Agent to see live category totals.
            </p>
          ) : (
            <div className="bars-stack" style={{ marginTop: '0.75rem' }}>
              {byCategory.map((c) => {
                const pct = Math.min(100, Math.round((Number(c.total || 0) / maxCatTotal) * 100));
                return (
                  <div key={c.category} className="bar-item">
                    <div className="bar-item-top">
                      <span>{c.category} ({c.count})</span>
                      <strong>${Number(c.total || 0).toFixed(2)}</strong>
                    </div>
                    <div className="bar-track">
                      <div className="bar-fill bar-fill-emerald" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="card">
          <h2 className="card-title">Expense Spend by Department</h2>
          {byDepartment.length === 0 ? (
            <p className="text-muted text-sm" style={{ marginTop: '0.75rem' }}>
              No department spend recorded yet.
            </p>
          ) : (
            <div className="bars-stack" style={{ marginTop: '0.75rem' }}>
              {byDepartment.map((d) => {
                const pct = Math.min(100, Math.round((Number(d.total || 0) / maxDeptTotal) * 100));
                return (
                  <div key={d.department} className="bar-item">
                    <div className="bar-item-top">
                      <span>{d.department} ({d.count})</span>
                      <strong>${Number(d.total || 0).toFixed(2)}</strong>
                    </div>
                    <div className="bar-track">
                      <div className="bar-fill bar-fill-indigo" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* IT Ticket Distribution */}
      <section className="card" style={{ marginTop: '1.25rem' }}>
        <h2 className="card-title">Agent 2: IT Ticket Distribution by Category ({tickets.length} total)</h2>
        <div className="grid-4" style={{ marginTop: '0.75rem' }}>
          {Object.entries(ticketsByCategory).map(([cat, count]) => (
            <div key={cat} className="info-tile">
              <span className="tile-label">{cat}</span>
              <span className="tile-value">{count}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
