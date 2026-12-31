import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Building2, Clock3, FlaskConical, Mouse, Newspaper, Search, Sunrise, Sun, Sunset, Moon } from 'lucide-react';
import { gsap } from 'gsap';
import { useAppState } from '../context/AppStateContext';

const scenes = [
  {
    image: 'hostel', label: 'Hostel', time: '7:30 AM', place: 'Hostel block', icon: Sunrise, focus: '81%',
    title: 'The fan stopped.', question: 'Who do I call?',
    detail: 'I have ten minutes before class. Where do I report a broken fan in my hostel room?',
  },
  {
    image: 'mess', label: 'Mess', time: '12:45 PM', place: 'Dining hall', icon: Sun, focus: '79%',
    title: 'Going home.', question: 'What about mess fees?',
    detail: 'I’ll be away for six days. Can I get a mess rebate, and how early do I need to apply?',
  },
  {
    image: 'academic', label: 'Academics', time: '4:15 PM', place: 'Civil Engineering block', icon: Sunset, focus: '87%',
    title: 'Two emails.', question: 'Which deadline?',
    detail: 'A friend says registration reopened. Which notice has the latest date, and where do I register?',
  },
  {
    image: 'campus', label: 'Assistant', time: '6:40 PM', place: 'Knowledge Resource Centre', icon: Moon, focus: '78%',
    title: 'Meet Campus', question: 'Assistant.',
    detail: 'Find the repair contact for your block, check the mess rebate rules, or look up the latest registration notice.',
  },
];
const last = scenes.length - 1;
const motionPreference = '(prefers-reduced-motion: reduce)';
const timeInHyderabad = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false,
});

function CampusClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setNow(new Date());
    const timer = setInterval(tick, 10000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return <span className="campus-clock"><Clock3 size={14} aria-hidden="true" /> <time dateTime={now.toISOString()}>{timeInHyderabad.format(now)} IST</time></span>;
}

