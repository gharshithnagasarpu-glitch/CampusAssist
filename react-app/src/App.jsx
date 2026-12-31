import { useCampusMotion } from './hooks/useCampusMotion';
import { useEffect } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { AppStateProvider, useAppState } from './context/AppStateContext';
import { useScrollProgress } from './hooks/useScrollProgress';
import Navbar from './components/Navbar';
import MobileDock from './components/MobileDock';
import EmailDraftModal from './components/EmailDraftModal';
import AiConnectModal from './components/AiConnectModal';
import RequestsDrawer from './components/RequestsDrawer';
import RevealSection from './components/RevealSection';
import HeroSection from './components/HeroSection';
import TriageSandbox from './components/TriageSandbox';
import ActionPlanCards from './components/ActionPlanCards';
import PolicyWidgets from './components/PolicyWidgets';
import LiveCampusHub from './components/LiveCampusHub';
import MyDayView from './components/MyDayView';
import DirectoryView from './components/DirectoryView';
import LostFoundView from './components/LostFoundView';
import GuidesView from './components/GuidesView';

function CampusDeskShell() {
  useScrollProgress();
  useCampusMotion();
  const { setActiveViewSilent, navLockUntilRef, toast } = useAppState();

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const sections = Array.from(document.querySelectorAll('[data-spy-section]'));
    if (sections.length === 0) return undefined;

    let rafId = null;

    const updateActive = () => {
      rafId = null;
      if (Date.now() < navLockUntilRef.current) return;

      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 40;
      if (atBottom) {
        const lastId = sections[sections.length - 1]?.getAttribute('data-spy-section');
        if (lastId) setActiveViewSilent(lastId);
        return;
      }

      const threshold = 180;
      let currentId = sections[0]?.getAttribute('data-spy-section') || 'find';
      for (const sec of sections) {
        const rect = sec.getBoundingClientRect();
        if (rect.top <= threshold) {
          const id = sec.getAttribute('data-spy-section');
          if (id) currentId = id;
        }
      }
      setActiveViewSilent(currentId);
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateActive);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [setActiveViewSilent, navLockUntilRef]);

  return (
    <div className="campus-shell relative min-h-screen flex flex-col">
      {/* Top Scroll Progress Line */}
      <div
        aria-hidden="true"
        data-scroll-progress-bar
        className="scroll-progress-bar campus-scroll-progress"
      />

      <Navbar />

      <main className="flex-1">
        <section
          id="section-find"
          data-spy-section="find"
          className="scroll-mt-24"
        >
          <HeroSection />
          <div className="max-w-[1160px] w-[calc(100%-24px)] mx-auto pt-8 sm:pt-12 space-y-8 sm:space-y-10">
            <TriageSandbox />
            <ActionPlanCards />
            <PolicyWidgets />
            <LiveCampusHub />
          </div>
        </section>

        <div className="max-w-[1160px] w-[calc(100%-24px)] mx-auto pt-14 sm:pt-20 pb-28 md:pb-20 space-y-14 sm:space-y-20">
          <RevealSection
            id="section-myday"
            spyId="myday"
            badge="Planner"
            alwaysVisible
          >
            <MyDayView />
          </RevealSection>

          <RevealSection
            id="section-directory"
            spyId="directory"
            badge="Campus services"
          >
            <DirectoryView />
          </RevealSection>

          <RevealSection
            id="section-lostfound"
            spyId="lostfound"
            badge="Student board"
          >
            <LostFoundView />
          </RevealSection>

          <RevealSection
            id="section-guides"
            spyId="guides"
            badge="Classroom resources"
          >
            <GuidesView />
          </RevealSection>
        </div>
      </main>

      <MobileDock />
      <EmailDraftModal />
      <AiConnectModal />
      <RequestsDrawer />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-32px)]"
        >
          <div className="glass-card-strong rounded-full px-4 py-2.5 flex items-center gap-2 text-xs sm:text-sm font-semibold text-[var(--text-primary)] shadow-xl">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span className="truncate">{toast}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppStateProvider>
      <CampusDeskShell />
    </AppStateProvider>
  );
}
