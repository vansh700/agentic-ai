import React, { useCallback, useEffect, useState } from 'react';
import { expenseApi, itApi } from '../api/client';
import { IconBook, IconRefresh, IconSearch, IconShieldAlert } from '../components/Icons';

export default function KnowledgeBase({ onOpenKB }) {
  const [entries, setEntries] = useState([]);
  const [expensePolicies, setExpensePolicies] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  const loadKB = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [kbData, expPol] = await Promise.all([
        itApi.getKnowledgeBase(),
        expenseApi.getPolicies(),
      ]);
      setEntries(Array.isArray(kbData) ? kbData : []);
      setExpensePolicies(expPol || null);
    } catch (err) {
      setError(err.message || 'Failed to load Knowledge Base.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadKB();
  }, [loadKB]);

  const categories = ['ALL', ...new Set(entries.map((e) => e.category).filter(Boolean))];
  const filtered = entries.filter((e) => {
    const matchCat = selectedCategory === 'ALL' || e.category === selectedCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchSearch =
      !q ||
      (e.id || '').toLowerCase().includes(q) ||
      (e.title || '').toLowerCase().includes(q) ||
      (e.policy || '').toLowerCase().includes(q) ||
      (e.keywords || []).some((k) => k.toLowerCase().includes(q));
    return matchCat && matchSearch;
  });

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="eyebrow">AUTHORITATIVE POLICY SOURCES</span>
          <h1 className="page-title">Knowledge Base &amp; Compliance Policies</h1>
          <p className="page-subtitle">
            Veridian IT Policies (`KB-01`–`KB-10`, `ASSET-01`) and Agent 1 Demo Expense Compliance Rules.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={loadKB} disabled={loading}>
          <IconRefresh size={15} className={loading ? 'spin' : ''} />
          <span>Reload Policies</span>
        </button>
      </div>

      {error && (
        <div className="banner banner-error">
          <IconShieldAlert size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* Veridian IT Knowledge Base */}
      <section className="card" style={{ marginBottom: '1.25rem' }}>
        <div className="card-header-row">
          <h2 className="card-title">Agent 2: Veridian IT Support Knowledge Base ({entries.length})</h2>
          <span className="badge badge-indigo">Authoritative Source of Truth</span>
        </div>

        <div className="controls-bar">
          <div className="search-field">
            <IconSearch size={15} />
            <input
              type="text"
              placeholder="Search policies by ID, title, keyword, or rule text…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="filter-row">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`pill-btn ${selectedCategory === cat ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="loading-state">
            <div className="spinner" />
            <span>Loading policies…</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <IconBook size={28} />
            <p>No policies match your search.</p>
          </div>
        ) : (
          <div className="grid-3">
            {filtered.map((item) => (
              <article key={item.id} className="kb-card" onClick={() => onOpenKB(item)}>
                <div className="badge-row">
                  <span className="badge badge-indigo font-mono">{item.id}</span>
                  {item.self_service && <span className="badge badge-emerald">Self-Service</span>}
                </div>
                <h3 className="kb-card-title">{item.title}</h3>
                <p className="text-sm text-muted">
                  {item.policy.length > 140 ? `${item.policy.slice(0, 140)}…` : item.policy}
                </p>
                <div className="kb-card-foot">
                  <span className="text-xs text-muted">{item.rules?.length || 0} rules</span>
                  <span className="text-xs text-indigo">Inspect Policy →</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Agent 1 Demo Compliance Rules */}
      <section className="card">
        <div className="card-header-row">
          <h2 className="card-title">Agent 1: Expense Compliance Rules</h2>
          <span className="badge badge-amber">
            {expensePolicies?.isDemoPolicy ? 'Demo Policy Thresholds (Live Config)' : 'Demo Policy Thresholds'}
          </span>
        </div>
        {expensePolicies ? (
          <div className="grid-2">
            <div className="info-tile">
              <span className="tile-label">Daily Meal Limit</span>
              <span className="tile-value text-sm">${Number(expensePolicies.dailyMealLimit).toFixed(2)}</span>
            </div>
            <div className="info-tile">
              <span className="tile-label">Daily General Limit</span>
              <span className="tile-value text-sm">${Number(expensePolicies.dailyGeneralLimit).toFixed(2)}</span>
            </div>
            <div className="info-tile">
              <span className="tile-label">CFO Approval Threshold</span>
              <span className="tile-value text-sm">&gt; ${Number(expensePolicies.cfoApprovalThreshold).toFixed(2)}</span>
            </div>
            <div className="info-tile">
              <span className="tile-label">Quality &amp; Duplicate Guards</span>
              <span className="tile-value text-sm">
                &lt;{Math.round(expensePolicies.lowConfidenceThreshold * 100)}% confidence • ±${expensePolicies.itemMathTolerance} math • {expensePolicies.duplicateWindowHours}h duplicate window
              </span>
            </div>
            <div className="info-tile" style={{ gridColumn: '1 / -1' }}>
              <span className="tile-label">Prohibited Item Categories</span>
              <span className="tile-value text-sm">
                Alcohol ({expensePolicies.prohibitedItems?.alcohol?.slice(0, 6).join(', ')}, …) &amp; Luxury ({expensePolicies.prohibitedItems?.luxury?.join(', ')})
              </span>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted">Loading policy configuration…</p>
        )}
      </section>
    </div>
  );
}
