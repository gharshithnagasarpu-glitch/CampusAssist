import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  CalendarCheck,
  Check,
  Copy,
  ExternalLink,
  Mail,
  PhoneCall,
  Search,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import {
  CAMPUS_SERVICES,
  HOSTEL_BLOCKS,
  OFFICE_PILLS,
  QUICK_EMERGENCY_CONTACTS,
  SERVICE_CATEGORIES,
  localIsoDate,
} from '../data/iithData';

function getDefaultDate(offsetDays) {
  return localIsoDate(offsetDays);
}

function parseLocalDate(isoStr) {
  if (!isoStr || typeof isoStr !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const d = new Date(year, month, day);
  if (
    d.getFullYear() !== year ||
    d.getMonth() !== month ||
    d.getDate() !== day
  ) {
    return null;
  }
  return d;
}

export default function DirectoryView() {
  const { selectedBlockId, openDraftModal, addRequest, showToast } = useAppState();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeOfficePillId, setActiveOfficePillId] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [copiedPhone, setCopiedPhone] = useState('');

  // Guest-House Interactive Availability Checker state
  const [checkIn, setCheckIn] = useState(() => getDefaultDate(4));
  const [checkOut, setCheckOut] = useState(() => getDefaultDate(6));
  const [guestsCount, setGuestsCount] = useState(2);
  const [ghResult, setGhResult] = useState(null);
  const [ghLiveStatus, setGhLiveStatus] = useState(null);

  const selectedBlock = useMemo(
    () => HOSTEL_BLOCKS.find((b) => b.id === selectedBlockId) || HOSTEL_BLOCKS[0],
    [selectedBlockId]
  );

  const activePill = useMemo(
    () => OFFICE_PILLS.find((p) => p.id === activeOfficePillId) || null,
    [activeOfficePillId]
  );

  const categoryCounts = useMemo(() => {
    const counts = { All: CAMPUS_SERVICES.length };
    for (const cat of SERVICE_CATEGORIES) {
      counts[cat] = CAMPUS_SERVICES.filter((s) => s.category === cat).length;
    }
    return counts;
  }, []);

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return CAMPUS_SERVICES.filter((service) => {
      if (activePill && !activePill.serviceIds.includes(service.id)) {
        return false;
      }
      if (!activePill && activeCategory !== 'All' && service.category !== activeCategory) {
        return false;
      }
      if (!q) return true;

      const haystack = [
        service.title,
        service.shortTitle,
        service.category,
        service.officeUnit,
        service.summary,
        service.email,
        ...(service.keywords || []),
        ...(service.phones || []).map((p) => `${p.label} ${p.number}`),
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [searchQuery, activePill, activeCategory]);

  const handleCopyNumber = async (num) => {
    try {
      await navigator.clipboard.writeText(num);
      setCopiedPhone(num);
      showToast(`Copied ${num}`);
      window.setTimeout(() => {
        setCopiedPhone((prev) => (prev === num ? '' : prev));
      }, 1800);
    } catch {
      showToast(`Phone: ${num}`);
    }
  };

  const handleSelectOfficePill = (pillId) => {
    if (activeOfficePillId === pillId) {
      setActiveOfficePillId('');
    } else {
      setActiveOfficePillId(pillId);
      setActiveCategory('All');
    }
  };

  const handleSelectCategory = (cat) => {
    setActiveCategory(cat);
    setActiveOfficePillId('');
  };

  const handleOpenDraft = (service, customBodyOverride = '') => {
    const blockName = selectedBlock?.name || 'IITH Hostel';
    const subject = (service.emailSubjectTemplate || `Campus Assistant Inquiry — ${service.title}`)
      .replaceAll('{block}', blockName);
    const body =
      customBodyOverride ||
      (service.emailBodyTemplate || '')
        .replaceAll('{block}', blockName)
        .replaceAll('{query}', `${service.title} assistance requested via Campus Assistant Directory`);

    openDraftModal({
      service,
      blockName,
      draftEmail: {
        to: service.email || 'office.hostel@iith.ac.in',
        subject,
        body,
      },
    });
  };

  const handleSaveToMyDay = (service) => {
    addRequest({
      serviceId: service.id,
      title: service.title,
      officeEmail: service.email || 'office.hostel@iith.ac.in',
      primaryPhone: service.phones?.[0]?.number || '',
      blockName: selectedBlock?.name || 'IITH Campus',
      note: service.summary,
    });
  };

  const handleGuestHouseCheck = (e) => {
    e.preventDefault();
    const inDate = parseLocalDate(checkIn);
    const outDate = parseLocalDate(checkOut);
    if (!inDate || !outDate) {
      setGhLiveStatus(null);
      setGhResult({
        valid: false,
        message: 'Select both valid Check-in and Check-out dates.',
      });
      return;
    }

    const today = parseLocalDate(getDefaultDate(0));
    const leadDays = Math.round((inDate.getTime() - today.getTime()) / 86400000);
    if (leadDays < 0) {
      setGhLiveStatus(null);
      setGhResult({
        valid: false,
        message: 'Check-in date cannot be in the past. Choose today or a future date.',
      });
      return;
    }

    const diffNights = Math.round((outDate.getTime() - inDate.getTime()) / 86400000);
    if (diffNights <= 0) {
      setGhLiveStatus(null);
      setGhResult({
        valid: false,
        message: 'Check-out date must be at least 1 night after Check-in.',
      });
      return;
    }

    setGhResult({
      valid: true,
      nights: diffNights,
      leadDays,
      checkIn,
      checkOut,
      guestsCount,
      advanceOk: leadDays >= 3,
      message:
        leadDays >= 3
          ? `${diffNights}-night stay (${guestsCount} guest${guestsCount > 1 ? 's' : ''}) meets the 3-day advance booking window. Proceed to confirm room allotment with Guest House Desk.`
          : `${diffNights}-night stay (${guestsCount} guest${guestsCount > 1 ? 's' : ''}) is under 3 days away — call HCU / Guest House Desk (040-2301 6833) directly before emailing.`,
    });
    setGhLiveStatus({ loading: true, date: checkIn, status: 'checking' });
    fetch(`/api/guest-availability?date=${encodeURIComponent(checkIn)}`)
      .then((res) => res.json())
      .then((data) => {
        setGhLiveStatus({
          loading: false,
          date: data?.date || checkIn,
          status: data?.status || 'unknown',
          available: Boolean(data?.available),
          sheetUrl: data?.sheetUrl || '',
          formUrl: data?.formUrl || '',
        });
      })
      .catch(() => {
        setGhLiveStatus({ loading: false, date: checkIn, status: 'unknown', available: false });
      });
    showToast('Checked Guest-House stay window');
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* 24/7 Emergency Quick-Call Bento */}
      <section className="glass-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-600 dark:text-rose-400 shrink-0">
              <ShieldAlert className="w-4 h-4" />
            </span>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-[var(--text-primary)]">
                24/7 Emergency Quick-Call Bento
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Tap any verified IITH helpline to dial immediately or copy
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-500/12 border border-rose-500/25 text-rose-700 dark:text-rose-300">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
            <span>24/7 Ready</span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {QUICK_EMERGENCY_CONTACTS.map((contact) => {
            const isCopied = copiedPhone === contact.number;
            return (
              <div
                key={contact.id}
                className="rounded-2xl p-3 bg-white/75 dark:bg-slate-900/65 border border-[var(--border-subtle)] flex flex-col justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <p className="font-display font-bold text-xs sm:text-sm text-[var(--text-primary)] truncate">
                    {contact.label}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] truncate">
                    {contact.availability}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <a
                    href={contact.tel}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-rose-500/15 border border-rose-500/30 text-rose-700 dark:text-rose-300 hover:bg-rose-500/25 whitespace-nowrap tabular-nums"
                  >
                    <PhoneCall className="w-3.5 h-3.5 shrink-0" />
                    <span className="whitespace-nowrap tabular-nums">{contact.number}</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => handleCopyNumber(contact.number)}
                    aria-label={`Copy ${contact.label} number ${contact.number}`}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-white/80 dark:bg-white/10 border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-white dark:hover:bg-white/15 cursor-pointer shrink-0 inline-flex items-center gap-1"
                  >
                    {isCopied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span className="sr-only sm:not-sr-only">Copy</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Search Bar + 8 Office Pills + 6 Service Category Tabs */}
      <section className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[var(--text-primary)]">
              IITH Campus Offices &amp; Services
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Showing {filteredServices.length} of {CAMPUS_SERVICES.length} verified services
              {activePill ? ` · Filtered by ${activePill.code} (${activePill.label})` : ''}
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search office, number, DISHA, SEC..."
              aria-label="Search campus offices and helplines"
              className="w-full rounded-2xl pl-9 pr-9 py-2.5 text-sm bg-white/80 dark:bg-slate-900/75 border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear directory search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* 8 Office Pills */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Quick Office Codes
            </span>
            {activePill && (
              <button
                type="button"
                onClick={() => setActiveOfficePillId('')}
                className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
              >
                Show all 20 services
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {OFFICE_PILLS.map((pill) => {
              const isSelected = activeOfficePillId === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => handleSelectOfficePill(pill.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-slate-900 text-white dark:bg-sky-400 dark:text-slate-950 border-transparent shadow-sm'
                      : 'bg-white/75 dark:bg-white/10 border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-white dark:hover:bg-white/15'
                  }`}
                >
                  <span className="font-mono">{pill.code}</span>
                  <span className="text-[11px] font-medium opacity-80 hidden sm:inline">
                    · {pill.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 6 Service Categories Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[var(--border-subtle)]">
          {['All', ...SERVICE_CATEGORIES].map((cat) => {
            const active = !activePill && activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => handleSelectCategory(cat)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                  active
                    ? 'bg-violet-600 text-white border-transparent shadow-sm'
                    : 'bg-white/60 dark:bg-white/[0.06] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{cat}</span>
                <span className="text-[11px] opacity-75 tabular-nums">
                  {categoryCounts[cat] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Service Cards Grid */}
      {filteredServices.length === 0 ? (
        <div className="glass-card rounded-3xl p-8 text-center">
          <p className="font-display font-bold text-base text-[var(--text-primary)]">
            No matching IITH offices found
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Clear your search query or reset office filters to view all 20 services.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setActiveOfficePillId('');
              setActiveCategory('All');
            }}
            className="mt-4 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white dark:bg-white dark:text-slate-900 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredServices.map((service) => (
            <article
              key={service.id}
              className="glass-card rounded-3xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/25">
                      {service.category}
                    </span>
                    {service.urgent && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/25">
                        <AlertTriangle className="w-3 h-3" />
                        <span>24/7 Urgent</span>
                      </span>
                    )}
                  </div>

                  <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                    {service.officeUnit}
                  </span>
                </div>

                <div>
                  <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                    {service.title}
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
                    {service.summary}
                  </p>
                </div>

                {service.ruleTip && (
                  <div className="rounded-2xl px-3.5 py-2.5 bg-amber-500/12 border border-amber-500/25 text-xs font-medium text-amber-800 dark:text-amber-200 flex items-start gap-2">
                    <Sparkles className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                    <span>{service.ruleTip}</span>
                  </div>
                )}

                {/* Direct Phone Buttons + Copy */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Verified Helplines
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {service.phones?.map((p) => {
                      const isCopied = copiedPhone === p.number;
                      return (
                        <div
                          key={`${service.id}-${p.number}-${p.label}`}
                          className="inline-flex items-center rounded-xl bg-white/75 dark:bg-slate-900/70 border border-[var(--border-subtle)] overflow-hidden"
                        >
                          <a
                            href={p.tel}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10 whitespace-nowrap tabular-nums"
                          >
                            <PhoneCall className="w-3.5 h-3.5 shrink-0" />
                            <span className="whitespace-nowrap tabular-nums">{p.number}</span>
                            <span className="text-[11px] font-medium text-[var(--text-muted)] hidden sm:inline">
                              · {p.label}
                            </span>
                          </a>
                          <button
                            type="button"
                            onClick={() => handleCopyNumber(p.number)}
                            aria-label={`Copy ${p.number}`}
                            className="px-2.5 py-1.5 border-l border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:bg-slate-900/5 dark:hover:bg-white/10 cursor-pointer inline-flex items-center gap-1 shrink-0"
                          >
                            {isCopied ? (
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>Copy</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Guest-House Interactive Availability Checker */}
                {service.hasGuestHouseFlow && (
                  <div className="rounded-2xl p-4 bg-white/70 dark:bg-slate-900/65 border border-sky-500/30 space-y-3">
                    <div className="flex items-center gap-2">
                      <CalendarCheck className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                      <h4 className="font-display font-bold text-sm text-[var(--text-primary)]">
                        Guest-House Stay Checker
                      </h4>
                    </div>

                    <form onSubmit={handleGuestHouseCheck} noValidate className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label
                            htmlFor="gh-checkin"
                            className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1"
                          >
                            Check-in
                          </label>
                          <input
                            id="gh-checkin"
                            type="date"
                            min={getDefaultDate(0)}
                            value={checkIn}
                            onChange={(e) => setCheckIn(e.target.value)}
                            className="w-full rounded-xl px-2.5 py-2 text-xs bg-white/90 dark:bg-slate-950/70 border border-[var(--border-subtle)] text-[var(--text-primary)] tabular-nums"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="gh-checkout"
                            className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1"
                          >
                            Check-out
                          </label>
                          <input
                            id="gh-checkout"
                            type="date"
                            min={checkIn || getDefaultDate(0)}
                            value={checkOut}
                            onChange={(e) => setCheckOut(e.target.value)}
                            className="w-full rounded-xl px-2.5 py-2 text-xs bg-white/90 dark:bg-slate-950/70 border border-[var(--border-subtle)] text-[var(--text-primary)] tabular-nums"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="gh-guests"
                            className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1"
                          >
                            Guests
                          </label>
                          <select
                            id="gh-guests"
                            value={guestsCount}
                            onChange={(e) => setGuestsCount(Number(e.target.value))}
                            className="w-full rounded-xl px-2.5 py-2 text-xs bg-white/90 dark:bg-slate-950/70 border border-[var(--border-subtle)] text-[var(--text-primary)]"
                          >
                            {[1, 2, 3, 4, 5, 6].map((n) => (
                              <option key={n} value={n}>
                                {n} {n === 1 ? 'Guest' : 'Guests'}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="submit"
                          className="cta-shimmer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white dark:bg-sky-400 dark:text-slate-950 shadow-sm cursor-pointer"
                        >
                          <CalendarCheck className="w-3.5 h-3.5" />
                          <span>Check Availability</span>
                        </button>

                        <a
                          href={service.portalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold bg-white/80 dark:bg-white/10 border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-white dark:hover:bg-white/15"
                        >
                          <span>Official Availability</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </form>

                    {ghResult && (
                      <div
                        className={`rounded-xl p-3 text-xs border ${
                          !ghResult.valid
                            ? 'bg-rose-500/12 border-rose-500/25 text-rose-700 dark:text-rose-300'
                            : ghResult.advanceOk
                            ? 'bg-emerald-500/12 border-emerald-500/25 text-emerald-800 dark:text-emerald-200'
                            : 'bg-amber-500/12 border-amber-500/25 text-amber-800 dark:text-amber-200'
                        }`}
                      >
                        <p className="font-medium leading-relaxed">{ghResult.message}</p>
                        {ghResult.valid && (
                          <div className="mt-2 space-y-2">
                            {ghLiveStatus && (
                              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                                <span
                                  data-gh-live-badge
                                  className={`px-2.5 py-0.5 rounded-full border ${
                                    ghLiveStatus.loading
                                      ? 'bg-slate-500/15 border-slate-500/25 text-[var(--text-secondary)]'
                                      : ghLiveStatus.status === 'available'
                                      ? 'bg-emerald-500/20 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                                      : ghLiveStatus.status === 'unavailable'
                                      ? 'bg-rose-500/15 border-rose-500/30 text-rose-700 dark:text-rose-300'
                                      : 'bg-amber-500/15 border-amber-500/30 text-amber-800 dark:text-amber-200'
                                  }`}
                                >
                                  {ghLiveStatus.loading
                                    ? 'Checking official Guest House sheet…'
                                    : ghLiveStatus.status === 'available'
                                    ? 'Available on Sheet'
                                    : ghLiveStatus.status === 'unavailable'
                                    ? 'Unavailable on Sheet'
                                    : ghLiveStatus.status === 'not-listed'
                                    ? 'Not Listed on Sheet'
                                    : 'Sheet Status Unreachable'}
                                </span>
                                {(ghLiveStatus.sheetUrl || service.availabilitySheetUrl) && (
                                  <a
                                    href={ghLiveStatus.sheetUrl || service.availabilitySheetUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="underline hover:opacity-80"
                                  >
                                    Official Sheet ↗
                                  </a>
                                )}
                                {(ghLiveStatus.formUrl || service.bookingFormUrl) && (
                                  <a
                                    href={ghLiveStatus.formUrl || service.bookingFormUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="underline hover:opacity-80"
                                  >
                                    Booking Form ↗
                                  </a>
                                )}
                              </div>
                            )}

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  handleOpenDraft(
                                    service,
                                    `Respected Sir/Madam,\n\nI would like to request guest-house accommodation for my parents/family visiting IIT Hyderabad.\n\nCheck-in Date: ${ghResult.checkIn}\nCheck-out Date: ${ghResult.checkOut} (${ghResult.nights} night${ghResult.nights > 1 ? 's' : ''})\nNumber of Guests: ${ghResult.guestsCount}\nStudent Hostel: ${selectedBlock?.name || 'IITH Hostel'}\n\nPlease confirm room availability and the booking form procedure.\n\nSincerely,\n[Your Name]\n[Roll Number]\n[Phone Number]`
                                  )
                                }
                                className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-900 text-white dark:bg-white dark:text-slate-900 cursor-pointer"
                              >
                                Pre-fill Booking Email ✉
                              </button>
                              <span className="text-[11px] opacity-85">
                                Email: {service.email}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Card Bottom Actions */}
              <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-2">
                {!service.contactOnly && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleOpenDraft(service)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-sky-500/15 border border-sky-500/30 text-sky-700 dark:text-sky-300 hover:bg-sky-500/25 cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5 shrink-0" />
                      <span>✉ Draft Email</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSaveToMyDay(service)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                    >
                      <BookmarkPlus className="w-3.5 h-3.5 shrink-0" />
                      <span>+ Save to My Day</span>
                    </button>
                  </>
                )}

                <a
                  href={service.portalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white/80 dark:bg-white/10 border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-white dark:hover:bg-white/15 ml-auto"
                >
                  <span>Official Page ↗</span>
                </a>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
