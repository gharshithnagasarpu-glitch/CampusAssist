import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bus,
  Clock,
  ExternalLink,
  MapPin,
  PhoneCall,
  RefreshCw,
  Stethoscope,
  ShieldAlert,
} from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import {
  CLINIC_SESSIONS,
  DUTY_SESSIONS,
  HOSPITAL_META,
  SPECIALTY_FILTERS,
  filterClinicSessions,
  formatSessionDayLabel,
  formatTimeRange12h,
  getActiveDutyNow,
} from '../data/clinicSchedule';

const BUS_TIMETABLE_FALLBACK = 'https://iith.ac.in/bus_schedule/';

function formatIstStamp(isoStr) {
  if (!isoStr) return '';
  const dt = new Date(isoStr);
  if (Number.isNaN(dt.getTime())) return isoStr;
  return dt.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export default function LiveCampusHub() {
  const { theme, showToast, triageResult } = useAppState();
  const isDark = theme === 'dark';

  const [transport, setTransport] = useState({
    loading: true,
    available: false,
    vehicle: 'TG15U5800_CAM',
    starts: null,
    expires: null,
    url: null,
    isLive: false,
    timetableUrl: BUS_TIMETABLE_FALLBACK,
    checkedAt: null,
    routes: [],
  });
  const [refreshingBus, setRefreshingBus] = useState(false);

  const [activeDocTab, setActiveDocTab] = useState('specialists');
  const [selectedSpecialty, setSelectedSpecialty] = useState('all');
  const [clinicRangeMode, setClinicRangeMode] = useState('upcoming');

  useEffect(() => {
    const hospitalRoute = triageResult?.routes?.find((route) => route.id === 'hospital');
    if (!hospitalRoute) return;
    const specialties = hospitalRoute.specialties || [];
    setActiveDocTab('specialists');
    setSelectedSpecialty(specialties.length === 1 ? specialties[0].id : 'all');
  }, [triageResult]);

  const fetchTransportStatus = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) {
      setRefreshingBus(true);
    }
    try {
      const endpoint = forceRefresh ? '/api/transport?refresh=1' : '/api/transport';
      const res = await fetch(endpoint, { method: 'GET' });
      const data = await res.json();
      setTransport({
        loading: false,
        available: Boolean(data?.available),
        vehicle: data?.vehicle || 'TG15U5800_CAM',
        starts: data?.starts || null,
        expires: data?.expires || null,
        url: data?.url || null,
        isLive: Boolean(data?.isLive && data?.url),
        timetableUrl: data?.timetableUrl || BUS_TIMETABLE_FALLBACK,
        checkedAt: data?.checkedAt || new Date().toISOString(),
        routes: Array.isArray(data?.routes) ? data.routes : [],
        error: data?.error || null,
      });
      if (forceRefresh) {
        showToast('Refreshed bus tracker status');
      }
    } catch {
      setTransport((prev) => ({
        ...prev,
        loading: false,
        available: false,
        isLive: false,
        routes: [],
        checkedAt: new Date().toISOString(),
        error: 'Could not reach local transport feed — showing official timetable.',
      }));
    } finally {
      setRefreshingBus(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchTransportStatus(false);
    const id = window.setInterval(() => {
      fetchTransportStatus(false);
    }, 60 * 1000);
    return () => window.clearInterval(id);
  }, [fetchTransportStatus]);

  useEffect(() => {
    const expire = () => {
      setTransport((previous) => {
        const expired = (route) => route.isLive && Date.now() >= Date.parse(route.expires);
        if (!expired(previous) && !previous.routes.some(expired)) return previous;
        return { ...previous, ...(expired(previous) ? { isLive: false, url: null } : {}),
          routes: previous.routes.map((route) => expired(route) ? { ...route, isLive: false, url: null } : route) };
      });
    };
    const timer = window.setInterval(expire, 1000);
    document.addEventListener('visibilitychange', expire);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', expire);
    };
  }, []);

  const dutySnapshot = useMemo(() => getActiveDutyNow(), []);
  const clinicFilterResult = useMemo(
    () => filterClinicSessions(clinicRangeMode, selectedSpecialty),
    [clinicRangeMode, selectedSpecialty]
  );

  const dutyByDate = useMemo(() => {
    const groups = new Map();
    for (const shift of DUTY_SESSIONS) {
      if (!groups.has(shift.date)) groups.set(shift.date, []);
      groups.get(shift.date).push(shift);
    }
    return Array.from(groups.entries());
  }, []);

  const innerSurface = isDark
    ? 'bg-slate-900/60 border-white/10'
    : 'bg-white/70 border-slate-900/8';

  const timetableHref = transport.timetableUrl || BUS_TIMETABLE_FALLBACK;
  const busRoutes = [
    transport.routes.find((route) => route.id === 'patancheru') || {
      id: 'patancheru', label: 'Patancheru Bus', vehicle: transport.vehicle,
      expires: transport.expires, url: transport.url, isLive: transport.isLive,
    },
    transport.routes.find((route) => route.id === 'miyapur') || {
      id: 'miyapur', label: 'Miyapur Bus',
    },
  ].map((route) => ({
    ...route,
    isLive: Boolean(route.isLive && route.url && Date.now() < Date.parse(route.expires)),
  }));
  const activeRouteCount = busRoutes.filter((route) => route.isLive).length;

  return (
    <section
      id="live-campus-hub"
      aria-label="Campus Bus Live Tracker and Hospital Doctors Schedule"
      className="w-full pt-2 space-y-4"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <span
            className={`text-[11px] font-bold uppercase tracking-wider ${
              isDark ? 'text-emerald-400' : 'text-emerald-700'
            }`}
          >
            Live Transit &amp; Healthcare Operations
          </span>
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
            Campus Bus Tracker &amp; IITH Hospital Doctors
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Card: Campus Bus & Shuttle Live Tracker */}
        <article
          id="bus-live-tracker"
          className="lg:col-span-5 glass-card rounded-3xl p-5 flex flex-col justify-between gap-4 scroll-mt-24"
        >
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider ${
                  isDark ? 'text-sky-400' : 'text-sky-600'
                }`}
              >
                <Bus className="w-4 h-4 shrink-0" />
                <span>Bus &amp; Shuttle</span>
              </span>

              <span
                data-bus-status
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold border ${
                  activeRouteCount > 0
                    ? isDark
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                      : 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30'
                    : isDark
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                    : 'bg-amber-500/15 text-amber-800 border-amber-500/25'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    activeRouteCount > 0 ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                  }`}
                />
                <span>
                  {transport.loading
                    ? 'Checking feed…'
                    : activeRouteCount > 0
                    ? `${activeRouteCount} of 2 tracking links active`
                    : 'Tracking unavailable'}
                </span>
              </span>
            </div>

            <div>
              <h3 className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                Campus Bus Live Tracker &amp; Timetable
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                Official IITH route trackers and timetable. GPS locations may be delayed by up to two minutes.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {busRoutes.map((route) => (
                <div key={route.id} className={`rounded-2xl border p-3.5 flex flex-col gap-2.5 min-w-0 ${innerSurface}`}>
                  <h4 className="font-display font-bold text-sm text-[var(--text-primary)]">{route.label}</h4>
                  <div className="flex-1 space-y-1.5 text-xs">
                    {route.vehicle && <p className="font-mono font-medium break-all text-[var(--text-secondary)]">{route.vehicle}</p>}
                    {route.expires && <p className="text-[var(--text-muted)]">Valid until {formatIstStamp(route.expires)} IST</p>}
                    <p className={route.isLive ? 'text-emerald-700 dark:text-emerald-300 font-semibold' : 'text-[var(--text-muted)]'}>
                      {transport.loading ? 'Checking feed…' : route.isLive ? 'Tracking link active' : 'Tracking link unavailable'}
                    </p>
                  </div>
                  {route.isLive ? (
                    <a
                      href={route.url}
                      onClick={(event) => {
                        if (Date.now() < Date.parse(route.expires)) return;
                        event.preventDefault();
                        fetchTransportStatus(false);
                      }}
                      target="_blank" rel="noopener noreferrer"
                      className="cta-shimmer w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
                    >
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span>Live location</span>
                    </a>
                  ) : (
                    <a href={timetableHref} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold underline underline-offset-2 text-[var(--text-secondary)]">View timetable</a>
                  )}
                </div>
              ))}
            </div>
            {transport.checkedAt && <p className="text-[11px] text-[var(--text-muted)]">Feed checked {formatIstStamp(transport.checkedAt)} IST</p>}

            <div className={`rounded-2xl border px-3.5 py-2.5 text-xs ${innerSurface}`}>
              <div className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-sky-500 shrink-0 mt-0.5" />
                <span className="text-[var(--text-secondary)]">
                  <strong>Campus Loop:</strong> Internal EV shuttles circulate between Hostel Circle, Academic Blocks &amp; Main Gate, alongside scheduled city buses to Lingampally &amp; Sangareddy.
                </span>
              </div>
            </div>
          </div>

          <div
            className="pt-3 border-t flex flex-wrap items-center gap-2"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <a
              href={timetableHref}
              target="_blank"
              rel="noopener noreferrer"
              className="cta-shimmer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white dark:bg-sky-400 dark:text-slate-950 shadow-sm"
            >
              <span>Open IITH Bus Timetable</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </a>

            <a
              href="https://dashboard.iith.dev/"
              target="_blank"
              rel="noopener noreferrer"
              className="cta-shimmer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border"
            >
              IITH Dashboard
            </a>

            <button
              type="button"
              onClick={() => fetchTransportStatus(true)}
              disabled={refreshingBus}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white/80 dark:bg-white/10 border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-white dark:hover:bg-white/15 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${refreshingBus ? 'animate-spin' : ''}`} />
              <span>{refreshingBus ? 'Refreshing…' : 'Refresh Live Link'}</span>
            </button>

            <a
              href="tel:+918331036114"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25 ml-auto whitespace-nowrap tabular-nums"
            >
              <PhoneCall className="w-3.5 h-3.5 shrink-0" />
              <span>8331036114</span>
            </a>
          </div>
        </article>

        {/* Right Card: IITH Hospital Doctors & OPD Timings */}
        <article
          id="doctor-timings"
          className="lg:col-span-7 glass-card rounded-3xl p-5 flex flex-col justify-between gap-4 scroll-mt-24"
        >
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider ${
                  isDark ? 'text-rose-400' : 'text-rose-600'
                }`}
              >
                <Stethoscope className="w-4 h-4 shrink-0" />
                <span>IITH Health Care Centre</span>
              </span>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold border ${
                  isDark
                    ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                    : 'bg-rose-500/12 text-rose-700 border-rose-500/25'
                }`}
              >
                <ShieldAlert className="w-3 h-3 shrink-0" />
                <span>{HOSPITAL_META.emergencyHours}</span>
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                  Hospital Doctors, Specialist Clinics &amp; OPD Timings
                </h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  <strong>OPD Hours:</strong> {HOSPITAL_META.opdHours}
                </p>
              </div>
              <span className="text-[11px] font-semibold text-[var(--text-muted)] shrink-0">
                {HOSPITAL_META.noticeLabel}
              </span>
            </div>

            {/* Active On-Duty Right Now Strip */}
            <div className={`rounded-2xl border p-3 ${innerSurface}`}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    On Duty Right Now (IST {dutySnapshot.ist.date} · {dutySnapshot.ist.time})
                  </span>
                </span>
              </div>
              {dutySnapshot.active.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {dutySnapshot.active.map((shift, i) => (
                    <span
                      key={`${shift.role}-${shift.start}-${i}`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold bg-emerald-500/12 border border-emerald-500/25 text-[var(--text-primary)]"
                    >
                      <span className="font-bold text-emerald-700 dark:text-emerald-300">
                        {shift.role}:
                      </span>
                      <span>{shift.doctors}</span>
                      <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                        ({formatTimeRange12h(shift.start, shift.end, shift.overnight)})
                      </span>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--text-secondary)]">
                  24/7 Casualty &amp; duty doctors remain available at IITH Hospital — call{' '}
                  <a href={HOSPITAL_META.phones.helpline.tel} className="font-bold underline">
                    {HOSPITAL_META.phones.helpline.number}
                  </a>{' '}
                  for live duty desk confirmation.
                </p>
              )}
            </div>

            {/* Interactive Controls: Specialist Clinics vs OPD Duty Roster */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-xl p-1 bg-slate-900/5 dark:bg-white/10 border border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setActiveDocTab('specialists')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    activeDocTab === 'specialists'
                      ? 'bg-slate-900 text-white dark:bg-sky-400 dark:text-slate-950 shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Specialist Clinics ({CLINIC_SESSIONS.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveDocTab('duty')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    activeDocTab === 'duty'
                      ? 'bg-slate-900 text-white dark:bg-sky-400 dark:text-slate-950 shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  OPD &amp; Duty Roster ({HOSPITAL_META.dutyDateLabel})
                </button>
              </div>

              {activeDocTab === 'specialists' && (
                <div className="inline-flex rounded-xl p-1 bg-slate-900/5 dark:bg-white/10 border border-[var(--border-subtle)]">
                  {[
                    { id: 'upcoming', label: 'Upcoming' },
                    { id: 'all', label: 'Full Week' },
                  ].map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setClinicRangeMode(mode.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                        clinicRangeMode === mode.id
                          ? 'bg-white dark:bg-slate-800 text-[var(--text-primary)] shadow-sm'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {activeDocTab === 'specialists' ? (
              <div className="space-y-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {SPECIALTY_FILTERS.map((f) => {
                    const active = selectedSpecialty === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setSelectedSpecialty(f.id)}
                        aria-pressed={active}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-violet-600 text-white border-transparent'
                            : 'bg-white/70 dark:bg-white/[0.06] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {f.label}
                      </button>
                    );
                  })}
                </div>

                <p className="text-[11px] text-[var(--text-muted)]">
                  {HOSPITAL_META.bookingRule}
                  {clinicFilterResult.fellBackToFullWeek
                    ? ` No matching upcoming sessions in this notice; showing the published ${HOSPITAL_META.clinicDateLabel} roster. Confirm current availability.`
                    : ''}
                </p>

                <div className="max-h-60 overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {clinicFilterResult.sessions.map((s, idx) => (
                    <div
                      key={`${s.date}-${s.start}-${s.specialtyId}-${idx}`}
                      className={`rounded-2xl border p-3 space-y-1 ${innerSurface}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/25">
                          {s.specialty}
                        </span>
                        <span className="text-[11px] font-semibold text-[var(--text-muted)] tabular-nums">
                          {formatSessionDayLabel(s.date)}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-[var(--text-primary)]">
                        {s.doctor}
                      </p>
                      <p className="text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
                        {formatTimeRange12h(s.start, s.end)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="max-h-64 overflow-y-auto pr-1 space-y-2">
                {dutyByDate.map(([dateIso, shifts]) => (
                  <div
                    key={dateIso}
                    className={`rounded-2xl border p-3 space-y-1.5 ${innerSurface}`}
                  >
                    <p className="text-xs font-bold text-[var(--text-primary)]">
                      {formatSessionDayLabel(dateIso)} ({dateIso})
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {shifts.map((shift, idx) => (
                        <div
                          key={`${dateIso}-${shift.role}-${idx}`}
                          className="rounded-xl px-2.5 py-1.5 bg-slate-900/5 dark:bg-white/[0.04] text-[11px]"
                        >
                          <div className="flex items-center justify-between gap-2 font-bold text-[var(--text-primary)]">
                            <span>{shift.role}</span>
                            <span className="text-[10px] text-[var(--text-muted)] tabular-nums">
                              {formatTimeRange12h(shift.start, shift.end, shift.overnight)}
                            </span>
                          </div>
                          <p className="text-[var(--text-secondary)]">{shift.doctors}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Direct Hospital & Speciality Booking Calls */}
          <div
            className="pt-3 border-t flex flex-wrap items-center gap-2"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <a
              href={HOSPITAL_META.phones.booking.tel}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white whitespace-nowrap tabular-nums"
            >
              <PhoneCall className="w-3.5 h-3.5 shrink-0" />
              <span>Speciality Booking: {HOSPITAL_META.phones.booking.number}</span>
            </a>

            <a
              href={HOSPITAL_META.phones.helpline.tel}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white whitespace-nowrap tabular-nums"
            >
              <PhoneCall className="w-3.5 h-3.5 shrink-0" />
              <span>Hospital 24/7: {HOSPITAL_META.phones.helpline.number}</span>
            </a>

            <a
              href={HOSPITAL_META.phones.blsAmbulance.tel}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-rose-500/15 border border-rose-500/30 text-rose-700 dark:text-rose-300 hover:bg-rose-500/25 whitespace-nowrap tabular-nums"
            >
              <span>BLS Amb: {HOSPITAL_META.phones.blsAmbulance.number}</span>
            </a>

            <a
              href={HOSPITAL_META.phones.icuAmbulance.tel}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-rose-500/15 border border-rose-500/30 text-rose-700 dark:text-rose-300 hover:bg-rose-500/25 whitespace-nowrap tabular-nums"
            >
              <span>ICU Amb: {HOSPITAL_META.phones.icuAmbulance.number}</span>
            </a>

            <a
              href={HOSPITAL_META.scheduleUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white/80 dark:bg-white/10 border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-white dark:hover:bg-white/15 ml-auto"
            >
              <span>Official Hospital Schedule</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </a>
          </div>
        </article>
      </div>
    </section>
  );
}
