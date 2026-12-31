import { scrollCampusTo } from '../lib/campusScroll';
import NoticeDemo from './NoticeDemo';
import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Building2,
  Bus,
  ChevronDown,
  ChevronUp,
  Clock,
  Loader2,
  MoonStar,
  Sparkles,
  Wifi,
} from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { HOSTEL_BLOCKS, QUICK_PROMPT_CHIPS } from '../data/iithData';

const SHUTTLE_SCHEDULES = [
  {
    route: 'Campus EV Loop (Hostels ↔ Academic Blocks / LHC)',
    timing: 'Every 10–15 mins · 7:30 AM – 10:30 PM',
    note: 'Frequent peak-hour shuttles around 8:30–10:00 AM & 5:00–6:30 PM',
  },
  {
    route: 'IITH ↔ Sangareddy / Main Gate Shuttle',
    timing: 'Hourly departures · Morning to Evening',
    note: 'Check official IITH Transport circular for weekend updates',
  },
  {
    route: 'IITH ↔ Miyapur / Lingampally Bus',
    timing: 'Scheduled morning & evening commuter slots',
    note: 'Official student ID card required on board',
  },
];

const HOSTEL_GROUPS = Array.from(new Set(HOSTEL_BLOCKS.map((b) => b.group)));

export default function TriageSandbox() {
  const {
    theme,
    selectedBlockId,
    setSelectedBlockId,
    triageQuery,
    setTriageQuery,
    isTriaging,
    triggerTriage,
    runDemoScenario,
    aiConfig,
    setAiModalOpen,
  } = useAppState();

  const [busExpanded, setBusExpanded] = useState(false);
  const textareaRef = useRef(null);
  const isDark = theme === 'dark';

  // Auto-grow textarea whenever content changes so multi-line text never clips on 390px
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(60, Math.min(el.scrollHeight, 220))}px`;
  }, [triageQuery]);

  const scrollToActionPlan = () => {
    if (typeof window === 'undefined') return;
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => scrollCampusTo('action-plan-cards'));
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!triageQuery.trim()) return;
    triggerTriage(triageQuery);
    scrollToActionPlan();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (triageQuery.trim()) {
        triggerTriage(triageQuery);
        scrollToActionPlan();
      }
    }
  };

  const handleChipClick = (chip) => {
    setTriageQuery(chip.query);
    if (chip.blockId) {
      setSelectedBlockId(chip.blockId);
    }
    triggerTriage(chip.query, chip.blockId);
    scrollToActionPlan();
  };

  const aiBackendReady =
    Boolean(aiConfig?.backendAvailable) &&
    Boolean(aiConfig?.googleConfigured) &&
    Boolean(aiConfig?.aiConfigured);

  const aiConnected =
    aiBackendReady &&
    Boolean(aiConfig?.userProfile) &&
    Boolean(aiConfig?.aiAssistEnabled) &&
    Boolean(aiConfig?.aiConfigured || aiConfig?.studentGeminiExpiresAt > Date.now());

  const getAiStatusLabel = () => {
    if (aiConnected && aiConfig?.userProfile?.name) {
      return 'AI Assist · On';
    }
    if (aiConfig?.userProfile?.name) {
      return 'AI Assist · Off';
    }
    return 'AI Assist';
  };

  const shellSurface = isDark
    ? 'bg-slate-900/72 border-white/12'
    : 'bg-white/78 border-slate-900/10';

  const subtleSurface = isDark
    ? 'bg-slate-800/65 border-white/10'
    : 'bg-white/68 border-slate-900/8';

  return (
    <section
      id="triage-sandbox"
      aria-label="Campus Assistant Live Triage Sandbox"
      className="campus-tools w-full"
    >
      {/* Jitter "The Prompt" Frosted Showcase Card */}
      <div className="glass-card-strong rounded-[28px] p-4 sm:p-6 md:p-7">
        {/* Window Top Chrome Bar */}
        <div
          className="flex flex-wrap items-center justify-between gap-2.5 pb-4 mb-4 border-b"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <h2 className="font-display text-2xl font-bold">Find campus help</h2>

          <div className="flex flex-wrap items-center gap-2">
            {/* Hostel Block Selector */}
            <label
              className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold cursor-pointer focus-within:ring-2 focus-within:ring-sky-500"
              style={{
                background: 'var(--bg-surface-subtle)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <Building2 className="w-3.5 h-3.5 text-sky-500 shrink-0" />
              <span className="sr-only">Select Hostel Block</span>
              <select
                aria-label="Hostel Block"
                value={selectedBlockId}
                onChange={(e) => setSelectedBlockId(e.target.value)}
                className="bg-transparent text-xs font-semibold focus:outline-none cursor-pointer pr-1 max-w-[150px] sm:max-w-none"
                style={{ color: 'var(--text-primary)' }}
              >
                {HOSTEL_GROUPS.map((group) => (
                  <optgroup
                    key={group}
                    label={group}
                    className={isDark ? 'bg-slate-900 text-slate-400' : 'bg-white text-slate-500'}
                  >
                    {HOSTEL_BLOCKS.filter((b) => b.group === group).map((block) => (
                      <option
                        key={block.id}
                        value={block.id}
                        className={isDark ? 'bg-slate-900 text-slate-100' : 'bg-white text-slate-900'}
                      >
                        {block.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>

            {/* AI Status Chip (hidden until backend is configured & ready) */}
            {aiBackendReady && (
              <button
                type="button"
                onClick={() => setAiModalOpen(true)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all hover:scale-[1.02] cursor-pointer ${
                  aiConnected
                    ? isDark
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                      : 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30'
                    : isDark
                    ? 'bg-violet-500/15 text-violet-300 border-violet-500/30'
                    : 'bg-violet-500/12 text-violet-700 border-violet-500/25'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`w-2 h-2 rounded-full ${
                    aiConnected ? 'bg-emerald-500' : 'bg-violet-500'
                  }`}
                />
                <Sparkles className="w-3 h-3 shrink-0" />
                <span className="whitespace-nowrap">{getAiStatusLabel()}</span>
              </button>
            )}
          </div>
        </div>

        {/* Main Prompt Form */}
        <form onSubmit={handleSubmit}>
          <label
            htmlFor="triage-input"
            className="block text-xs font-bold uppercase tracking-wider mb-2"
            style={{ color: 'var(--text-secondary)' }}
          >
            Ask Campus Assistant
          </label>

          <div
            className={`rounded-2xl border p-3 sm:p-4 transition-shadow focus-within:ring-2 focus-within:ring-sky-500/60 ${shellSurface}`}
          >
            <textarea
              ref={textareaRef}
              id="triage-input"
              rows={2}
              value={triageQuery}
              onChange={(e) => setTriageQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Describe one or more campus issues in English, हिन्दी, Hinglish, తెలుగు, or ଓଡ଼ିଆ (e.g. Vyasa fan kharab hai, pest control, campus security emergency)..."
              className={`w-full resize-none overflow-hidden bg-transparent text-sm sm:text-base leading-relaxed focus:outline-none ${
                isDark ? 'placeholder:text-slate-500' : 'placeholder:text-slate-400'
              }`}
              style={{ color: 'var(--text-primary)' }}
            />

            <div
              className="mt-3 pt-3 border-t flex flex-wrap items-center justify-between gap-2.5"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <span
                className="text-[11px] sm:text-xs font-medium"
                style={{ color: 'var(--text-muted)' }}
              >
                Multi-issue splitting · Verified numbers · 1-click email drafts
              </span>

              <button
                type="submit"
                disabled={isTriaging || !triageQuery.trim()}
                className="campus-submit inline-flex items-center justify-center gap-1.5 rounded-lg px-5 py-2.5 text-sm font-bold disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer ml-auto"
              >
                {isTriaging ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Triaging…</span>
                  </>
                ) : (
                  <>
                    <span>Find help</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>

        {/* 6 Multilingual Quick-Fill Chips */}
        <div className="mt-4">
          <div className="flex items-center gap-1.5 mb-2">
            <span
              className="text-[11px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              Quick try (1 tap):
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {QUICK_PROMPT_CHIPS.map((chip) => {
              const isActive = triageQuery.trim() === chip.query.trim();
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => handleChipClick(chip)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all hover:scale-[1.02] cursor-pointer ${
                    isActive
                      ? isDark
                        ? 'bg-white text-slate-950 border-white shadow-sm'
                        : 'bg-slate-900 text-white border-slate-900 shadow-sm'
                      : `${subtleSurface} hover:border-sky-400/60`
                  }`}
                >
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      isActive
                        ? isDark
                          ? 'bg-slate-900/15'
                          : 'bg-white/20'
                        : isDark
                        ? 'bg-sky-500/20 text-sky-300'
                        : 'bg-sky-500/15 text-sky-700'
                    }`}
                  >
                    {chip.tag}
                  </span>
                  <span className="truncate max-w-[210px] sm:max-w-none">
                    {chip.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Utility Row: "A night at Vyasa hostel" Demo + Compact Campus Bus Card */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* "A night at Vyasa hostel" Demo Banner */}
          <div
            className={`rounded-2xl border p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3 ${
              isDark
                ? 'bg-amber-500/10 border-amber-200/20'
                : 'bg-amber-50 border-amber-200'
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0 flex-1">
              <span
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  isDark
                    ? 'bg-amber-400/20 text-amber-300'
                    : 'bg-amber-400/25 text-amber-700'
                }`}
              >
                <MoonStar className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold leading-snug">
                  A night at Vyasa hostel
                </p>
                <p
                  className="text-[11px] leading-snug mt-0.5"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Test fan repair + 6-day mess rebate + Telugu Wi-Fi in one flow
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={runDemoScenario}
              className={`rounded-full px-3.5 py-2 text-xs font-bold whitespace-nowrap hover:opacity-90 transition-opacity cursor-pointer shrink-0 ${
                isDark
                  ? 'bg-white text-slate-950'
                  : 'bg-slate-900 text-white'
              }`}
            >
              Try 60-second demo
            </button>
          </div>

          {/* Compact Campus Bus · Tracker & Timetable Expandable Card */}
          <div className={`rounded-2xl border p-3.5 sm:p-4 ${subtleSurface}`}>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setBusExpanded((v) => !v)}
                aria-expanded={busExpanded}
                className="flex items-center gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
              >
                <span
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    isDark
                      ? 'bg-sky-500/20 text-sky-400'
                      : 'bg-sky-500/15 text-sky-600'
                  }`}
                >
                  <Bus className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold leading-snug truncate">
                    Campus bus · Tracker &amp; timetable
                  </p>
                  <p
                    className="text-[11px] leading-snug truncate"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    EV loop · Main Gate · Miyapur shuttle notes
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setBusExpanded((v) => !v)}
                aria-label={
                  busExpanded
                    ? 'Collapse campus bus timetable'
                    : 'Expand campus bus timetable'
                }
                className="rounded-full border px-2.5 py-1 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <span>{busExpanded ? 'Hide' : 'Timings'}</span>
                {busExpanded ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            {busExpanded && (
              <div
                className="mt-3 pt-3 border-t space-y-2.5"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                {SHUTTLE_SCHEDULES.map((item) => (
                  <div key={item.route} className="text-xs">
                    <div className="font-bold flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                      <span>{item.route}</span>
                    </div>
                    <p
                      className="text-[11px] font-semibold mt-0.5 tabular-nums"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {item.timing}
                    </p>
                    <p
                      className="text-[11px]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {item.note}
                    </p>
                  </div>
                ))}

                <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      triggerTriage('Campus bus and shuttle transport timings')
                    }
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                      isDark
                        ? 'bg-sky-500/20 text-sky-300 hover:bg-sky-500/30'
                        : 'bg-sky-500/15 text-sky-700 hover:bg-sky-500/25'
                    }`}
                  >
                    <Wifi className="w-3 h-3" />
                    <span>Open Transport Desk</span>
                  </button>
                  <a
                    href="https://www.iith.ac.in/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`text-[11px] font-semibold hover:underline inline-flex items-center gap-0.5 ${
                      isDark ? 'text-sky-400' : 'text-sky-600'
                    }`}
                  >
                    <span>Official IITH Circulars</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
        <NoticeDemo />
      </div>
    </section>
  );
}
