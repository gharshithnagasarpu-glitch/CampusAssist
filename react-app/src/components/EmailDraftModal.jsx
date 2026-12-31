import { useEffect, useState } from 'react';
import { X, Mail, ExternalLink, Copy, BookmarkPlus, Send } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';

export default function EmailDraftModal() {
  const { draftModal, closeDraftModal, saveRequestDraft, showToast } = useAppState();
  const { open, requestId, service, draftEmail, blockName } = draftModal;

  const fallbackEmail = service?.email || 'office.hostel@iith.ac.in';
  const [to, setTo] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  useEffect(() => {
    if (!open) return;
    setTo((draftEmail?.to && draftEmail.to.trim()) || fallbackEmail);
    setSubject(draftEmail?.subject ?? '');
    setBody(draftEmail?.body ?? '');
  }, [open, draftEmail, fallbackEmail]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') closeDraftModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, closeDraftModal]);

  if (!open) return null;

  const safeTo = (to || '').trim() || fallbackEmail;
  const mailtoHref = `mailto:${safeTo}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;
  const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    safeTo
  )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  const handleCopy = async () => {
    const fullText = `To: ${safeTo}\nSubject: ${subject}\n\n${body}`;
    try {
      await navigator.clipboard.writeText(fullText);
      showToast('Email draft copied to clipboard');
    } catch {
      showToast('Could not copy automatically — select text to copy');
    }
  };

  const handleSaveToRequests = () => {
    saveRequestDraft({
      requestId,
      service,
      blockName: blockName || 'IITH Campus',
      draftEmail: {
        to: safeTo,
        subject,
        body,
      },
    });
    closeDraftModal();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="email-draft-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeDraftModal();
      }}
    >
      <div className="glass-card-strong w-full max-w-[640px] rounded-3xl p-4 sm:p-6 max-h-[92vh] overflow-y-auto shadow-2xl">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-2xl bg-sky-500/15 border border-sky-500/25 flex items-center justify-center text-sky-600 dark:text-sky-300 shrink-0">
              <Mail className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2
                id="email-draft-title"
                className="font-display font-bold text-base sm:text-lg text-[var(--text-primary)] truncate"
              >
                Review &amp; Draft Email
              </h2>
              <p className="text-xs text-[var(--text-muted)] truncate">
                {service?.title || 'IITH Official Desk'} · {blockName || 'Campus'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeDraftModal}
            aria-label="Close email draft modal"
            className="w-8 h-8 rounded-full flex items-center justify-center bg-slate-900/5 dark:bg-white/10 hover:bg-slate-900/10 dark:hover:bg-white/20 text-[var(--text-primary)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label
              htmlFor="draft-to"
              className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
            >
              To (Verified IITH Office Email)
            </label>
            <input
              id="draft-to"
              type="email"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder={fallbackEmail}
              className="w-full rounded-xl px-3.5 py-2.5 text-sm font-mono bg-white/80 dark:bg-slate-900/80 border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>

          <div>
            <label
              htmlFor="draft-subject"
              className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
            >
              Subject
            </label>
            <input
              id="draft-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-white/80 dark:bg-slate-900/80 border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>

          <div>
            <label
              htmlFor="draft-body"
              className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
            >
              Message Body
            </label>
            <textarea
              id="draft-body"
              rows={7}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full rounded-xl px-3.5 py-2.5 text-sm leading-relaxed bg-white/80 dark:bg-slate-900/80 border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <a
            href={mailtoHref}
            className="cta-shimmer inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-slate-900 text-white dark:bg-sky-400 dark:text-slate-950 shadow-sm"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Open Mail App</span>
          </a>

          <a
            href={gmailHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-white/85 dark:bg-white/10 border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-white dark:hover:bg-white/15"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open in Gmail</span>
          </a>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-white/85 dark:bg-white/10 border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-white dark:hover:bg-white/15 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Copy Draft</span>
          </button>

          <button
            type="button"
            onClick={handleSaveToRequests}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25 cursor-pointer sm:ml-auto"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span>{requestId ? 'Save Draft Changes' : 'Save to My Day & Requests'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
