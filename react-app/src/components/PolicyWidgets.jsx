import { scrollCampusTo } from '../lib/campusScroll';
import React, { useState } from 'react';
import {
  ArrowUp,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Languages,
  Mail,
  PhoneCall,
  XCircle,
} from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { HOSTEL_BLOCKS } from '../data/iithData';

const LANGUAGE_SAMPLES = [
  {
    id: 'en',
    label: 'English',
    query: 'My hostel room fan is not working and there is water leakage',
    routeHint: 'Hostel Electrical + Civil Maintenance',
  },
  {
    id: 'hi',
    label: 'हिन्दी',
    query: 'मेरे हॉस्टल रूम का पंखा काम नहीं कर रहा है और वाईफाई भी बंद है',
    routeHint: 'Electrical Repair + Campus Wi-Fi',
  },
  {
    id: 'hinglish',
    label: 'Hinglish',
    query: 'mera hostel room ka fan kharab hai aur mess rebate chahiye',
    routeHint: 'Electrical Repair + Mess Rebate Approval',
  },
  {
    id: 'te',
    label: 'తెలుగు',
    query: 'మా హాస్టల్ రూమ్ లో వైఫై పని చేయట్లేదు మరియు ఫ్యాన్ బాగోలేదు',
    routeHint: 'Campus Wi-Fi + Hostel Electrical',
  },
];

const HOSTEL_GROUPS = Array.from(new Set(HOSTEL_BLOCKS.map((b) => b.group)));

