import React, { useEffect, useRef, useState } from 'react';
import { itApi } from '../api/client';
import { IconBook, IconBot, IconDownload, IconSend, IconShieldAlert, IconTicket } from '../components/Icons';

const DEMO_SCENARIOS = [
  {
    id: 'pwd-lockout',
    label: 'Password Lockout',
    name: 'Karan Mehta',
    email: 'karan.mehta@veridian-corp.example',
    msg: "I've tried my password six times and now I'm completely locked out of my account. I can't access anything.",
  },
  {
    id: 'phishing',
    label: 'Phishing Threat',
    name: 'Anjali Singh',
    email: 'anjali.singh@veridian-corp.example',
    msg: "I just received a suspicious email claiming to be from our CEO asking me to urgently transfer funds. The sender's address looks odd. I haven't clicked anything.",
  },
  {
    id: 'vpn-expired',
    label: 'Expired VPN',
    name: 'Sanjay Oberoi',
    email: 'sanjay.oberoi@veridian-corp.example',
    msg: 'My VPN stopped working this morning. It says my credentials have expired and I work remotely full-time.',
  },
  {
    id: 'guest-wifi',
    label: 'Guest Wi-Fi',
    name: 'Rohan Patel',
    email: 'rohan.patel@veridian-corp.example',
    msg: 'I have a client visiting today and they need internet access for our meeting. How do I set up guest Wi-Fi for them?',
  },
  {
    id: 'laptop-flicker',
    label: 'Laptop Screen Issue',
    name: 'Nikhil Gupta',
    email: 'nikhil.gupta@veridian-corp.example',
    msg: "My laptop screen has been flickering for two weeks and sometimes goes completely black. My laptop is about 2 years old.",
  },
  {
    id: 'wfh-monitor',
    label: 'WFH Monitor',
    name: 'Deepak Rao',
    email: 'deepak.rao@veridian-corp.example',
    msg: "I work from home 4 days a week and I don't have a proper monitor. I'd like to request a home office monitor.",
  },
  {
    id: 'printer',
    label: 'Printer Queue',
    name: 'Meera Iyer',
    email: 'meera.iyer@veridian-corp.example',
    msg: "The printer on Floor 3 isn't printing any of my documents. I can see my jobs in the queue but nothing comes out.",
  },
  {
    id: 'expense-login',
    label: 'Expense Login (KB-08)',
    name: 'Pooja Sharma',
    email: 'pooja.sharma@veridian-corp.example',
    msg: "I can't log in to the expense system. It keeps saying my credentials are invalid. I have an existing account.",
  },
];

