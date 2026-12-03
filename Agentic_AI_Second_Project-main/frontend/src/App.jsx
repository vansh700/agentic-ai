import React, { useState, useEffect, useCallback } from 'react';
import { api } from './api';
import Navbar from './components/Navbar';
import ChatWorkspace from './components/ChatWorkspace';
import AgentHUD from './components/AgentHUD';
import TicketDesk from './components/TicketDesk';
import KnowledgeExplorer from './components/KnowledgeExplorer';
import AuditViewer from './components/AuditViewer';
import SystemHealth from './components/SystemHealth';
import KBModal from './components/KBModal';
import { soundEffects } from './utils/audio';
import './index.css';

export default function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('apex_theme') || 'slate');
  const [activeTab, setActiveTab] = useState('chat');
  const [messages, setMessages] = useState([]);
  const [employeeName, setEmployeeName] = useState('');
  const [employeeEmail, setEmployeeEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [sessionId] = useState(() => `apex-${Math.random().toString(36).slice(2, 10)}`);

  const [lastResponse, setLastResponse] = useState(null);
  const [kbEntries, setKbEntries] = useState({});
  const [modalEntry, setModalEntry] = useState(null);
  const [serverOnline, setServerOnline] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [ticketCount, setTicketCount] = useState(0);

  const handleThemeChange = (newTheme) => {
    setTheme(newTheme);
    localStorage.setItem('apex_theme', newTheme);
    soundEffects.click(soundEnabled);
  };

  // Ping backend health
  const checkHealth = useCallback(() => {
    api.health()
      .then(() => setServerOnline(true))
      .catch(() => setServerOnline(false));
  }, []);

  // Fetch ticket count for navbar badge
  const refreshTickets = useCallback(() => {
    api.getTickets()
      .then(data => {
        if (Array.isArray(data)) {
          setTicketCount(data.length);
        }
      })
      .catch(() => {});
  }, []);

  // Initial load
  useEffect(() => {
    checkHealth();
    refreshTickets();

    // Load KB map for grounding citations
    api.getKnowledgeBase()
      .then(data => {
        if (Array.isArray(data)) {
          const map = {};
          data.forEach(item => {
            map[item.id] = item;
          });
          setKbEntries(map);
        }
      })
      .catch(() => {});

    // Periodic health check every 20 seconds
    const interval = setInterval(checkHealth, 20000);
    return () => clearInterval(interval);
  }, [checkHealth, refreshTickets]);

  // Open policy modal by object or string ID
  const handleOpenKB = (entryOrId) => {
    if (typeof entryOrId === 'string') {
      const entry = kbEntries[entryOrId] || {
        id: entryOrId,
        title: `Policy Reference ${entryOrId}`,
        policy: 'Refer to company knowledge base policy documentation for full instructions.',
      };
      setModalEntry(entry);
    } else if (entryOrId && entryOrId.id && kbEntries[entryOrId.id]) {
      setModalEntry(kbEntries[entryOrId.id]);
    } else {
      setModalEntry(entryOrId);
    }
  };

  // Send message
  const handleSendMessage = async (text, name, email) => {
    const msgText = (text || '').trim();
    if (!msgText || loading) return;

    const empName = name || employeeName || undefined;
    const empEmail = email || employeeEmail || undefined;

    setError(null);
    soundEffects.send(soundEnabled);

    const userMsg = {
      role: 'employee',
      content: msgText,
      timestamp: new Date().toISOString(),
    };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    try {
      const history = messages.map(m => ({ role: m.role, content: m.content }));
      const res = await api.chat({
        message: msgText,
        employee_name: empName,
        employee_id: empEmail,
        session_id: sessionId,
        conversation_history: history,
      });

      const agentMsg = {
        role: 'agent',
        content: res.response,
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, agentMsg]);
      setLastResponse(res);

      // Sound notification
      if (res.decision === 'SECURITY_ESCALATION' || res.escalated) {
        soundEffects.alert(soundEnabled);
      } else {
        soundEffects.receive(soundEnabled);
      }

      refreshTickets();
      setServerOnline(true);
    } catch (err) {
      setError(err.message || 'Failed to reach Apex Operations Core. Is the FastAPI backend running?');
      setServerOnline(false);
    } finally {
      setLoading(false);
    }
  };

  const handleClearChat = () => {
    setMessages([]);
    setLastResponse(null);
    setError(null);
    soundEffects.click(soundEnabled);
  };

  return (
    <div className="app-container" data-theme={theme}>
      {/* Top Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={(tab) => {
          soundEffects.click(soundEnabled);
          setActiveTab(tab);
        }}
        serverOnline={serverOnline}
        soundEnabled={soundEnabled}
        setSoundEnabled={setSoundEnabled}
        sessionId={sessionId}
        ticketCount={ticketCount}
        currentTheme={theme}
        setTheme={handleThemeChange}
      />

      {/* Main Content Area */}
      <main className="app-body">
        {activeTab === 'chat' && (
          <div className="chat-and-hud-grid">
            <ChatWorkspace
              messages={messages}
              loading={loading}
              error={error}
              employeeName={employeeName}
              setEmployeeName={setEmployeeName}
              employeeEmail={employeeEmail}
              setEmployeeEmail={setEmployeeEmail}
              onSendMessage={handleSendMessage}
              onClearChat={handleClearChat}
              kbEntries={kbEntries}
              onOpenKB={handleOpenKB}
              lastResponse={lastResponse}
            />

            <AgentHUD
              lastResponse={lastResponse}
              employeeName={employeeName}
              employeeEmail={employeeEmail}
              sessionId={sessionId}
              kbEntries={kbEntries}
              onOpenKB={handleOpenKB}
            />
          </div>
        )}

        {activeTab === 'tickets' && (
          <TicketDesk onOpenKB={handleOpenKB} />
        )}

        {activeTab === 'kb' && (
          <KnowledgeExplorer onOpenKB={handleOpenKB} />
        )}

        {activeTab === 'audit' && (
          <AuditViewer onOpenKB={handleOpenKB} />
        )}

        {activeTab === 'health' && (
          <SystemHealth />
        )}
      </main>

      {/* Global Knowledge Base Policy Modal */}
      {modalEntry && (
        <KBModal entry={modalEntry} onClose={() => setModalEntry(null)} />
      )}
    </div>
  );
}
