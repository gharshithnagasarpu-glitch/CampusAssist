import { scrollCampusTo } from '../lib/campusScroll';
import { Search, CalendarCheck2, Building2, PackageSearch, BookOpen } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';

const DOCK_ITEMS = [
  { id: 'find', label: 'Find', Icon: Search },
  { id: 'myday', label: 'My Day', Icon: CalendarCheck2 },
  { id: 'directory', label: 'Offices', Icon: Building2 },
  { id: 'lostfound', label: 'Board', Icon: PackageSearch },
  { id: 'guides', label: 'Guides', Icon: BookOpen },
];

export default function MobileDock() {
  const { activeView, setActiveView } = useAppState();
  const activeIndex = Math.max(
    0,
    DOCK_ITEMS.findIndex((item) => item.id === activeView)
  );

  return (
    <nav
      aria-label="Mobile navigation dock"
      className="md:hidden fixed bottom-3 left-1/2 -translate-x-1/2 z-40 w-[min(366px,calc(100vw-24px))]"
    >
      <div className="campus-dock-panel relative p-1.5">
        <div className="relative grid grid-cols-5 items-center">
          {/* Gliding Midnight Luminous Halo */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-1/5 campus-dock-active transition-transform duration-300"
            style={{
              transform: `translate3d(${activeIndex * 100}%, 0, 0)`,
              transitionTimingFunction: 'var(--ease-spring)',
            }}
          />

          {DOCK_ITEMS.map(({ id, label, Icon }) => {
            const isActive = activeView === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  if (id !== 'find') return setActiveView(id);
                  scrollCampusTo('triage-sandbox');
                }}
                aria-current={isActive ? 'location' : undefined}
                className={`relative z-10 flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-full transition-colors duration-200 cursor-pointer ${
                  isActive ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="text-[10px] font-semibold tracking-tight leading-none whitespace-nowrap">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
