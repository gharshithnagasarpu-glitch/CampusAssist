import { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Inbox,
  Mail,
  PhoneCall,
  Plus,
  Sparkles,
  Trash2,
  UtensilsCrossed,
  Users,
  AlertCircle,
  CheckSquare,
  Square,
} from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { groupCampusUpdates } from '../lib/campusUpdates';
import {
  CAMPUS_CLUBS,
  CAMPUS_EVENTS,
  CAMPUS_NOTICES,
  CAMPUS_SERVICES,
  DEMO_SCENARIO,
  HOSTEL_BLOCKS,
  MESS_MENUS,
} from '../data/iithData';

const REQUEST_STATUSES = ['To report', 'Reported', 'Waiting', 'Resolved'];
const CLUB_FILTERS = ['All', 'Tech', 'Arts', 'Sports'];
const PLAN_TYPES = ['Task', 'Deadline', 'Follow-up', 'Event', 'Reminder'];
const campusDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' });
const eventDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

function getTodayIso(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function buildTelHref(phone) {
  if (!phone) return '';
  const digits = String(phone).replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.length === 10 && !digits.startsWith('0')) {
    return `tel:+91${digits}`;
  }
  return `tel:${digits}`;
}

function getStatusBadgeClass(status) {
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

export default function MyDayView() {
  const {
    setActiveView,
    selectedBlockId,
    requests,
    addRequest,
    updateRequestStatus,
    deleteRequest,
    plans,
    addPlan,
    togglePlanComplete,
    deletePlan,
    openDraftModal,
    showToast,
  } = useAppState();

  const todayIso = useMemo(() => getTodayIso(0), []);
  const formattedToday = useMemo(
    () =>
      new Date().toLocaleDateString('en-IN', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    []
  );

  const [planTitle, setPlanTitle] = useState('');
  const [planType, setPlanType] = useState('Task');
  const [planDueDate, setPlanDueDate] = useState(todayIso);
  const [completedOpen, setCompletedOpen] = useState(false);
  const [clubFilter, setClubFilter] = useState('All');
  const [updateFilter, setUpdateFilter] = useState('all');

  const selectedBlock = useMemo(
    () => HOSTEL_BLOCKS.find((b) => b.id === selectedBlockId) || HOSTEL_BLOCKS[0],
    [selectedBlockId]
  );

  const { dueTodayPlans, overduePlans, upcomingPlans, completedPlans } = useMemo(() => {
    const dueToday = [];
    const overdue = [];
    const upcoming = [];
    const completed = [];

    for (const plan of plans) {
      if (plan.completed) {
        completed.push(plan);
      } else if (plan.dueDate && plan.dueDate < todayIso) {
        overdue.push(plan);
      } else if (!plan.dueDate || plan.dueDate === todayIso) {
        dueToday.push(plan);
      } else {
        upcoming.push(plan);
      }
    }

    return {
      dueTodayPlans: dueToday,
      overduePlans: overdue,
      upcomingPlans: upcoming.sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || '')),
      completedPlans: completed,
    };
  }, [plans, todayIso]);

  const activeRequestsCount = useMemo(
    () => requests.filter((r) => r.status !== 'Resolved').length,
    [requests]
  );

  const filteredClubs = useMemo(() => {
    if (clubFilter === 'All') return CAMPUS_CLUBS;
    return CAMPUS_CLUBS.filter((c) => c.category === clubFilter);
  }, [clubFilter]);

  const handleTryDemoPlan = () => {
    const demoPlanTitle =
      DEMO_SCENARIO?.followUpPlan?.title ||
      'Follow up with Vyasa Electrical Wing on room fan repair';

    const hasDemoReq = requests.some((r) => r.id === 'req-demo-vyasa');
    if (!hasDemoReq) {
      addRequest({
        id: 'req-demo-vyasa',
        serviceId: 'electrical',
        title: 'Vyasa Room Fan / Electrical Repair',
        officeEmail: 'elec.complaints@iith.ac.in',
        primaryPhone: selectedBlock?.electricalPhone || '040-2301 6833',
        blockName: selectedBlock?.name || 'Vyasa Hostel',
        status: 'To report',
        dueDate: todayIso,
        note: 'Demo plan: fan repair & 48h mess rebate follow-up',
      });
    } else {
      const hasLinkedPlan = plans.some(
        (p) => p.linkedRequestId === 'req-demo-vyasa' || p.id === 'plan-demo-vyasa' || p.title === demoPlanTitle
      );
      if (!hasLinkedPlan) {
        addPlan({
          id: 'plan-demo-vyasa',
          title: demoPlanTitle,
          type: 'Follow-up',
          dueDate: todayIso,
          linkedRequestId: 'req-demo-vyasa',
        });
      }
      showToast('Demo plan ready in My Day');
    }
  };

  const handleAddPlanSubmit = (e) => {
    e.preventDefault();
    const trimmed = planTitle.trim();
    if (!trimmed) {
      showToast('Enter a plan title first');
      return;
    }
    addPlan({
      title: trimmed,
      type: planType,
      dueDate: planDueDate || todayIso,
    });
    setPlanTitle('');
    showToast(`Added "${trimmed}" to My Day`);
  };

  const handleOpenRequestDraft = (req) => {
    const matchedService = CAMPUS_SERVICES.find((s) => s.id === req.serviceId);
    const saved = req.savedDraft;
    const fallbackEmail =
      saved?.to?.trim() ||
      req.officeEmail?.trim() ||
      matchedService?.email ||
      'office.hostel@iith.ac.in';
    const blockLabel = req.blockName || selectedBlock?.name || 'IITH Hostel';
    const templateSubject = matchedService?.emailSubjectTemplate
      ? matchedService.emailSubjectTemplate.replaceAll('{block}', blockLabel)
      : `Follow-up: ${req.title} — ${blockLabel}`;
    const templateBody = matchedService?.emailBodyTemplate
      ? matchedService.emailBodyTemplate
          .replaceAll('{block}', blockLabel)
          .replaceAll('{query}', req.note || req.title)
      : `Respected Sir/Madam,\n\nI am following up on my campus request (${req.title}) for ${blockLabel}.\n\nDetails: ${req.note || 'Requesting status update.'}\n\nThank you,\n[Your Name]\n[Roll Number]`;

    openDraftModal({
      requestId: req.id,
      service: matchedService || {
        id: req.serviceId || 'hostel-general',
        title: req.title,
        email: fallbackEmail,
        phones: req.primaryPhone
          ? [{ label: 'Primary Desk', number: req.primaryPhone, tel: buildTelHref(req.primaryPhone) }]
          : [],
      },
      blockName: blockLabel,
      draftEmail: saved
        ? {
            to: fallbackEmail,
            subject: typeof saved.subject === 'string' ? saved.subject : templateSubject,
            body: typeof saved.body === 'string' ? saved.body : templateBody,
          }
        : {
            to: fallbackEmail,
            subject: templateSubject,
            body: templateBody,
          },
    });
  };

  const handleAddEventToMyDay = (evt) => {
    const dueDate = evt.startDate < campusToday ? campusToday : evt.startDate;
    const alreadyAdded = plans.some((p) => p.title === evt.title && p.dueDate === dueDate);
    if (alreadyAdded) {
      showToast(`"${evt.title}" is already in My Day`);
      return;
    }
    addPlan({
      title: evt.title,
      type: 'Event',
      dueDate,
    });
    showToast(`Added "${evt.title}" to My Day`);
  };

  const cycleRequestStatus = (req) => {
    const idx = REQUEST_STATUSES.indexOf(req.status);
    const next = REQUEST_STATUSES[(idx + 1) % REQUEST_STATUSES.length];
    updateRequestStatus(req.id, next);
    showToast(`Status updated to ${next}`);
  };

  const dueAndOverdue = [...overduePlans, ...dueTodayPlans];
  const campusToday = campusDate.format(new Date());
  const updateGroups = groupCampusUpdates(CAMPUS_NOTICES, CAMPUS_EVENTS, campusToday);
  const visibleUpdateGroups = updateGroups.filter(({ id, updates, sources }) =>
    updateFilter === 'all' ? updates.length || sources : id === updateFilter
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header Bento */}
      <section className="glass-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 rounded-full bg-sky-500/12 border border-sky-500/25 px-3 py-1 text-xs font-semibold text-sky-700 dark:text-sky-300">
              <Calendar className="w-3.5 h-3.5 shrink-0" />
              <span>{formattedToday}</span>
            </div>
            <h2 className="mt-2.5 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
              My Day &amp; Follow-ups
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Track synced office requests, hostel follow-ups, deadlines, and campus events in one local-first workspace.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleTryDemoPlan}
              className="cta-shimmer inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold bg-slate-900 text-white dark:bg-sky-400 dark:text-slate-950 shadow-sm cursor-pointer"
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>Try Demo Plan</span>
            </button>
          </div>
        </div>

        {/* Live Counters Bento Row */}
        <div className="mt-5 grid grid-cols-3 gap-2.5 sm:gap-4">
          <div className="rounded-2xl p-3.5 sm:p-4 bg-white/60 dark:bg-white/[0.05] border border-[var(--border-subtle)]">
            <p className="text-[11px] sm:text-xs font-semibold text-[var(--text-muted)]">
              Due today
            </p>
            <p className="mt-1 font-display text-xl sm:text-2xl font-extrabold tabular-nums text-sky-600 dark:text-sky-400">
              {dueTodayPlans.length}
            </p>
          </div>

          <div className="rounded-2xl p-3.5 sm:p-4 bg-white/60 dark:bg-white/[0.05] border border-[var(--border-subtle)]">
            <p className="text-[11px] sm:text-xs font-semibold text-[var(--text-muted)]">
              Overdue
            </p>
            <p className="mt-1 font-display text-xl sm:text-2xl font-extrabold tabular-nums text-rose-600 dark:text-rose-400">
              {overduePlans.length}
            </p>
          </div>

          <div className="rounded-2xl p-3.5 sm:p-4 bg-white/60 dark:bg-white/[0.05] border border-[var(--border-subtle)]">
            <p className="text-[11px] sm:text-xs font-semibold text-[var(--text-muted)]">
              Active Requests
            </p>
            <p className="mt-1 font-display text-xl sm:text-2xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
              {activeRequestsCount}
            </p>
          </div>
        </div>
      </section>

      {/* Synced Request Follow-ups Bento */}
      <section className="glass-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-2xl bg-violet-500/15 border border-violet-500/25 flex items-center justify-center text-violet-600 dark:text-violet-300 shrink-0">
              <Inbox className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                Synced Request Follow-ups
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Saved from Triage &amp; Offices · synced live with your My Requests drawer
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveView('find')}
              className="px-3 py-1.5 rounded-full text-xs font-semibold bg-white/75 dark:bg-white/10 border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-white dark:hover:bg-white/15 cursor-pointer"
            >
              + New Triage
            </button>
            <button
              type="button"
              onClick={() => setActiveView('directory')}
              className="px-3 py-1.5 rounded-full text-xs font-semibold bg-white/75 dark:bg-white/10 border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-white dark:hover:bg-white/15 cursor-pointer"
            >
              Browse Offices
            </button>
          </div>
        </div>

        {requests.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-white/40 dark:bg-white/[0.03] px-4 py-3">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              No saved office requests yet
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Click “Try Demo Plan” above or save any office from Find / Offices to track follow-ups here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {requests.map((req) => {
              const telHref = buildTelHref(req.primaryPhone);
              return (
                <article
                  key={req.id}
                  className="rounded-2xl p-4 bg-white/70 dark:bg-slate-900/60 border border-[var(--border-subtle)] flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-display font-bold text-sm sm:text-base text-[var(--text-primary)]">
                          {req.title}
                        </h3>
                        <p className="text-xs text-[var(--text-muted)] mt-0.5">
                          {req.blockName || 'IITH Campus'} · {req.officeEmail}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          deleteRequest(req.id);
                          showToast('Request removed');
                        }}
                        aria-label={`Delete ${req.title}`}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {req.note && (
                      <p className="mt-2 text-xs text-[var(--text-secondary)] line-clamp-2">
                        {req.note}
                      </p>
                    )}

                    {/* Status Cycle Pills */}
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      {REQUEST_STATUSES.map((status) => {
                        const active = req.status === status;
                        return (
                          <button
                            key={status}
                            type="button"
                            onClick={() => {
                              updateRequestStatus(req.id, status);
                              showToast(`Marked "${req.title}" as ${status}`);
                            }}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all cursor-pointer ${
                              active
                                ? getStatusBadgeClass(status)
                                : 'bg-white/60 dark:bg-white/5 border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {status}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => cycleRequestStatus(req)}
                        className="ml-auto text-[11px] font-semibold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                        title="Advance status"
                      >
                        Next step →
                      </button>
                    </div>
                  </div>

                  {/* Direct Phone & Email Draft Actions */}
                  <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-2">
                    {telHref && (
                      <a
                        href={telHref}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25 whitespace-nowrap tabular-nums"
                      >
                        <PhoneCall className="w-3.5 h-3.5 shrink-0" />
                        <span>Call {req.primaryPhone}</span>
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() => handleOpenRequestDraft(req)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-sky-500/12 border border-sky-500/25 text-sky-700 dark:text-sky-300 hover:bg-sky-500/20 cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5 shrink-0" />
                      <span>Open Draft</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Your Briefing & Add a Plan (Side-by-side Desktop / Stacked Mobile) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 items-start gap-5">
        {/* Left: Your Briefing */}
        <div className="lg:col-span-7 glass-card rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-2xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center text-amber-600 dark:text-amber-300 shrink-0">
                <Clock className="w-4 h-4" />
              </span>
              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                  Your Briefing
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Prioritized tasks, deadlines &amp; office follow-ups
                </p>
              </div>
            </div>
          </div>

          {/* Due today / Overdue */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Due today / Overdue ({dueAndOverdue.length})
              </h3>
            </div>

            {dueAndOverdue.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] rounded-2xl bg-white/45 dark:bg-white/[0.03] border border-[var(--border-subtle)] px-4 py-3">
                Nothing overdue or due today. Use Add a Plan to save a task.
              </p>
            ) : (
              <div className="space-y-2">
                {dueAndOverdue.map((plan) => {
                  const isOverdue = plan.dueDate && plan.dueDate < todayIso;
                  return (
                    <div
                      key={plan.id}
                      className="flex items-start justify-between gap-3 rounded-2xl p-3.5 bg-white/70 dark:bg-slate-900/60 border border-[var(--border-subtle)]"
                    >
                      <button
                        type="button"
                        onClick={() => togglePlanComplete(plan.id)}
                        className="flex items-start gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <Square className="w-4 h-4 mt-0.5 text-sky-600 dark:text-sky-400 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[var(--text-primary)]">
                            {plan.title}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-900/5 dark:bg-white/10 text-[var(--text-secondary)]">
                              {plan.type}
                            </span>
                            {isOverdue ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/15 text-rose-700 dark:text-rose-300 tabular-nums">
                                <AlertCircle className="w-3 h-3" />
                                Overdue ({plan.dueDate})
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 tabular-nums">
                                Today · {plan.dueDate || todayIso}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => deletePlan(plan.id)}
                        aria-label={`Delete ${plan.title}`}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Upcoming */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Upcoming ({upcomingPlans.length})
            </h3>
            {upcomingPlans.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] rounded-2xl bg-white/45 dark:bg-white/[0.03] border border-[var(--border-subtle)] px-4 py-3">
                No upcoming tasks scheduled yet.
              </p>
            ) : (
              <div className="space-y-2">
                {upcomingPlans.map((plan) => (
                  <div
                    key={plan.id}
                    className="flex items-start justify-between gap-3 rounded-2xl p-3.5 bg-white/60 dark:bg-slate-900/45 border border-[var(--border-subtle)]"
                  >
                    <button
                      type="button"
                      onClick={() => togglePlanComplete(plan.id)}
                      className="flex items-start gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <Square className="w-4 h-4 mt-0.5 text-[var(--text-muted)] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--text-primary)]">
                          {plan.title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-900/5 dark:bg-white/10 text-[var(--text-secondary)]">
                            {plan.type}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
                            {plan.dueDate}
                          </span>
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePlan(plan.id)}
                      aria-label={`Delete ${plan.title}`}
                      className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Completed Accordion */}
          <div className="pt-2 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setCompletedOpen((prev) => !prev)}
              aria-expanded={completedOpen}
              className="w-full flex items-center justify-between py-2 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                Completed ({completedPlans.length})
              </span>
              {completedOpen ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>

            {completedOpen && (
              <div className="mt-2 space-y-2">
                {completedPlans.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)] py-2">
                    No completed items yet.
                  </p>
                ) : (
                  completedPlans.map((plan) => (
                    <div
                      key={plan.id}
                      className="flex items-center justify-between gap-3 rounded-2xl p-3 bg-white/40 dark:bg-white/[0.03] border border-[var(--border-subtle)] opacity-80"
                    >
                      <button
                        type="button"
                        onClick={() => togglePlanComplete(plan.id)}
                        className="flex items-center gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <CheckSquare className="w-4 h-4 text-emerald-500 shrink-0" />
                        <span className="text-sm line-through text-[var(--text-muted)] truncate">
                          {plan.title}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deletePlan(plan.id)}
                        aria-label={`Delete ${plan.title}`}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-rose-500 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Add a Plan */}
        <div className="lg:col-span-5 glass-card rounded-3xl p-5 sm:p-6 h-fit">
          <div className="flex items-center gap-2.5 mb-4">
            <span className="w-9 h-9 rounded-2xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-600 dark:text-emerald-300 shrink-0">
              <Plus className="w-4 h-4" />
            </span>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                Add a Plan
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Saved locally to your browser
              </p>
            </div>
          </div>

          <form onSubmit={handleAddPlanSubmit} className="space-y-3.5">
            <div>
              <label
                htmlFor="plan-title"
                className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
              >
                Title
              </label>
              <input
                id="plan-title"
                type="text"
                value={planTitle}
                onChange={(e) => setPlanTitle(e.target.value)}
                placeholder="e.g. Submit bonafide form at Academic Section"
                className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-white/80 dark:bg-slate-900/75 border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="plan-type"
                  className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
                >
                  Type
                </label>
                <select
                  id="plan-type"
                  value={planType}
                  onChange={(e) => setPlanType(e.target.value)}
                  className="w-full rounded-xl px-3 py-2.5 text-sm bg-white/80 dark:bg-slate-900/75 border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-sky-400"
                >
                  {PLAN_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="plan-due-date"
                  className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
                >
                  Due date
                </label>
                <input
                  id="plan-due-date"
                  type="date"
                  value={planDueDate}
                  onChange={(e) => setPlanDueDate(e.target.value)}
                  className="w-full rounded-xl px-3 py-2.5 text-sm bg-white/80 dark:bg-slate-900/75 border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-sky-400 tabular-nums"
                />
              </div>
            </div>

            <button
              type="submit"
              className="cta-shimmer w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-slate-900 text-white dark:bg-sky-400 dark:text-slate-950 shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Plan to Briefing</span>
            </button>
          </form>
        </div>
      </section>

      {/* Around IITH Bento */}
      <section id="around-iith" className="scroll-mt-24 glass-card rounded-3xl p-5 sm:p-6 space-y-6">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]">
            Around IITH
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Campus updates from IITH pages and mail circulars, plus clubs and dining.
          </p>
        </div>

        <div role="group" aria-label="Filter campus updates" className="flex flex-wrap items-center gap-1.5">
          {[{ id: 'all', label: 'All updates' }, ...updateGroups].map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={updateFilter === id}
              onClick={() => setUpdateFilter(id)}
              className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                updateFilter === id
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-transparent'
                  : 'bg-white/65 dark:bg-white/10 border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {visibleUpdateGroups.map(({ id, label, sources, updates }) => (
          <section key={id} aria-labelledby={`updates-${id}`} className="space-y-3">
            <h3 id={`updates-${id}`} className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              {label}
            </h3>
            {sources && (
              <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--text-muted)]">
                {sources.map(([name, url]) => (
                  <li key={url}><a className="underline underline-offset-2" href={url}>{name}</a></li>
                ))}
              </ul>
            )}
            {updates.length === 0 ? (
              <p className="text-sm text-[var(--text-secondary)]">No current updates in this category.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                {updates.map((update) => {
                  const start = new Date(update.startDate);
                  const dateLabel = update.dateLabel || (update.endDate
                    ? eventDate.formatRange(start, new Date(update.endDate))
                    : eventDate.format(start));
                  const dueDate = update.startDate < campusToday ? campusToday : update.startDate;
                  const isAdded = plans.some((plan) => plan.title === update.title && plan.dueDate === dueDate);
                  const caution = Boolean(update.warning || update.severity);

                  return (
                    <article
                      key={update.id}
                      className="rounded-2xl p-4 bg-white/70 dark:bg-slate-900/60 border border-[var(--border-subtle)] flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            caution
                              ? 'bg-amber-500/15 text-amber-800 dark:text-amber-200 border-amber-500/25'
                              : 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/25'
                          }`}>
                            {update.warning && <AlertCircle aria-hidden="true" className="w-3 h-3 shrink-0" />}
                            {update.warning ? 'Verify before responding' : update.severity || update.tag}
                          </span>
                          <span className="text-[11px] font-semibold text-[var(--text-muted)]">{dateLabel}</span>
                        </div>
                        <h4 className="mt-2 font-display font-bold text-sm text-[var(--text-primary)]">{update.title}</h4>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">{update.summary}</p>
                        {(update.time || update.location) && (
                          <p className="mt-1.5 text-[11px] font-medium text-[var(--text-muted)]">
                            {[update.time, update.location].filter(Boolean).join(' · ')}
                          </p>
                        )}
                        {update.warning ? (
                          <p className="mt-2 text-xs leading-relaxed text-amber-800 dark:text-amber-200">{update.warning}</p>
                        ) : update.sourceUrl ? (
                          <a
                            href={update.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2 inline-block text-xs font-medium text-[var(--text-primary)] underline underline-offset-2"
                          >
                            {update.sourceLabel || 'View source'}
                          </a>
                        ) : update.sourceLabel && (
                          <p className="mt-2 text-[11px] font-medium text-[var(--text-muted)]">{update.sourceLabel}</p>
                        )}
                      </div>

                      {update.isEvent && !update.warning && (
                        <button
                          type="button"
                          onClick={() => handleAddEventToMyDay(update)}
                          className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                            isAdded
                              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                              : 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-transparent hover:opacity-90'
                          }`}
                        >
                          {isAdded ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Added to My Day</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5" />
                              <span>+ Add to My Day</span>
                            </>
                          )}
                        </button>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        ))}

        {/* Clubs by interest & Mess Menu */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2 border-t border-[var(--border-subtle)]">
          {/* Clubs by interest */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                <Users className="w-3.5 h-3.5" />
                <span>Clubs by interest</span>
              </h3>

              <div className="flex flex-wrap items-center gap-1.5">
                {CLUB_FILTERS.map((cat) => {
                  const active = clubFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setClubFilter(cat)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-transparent'
                          : 'bg-white/65 dark:bg-white/10 border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredClubs.map((club) => (
                <div
                  key={club.id}
                  className="rounded-2xl p-3.5 bg-white/65 dark:bg-slate-900/50 border border-[var(--border-subtle)] flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-sm text-[var(--text-primary)]">
                        {club.name}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/15 text-sky-700 dark:text-sky-300 shrink-0">
                        {club.category}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      {club.summary}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1.5 text-[11px] text-[var(--text-muted)]">
                    <span className="truncate">{club.schedule}</span>
                    <a
                      href={club.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-sky-600 dark:text-sky-400 hover:underline shrink-0"
                    >
                      <span>Gymkhana</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Mess Menu Quick Links */}
          <div className="lg:col-span-5 space-y-3">
            <h3 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              <UtensilsCrossed className="w-3.5 h-3.5" />
              <span>Mess Menu &amp; Dining</span>
            </h3>
            <div className="space-y-3">
              {MESS_MENUS.map((mess) => (
                <div
                  key={mess.id}
                  className="rounded-2xl p-4 bg-white/65 dark:bg-slate-900/50 border border-[var(--border-subtle)] space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-display font-bold text-sm text-[var(--text-primary)]">
                      {mess.title}
                    </h4>
                    <a
                      href={mess.portalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline shrink-0"
                    >
                      <span>Menu</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    {mess.hostelGroup}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {mess.mealTimes}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {mess.highlights}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
