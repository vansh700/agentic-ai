import React from 'react';
import { 
  IconBot, 
  IconTicket, 
  IconBook, 
  IconActivity, 
  IconTerminal, 
  IconVolume2, 
  IconVolumeX, 
  IconCopy, 
  IconCheck
} from './Icons';

export default function Navbar({ 
  activeTab, 
  setActiveTab, 
  serverOnline, 
  soundEnabled, 
  setSoundEnabled, 
  sessionId, 
  ticketCount = 0,
  currentTheme = 'aurora',
  setTheme
}) {
  const [copied, setCopied] = React.useState(false);

  const handleCopySession = () => {
    navigator.clipboard.writeText(sessionId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const navItems = [
    { id: 'chat', label: 'Agent Workspace', icon: IconBot, badge: null },
    { id: 'tickets', label: 'Ticket Desk', icon: IconTicket, badge: ticketCount > 0 ? ticketCount : null },
    { id: 'kb', label: 'Policy Knowledge', icon: IconBook, badge: '11' },
    { id: 'audit', label: 'Audit & Compliance', icon: IconTerminal, badge: null },
    { id: 'health', label: 'Telemetry & Health', icon: IconActivity, badge: null },
  ];

  const themes = [
    { id: 'slate',   label: 'Clean Slate Light',  class: 'dot-slate' },
    { id: 'rose',    label: 'Sunset Rose Light',  class: 'dot-rose' },
    { id: 'emerald', label: 'Fresh Emerald Light', class: 'dot-emerald' },
    { id: 'dark',    label: 'Midnight Dark Mode', class: 'dot-dark' },
  ];

  return (
    <header className="navbar">
      {/* Brand & Logo */}
      <div className="navbar-brand">
        <div className="brand-icon-wrapper">
          <div className="brand-icon-glow" />
          <div className="brand-icon-inner">
            <span className="brand-letter">A</span>
            <span className="brand-dot" />
          </div>
        </div>
        <div className="brand-text">
          <div className="brand-title-row">
            <span className="brand-title">APEX</span>
            <span className="brand-subbadge">OPERATIONS AI</span>
          </div>
          <span className="brand-subtitle">Smart Enterprise IT Desk & Policy Governance</span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <nav className="navbar-tabs">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              className={`nav-tab-btn ${isActive ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}
            >
              <Icon size={16} className="nav-tab-icon" />
              <span className="nav-tab-label">{item.label}</span>
              {item.badge && (
                <span className={`nav-tab-badge ${isActive ? 'badge-active' : ''}`}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Right Action Tools */}
      <div className="navbar-actions">
        {/* Live Theme Switcher */}
        {setTheme && (
          <div className="theme-switcher-wrap" title="Switch Theme Palette">
            {themes.map((t) => (
              <button
                key={t.id}
                className={`theme-dot-btn ${t.class} ${currentTheme === t.id ? 'active' : ''}`}
                onClick={() => setTheme(t.id)}
                title={`Theme: ${t.label}`}
              />
            ))}
          </div>
        )}

        {/* Audio Toggle */}
        <button
          className={`action-pill-btn ${soundEnabled ? 'sound-active' : ''}`}
          onClick={() => setSoundEnabled(prev => !prev)}
          title={soundEnabled ? 'Mute Interface Sounds' : 'Enable Interface Sounds'}
        >
          {soundEnabled ? <IconVolume2 size={16} /> : <IconVolumeX size={16} />}
        </button>

        {/* Session ID Pill */}
        <div 
          className="session-pill" 
          onClick={handleCopySession}
          title={`Click to copy Session ID: ${sessionId}`}
        >
          <span className="session-label">SID:</span>
          <span className="session-val">{sessionId.slice(0, 11)}…</span>
          {copied ? <IconCheck size={13} className="session-copy-icon copied" /> : <IconCopy size={13} className="session-copy-icon" />}
        </div>

        {/* Backend Online Status */}
        <div className={`status-pill ${serverOnline ? 'online' : 'offline'}`}>
          <span className="status-ping" />
          <span className="status-dot" />
          <span className="status-text">{serverOnline ? 'CORE ONLINE' : 'DISCONNECTED'}</span>
        </div>
      </div>
    </header>
  );
}
