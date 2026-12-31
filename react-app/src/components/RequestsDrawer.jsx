import { useEffect } from 'react';
import {
  ArrowRight,
  Inbox,
  Mail,
  PhoneCall,
  Trash2,
  X,
} from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { CAMPUS_SERVICES } from '../data/iithData';

const REQUEST_STATUSES = ['To report', 'Reported', 'Waiting', 'Resolved'];

function buildTelHref(phone) {
  if (!phone) return '';
  const digits = String(phone).replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.length === 10 && !digits.startsWith('0')) {
    return `tel:+91${digits}`;
  }
  return `tel:${digits}`;
}

function getStatusPillStyle(status) {
  switch (status) {
    case 'Resolved':
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
    case 'Waiting':
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30';
    case 'Reported':
      return 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30';
    default:
      return 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30';
  }
}

export default function RequestsDrawer() {
  const {
    requests,
    updateRequestStatus,
    deleteRequest,
    requestsDrawerOpen,
    setRequestsDrawerOpen,
    setActiveView,
    openDraftModal,
    showToast,
  } = useAppState();

  useEffect(() => {
    if (!requestsDrawerOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setRequestsDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [requestsDrawerOpen, setRequestsDrawerOpen]);

  if (!requestsDrawerOpen) return null;

  const activeCount = requests.filter((r) => r.status !== 'Resolved').length;

  const handleOpenInMyDay = () => {
    setRequestsDrawerOpen(false);
    setActiveView('myday');
  };

  const handleDraftFromDrawer = (req) => {
    const matched = CAMPUS_SERVICES.find((s) => s.id === req.serviceId);
    const saved = req.savedDraft;
    const toEmail =
      saved?.to?.trim() ||
      req.officeEmail?.trim() ||
      matched?.email ||
      'office.hostel@iith.ac.in';
    const blockLabel = req.blockName || 'IITH Hostel';
    const templateSubject = matched?.emailSubjectTemplate
      ? matched.emailSubjectTemplate.replaceAll('{block}', blockLabel)
      : `Follow-up: ${req.title} — ${blockLabel}`;
    const templateBody = matched?.emailBodyTemplate
      ? matched.emailBodyTemplate
          .replaceAll('{block}', blockLabel)
          .replaceAll('{query}', req.note || req.title)
      : `Respected Sir/Madam,\n\nFollowing up on: ${req.title} (${blockLabel}).\n\nDetails: ${req.note || 'Requesting status update.'}\n\nThank you,\n[Your Name]`;

    setRequestsDrawerOpen(false);
    openDraftModal({
      requestId: req.id,
      service: matched || {
        id: req.serviceId || 'hostel-general',
        title: req.title,
        email: toEmail,
        phones: req.primaryPhone
          ? [{ label: 'Primary Desk', number: req.primaryPhone, tel: buildTelHref(req.primaryPhone) }]
          : [],
      },
      blockName: blockLabel,
      draftEmail: saved
        ? {
            to: toEmail,
            subject: typeof saved.subject === 'string' ? saved.subject : templateSubject,
            body: typeof saved.body === 'string' ? saved.body : templateBody,
          }
        : {
            to: toEmail,
            subject: templateSubject,
            body: templateBody,
          },
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="requests-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) setRequestsDrawerOpen(false);
      }}
    >
      <aside className="glass-card-strong w-full max-w-[440px] h-full flex flex-col shadow-2xl border-l border-[var(--border-glass)]">
        {/* Drawer Header */}
        <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-2xl bg-sky-500/15 border border-sky-500/25 flex items-center justify-center text-sky-600 dark:text-sky-300 shrink-0">
              <Inbox className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2
                id="requests-drawer-title"
                className="font-display font-bold text-base sm:text-lg text-[var(--text-primary)] truncate"
              >
                My Requests ({requests.length})
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                {activeCount} active · synced with My Day
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setRequestsDrawerOpen(false)}
            aria-label="Close My Requests drawer"
            className="w-8 h-8 rounded-full flex items-center justify-center bg-slate-900/5 dark:bg-white/10 hover:bg-slate-900/10 dark:hover:bg-white/20 text-[var(--text-primary)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          {requests.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-6 text-center space-y-2">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                No saved requests yet
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Save any office from Find or Offices to track status updates and one-tap follow-ups here.
              </p>
            </div>
          ) : (
            requests.map((req) => {
              const telHref = buildTelHref(req.primaryPhone);
              return (
                <article
                  key={req.id}
                  className="rounded-2xl p-4 bg-white/75 dark:bg-slate-900/65 border border-[var(--border-subtle)] space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-display font-bold text-sm text-[var(--text-primary)]">
                        {req.title}
                      </h3>
                      <p className="text-[11px] text-[var(--text-muted)] mt-0.5 truncate">
                        {req.blockName || 'IITH Campus'} · {req.officeEmail}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        deleteRequest(req.id);
                        showToast('Request deleted');
                      }}
                      aria-label={`Delete ${req.title}`}
                      className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Status Cycle Pills */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {REQUEST_STATUSES.map((status) => {
                      const active = req.status === status;
                      return (
                        <button
                          key={status}
                          type="button"
                          onClick={() => {
                            updateRequestStatus(req.id, status);
                            showToast(`Updated status to ${status}`);
                          }}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all cursor-pointer ${
                            active
                              ? getStatusPillStyle(status)
                              : 'bg-white/60 dark:bg-white/5 border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {status}
                        </button>
                      );
                    })}
                  </div>

                  {/* Quick Call & Draft Actions */}
                  <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-2">
                    {telHref && (
                      <a
                        href={telHref}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25 whitespace-nowrap tabular-nums"
                      >
                        <PhoneCall className="w-3.5 h-3.5 shrink-0" />
                        <span>{req.primaryPhone}</span>
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDraftFromDrawer(req)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-sky-500/12 border border-sky-500/25 text-sky-700 dark:text-sky-300 hover:bg-sky-500/20 cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5 shrink-0" />
                      <span>Draft Email</span>
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Drawer Footer */}
        <div className="p-4 sm:p-5 border-t border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={handleOpenInMyDay}
            className="cta-shimmer w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-semibold bg-slate-900 text-white dark:bg-sky-400 dark:text-slate-950 shadow-sm cursor-pointer"
          >
            <span>Open in My Day</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </aside>
    </div>
  );
}
