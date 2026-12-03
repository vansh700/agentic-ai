import React, { useCallback, useEffect, useState } from 'react';
import { itApi, platformApi } from './api/client';
import ErrorBoundary from './components/ErrorBoundary';
import {
  IconActivity,
  IconBarChart,
  IconBook,
  IconBot,
  IconCheckSquare,
  IconLayoutDashboard,
  IconMenu,
  IconReceipt,
  IconScrollText,
  IconTicket,
} from './components/Icons';
import KBModal from './components/KBModal';
import ActivityAuditLogs from './pages/ActivityAuditLogs';
import AnalyticsReports from './pages/AnalyticsReports';
import ExpenseReview from './pages/ExpenseReview';
import ExpenseWorkspace from './pages/ExpenseWorkspace';
import ITSupportWorkspace from './pages/ITSupportWorkspace';
import ITTicketDesk from './pages/ITTicketDesk';
import KnowledgeBase from './pages/KnowledgeBase';
import OverviewDashboard from './pages/OverviewDashboard';
import SystemHealth from './pages/SystemHealth';

const NAV_GROUPS = [
  {
    title: 'Platform',
    items: [
      { id: 'overview', label: 'Overview Dashboard', icon: IconLayoutDashboard },
    ],
  },
  {
    title: 'Agent 1 • Finance & Ops',
    items: [
      { id: 'expense', label: 'Expense Processing Agent', icon: IconReceipt },
      { id: 'expense-review', label: 'Expense Review / Approvals', icon: IconCheckSquare },
    ],
  },
  {
    title: 'Agent 2 • Veridian IT',
    items: [
      { id: 'it-support', label: 'IT Support Agent', icon: IconBot },
      { id: 'it-tickets', label: 'IT Ticket Management', icon: IconTicket },
      { id: 'knowledge-base', label: 'Knowledge Base', icon: IconBook },
    ],
  },
  {
    title: 'Governance & Telemetry',
    items: [
      { id: 'analytics', label: 'Analytics & Reports', icon: IconBarChart },
      { id: 'audit', label: 'Agent Activity / Audit Logs', icon: IconScrollText },
      { id: 'health', label: 'System Health', icon: IconActivity },
    ],
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [health, setHealth] = useState(null);
  const [gatewayOnline, setGatewayOnline] = useState(true);
  const [kbMap, setKbMap] = useState({});
  const [modalKB, setModalKB] = useState(null);

  const refreshHealth = useCallback(async () => {
    try {
      const data = await platformApi.health();
      setHealth(data);
      setGatewayOnline(true);
    } catch {
      setGatewayOnline(false);
    }
  }, []);

  useEffect(() => {
    refreshHealth();
    itApi
      .getKnowledgeBase()
      .then((list) => {
        if (Array.isArray(list)) {
          const map = {};
          list.forEach((item) => {
            map[item.id] = item;
          });
          setKbMap(map);
        }
      })
      .catch(() => {});

    const timer = setInterval(refreshHealth, 30000);
    return () => clearInterval(timer);
  }, [refreshHealth]);

  const navigate = (tabId) => {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
  };

  return (
    <div className="hub-shell">
      {/* Mobile Header */}
      <header className="mobile-topbar">
        <button
          type="button"
          className="icon-btn"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation"
        >
          <IconMenu size={20} />
        </button>
        <span className="mobile-brand">Enterprise AI Operations Hub</span>
        <span className={`status-dot-pill ${gatewayOnline ? 'online' : 'offline'}`}>
          {gatewayOnline ? 'Online' : 'Offline'}
        </span>
      </header>

      {/* Sidebar */}
      <aside className={`sidebar ${mobileMenuOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">AI</div>
          <div>
            <div className="brand-name">Operations Hub</div>
            <div className="brand-sub">Enterprise Automation</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="nav-group">
              <div className="nav-group-title">{group.title}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`nav-item ${active ? 'active' : ''}`}
                    onClick={() => navigate(item.id)}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className={`gateway-status ${gatewayOnline ? 'online' : 'offline'}`}>
            <span className="dot" />
            <span>{gatewayOnline ? 'Gateway Connected (:8000)' : 'Gateway Disconnected'}</span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-stage">
        <ErrorBoundary key={activeTab}>
          {activeTab === 'overview' && <OverviewDashboard onNavigate={navigate} health={health} />}
          {activeTab === 'expense' && <ExpenseWorkspace onNavigate={navigate} />}
          {activeTab === 'expense-review' && <ExpenseReview />}
          {activeTab === 'it-support' && (
            <ITSupportWorkspace kbMap={kbMap} onOpenKB={setModalKB} onNavigate={navigate} />
          )}
          {activeTab === 'it-tickets' && <ITTicketDesk kbMap={kbMap} onOpenKB={setModalKB} />}
          {activeTab === 'knowledge-base' && <KnowledgeBase onOpenKB={setModalKB} />}
          {activeTab === 'analytics' && <AnalyticsReports />}
          {activeTab === 'audit' && <ActivityAuditLogs />}
          {activeTab === 'health' && <SystemHealth onHealthUpdate={setHealth} />}
        </ErrorBoundary>
      </main>

      <KBModal entry={modalKB} onClose={() => setModalKB(null)} />
    </div>
  );
}
