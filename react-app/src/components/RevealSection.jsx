import { useEffect, useRef, useState } from 'react';

export default function RevealSection({ id, spyId, badge, children, className = '', alwaysVisible = false }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(alwaysVisible);

  useEffect(() => {
    const el = ref.current;
    if (alwaysVisible || !el || typeof window === 'undefined') return undefined;

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return undefined;
    }

    if (typeof window.IntersectionObserver !== 'function') {
      setVisible(true);
      return undefined;
    }

    const observer = new window.IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0, rootMargin: '0px 0px -40px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [alwaysVisible]);

  return (
    <section
      ref={ref}
      id={id}
      data-spy-section={spyId}
      className={`scroll-mt-24 reveal-section ${visible ? 'is-visible' : ''} ${className}`}
    >
      {badge && <p className="campus-section-divider">{badge}</p>}
      {children}
    </section>
  );
}
