import React, { useCallback, useEffect, useState } from 'react';
import { itApi } from '../api/client';
import { IconBook, IconRefresh, IconSearch, IconShieldAlert } from '../components/Icons';

const EXPENSE_DEMO_RULES = [
  { label: 'Daily Meal Limit', value: '$50.00 (Meals & Entertainment)' },
  { label: 'Daily General Limit', value: '$150.00 (Non-meal categories)' },
  { label: 'CFO Escalation Threshold', value: '> $1,000.00 requires CFO review' },
  { label: 'Low-Confidence Threshold', value: '< 80% triggers manual verification' },
  { label: 'Itemization Math Tolerance', value: '± $0.05 between item sum & receipt total' },
  { label: '24-Hour Duplicate Guard', value: 'Same employee + vendor + amount within 24h' },
  { label: 'Prohibited Items', value: 'Alcohol (beer, wine, liquor, etc.) & luxury/spa items → REJECT' },
];

export default function KnowledgeBase({ onOpenKB }) {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  const loadKB = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await itApi.getKnowledgeBase();
      setEntries(Array.isArray(data) ? data : []);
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
          <span className="badge badge-amber">Demo Policy Thresholds</span>
        </div>
        <div className="grid-2">
          {EXPENSE_DEMO_RULES.map((rule) => (
            <div key={rule.label} className="info-tile">
              <span className="tile-label">{rule.label}</span>
              <span className="tile-value text-sm">{rule.value}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
