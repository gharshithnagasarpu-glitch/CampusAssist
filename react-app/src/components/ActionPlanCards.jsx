import { scrollCampusTo } from '../lib/campusScroll';
import NoticeAnswers from './NoticeAnswers';
import React, { useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  Building2,
  Check,
  Copy,
  ExternalLink,
  Info,
  Mail,
  PhoneCall,
  Sparkles,
} from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { CAMPUS_ONLY_MESSAGE, CLARIFICATION_QUESTION } from '../lib/triageEngine';

const SUGGESTED_EXAMPLES = [
  'Vyasa fan kharab hai, pest control, campus security emergency, and bonafide certificate',
  'wifi pani cheyatledu',
  'When is the course registration deadline?',
  'When are tuition fees due?',
  'Can I get a 6-day mess rebate?',
  'Can my parents stay in the guest house tomorrow?',
];

export default function ActionPlanCards() {
  const {
    theme,
    triageResult,
    triggerTriage,
    openDraftModal,
    addRequest,
    aiConfig,
    setAiModalOpen,
    showToast,
  } = useAppState();

  const [copiedNumber, setCopiedNumber] = useState('');
  const [savedIds, setSavedIds] = useState({});

  const isDark = theme === 'dark';
  const aiBackendReady =
    Boolean(aiConfig?.backendAvailable) &&
    Boolean(aiConfig?.googleConfigured) &&
    Boolean(aiConfig?.aiConfigured);
  const showAiAssistOffer =
    Boolean(triageResult?.needsAiAssist) &&
    aiBackendReady &&
    !(aiConfig?.userProfile && aiConfig?.aiAssistEnabled);

  const cardSurface = isDark
    ? 'bg-slate-900/65 border-white/12'
    : 'bg-white/75 border-slate-900/8';

  const handleCopyPhone = async (num) => {
    try {
      await navigator.clipboard.writeText(num);
      setCopiedNumber(num);
      showToast(`Copied ${num}`);
      window.setTimeout(() => {
        setCopiedNumber((prev) => (prev === num ? '' : prev));
      }, 1800);
    } catch {
      showToast(`Phone: ${num}`);
    }
  };

  const handleSaveToMyDay = (route) => {
    const service = route.service || route;
    const primaryPhone = route.phones?.[0]?.number || '';
    const officeEmail =
      route.draftEmail?.to?.trim() ||
      service.email?.trim() ||
      'office.hostel@iith.ac.in';

    addRequest({
      serviceId: service.id,
      title: service.title,
      officeEmail,
      primaryPhone,
      blockName: route.blockName || '',
      note: route.matchedSegment || service.summary,
    });

    setSavedIds((prev) => ({ ...prev, [service.id]: true }));
  };

  const routes = triageResult?.routes || [];

  const noticeQuery = triageResult?.noticeQuery;
  if (noticeQuery && !routes.length) {
    return <NoticeAnswers key={noticeQuery} query={noticeQuery} standalone />;
  }

  if (triageResult?.status === 'out_of_scope') {
    return (
      <section
        id="action-plan-cards"
        aria-label="Campus Assistant Scope Notice"
        aria-live="polite"
        className="w-full scroll-mt-24"
      >
        <div className="glass-card-strong rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-start gap-3">
            <span
              className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${
                isDark
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  : 'bg-amber-500/15 text-amber-700 border border-amber-500/25'
              }`}
            >
              <Info className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold">
                IIT Hyderabad Campus Services Only
              </h2>
              <p
                className="mt-1 text-xs sm:text-sm leading-relaxed"
                style={{ color: 'var(--text-secondary)' }}
              >
                {triageResult.scopeMessage || CAMPUS_ONLY_MESSAGE}
              </p>
              {showAiAssistOffer && (
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => setAiModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white shadow-sm cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>Enable AI Assist (@iith.ac.in) to interpret typos or Odia</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {SUGGESTED_EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => triggerTriage(example)}
                className={`text-left rounded-2xl border px-3.5 py-3 text-xs sm:text-sm font-medium transition-all hover:border-sky-400/60 cursor-pointer ${cardSurface}`}
              >
                “{example}”
              </button>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (triageResult?.status === 'needs_clarification') {
    return (
      <section
        id="action-plan-cards"
        aria-label="Clarify Campus Issue"
        aria-live="polite"
        className="w-full scroll-mt-24"
      >
        <div className="glass-card-strong rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-start gap-3">
            <span
              className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${
                isDark
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                  : 'bg-sky-500/15 text-sky-700 border border-sky-500/25'
              }`}
            >
              <Sparkles className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold">
                Quick Clarification Needed
              </h2>
              <p
                className="mt-1 text-xs sm:text-sm leading-relaxed"
                style={{ color: 'var(--text-secondary)' }}
              >
                {triageResult.clarificationQuestion || CLARIFICATION_QUESTION}
              </p>
              {showAiAssistOffer && (
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => setAiModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white shadow-sm cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>Enable AI Assist (@iith.ac.in) to interpret</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {SUGGESTED_EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => triggerTriage(example)}
                className={`text-left rounded-2xl border px-3.5 py-3 text-xs sm:text-sm font-medium transition-all hover:border-sky-400/60 cursor-pointer ${cardSurface}`}
              >
                “{example}”
              </button>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (!triageResult || routes.length === 0) {
    return (
      <section
        aria-label="Triage Guidance Suggestions"
        className="w-full"
      >
        <div className="glass-card rounded-3xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <span
                className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                  isDark
                    ? 'bg-sky-500/20 text-sky-400'
                    : 'bg-sky-500/15 text-sky-600'
                }`}
              >
                <Info className="w-4 h-4" />
              </span>
              <div>
                <h2 className="font-display text-base sm:text-lg font-bold">
                  Ready to route your IITH issue
                </h2>
                <p
                  className="text-xs"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Enter an issue above or tap one of these real campus prompts:
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {SUGGESTED_EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => triggerTriage(example)}
                className={`text-left rounded-2xl border px-3.5 py-3 text-xs sm:text-sm font-medium transition-all hover:border-sky-400/60 hover:scale-[1.005] cursor-pointer ${cardSurface}`}
              >
                “{example}”
              </button>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="action-plan-cards"
      aria-label="Matched IIT Hyderabad Action Plans"
      aria-live="polite"
      className="w-full scroll-mt-24 space-y-4"
    >
      {noticeQuery && <NoticeAnswers key={noticeQuery} query={noticeQuery} />}
      {/* Results Summary Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-display text-lg sm:text-xl font-bold">
            Action Plan ({routes.length}{' '}
            {routes.length === 1 ? 'office' : 'offices'} matched)
          </h2>

          {triageResult.blockName && (
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                isDark
                  ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                  : 'bg-sky-500/15 text-sky-700 border-sky-500/25'
              }`}
            >
              <Building2 className="w-3 h-3" />
              <span>{triageResult.blockName}</span>
            </span>
          )}

          {triageResult.detectedLanguages?.map((lang) => (
            <span
              key={lang}
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                isDark
                  ? 'bg-violet-500/15 text-violet-300 border-violet-500/30'
                  : 'bg-violet-500/12 text-violet-700 border-violet-500/25'
              }`}
            >
              {lang}
            </span>
          ))}
        </div>

        <span
          className="text-xs font-semibold rounded-full glass-pill px-3 py-1"
          style={{ color: 'var(--text-secondary)' }}
        >
          Engine: {triageResult.modelUsed || 'Local IITH Router'}
        </span>
      </div>

      {/* Matched Route Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {routes.map((route) => {
          const service = route.service || route;
          const phones = route.phones || service.phones || [];
          const safeEmail =
            route.draftEmail?.to?.trim() ||
            service.email?.trim() ||
            'office.hostel@iith.ac.in';
          const draftEmail = {
            to: safeEmail,
            subject:
              route.draftEmail?.subject ||
              service.emailSubjectTemplate ||
              `[Campus Assistant IITH] ${service.title}`,
            body:
              route.draftEmail?.body ||
              service.emailBodyTemplate ||
              'Respected Sir/Madam,\n\nI would like to request support.\n\nRegards,\nStudent, IIT Hyderabad',
          };
          const isSaved = Boolean(savedIds[service.id]);

          return (
            <article
              key={service.id}
              data-route-id={service.id}
              className={`glass-card-strong rounded-3xl p-4 sm:p-5 flex flex-col justify-between gap-4 ${
                service.urgent
                  ? isDark
                    ? 'ring-2 ring-rose-400/45'
                    : 'ring-2 ring-rose-500/45'
                  : ''
              }`}
            >
              <div>
                {/* Top Badges */}
                <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                      isDark
                        ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                        : 'bg-sky-500/15 text-sky-700 border-sky-500/25'
                    }`}
                  >
                    {service.category}
                  </span>

                  {service.urgent && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                        isDark
                          ? 'bg-rose-500/18 text-rose-300 border-rose-500/35'
                          : 'bg-rose-500/15 text-rose-700 border-rose-500/30'
                      }`}
                    >
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      <span>24/7 Urgent</span>
                    </span>
                  )}

                  {route.blockNote && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                        isDark
                          ? 'bg-violet-500/15 text-violet-300 border-violet-500/30'
                          : 'bg-violet-500/15 text-violet-700 border-violet-500/25'
                      }`}
                    >
                      <Building2 className="w-3 h-3 shrink-0" />
                      <span>{route.blockName || 'Block Linked'}</span>
                    </span>
                  )}
                </div>

                {/* Title & Summary */}
                <h3 className="font-display text-lg sm:text-xl font-bold leading-snug">
                  {service.title}
                </h3>
                {route.matchedPhrase && (
                  <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                    Matched phrase{' '}
                    <mark className="inline-block rounded-md bg-amber-200 px-1.5 py-0.5 font-semibold text-amber-950 dark:bg-amber-300">
                      {route.matchedPhrase}
                    </mark>
                  </p>
                )}
                {service.officeUnit && (
                  <p
                    className="text-xs font-semibold mt-0.5"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {service.officeUnit}
                  </p>
                )}
                <p
                  className="mt-2 text-xs sm:text-sm leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {service.summary}
                </p>

                {/* Block Note */}
                {route.blockNote && (
                  <div
                    className={`mt-2.5 rounded-xl border px-3 py-2 text-xs font-medium ${
                      isDark
                        ? 'bg-violet-500/15 border-violet-500/25 text-violet-200'
                        : 'bg-violet-500/10 border-violet-500/20 text-violet-800'
                    }`}
                  >
                    {route.blockNote}
                  </div>
                )}

                {/* Policy Rule Tip */}
                {service.ruleTip && (
                  <div
                    className={`mt-2.5 rounded-xl border px-3 py-2 text-xs font-medium ${
                      isDark
                        ? 'bg-amber-500/15 border-amber-500/30 text-amber-200'
                        : 'bg-amber-500/12 border-amber-500/25 text-amber-900'
                    }`}
                  >
                    <strong>Policy Rule:</strong> {service.ruleTip}
                  </div>
                )}

                {/* Direct Phone Call Buttons Prominently at Top of Card Actions */}
                {phones.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <div
                      className="text-[11px] font-bold uppercase tracking-wider"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Direct Helplines
                    </div>
                    <div className="space-y-2">
                      {phones.map((p) => {
                        const isCopied = copiedNumber === p.number;
                        return (
                          <div
                            key={`${service.id}-${p.number}`}
                            className={`rounded-2xl border px-3 py-2 flex flex-wrap items-center justify-between gap-2 ${cardSurface}`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold leading-snug">
                                {p.label}
                              </div>
                              {p.note && (
                                <div
                                  className="text-[11px]"
                                  style={{ color: 'var(--text-muted)' }}
                                >
                                  {p.note}
                                </div>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <a
                                href={p.tel}
                                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold whitespace-nowrap tabular-nums transition-colors ${
                                  service.urgent
                                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                }`}
                              >
                                <PhoneCall className="w-3.5 h-3.5 shrink-0" />
                                <span>☎ Call {p.number}</span>
                              </a>

                              <button
                                type="button"
                                onClick={() => handleCopyPhone(p.number)}
                                className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap hover:opacity-85 transition-opacity cursor-pointer"
                                style={{ borderColor: 'var(--border-subtle)' }}
                              >
                                {isCopied ? (
                                  <>
                                    <Check className="w-3 h-3 text-emerald-500" />
                                    <span>Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    <span>Copy</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Card Footer Actions: Email Draft, Save to My Day, Official Page */}
              <div
                className="pt-3 border-t flex flex-wrap items-center gap-2"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                {!service.contactOnly && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        openDraftModal({
                          service,
                          draftEmail,
                          blockName: route.blockName || '',
                        })
                      }
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer ${
                        isDark
                          ? 'bg-white text-slate-950'
                          : 'bg-slate-900 text-white'
                      }`}
                    >
                      <Mail className="w-3.5 h-3.5 shrink-0" />
                      <span>✉ Review &amp; Draft Email</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSaveToMyDay(route)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                        isSaved
                          ? isDark
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/35'
                            : 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30'
                          : `${cardSurface} hover:border-sky-400/60`
                      }`}
                    >
                      {isSaved ? (
                        <>
                          <Check className="w-3.5 h-3.5 shrink-0" />
                          <span>Saved to My Day</span>
                        </>
                      ) : (
                        <>
                          <BookmarkPlus className="w-3.5 h-3.5 shrink-0" />
                          <span>+ Save to My Day</span>
                        </>
                      )}
                    </button>
                  </>
                )}

                {(service.id === 'bus' || service.id === 'hospital' || service.id === 'ambulance') && (
                  <button
                    type="button"
                    onClick={() => {
                      const targetId = service.id === 'bus' ? 'bus-live-tracker' : 'doctor-timings';
                      scrollCampusTo(targetId);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                      isDark
                        ? 'bg-sky-500/15 text-sky-300 border-sky-500/30 hover:bg-sky-500/25'
                        : 'bg-sky-500/12 text-sky-700 border-sky-500/25 hover:bg-sky-500/20'
                    }`}
                  >
                    <span>
                      {service.id === 'bus'
                        ? 'View Live Bus Tracker & Timetable ↓'
                        : service.specialties?.length === 1
                          ? `View ${service.specialties[0].label} Timings ↓`
                          : 'View Doctor Timings & Duty Roster ↓'}
                    </span>
                  </button>
                )}

                {service.portalUrl && (
                  <a
                    href={service.portalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-semibold hover:underline ml-auto whitespace-nowrap ${
                      isDark ? 'text-sky-400' : 'text-sky-600'
                    }`}
                  >
                    <span>Official Page ↗</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
