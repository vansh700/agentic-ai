import React, { useState, useRef, useEffect } from 'react';
import { 
  IconSend, 
  IconTrash, 
  IconDownload, 
  IconSparkles, 
  IconShieldAlert, 
  IconTicket, 
  IconBook, 
  IconCopy, 
  IconCheck, 
  IconUser,
  IconLock,
  IconWifi,
  IconCpu
} from './Icons';

// Categorized test scenarios
const SCENARIO_CATEGORIES = [
  {
    category: 'Security & Access',
    icon: IconLock,
    items: [
      {
        id: 'pwd-lockout',
        label: 'Password Lockout',
        icon: '🔒',
        name: 'Karan Mehta',
        email: 'karan.mehta@veridian-corp.example',
        dept: 'Engineering',
        msg: "I've tried my password six times and now I'm completely locked out of my account. I can't access anything.",
      },
      {
        id: 'phishing-urgent',
        label: 'Phishing Threat',
        icon: '🚨',
        name: 'Anjali Singh',
        email: 'anjali.singh@veridian-corp.example',
        dept: 'Finance',
        msg: "I just received a suspicious email claiming to be from our CEO asking me to urgently transfer funds. The sender's address looks odd. I haven't clicked anything.",
      },
    ],
  },
  {
    category: 'Network & Connectivity',
    icon: IconWifi,
    items: [
      {
        id: 'vpn-expired',
        label: 'Expired VPN Credentials',
        icon: '🔌',
        name: 'Sanjay Oberoi',
        email: 'sanjay.oberoi@veridian-corp.example',
        dept: 'Product',
        msg: "My VPN stopped working this morning. It says my credentials have expired and I work remotely full-time.",
      },
      {
        id: 'guest-wifi',
        label: 'Client Guest Wi-Fi',
        icon: '📶',
        name: 'Rohan Patel',
        email: 'rohan.patel@veridian-corp.example',
        dept: 'Sales',
        msg: "I have a client visiting today and they need internet access for our meeting. How do I set up guest Wi-Fi for them?",
      },
    ],
  },
  {
    category: 'Hardware & Devices',
    icon: IconCpu,
    items: [
      {
        id: 'laptop-flicker',
        label: 'Screen Flickering',
        icon: '💻',
        name: 'Nikhil Gupta',
        email: 'nikhil.gupta@veridian-corp.example',
        dept: 'Design',
        msg: "My laptop screen has been flickering for two weeks and sometimes goes completely black. It's getting worse. My laptop is about 2 years old.",
      },
      {
        id: 'wfh-monitor',
        label: 'WFH Monitor Request',
        icon: '🖥️',
        name: 'Deepak Rao',
        email: 'deepak.rao@veridian-corp.example',
        dept: 'Operations',
        msg: "I work from home 4 days a week and I don't have a proper monitor. It's causing neck and eye strain. I'd like to request a home office monitor.",
      },
    ],
  },
  {
    category: 'Workplace & Apps',
    icon: IconSparkles,
    items: [
      {
        id: 'printer-queue',
        label: 'Floor 3 Printer Queue',
        icon: '🖨️',
        name: 'Meera Iyer',
        email: 'meera.iyer@veridian-corp.example',
        dept: 'Legal',
        msg: "The printer on Floor 3 isn't printing any of my documents. I can see my jobs in the queue but nothing comes out.",
      },
      {
        id: 'expense-system',
        label: 'Expense App Login',
        icon: '💰',
        name: 'Pooja Sharma',
        email: 'pooja.sharma@veridian-corp.example',
        dept: 'Marketing',
        msg: "I can't log in to the expense system. It keeps saying my credentials are invalid. I have an existing account and need to submit last month's expenses.",
      },
    ],
  },
];

// Rich text formatter for markdown-like syntax
function FormattedMessage({ text, onOpenKB }) {
  if (!text) return null;

  // Split lines
  const lines = text.split('\n');

  return (
    <div className="formatted-message">
      {lines.map((line, lIdx) => {
        const trimmed = line.trim();

        // Empty line
        if (!trimmed) {
          return <div key={lIdx} className="msg-spacer" />;
        }

        // Bullet point
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          const content = trimmed.substring(2);
          return (
            <div key={lIdx} className="msg-bullet-item">
              <span className="bullet-dot">•</span>
              <span>{parseInlineStyles(content, onOpenKB)}</span>
            </div>
          );
        }

        // Numbered list
        const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
        if (numMatch) {
          return (
            <div key={lIdx} className="msg-num-item">
              <span className="num-pill">{numMatch[1]}</span>
              <span>{parseInlineStyles(numMatch[2], onOpenKB)}</span>
            </div>
          );
        }

        // Regular paragraph line
        return (
          <p key={lIdx} className="msg-paragraph">
            {parseInlineStyles(line, onOpenKB)}
          </p>
        );
      })}
    </div>
  );
}

