import { useEffect, useState } from 'react';
import { BookOpenCheck, AlertCircle } from 'lucide-react';
import { searchNotices } from '../lib/noticeSearch';
import { useAppState } from '../context/AppStateContext';

const campusDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' });
const offline = { notices: [], events: [] };

export default function NoticeAnswers({ query, standalone }) {
  const { setActiveView } = useAppState();
  const [feed, setFeed] = useState(null);
  useEffect(() => {
    let pending;
    async function refresh() {
      pending?.abort();
      const request = new AbortController();
      pending = request;
      const timeout = setTimeout(() => request.abort(), 4500);
      try {
        const response = await fetch('/api/campus-notices', { cache: 'no-cache', signal: request.signal });
        if (!response.ok) throw new Error();
        const next = await response.json();
        if (!Array.isArray(next.notices) || !Array.isArray(next.events)) throw new Error();
        if (pending === request) setFeed(next);
      } catch {
        if (pending === request) setFeed(offline);
      } finally {
        clearTimeout(timeout);
      }
    }
    refresh();
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      const request = pending;
      pending = null;
      request.abort();
    };
  }, [query]);

  const matches = feed ? searchNotices(query, feed.notices, feed.events, campusDay.format(new Date())) : [];
  const personal = /\b(am i|can i|my eligibility|waiver|refund|exception|exemption|approve|qualify|my application)\b/i.test(query);
  return (
    <section id={standalone ? 'action-plan-cards' : undefined} aria-live="polite"
      className="glass-card-strong scroll-mt-24 rounded-3xl p-5 sm:p-6 space-y-3">
      <h2 className="flex items-center gap-2 font-display text-lg font-bold">
        <BookOpenCheck className="w-5 h-5 text-sky-500" /> Around IITH
      </h2>
      {!feed && <p role="status">Checking campus notices…</p>}
      {feed === offline && <p className="text-sm text-amber-800 dark:text-amber-200">The notice feed is unavailable. Contact the issuing office to confirm dates and requirements.</p>}
      {personal && <p className="text-sm">Only the issuing office can confirm your individual case.</p>}
      {feed && feed !== offline && !matches.length && <p className="text-sm">No current notice matches this question. Check with the relevant office.</p>}
      {matches.map(item => (
        <article key={item.id} className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
          <h3 className="font-bold">{item.title}</h3>
          <p className="text-sm font-semibold text-sky-700 dark:text-sky-300">{item.dateLabel || [item.startDate, item.time].filter(Boolean).join(' · ')}</p>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{item.summary}</p>
          {item.warning ? (
            <p className="text-sm text-amber-800 dark:text-amber-200"><AlertCircle className="inline w-4 h-4" /> {item.warning}</p>
          ) : item.sourceUrl ? (
            <a className="inline-block text-sm underline underline-offset-2" href={item.sourceUrl} target="_blank" rel="noreferrer">{item.sourceLabel || 'View source'}</a>
          ) : <p className="text-sm text-[var(--text-muted)]">{item.sourceLabel}</p>}
        </article>
      ))}
      <button type="button" onClick={() => setActiveView('directory')} className="cursor-pointer text-sm font-semibold underline underline-offset-4">Find an office</button>
    </section>
  );
}