export default function PolicyWidgets() {
  const {
    theme,
    selectedBlockId,
    setSelectedBlockId,
    setTriageQuery,
    triggerTriage,
  } = useAppState();

  const [daysAway, setDaysAway] = useState(6);
  const [advanceNotice, setAdvanceNotice] = useState(true);
  const [selectedLang, setSelectedLang] = useState('hinglish');

  const isDark = theme === 'dark';

  const minDaysMet = daysAway >= 5;
  const isEligible = minDaysMet && advanceNotice;

  const activeBlock =
    HOSTEL_BLOCKS.find((b) => b.id === selectedBlockId) || HOSTEL_BLOCKS[0];

  const activeLangSample =
    LANGUAGE_SAMPLES.find((l) => l.id === selectedLang) || LANGUAGE_SAMPLES[0];

  const handleTryLanguage = () => {
    setTriageQuery(activeLangSample.query);
    triggerTriage(activeLangSample.query, selectedBlockId);
    scrollCampusTo('triage-sandbox');
  };

  const innerSurface = isDark
    ? 'bg-slate-900/60 border-white/10'
    : 'bg-white/65 border-slate-900/8';

  return (
    <section
      id="policy-widgets"
      aria-label="Campus Policy Calculators and Quick Tools"
      className="w-full pt-2"
    >
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <span
            className={`text-[11px] font-bold uppercase tracking-wider ${
              isDark ? 'text-sky-400' : 'text-sky-600'
            }`}
          >
            Interactive Policy &amp; Block Tools
          </span>
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
            Check eligibility, call your block, or test in your language
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Tile 1: Mess Rebate Eligibility Calculator */}
        <article className="glass-card rounded-3xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider ${
                  isDark ? 'text-emerald-400' : 'text-emerald-600'
                }`}
              >
                <CalendarCheck className="w-4 h-4 shrink-0" />
                <span>Mess Rebate</span>
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold border ${
                  isEligible
                    ? isDark
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                      : 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30'
                    : isDark
                    ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                    : 'bg-rose-500/15 text-rose-700 border-rose-500/30'
                }`}
              >
                {isEligible ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <XCircle className="w-3.5 h-3.5" />
                )}
                {isEligible ? 'Eligible' : 'Not Eligible'}
              </span>
            </div>

            <h3 className="font-display text-lg font-bold">
              Mess Rebate Eligibility Calculator
            </h3>
            <p
              className="mt-1 text-xs leading-relaxed"
              style={{ color: 'var(--text-secondary)' }}
            >
              Verify IITH Hostel Office rebate rules before submitting your leave.
            </p>

            <div className={`mt-4 rounded-2xl border p-3.5 ${innerSurface}`}>
              <div className="flex items-center justify-between text-xs font-semibold mb-2">
                <label htmlFor="rebate-days-slider">Days away</label>
                <span
                  className={`tabular-nums font-bold text-sm ${
                    isDark ? 'text-sky-400' : 'text-sky-600'
                  }`}
                >
                  {daysAway} {daysAway === 1 ? 'day' : 'days'}
                </span>
              </div>

              <input
                id="rebate-days-slider"
                type="range"
                min={1}
                max={20}
                value={daysAway}
                onChange={(e) => setDaysAway(Number(e.target.value))}
                className="w-full accent-sky-500 cursor-pointer"
              />

              <div
                className="flex justify-between text-[10px] font-medium tabular-nums mt-0.5"
                style={{ color: 'var(--text-muted)' }}
              >
                <span>1 day</span>
                <span>Min 5 days</span>
                <span>20 days</span>
              </div>

              <label className="mt-3.5 flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={advanceNotice}
                  onChange={(e) => setAdvanceNotice(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded accent-emerald-600 cursor-pointer"
                />
                <span className="text-xs font-medium leading-snug">
                  Applied <strong>≥48h before leaving</strong>
                </span>
              </label>
            </div>
          </div>

          <div className="mt-3.5 space-y-1.5 text-xs">
            <div
              className={`flex items-center gap-1.5 font-medium ${
                minDaysMet
                  ? isDark
                    ? 'text-emerald-400'
                    : 'text-emerald-700'
                  : isDark
                  ? 'text-rose-400'
                  : 'text-rose-600'
              }`}
            >
              {minDaysMet ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <XCircle className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>Minimum 5 consecutive days ({daysAway}/5)</span>
            </div>
            <div
              className={`flex items-center gap-1.5 font-medium ${
                advanceNotice
                  ? isDark
                    ? 'text-emerald-400'
                    : 'text-emerald-700'
                  : isDark
                  ? 'text-rose-400'
                  : 'text-rose-600'
              }`}
            >
              {advanceNotice ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <XCircle className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>48-hour advance notice requirement</span>
            </div>
          </div>
        </article>

        {/* Tile 2: Live Block Quick Contacts */}
        <article className="glass-card rounded-3xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider ${
                  isDark ? 'text-violet-400' : 'text-violet-600'
                }`}
              >
                <Building2 className="w-4 h-4 shrink-0" />
                <span>Hostel Desk</span>
              </span>
              <select
                aria-label="Select Hostel Block for quick contacts"
                value={activeBlock?.id || ''}
                onChange={(e) => setSelectedBlockId(e.target.value)}
                className={`rounded-full border px-2.5 py-1 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-violet-500 cursor-pointer max-w-[165px] ${innerSurface}`}
                style={{ color: 'var(--text-primary)' }}
              >
                {HOSTEL_GROUPS.map((group) => (
                  <optgroup
                    key={group}
                    label={group}
                    className={isDark ? 'bg-slate-900 text-slate-400' : 'bg-white text-slate-500'}
                  >
                    {HOSTEL_BLOCKS.filter((b) => b.group === group).map((b) => (
                      <option
                        key={b.id}
                        value={b.id}
                        className={isDark ? 'bg-slate-900 text-slate-100' : 'bg-white text-slate-900'}
                      >
                        {b.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <h3 className="font-display text-lg font-bold">
              Live Block Quick Contacts
            </h3>
            {activeBlock && (
              <>
                <p
                  className="mt-1 text-xs leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {activeBlock.name} · {activeBlock.group}
                </p>

                <div className={`mt-4 rounded-2xl border p-3.5 space-y-2.5 ${innerSurface}`}>
                  <div>
                    <div
                      className="text-[10px] font-bold uppercase tracking-wider"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Hostel Supervisor
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold">
                        {activeBlock.supervisorName}
                      </span>
                      <a
                        href={activeBlock.supervisorTel}
                        className="inline-flex items-center gap-1.5 rounded-full bg-violet-600 hover:bg-violet-700 text-white px-3 py-1 text-xs font-bold whitespace-nowrap tabular-nums transition-colors"
                      >
                        <PhoneCall className="w-3 h-3 shrink-0" />
                        <span>{activeBlock.supervisorPhone}</span>
                      </a>
                    </div>
                  </div>

                  <div
                    className="border-t pt-2.5"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <div
                      className="text-[10px] font-bold uppercase tracking-wider"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Block Electrical Desk
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold">
                        24/7 Maintenance
                      </span>
                      <a
                        href={activeBlock.electricalTel}
                        className="inline-flex items-center gap-1.5 rounded-full bg-sky-600 hover:bg-sky-700 text-white px-3 py-1 text-xs font-bold whitespace-nowrap tabular-nums transition-colors"
                      >
                        <PhoneCall className="w-3 h-3 shrink-0" />
                        <span>{activeBlock.electricalPhone}</span>
                      </a>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {activeBlock?.email && (
            <div className="mt-3.5 flex items-center justify-between gap-2">
              <a
                href={`mailto:${activeBlock.email}`}
                className={`inline-flex items-center gap-1.5 text-xs font-semibold hover:underline truncate ${
                  isDark ? 'text-sky-400' : 'text-sky-600'
                }`}
              >
                <Mail className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{activeBlock.email}</span>
              </a>
            </div>
          )}
        </article>

        {/* Tile 3: Ask in Your Language */}
        <article className="glass-card rounded-3xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider ${
                  isDark ? 'text-rose-400' : 'text-rose-600'
                }`}
              >
                <Languages className="w-4 h-4 shrink-0" />
                <span>4 Languages</span>
              </span>
              <span
                className="text-[11px] font-semibold"
                style={{ color: 'var(--text-muted)' }}
              >
                Auto-routed
              </span>
            </div>

            <h3 className="font-display text-lg font-bold">
              Ask in Your Language
            </h3>

            <div
              role="tablist"
              aria-label="Select sample language"
              className="mt-3 grid grid-cols-4 gap-1.5"
            >
              {LANGUAGE_SAMPLES.map((lang) => {
                const active = lang.id === selectedLang;
                return (
                  <button
                    key={lang.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedLang(lang.id)}
                    className={`rounded-xl px-2 py-1.5 text-[11px] font-bold transition-all cursor-pointer ${
                      active
                        ? isDark
                          ? 'bg-white text-slate-950 shadow-sm'
                          : 'bg-slate-900 text-white shadow-sm'
                        : `${innerSurface} border hover:opacity-90`
                    }`}
                  >
                    {lang.label}
                  </button>
                );
              })}
            </div>

            <div className={`mt-3.5 rounded-2xl border p-3.5 ${innerSurface}`}>
              <p className="text-xs sm:text-sm font-semibold leading-snug">
                “{activeLangSample.query}”
              </p>
              <p
                className="mt-2 text-[11px] font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                Routes to: <strong>{activeLangSample.routeHint}</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleTryLanguage}
            className="mt-4 w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-sky-500 via-violet-500 to-rose-500 text-white px-4 py-2.5 text-xs font-bold shadow-md hover:opacity-95 transition-opacity cursor-pointer"
          >
            <span>Try in Triage</span>
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
        </article>
      </div>
    </section>
  );
}
