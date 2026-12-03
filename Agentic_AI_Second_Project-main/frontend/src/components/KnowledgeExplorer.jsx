import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../api';
import { 
  IconBook, 
  IconSearch, 
  IconCheck, 
  IconExternalLink, 
  IconRefresh
} from './Icons';

export default function KnowledgeExplorer({ onOpenKB }) {
  const [kbList, setKbList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  const loadKB = useCallback(() => {
    setLoading(true);
    api.getKnowledgeBase()
      .then(data => {
        setKbList(Array.isArray(data) ? data : []);
      })
      .catch(err => {
        console.error('Failed to load KB', err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    loadKB();
  }, [loadKB]);

  // Extract unique categories
  const categories = ['ALL', ...new Set(kbList.map(item => item.category).filter(Boolean))];

  // Filter items
  const filteredKB = kbList.filter(item => {
    const matchesCategory = selectedCategory === 'ALL' || item.category === selectedCategory;
    const query = searchQuery.toLowerCase();
    const matchesSearch = 
      (item.id || '').toLowerCase().includes(query) ||
      (item.title || '').toLowerCase().includes(query) ||
      (item.policy || '').toLowerCase().includes(query) ||
      (item.category || '').toLowerCase().includes(query) ||
      (item.keywords || []).some(k => k.toLowerCase().includes(query));

    return matchesCategory && matchesSearch;
  });

  return (
    <div className="view-container">
      {/* Header */}
      <div className="view-header">
        <div>
          <div className="view-breadcrumb">
            <span>GOVERNANCE</span> / <span>POLICY ENGINE</span>
          </div>
          <h1 className="view-title">Apex Policy & Knowledge Base</h1>
          <p className="view-subtitle">The immutable source-of-truth grounding Apex Operations AI</p>
        </div>
        <div className="view-header-actions">
          <button className="btn-secondary-glow" onClick={loadKB} disabled={loading}>
            <IconRefresh size={15} className={loading ? 'spin' : ''} />
            <span>Reload Policies</span>
          </button>
        </div>
      </div>

      {/* Category Pills & Search */}
      <div className="table-controls-bar">
        <div className="search-input-wrap">
          <IconSearch size={16} className="search-icon" />
          <input
            type="text"
            placeholder="Search policies by ID, keywords, rule contents, or category…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-box"
          />
          {searchQuery && (
            <button className="clear-search-btn" onClick={() => setSearchQuery('')}>✕</button>
          )}
        </div>

        <div className="filter-pills-row">
          {categories.map((cat) => (
            <button
              key={cat}
              className={`filter-pill-btn ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Cards Grid */}
      {loading ? (
        <div className="view-loading-box">
          <div className="loading-spinner" />
          <span>Loading knowledge base entries…</span>
        </div>
      ) : filteredKB.length === 0 ? (
        <div className="view-empty-box">
          <IconBook size={32} />
          <p>No policy entries match your filter or search query.</p>
        </div>
      ) : (
        <div className="kb-cards-grid">
          {filteredKB.map((item) => (
            <div 
              key={item.id} 
              className="kb-grid-card"
              onClick={() => onOpenKB(item)}
            >
              <div className="kb-card-top">
                <div className="kb-badges-row">
                  <span className="kb-id-pill font-mono">{item.id}</span>
                  <span className="kb-category-pill">{item.category}</span>
                </div>
                {item.self_service && (
                  <span className="kb-selfserve-tag">Self-Service</span>
                )}
              </div>

              <h3 className="kb-card-title">{item.title}</h3>

              <p className="kb-card-policy">
                {item.policy.length > 160 ? `${item.policy.slice(0, 160)}…` : item.policy}
              </p>

              {item.rules && item.rules.length > 0 && (
                <div className="kb-rules-summary">
                  <span className="rules-count-label">
                    <IconCheck size={12} className="text-cyan" /> {item.rules.length} Strict Rules
                  </span>
                  <span className="rules-preview-text">
                    {item.rules[0]}
                  </span>
                </div>
              )}

              <div className="kb-card-footer">
                <div className="kb-card-kw-chips">
                  {(item.keywords || []).slice(0, 3).map((kw, i) => (
                    <span key={i} className="kw-tiny-chip">#{kw}</span>
                  ))}
                  {(item.keywords || []).length > 3 && (
                    <span className="kw-tiny-chip text-muted">+{item.keywords.length - 3}</span>
                  )}
                </div>
                <button className="kb-view-btn">
                  <span>Inspect</span>
                  <IconExternalLink size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