export default function HeroSection() {
  const track = useRef(null);
  const stage = useRef(null);
  const overlay = useRef(null);
  const progress = useRef(0);
  const [index, setIndex] = useState(0);
  const { setActiveView } = useAppState();
  const scene = scenes[index];
  const Icon = scene.icon;

  useLayoutEffect(() => {
    const panel = stage.current;
    const section = track.current;
    const images = Array.from(panel.querySelectorAll('.day-image'));
    const media = gsap.matchMedia();
    media.add({ reduce: motionPreference, regular: '(prefers-reduced-motion: no-preference)' }, context => {
      const reduced = context.conditions.reduce;
      let active = true;
      let disposeScene;
      let animation;
      let previous = -1;
      if (!reduced) {
        animation = gsap.timeline({ paused: true });
        images.forEach((img, i) => {
          if (i > 0) animation.fromTo(img, { opacity: 0 }, { opacity: 1, duration: 0.28, ease: 'sine.inOut' }, i - 0.64);
          animation.fromTo(img, { scale: 1 }, { scale: 1.065, duration: 1.65, ease: 'none' }, Math.max(0, i - 0.75));
        });
        import('./CampusScene').then(({ mountCampusScene }) => {
          if (active && overlay.current) disposeScene = mountCampusScene(overlay.current, progress);
        }).catch(() => {
          // The chapter artwork and navigation are independent of WebGL.
        });
      }

      // Native scrolling drives the story; GSAP only paints the matching chapter.
      function update() {
        const travel = Math.max(1, section.offsetHeight - panel.offsetHeight);
        const start = parseFloat(getComputedStyle(panel).top);
        const amount = gsap.utils.clamp(0, 1, (start - section.getBoundingClientRect().top) / travel);
        progress.current = amount;
        const chapter = amount * last;
        const current = Math.round(chapter);
        if (reduced) {
          if (previous !== current) images.forEach((image, i) => { image.style.opacity = i === current ? '1' : '0'; });
        } else {
          animation.time(chapter);
        }
        if (previous !== current) {
          previous = current;
          setIndex(current);
        }
      }

      const resize = new ResizeObserver(update);
      resize.observe(panel);
      resize.observe(section);
      window.addEventListener('scroll', update, { passive: true });
      update();
      return () => {
        active = false;
        resize.disconnect();
        window.removeEventListener('scroll', update);
        disposeScene?.();
        images.forEach(image => image.style.removeProperty('opacity'));
      };
    });
    return () => media.revert();
  }, []);

  useLayoutEffect(() => {
    if (window.matchMedia(motionPreference).matches) return;
    const context = gsap.context(() => {
      gsap.fromTo('.day-copy > *', { opacity: 0, y: 16 },
        { opacity: 1, y: 0, ease: 'power2.out', duration: 0.43, stagger: 0.055, clearProps: 'transform,opacity' });
    }, stage);
    return () => context.revert();
  }, [index]);

  function visit(chapter) {
    const panel = stage.current;
    const section = track.current;
    const top = section.getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(panel).top);
    const distance = section.offsetHeight - panel.offsetHeight;
    window.scrollTo({
      top: top + distance * chapter / last,
      behavior: window.matchMedia(motionPreference).matches ? 'instant' : 'smooth',
    });
  }

  function openFind(event) {
    event.preventDefault();
    document.getElementById('triage-sandbox')?.scrollIntoView({
      block: 'start', behavior: window.matchMedia(motionPreference).matches ? 'instant' : 'smooth',
    });
    document.getElementById('triage-input')?.focus({ preventScroll: true });
  }

  return (
    <section className="campus-hero" aria-label="A day at IIT Hyderabad">
      <div className="day-track" ref={track}>
        <div className="day-stage" ref={stage}>
          <div className="day-backdrop" aria-hidden="true">
            {scenes.map(({ image, focus }, i) => (
              <img key={image} alt="" className="day-image" style={{ '--focus': focus }}
                fetchPriority={i === 0 ? 'high' : 'low'} decoding="async"
                src={'/day-at-iith/' + image + '.avif'}
                srcSet={'/day-at-iith/' + image + '.avif 1680w, /day-at-iith/' + image + '-4k.avif 3840w'}
                sizes="(max-width: 767px) 100vw, max(100vw, 155svh)" />
            ))}
            <div ref={overlay} className="day-light" />
          </div>
          <div className="day-frame">
            <div className="day-mast">
              <div className="day-brand">
                <div className="day-brand-ring" aria-hidden="true">
                  <svg viewBox="0 0 120 120" focusable="false">
                    <defs><path id="campusAssistantIithRing" d="M 60,60 m -44,0 a 44,44 0 1,1 88,0 a 44,44 0 1,1 -88,0" /></defs>
                    <text fill="currentColor"><textPath href="#campusAssistantIithRing" textLength="271" lengthAdjust="spacing">CAMPUS ASSISTANT · IIT HYDERABAD · 24/7 HELP · </textPath></text>
                  </svg>
                  <span>IITH</span>
                </div>
                <p>A day at <strong>IIT Hyderabad</strong></p>
              </div>
              <a href="#triage-sandbox" onClick={openFind}>Skip to Find</a>
            </div>
            <div className="day-copy" aria-live="polite" aria-atomic="true">
              <p className="day-location"><Icon size={20} aria-hidden="true" />{scene.time}<span />{scene.place}</p>
              <h1>{scene.title}<br /><em>{scene.question}</em></h1>
              <p className="day-detail">{scene.detail}</p>
              {index === last && <a className="campus-hero-cta" href="#triage-sandbox" onClick={openFind}>
                <Search size={18} aria-hidden="true" /> Ask Campus Assistant
              </a>}
            </div>
            <div className="day-bottom">
              <nav className="day-scenes" aria-label="Walkthrough chapters">
                {scenes.map((item, i) => (
                  <button type="button" key={item.image} onClick={() => visit(i)}
                    aria-current={index === i ? 'step' : undefined}>{item.label}</button>
                ))}
              </nav>
              {index < last && <button type="button" className="day-next" onClick={() => visit(index + 1)}>
                <Mouse size={18} aria-hidden="true" /> Scroll to continue
              </button>}
            </div>
          </div>
        </div>
      </div>
      <nav className="campus-links" aria-label="Campus shortcuts">
        <a href="#around-iith"><Newspaper size={18} aria-hidden="true" /> Around IITH</a>
        <button type="button" onClick={() => setActiveView('directory')}><Building2 size={18} aria-hidden="true" /> Office directory</button>
        <a href="#case-study"><FlaskConical size={18} aria-hidden="true" /> Case study</a>
        <CampusClock />
      </nav>
    </section>
  );
}
