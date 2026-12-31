import Lenis from 'lenis';

export function scrollCampusTo(target, { immediate = false } = {}) {
  const destination = typeof target === 'string' ? document.getElementById(target) : target;
  if (destination == null) return;
  const instantly = immediate || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scrolling = Lenis.get(document.documentElement);
  if (scrolling) {
    scrolling.scrollTo(destination, { immediate: instantly });
    return;
  }
  const behavior = instantly ? 'instant' : 'smooth';
  if (typeof destination === 'number') window.scrollTo({ top: destination, behavior });
  else destination.scrollIntoView({ behavior, block: 'start' });
}
