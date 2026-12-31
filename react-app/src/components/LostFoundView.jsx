import { useMemo, useState } from 'react';
import {
  Calendar,
  Mail,
  MapPin,
  PackageSearch,
  PhoneCall,
  Plus,
  Search,
  Tag,
  X,
} from 'lucide-react';
import { useAppState } from '../context/AppStateContext';

const STATUS_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'lost', label: 'Lost' },
  { id: 'found', label: 'Found' },
];

const CATEGORIES = ['Electronics', 'ID / Cards', 'Daily Essentials', 'Keys', 'Books', 'Personal'];

function buildTelHref(phone) {
  if (!phone) return '';
  const digits = String(phone).replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.length === 10 && !digits.startsWith('0')) {
    return `tel:+91${digits}`;
  }
  return `tel:${digits}`;
}

export default function LostFoundView() {
  const { lostFoundItems, addLostFoundItem, showToast } = useAppState();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [title, setTitle] = useState('');
  const [status, setStatus] = useState('lost');
  const [category, setCategory] = useState('Personal');
  const [location, setLocation] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [details, setDetails] = useState('');

  const counts = useMemo(() => {
    const lost = lostFoundItems.filter((i) => i.status === 'lost').length;
    const found = lostFoundItems.filter((i) => i.status === 'found').length;
    return { all: lostFoundItems.length, lost, found };
  }, [lostFoundItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return lostFoundItems.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const text = [
        item.title,
        item.category,
        item.location,
        item.description,
        item.contactName,
      ]
        .join(' ')
        .toLowerCase();
      return text.includes(q);
    });
  }, [lostFoundItems, searchQuery, statusFilter]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanLocation = location.trim();
    const cleanPhone = contactPhone.trim();
    const cleanEmail = contactEmail.trim();

    if (!cleanTitle) {
      showToast('Please enter an item title');
      return;
    }
    if (!cleanLocation) {
      showToast('Please enter where the item was lost or found');
      return;
    }
    if (!cleanPhone && !cleanEmail) {
      showToast('Provide a contact phone or email so students can reach you');
      return;
    }

    addLostFoundItem({
      title: cleanTitle,
      status,
      category,
      location: cleanLocation,
      contactName: contactName.trim() || 'IITH Student',
      contactPhone: cleanPhone,
      contactTel: buildTelHref(cleanPhone),
      contactEmail: cleanEmail,
      description: details.trim() || `${status === 'lost' ? 'Lost' : 'Found'} near ${cleanLocation}.`,
    });

    setTitle('');
    setLocation('');
    setContactName('');
    setContactPhone('');
    setContactEmail('');
    setDetails('');
    setSearchQuery('');
    setStatusFilter('all');
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header & Filters Bento */}
      <section className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-2xl bg-sky-500/15 border border-sky-500/25 flex items-center justify-center text-sky-600 dark:text-sky-300 shrink-0">
              <PackageSearch className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">
                Lost &amp; Found Board
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[var(--text-secondary)]">
                Report ID cards, electronics, keys, and bottles — entries are stored in browser-local storage and visible only in this browser profile.
              </p>
            </div>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search items, LHC, hostel, ID..."
              aria-label="Search lost and found items"
              className="w-full rounded-2xl pl-9 pr-9 py-2.5 text-sm bg-white/80 dark:bg-slate-900/75 border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear lost and found search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* All / Lost / Found Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-subtle)]">
          {STATUS_FILTERS.map((f) => {
            const active = statusFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-transparent shadow-sm'
                    : 'bg-white/70 dark:bg-white/10 border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{f.label}</span>
                <span className="text-[11px] opacity-75 tabular-nums">
                  {counts[f.id]}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Bento Grid: Item Cards + Post an Item Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Item Cards */}
        <section className="lg:col-span-7 space-y-3.5">
          {filteredItems.length === 0 ? (
            <div className="glass-card rounded-3xl p-8 text-center">
              <p className="font-display font-bold text-base text-[var(--text-primary)]">
                No matching items
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Try another search term or post a Lost/Found report using the form.
              </p>
            </div>
          ) : (
            filteredItems.map((item) => {
              const isLost = item.status === 'lost';
              const telHref = item.contactTel || buildTelHref(item.contactPhone);
              const mailHref = item.contactEmail
                ? `mailto:${item.contactEmail}?subject=${encodeURIComponent(
                    `[Campus Assistant Lost & Found] ${item.title}`
                  )}`
                : '';

              return (
                <article
                  key={item.id}
                  className="glass-card rounded-3xl p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wide border ${
                          isLost
                            ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30'
                            : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                        }`}
                      >
                        {isLost ? 'Lost' : 'Found'}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/75 dark:bg-white/10 border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                        <Tag className="w-3 h-3" />
                        <span>{item.category || 'Personal'}</span>
                      </span>
                    </div>

                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
                      <Calendar className="w-3 h-3" />
                      <span>{item.date}</span>
                    </span>
                  </div>

                  <div>
                    <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                      {item.title}
                    </h2>
                    <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-sky-700 dark:text-sky-300">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span>{item.location}</span>
                    </p>
                    {item.description && (
                      <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
                        {item.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[var(--text-muted)]">
                      Posted by <strong className="text-[var(--text-primary)]">{item.contactName || 'IITH Student'}</strong>
                    </span>

                    <div className="flex flex-wrap items-center gap-2">
                      {telHref && (
                        <a
                          href={telHref}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25 whitespace-nowrap tabular-nums"
                        >
                          <PhoneCall className="w-3.5 h-3.5 shrink-0" />
                          <span>{item.contactPhone}</span>
                        </a>
                      )}

                      {mailHref && (
                        <a
                          href={mailHref}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-sky-500/15 border border-sky-500/30 text-sky-700 dark:text-sky-300 hover:bg-sky-500/25"
                        >
                          <Mail className="w-3.5 h-3.5 shrink-0" />
                          <span>Email</span>
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </section>

        {/* Post an Item Form */}
        <section className="lg:col-span-5 glass-card rounded-3xl p-5 sm:p-6 h-fit">
          <div className="flex items-center gap-2.5 mb-4">
            <span className="w-9 h-9 rounded-2xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-600 dark:text-emerald-300 shrink-0">
              <Plus className="w-4 h-4" />
            </span>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                Post an Item
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Saved locally — visible only in this browser profile
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label
                htmlFor="lf-title"
                className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
              >
                Item Title
              </label>
              <input
                id="lf-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Blue Scientific Calculator (Casio)"
                className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-white/80 dark:bg-slate-900/75 border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Status
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {['lost', 'found'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatus(st)}
                      className={`py-2 rounded-xl text-xs font-bold capitalize border transition-all cursor-pointer ${
                        status === st
                          ? st === 'lost'
                            ? 'bg-rose-500 text-white border-transparent'
                            : 'bg-emerald-600 text-white border-transparent'
                          : 'bg-white/75 dark:bg-white/10 border-[var(--border-subtle)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="lf-category"
                  className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
                >
                  Category
                </label>
                <select
                  id="lf-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl px-3 py-2 text-sm bg-white/80 dark:bg-slate-900/75 border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-sky-400"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="lf-location"
                className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
              >
                Location
              </label>
              <input
                id="lf-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. LHC-2, Vyasa Mess, Library 2nd Floor"
                className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-white/80 dark:bg-slate-900/75 border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="lf-phone"
                  className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
                >
                  Contact Phone
                </label>
                <input
                  id="lf-phone"
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="e.g. 9876543210"
                  className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-white/80 dark:bg-slate-900/75 border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-sky-400 tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="lf-email"
                  className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
                >
                  Contact Email
                </label>
                <input
                  id="lf-email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="you@iith.ac.in"
                  className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-white/80 dark:bg-slate-900/75 border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="lf-name"
                className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
              >
                Your Name / Roll Tag (optional)
              </label>
              <input
                id="lf-name"
                type="text"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="e.g. Priya R. (CS24)"
                className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-white/80 dark:bg-slate-900/75 border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>

            <div>
              <label
                htmlFor="lf-details"
                className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
              >
                Details
              </label>
              <textarea
                id="lf-details"
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Identifying marks, colour, time spotted, or security desk drop-off..."
                className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-white/80 dark:bg-slate-900/75 border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>

            <button
              type="submit"
              className="cta-shimmer w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-slate-900 text-white dark:bg-sky-400 dark:text-slate-950 shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Post to Lost &amp; Found</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