// Inline styling parser: **bold**, `code`, [KB-XX], email addresses
function parseInlineStyles(str, onOpenKB) {
  // Regex to split on bold, inline code, and KB references
  const parts = [];

  // Regex tokens: **bold**, `code`, KB-\d+, email
  const regex = /(\*\*.*?\*\*|`.*?`|KB-\d+|ASSET-\d+|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;
  let match;
  let lastIndex = 0;

  while ((match = regex.exec(str)) !== null) {
    if (match.index > lastIndex) {
      parts.push(str.substring(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(<strong key={match.index}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(<code key={match.index} className="inline-code">{token.slice(1, -1)}</code>);
    } else if (token.startsWith('KB-') || token.startsWith('ASSET-')) {
      parts.push(
        <button
          key={match.index}
          type="button"
          className="msg-kb-tag"
          onClick={() => onOpenKB && onOpenKB(token)}
          title={`Click to inspect ${token}`}
        >
          {token}
        </button>
      );
    } else if (token.includes('@')) {
      parts.push(
        <a key={match.index} href={`mailto:${token}`} className="msg-email-link">
          {token}
        </a>
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < str.length) {
    parts.push(str.substring(lastIndex));
  }

  return parts.length > 0 ? parts : str;
}

export default function ChatWorkspace({
  messages,
  loading,
  error,
  employeeName,
  setEmployeeName,
  employeeEmail,
  setEmployeeEmail,
  onSendMessage,
  onClearChat,
  kbEntries,
  onOpenKB,
  lastResponse,
}) {
  const [inputText, setInputText] = useState('');
  const [activeScenarioTab, setActiveScenarioTab] = useState(0);
  const [copiedTicketId, setCopiedTicketId] = useState(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const bottomRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSubmit = (e) => {
    e?.preventDefault();
    if (!inputText.trim() || loading) return;
    onSendMessage(inputText.trim(), employeeName, employeeEmail);
    setInputText('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleApplyScenario = (scenario) => {
    setEmployeeName(scenario.name);
    setEmployeeEmail(scenario.email);
    onSendMessage(scenario.msg, scenario.name, scenario.email);
  };

  const handleCopyTicket = (tId) => {
    navigator.clipboard.writeText(tId);
    setCopiedTicketId(tId);
    setTimeout(() => setCopiedTicketId(null), 2000);
  };

  const handleCopySecurityEmail = () => {
    navigator.clipboard.writeText('security@veridian-corp.example');
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const exportChat = (format = 'md') => {
    if (messages.length === 0) return;
    let content = '';
    let filename = `apex-support-session-${new Date().toISOString().slice(0,10)}`;

    if (format === 'json') {
      content = JSON.stringify({ employeeName, employeeEmail, messages, lastResponse }, null, 2);
      filename += '.json';
    } else {
      content = `# Apex Operations AI — IT Support Audit Transcript\n`;
      content += `**Date:** ${new Date().toLocaleString()}\n`;
      content += `**Employee:** ${employeeName || 'Anonymous'} (${employeeEmail || 'N/A'})\n\n---\n\n`;
      messages.forEach((m) => {
        const role = m.role === 'employee' ? `👤 Employee (${employeeName || 'User'})` : '🤖 Apex Operations AI';
        content += `### ${role} [${m.timestamp || ''}]\n\n${m.content}\n\n`;
      });
      filename += '.md';
    }

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="chat-workspace">
      {/* Top Scenario Studio */}
      <div className="scenario-studio">
        <div className="scenario-studio-header">
          <div className="studio-title-box">
            <IconSparkles size={15} className="sparkle-icon" />
            <span className="studio-title">Interactive Scenario Studio</span>
          </div>
          <div className="scenario-category-tabs">
            {SCENARIO_CATEGORIES.map((cat, idx) => {
              const CatIcon = cat.icon;
              return (
                <button
                  key={cat.category}
                  className={`scenario-cat-btn ${activeScenarioTab === idx ? 'active' : ''}`}
                  onClick={() => setActiveScenarioTab(idx)}
                >
                  <CatIcon size={13} />
                  <span>{cat.category}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scenarios Row */}
        <div className="scenario-cards-row">
          {SCENARIO_CATEGORIES[activeScenarioTab].items.map((sc) => (
            <button
              key={sc.id}
              className="scenario-chip-card"
              onClick={() => handleApplyScenario(sc)}
              disabled={loading}
              title={`Test issue: "${sc.msg}"`}
            >
              <span className="sc-icon">{sc.icon}</span>
              <div className="sc-text-wrap">
                <span className="sc-label">{sc.label}</span>
                <span className="sc-persona">{sc.name} • {sc.dept}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Main Message Stream */}
      <div className="messages-stream">
        {messages.length === 0 && !loading && (
          <div className="chat-welcome-hero">
            <div className="hero-orb-wrap">
              <div className="hero-orb-ring" />
              <div className="hero-orb">
                <IconSparkles size={36} />
              </div>
            </div>
            <h1 className="hero-heading">Apex Operations AI Support Desk</h1>
            <p className="hero-subtext">
              Smart, policy-grounded, zero-hallucination internal IT assistant. Instant resolutions, automated triage, and deterministic governance.
            </p>

            <div className="hero-prompts-grid">
              <div 
                className="hero-prompt-card"
                onClick={() => onSendMessage("I'm traveling to London next week. How do I access corporate systems securely from abroad?", "Siddharth Rao", "siddharth.rao@veridian-corp.example")}
              >
                <span className="hp-badge">Travel Policy</span>
                <p>“I'm traveling to London next week. How do I access corporate systems securely?”</p>
              </div>

              <div 
                className="hero-prompt-card"
                onClick={() => onSendMessage("Can I install Docker Desktop on my company MacBook?", "Neha Verma", "neha.verma@veridian-corp.example")}
              >
                <span className="hp-badge">Software Catalog</span>
                <p>“Can I install Docker Desktop on my company MacBook?”</p>
              </div>

              <div 
                className="hero-prompt-card"
                onClick={() => onSendMessage("Our floor printer (PRN-BLR-03) is showing Error Code 54 and paper jam.", "Vikas Nair", "vikas.nair@veridian-corp.example")}
              >
                <span className="hp-badge">Hardware & Printer</span>
                <p>“Our floor printer is showing Error Code 54 and a paper jam.”</p>
              </div>
            </div>
          </div>
        )}

        {messages.map((msg, index) => {
          const isUser = msg.role === 'employee';
          const isLastAgentMsg = !isUser && index === messages.length - 1;

          return (
            <div key={index} className={`chat-bubble-row ${isUser ? 'user-row' : 'agent-row'}`}>
              <div className="bubble-avatar">
                {isUser ? (
                  <div className="avatar-employee">
                    <IconUser size={15} />
                  </div>
                ) : (
                  <div className="avatar-agent">
                    <span className="agent-glyph">A</span>
                  </div>
                )}
              </div>

              <div className="bubble-content-col">
                <div className="bubble-meta">
                  <span className="bubble-author">
                    {isUser ? (employeeName || 'Employee') : 'Apex Operations Core'}
                  </span>
                  {msg.timestamp && (
                    <span className="bubble-time">
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  )}
                </div>

                <div className={`chat-bubble-box ${isUser ? 'bubble-user' : 'bubble-agent'}`}>
                  {isUser ? (
                    <p className="user-text">{msg.content}</p>
                  ) : (
                    <FormattedMessage 
                      text={msg.content} 
                      onOpenKB={(kbId) => {
                        const kbObj = kbEntries[kbId] || { id: kbId, title: `Policy ${kbId}`, policy: 'Details available in knowledge base.' };
                        onOpenKB(kbObj);
                      }} 
                    />
                  )}
                </div>

                {/* Agent Action Highlights (Ticket Card / Security Alert) */}
                {!isUser && isLastAgentMsg && lastResponse && (
                  <div className="agent-action-cards">
                    {/* Security Escalation Urgent Card */}
                    {(lastResponse.decision === 'SECURITY_ESCALATION' || (lastResponse.escalated && lastResponse.decision?.includes('SECURITY'))) && (
                      <div className="chat-card-alert">
                        <div className="alert-card-left">
                          <IconShieldAlert size={24} className="alert-card-icon" />
                        </div>
                        <div className="alert-card-content">
                          <div className="alert-card-title">URGENT SECURITY PROTOCOL ENGAGED</div>
                          <p className="alert-card-desc">
                            This security event has been prioritized. Disconnect from the network if requested, and report any attachments directly to IT Security.
                          </p>
                          <div className="alert-card-action-row">
                            <span className="security-email-pill">security@veridian-corp.example</span>
                            <button className="copy-email-btn" onClick={handleCopySecurityEmail}>
                              {copiedEmail ? <><IconCheck size={12} /> Copied</> : <><IconCopy size={12} /> Copy Address</>}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Ticket Created Notification Card */}
                    {lastResponse.ticket_created && lastResponse.ticket_id && (
                      <div className="chat-card-ticket">
                        <div className="ticket-card-header">
                          <div className="tch-left">
                            <IconTicket size={16} className="t-icon" />
                            <span className="t-title">Support Ticket Generated</span>
                          </div>
                          <span className="t-status-pill">OPEN & ASSIGNED</span>
                        </div>
                        <div className="ticket-card-body">
                          <div className="t-info-row">
                            <span className="t-lbl">Ticket ID:</span>
                            <span className="t-val-code">{lastResponse.ticket_id}</span>
                            <button 
                              className="t-copy-btn" 
                              onClick={() => handleCopyTicket(lastResponse.ticket_id)}
                              title="Copy Ticket ID"
                            >
                              {copiedTicketId === lastResponse.ticket_id ? <IconCheck size={12} /> : <IconCopy size={12} />}
                            </button>
                          </div>
                          <div className="t-info-row">
                            <span className="t-lbl">Assigned Queue:</span>
                            <span className="t-val">IT Support & Desk</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Policy Grounding Footnote */}
                    {lastResponse.sources && lastResponse.sources.length > 0 && (
                      <div className="chat-grounding-footnote">
                        <span className="cg-label">Policy Anchors:</span>
                        {lastResponse.sources.map(sId => (
                          <button
                            key={sId}
                            className="cg-chip"
                            onClick={() => {
                              const kbObj = kbEntries[sId];
                              if (kbObj) onOpenKB(kbObj);
                            }}
                          >
                            <IconBook size={11} />
                            <span>{sId}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Loading / Typing State */}
        {loading && (
          <div className="chat-bubble-row agent-row">
            <div className="bubble-avatar">
              <div className="avatar-agent pulse-glow">
                <span className="agent-glyph">A</span>
              </div>
            </div>
            <div className="bubble-content-col">
              <div className="chat-bubble-box bubble-agent typing-box">
                <span className="typing-status-text">Reasoning against Corporate Policy Base</span>
                <div className="typing-wave">
                  <span className="wave-dot" />
                  <span className="wave-dot" />
                  <span className="wave-dot" />
                </div>
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Error Notice */}
      {error && (
        <div className="chat-error-banner">
          <IconShieldAlert size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* Chat Control Footer / Input Bar */}
      <div className="chat-input-container">
        {/* Credentials row */}
        <div className="credentials-bar">
          <div className="cred-input-wrap">
            <IconUser size={13} className="cred-icon" />
            <input
              type="text"
              placeholder="Employee Name (e.g. Karan Mehta)"
              value={employeeName}
              onChange={(e) => setEmployeeName(e.target.value)}
              className="cred-input"
            />
          </div>
          <div className="cred-input-wrap cred-email">
            <span className="cred-at">@</span>
            <input
              type="email"
              placeholder="work.email@veridian-corp.example"
              value={employeeEmail}
              onChange={(e) => setEmployeeEmail(e.target.value)}
              className="cred-input"
            />
          </div>

          <div className="chat-action-tools">
            {messages.length > 0 && (
              <>
                <button 
                  className="tool-btn" 
                  onClick={() => exportChat('md')} 
                  title="Export Transcript (Markdown)"
                >
                  <IconDownload size={14} />
                  <span>Export</span>
                </button>
                <button 
                  className="tool-btn danger" 
                  onClick={onClearChat} 
                  title="Clear Conversation History"
                >
                  <IconTrash size={14} />
                  <span>Reset</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Input Textarea & Send Button */}
        <form onSubmit={handleSubmit} className="input-box-form">
          <textarea
            ref={textareaRef}
            rows={2}
            className="chat-textarea"
            placeholder="Type your IT inquiry, password issue, software request, or security concern… (Enter to send, Shift+Enter for newline)"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={loading}
          />
          <button
            type="submit"
            className="chat-send-btn"
            disabled={loading || !inputText.trim()}
            title="Send Message"
          >
            <IconSend size={18} />
          </button>
        </form>

        <div className="input-footnote">
          <span>Deterministic & Policy-Grounded Decisions • Grounded in Policy Base KB-01 to KB-10</span>
        </div>
      </div>
    </div>
  );
}