export default function ITSupportWorkspace({ kbMap, onOpenKB, onNavigate }) {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [employeeName, setEmployeeName] = useState('');
  const [employeeEmail, setEmployeeEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastResponse, setLastResponse] = useState(null);
  const [sessionId] = useState(() => `hub-it-${Math.random().toString(36).slice(2, 10)}`);

  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (text, nameOverride, emailOverride) => {
    const trimmed = (text || '').trim();
    if (!trimmed || loading) return;

    const empName = nameOverride ?? employeeName;
    const empEmail = emailOverride ?? employeeEmail;

    setError(null);
    setMessages((prev) => [
      ...prev,
      { role: 'employee', content: trimmed, timestamp: new Date().toISOString() },
    ]);
    setLoading(true);

    try {
      const history = messages.map((m) => ({ role: m.role, content: m.content }));
      const res = await itApi.chat({
        message: trimmed,
        employee_name: empName || undefined,
        employee_id: empEmail || undefined,
        session_id: sessionId,
        conversation_history: history,
      });

      setMessages((prev) => [
        ...prev,
        { role: 'agent', content: res.response, timestamp: new Date().toISOString() },
      ]);
      setLastResponse(res);
    } catch (err) {
      setError(err.message || 'Failed to contact Veridian IT Support Agent.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    const msg = inputText;
    setInputText('');
    sendMessage(msg);
  };

  const runScenario = (sc) => {
    setEmployeeName(sc.name);
    setEmployeeEmail(sc.email);
    sendMessage(sc.msg, sc.name, sc.email);
  };

  const exportTranscript = () => {
    if (messages.length === 0) return;
    const md = messages
      .map((m) => `### ${m.role === 'employee' ? 'Employee' : 'Veridian IT Agent'} (${m.timestamp})\n\n${m.content}\n`)
      .join('\n');
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `veridian-it-session-${sessionId}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="eyebrow">AGENT 2 — VERIDIAN IT SUPPORT &amp; EMPLOYEE ASSISTANCE</span>
          <h1 className="page-title">Veridian IT Support Agent</h1>
          <p className="page-subtitle">
            Policy-grounded employee IT desk anchored in KB-01 through KB-10 &amp; ASSET-01 with deterministic decision gating.
          </p>
        </div>
        <div className="card-actions">
          {messages.length > 0 && (
            <>
              <button type="button" className="btn btn-secondary" onClick={exportTranscript}>
                <IconDownload size={15} />
                <span>Export</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setMessages([]);
                  setLastResponse(null);
                  setError(null);
                }}
              >
                Clear Chat
              </button>
            </>
          )}
        </div>
      </div>

      {/* Quick Demo Scenario Bar */}
      <div className="scenario-bar">
        {DEMO_SCENARIOS.map((sc) => (
          <button
            key={sc.id}
            type="button"
            className="scenario-btn"
            disabled={loading}
            onClick={() => runScenario(sc)}
            title={sc.msg}
          >
            {sc.label}
          </button>
        ))}
      </div>

      <div className="chat-hud-grid">
        {/* Chat Panel */}
        <section className="card chat-panel">
          <div className="chat-messages">
            {messages.length === 0 && !loading && (
              <div className="empty-state">
                <IconBot size={36} className="text-indigo" />
                <p>
                  Describe an IT issue below or select a scenario above. Every answer cites its authoritative Veridian policy source.
                </p>
              </div>
            )}

            {messages.map((m, idx) => (
              <div key={idx} className={`chat-msg ${m.role === 'employee' ? 'chat-msg-user' : 'chat-msg-agent'}`}>
                <div className="chat-msg-meta">
                  <strong>{m.role === 'employee' ? employeeName || 'Employee' : 'Veridian IT Agent'}</strong>
                  <span>{new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <div className="chat-msg-body">{m.content}</div>
              </div>
            ))}

            {loading && (
              <div className="chat-msg chat-msg-agent">
                <div className="chat-msg-meta">
                  <strong>Veridian IT Agent</strong>
                </div>
                <div className="chat-msg-body text-muted">Retrieving policy sources and evaluating decision…</div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {error && (
            <div className="banner banner-error" style={{ margin: '0.5rem 0' }}>
              <IconShieldAlert size={16} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="chat-composer">
            <div className="grid-2" style={{ marginBottom: '0.5rem' }}>
              <input
                type="text"
                className="input-control"
                placeholder="Employee Name (optional, e.g. Karan Mehta)"
                value={employeeName}
                onChange={(e) => setEmployeeName(e.target.value)}
              />
              <input
                type="email"
                className="input-control"
                placeholder="Work Email (optional, e.g. karan.mehta@veridian-corp.example)"
                value={employeeEmail}
                onChange={(e) => setEmployeeEmail(e.target.value)}
              />
            </div>
            <div className="composer-row">
              <input
                type="text"
                className="input-control"
                placeholder="Describe your IT problem (e.g. locked out, VPN expired, phishing email)…"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                disabled={loading}
              />
              <button type="submit" className="btn btn-indigo" disabled={loading || !inputText.trim()}>
                <IconSend size={15} />
                <span>Send</span>
              </button>
            </div>
          </form>
        </section>

        {/* Decision & Grounding HUD */}
        <aside className="card hud-panel">
          <h2 className="card-title">Agent Decision HUD</h2>
          <p className="text-xs text-muted" style={{ marginBottom: '0.75rem' }}>
            Session: <span className="font-mono">{sessionId}</span>
          </p>

          <div className="hud-stack">
            <div className="info-tile">
              <span className="tile-label">Controlled Decision State</span>
              <span className="tile-value font-mono">
                {lastResponse?.decision || 'Awaiting request'}
              </span>
            </div>

            <div className="info-tile">
              <span className="tile-label">Detected Intent</span>
              <span className="tile-value">{lastResponse?.intent || '—'}</span>
            </div>

            <div className="info-tile">
              <span className="tile-label">Escalation</span>
              <span className={`tile-value ${lastResponse?.escalated ? 'text-crimson' : ''}`}>
                {lastResponse ? (lastResponse.escalated ? 'Yes — Escalated' : 'No') : '—'}
              </span>
            </div>

            <div className="info-tile">
              <span className="tile-label">Prototype Ticket</span>
              <span className="tile-value font-mono">
                {lastResponse?.ticket_created && lastResponse?.ticket_id ? lastResponse.ticket_id : 'Not required'}
              </span>
            </div>

            {lastResponse?.decision === 'SECURITY_ESCALATION' && (
              <div className="banner banner-error">
                <IconShieldAlert size={16} />
                <div>
                  <strong>SECURITY ESCALATION</strong>
                  <p className="text-xs">
                    Report immediately to <code>security@veridian-corp.example</code>. Do not click links or forward suspicious emails.
                  </p>
                </div>
              </div>
            )}

            <div>
              <span className="tile-label" style={{ display: 'block', marginBottom: '0.35rem' }}>
                Policy Sources Cited
              </span>
              {lastResponse?.sources?.length > 0 ? (
                <div className="chip-row">
                  {lastResponse.sources.map((src) => (
                    <button
                      key={src}
                      type="button"
                      className="policy-chip"
                      onClick={() => onOpenKB(kbMap[src] || { id: src, title: `Source ${src}`, policy: 'Inspect in Knowledge Base or Ticket Desk.' })}
                    >
                      <IconBook size={12} /> {src}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted">No source cited yet.</p>
              )}
            </div>

            {lastResponse?.sources?.includes('KB-08') && (
              <div className="banner banner-info">
                <div>
                  <strong>Expense System Inquiry (KB-08)</strong>
                  <p className="text-xs" style={{ marginBottom: '0.4rem' }}>
                    Need to submit or inspect an expense receipt instead?
                  </p>
                  <button type="button" className="btn btn-sm btn-primary" onClick={() => onNavigate('expense')}>
                    Open Expense Processing Agent →
                  </button>
                </div>
              </div>
            )}

            {lastResponse?.ticket_id && (
              <button type="button" className="btn btn-secondary" onClick={() => onNavigate('it-tickets')}>
                <IconTicket size={15} />
                <span>View in IT Ticket Desk</span>
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
