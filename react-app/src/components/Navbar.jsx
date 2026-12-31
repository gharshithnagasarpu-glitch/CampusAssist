import { scrollCampusTo } from '../lib/campusScroll';
import { Building2, Inbox, Moon, Sparkles, Sun } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';

const tabs = [
  ['find', 'Find'],
  ['myday', 'My Day'],
  ['directory', 'Offices'],
  ['lostfound', 'Lost & Found'],
  ['guides', 'Guides'],
];

export default function Navbar() {
  const { activeView, setActiveView, theme, toggleTheme, aiConfig, setAiModalOpen, requests, setRequestsDrawerOpen } = useAppState();
  const isDark = theme === 'dark';
  const aiBackendReady = aiConfig?.backendAvailable && aiConfig?.googleConfigured && aiConfig?.aiConfigured;
  const themeLabel = isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode';

  function openFind() {
    scrollCampusTo('triage-sandbox');
  }

  return (
    <header className="campus-header">
      <div className="campus-header-inner">
        <button type="button" onClick={() => setActiveView('find')} className="campus-brand" aria-label="Campus Assistant IITH Home">
          <span className="campus-mark"><Building2 size={19} aria-hidden="true" /></span>
          Campus Assistant
        </button>
        <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
          {tabs.map(([id, label]) => (
            <button type="button" key={id} className="campus-nav-button"
              aria-current={activeView === id ? 'location' : undefined}
              onClick={() => id === 'find' ? openFind() : setActiveView(id)}>
              {label}
            </button>
          ))}
        </nav>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button type="button" className="campus-utility" onClick={toggleTheme} aria-label={themeLabel} title={themeLabel}>
            {isDark ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
          </button>
          {aiBackendReady && (
            <button type="button" className="campus-utility" onClick={() => setAiModalOpen(true)} aria-label="AI Assist">
              <Sparkles size={15} aria-hidden="true" /><span className="hidden xl:inline">AI Assist</span>
            </button>
          )}
          <button type="button" className="campus-utility" onClick={() => setRequestsDrawerOpen(true)} aria-label="My Requests">
            <Inbox size={15} aria-hidden="true" /><span className="hidden sm:inline">Requests</span>
            <span className="campus-count">{requests.length}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
