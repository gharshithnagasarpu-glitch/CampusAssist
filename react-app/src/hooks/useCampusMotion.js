import { useEffect } from 'react';
import { gsap } from 'gsap';

export function useCampusMotion() {
  useEffect(() => {
    const mode = gsap.matchMedia();
    mode.add('(prefers-reduced-motion: no-preference)', () => {
      const reveal = gsap.timeline({ defaults: { duration: 0.64, ease: 'power3.out' } });
      reveal.fromTo('.campus-hero-copy > *', { opacity: 0, y: 20 }, {
        opacity: 1, y: 0, stagger: 0.085, clearProps: 'opacity,transform',
      });
      reveal.fromTo('.campus-links', { opacity: 0, y: 8 }, {
        opacity: 1, y: 0, duration: 0.45, clearProps: 'opacity,transform',
      }, 0.24);
    });
    return () => mode.revert();
  }, []);
}
