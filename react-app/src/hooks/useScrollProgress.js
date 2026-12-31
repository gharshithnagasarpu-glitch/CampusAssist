import { useEffect } from 'react';

export function useScrollProgress() {
  useEffect(() => {
    const bar = document.querySelector('[data-scroll-progress-bar]');
    if (!bar) return;
    let pending = 0;
    function paint() {
      pending = 0;
      const distance = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const value = Math.max(0, Math.min(1, window.scrollY / distance));
      bar.style.transform = 'scaleX(' + value + ')';
    }
    function refresh() {
      if (!pending) pending = requestAnimationFrame(paint);
    }
    const resize = new ResizeObserver(refresh);
    resize.observe(document.body);
    window.addEventListener('scroll', refresh, { passive: true });
    window.addEventListener('resize', refresh);
    paint();
    return () => {
      resize.disconnect();
      cancelAnimationFrame(pending);
      window.removeEventListener('scroll', refresh);
      window.removeEventListener('resize', refresh);
    };
  }, []);
}
