import { useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  PhoneCall,
  Share2,
} from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { CLASSROOM_GUIDES } from '../data/iithData';

export default function GuidesView() {
  const { showToast, setActiveView } = useAppState();
  const [copiedId, setCopiedId] = useState('');

  const handleCopyGuideLink = async (guide) => {
    const linkToCopy = guide.officialUrl || guide.shareUrl;
    try {
      await navigator.clipboard.writeText(linkToCopy);
      setCopiedId(guide.id);
      showToast(`Copied guide link for "${guide.title}"`);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === guide.id ? '' : prev));
      }, 1800);
    } catch {
      showToast(`Guide link: ${linkToCopy}`);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header Bento */}
      <section className="glass-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-2xl bg-violet-500/15 border border-violet-500/25 flex items-center justify-center text-violet-600 dark:text-violet-300 shrink-0">
              <BookOpen className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">
                Campus Guides &amp; Playbooks
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[var(--text-secondary)]">
                Step-by-step orientation playbooks for DISHA &amp; Pulse, Campus Wi-Fi, Campus Services, and Academic Forms.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveView('find')}
            className="px-4 py-2 rounded-2xl text-xs font-semibold bg-white/80 dark:bg-white/10 border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-white dark:hover:bg-white/15 cursor-pointer self-start sm:self-auto"
          >
            Ask Triage Instead →
          </button>
        </div>
      </section>

      {/* Bento Grid for CLASSROOM_GUIDES */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {CLASSROOM_GUIDES.map((guide) => {
          const isCopied = copiedId === guide.id;
          const classroomShareHref = `https://classroom.google.com/share?url=${encodeURIComponent(
            guide.officialUrl || guide.shareUrl
          )}&title=${encodeURIComponent(`Campus Assistant IITH · ${guide.title}`)}`;

          return (
            <article
              key={guide.id}
              className="glass-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/25">
                    {guide.category}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                    {guide.badge}
                  </span>
                </div>

                <div>
                  <h2 className="font-display text-xl font-extrabold text-[var(--text-primary)]">
                    {guide.title}
                  </h2>
                  <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
                    {guide.summary}
                  </p>
                </div>

                {guide.steps?.length > 0 && (
                  <ul className="space-y-2 pt-1">
                    {guide.steps?.map((step, idx) => (
                      <li
                        key={`${guide.id}-step-${idx}`}
                        className="flex items-start gap-2 text-xs text-[var(--text-secondary)]"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {guide.contacts?.length > 0 && (
                  <ul className="space-y-2 pt-1">
                    {guide.contacts.map((contact) => (
                      <li key={contact.tel}>
                        <a href={contact.tel} className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md py-1 text-sm font-semibold text-sky-700 hover:underline dark:text-sky-300">
                          <PhoneCall className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{contact.label}</span>
                          <span className="whitespace-nowrap">{contact.number}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Guide Action Buttons */}
              <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-2">
                <a
                  href={guide.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cta-shimmer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white dark:bg-sky-400 dark:text-slate-950 shadow-sm"
                >
                  <span>{guide.officialLabel || 'Official Guide'}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>

                {guide.secondaryUrl && (
                  <a
                    href={guide.secondaryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-sky-500/15 border border-sky-500/30 text-sky-700 dark:text-sky-300 hover:bg-sky-500/25"
                  >
                    <span>{guide.secondaryLabel || 'Portal'}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                )}

                <a
                  href={classroomShareHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25"
                >
                  <Share2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Share to Classroom</span>
                </a>

                <button
                  type="button"
                  onClick={() => handleCopyGuideLink(guide)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white/80 dark:bg-white/10 border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-white dark:hover:bg-white/15 cursor-pointer"
                >
                  {isCopied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{isCopied ? 'Copied Link' : 'Copy Guide Link'}</span>
                </button>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
