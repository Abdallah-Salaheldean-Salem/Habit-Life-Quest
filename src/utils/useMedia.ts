import { useEffect, useState, type RefObject } from 'react';

/** True while the media query matches; follows window resizes. */
export function useMediaQuery(query: string): boolean {
  const get = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(query).matches;
  const [matches, setMatches] = useState<boolean>(get);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    onChange();
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

/** The PC layout: the same breakpoint as Tailwind's `lg`. */
export const useIsDesktop = () => useMediaQuery('(min-width: 1024px)');

/**
 * Where a sticky side column should stick. If it fits under the header it
 * sticks at `offset`; if it is taller than the window it scrolls with the
 * page until its bottom is in view, then sticks there, so nothing in it is
 * ever out of reach.
 */
export function stickyTop(offset: number, height: number, viewport: number, gap = 16): number {
  return Math.min(offset, viewport - height - gap);
}

export function useStickyTop(ref: RefObject<HTMLElement | null>, offset: number, enabled = true): number {
  const [top, setTop] = useState(offset);
  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el || typeof window === 'undefined') return;
    const update = () => setTop(stickyTop(offset, el.offsetHeight, window.innerHeight));
    update();
    window.addEventListener('resize', update);
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(update) : null;
    ro?.observe(el);
    return () => {
      window.removeEventListener('resize', update);
      ro?.disconnect();
    };
  }, [ref, offset, enabled]);
  return top;
}
