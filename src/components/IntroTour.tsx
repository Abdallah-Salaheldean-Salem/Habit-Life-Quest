/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import ClassHero from './ClassHero';
import { CLASSES, UserClass } from '../types';

export type TourTab = 'character' | 'quests' | 'growth';

export interface TourStep {
  id: string;
  /** Tab to show first (the tour walks the player through the app). */
  tab?: TourTab;
  /** Element to spotlight; none = a centred card. */
  target?: string;
  title: string;
  body: React.ReactNode;
}

/** The walk-through a new hero gets right after naming themselves and picking a class. */
export function tourSteps(name: string, cls: UserClass): TourStep[] {
  return [
    {
      id: 'welcome',
      tab: 'character',
      title: `Welcome, ${name} the ${CLASSES[cls].name}`,
      body: 'Habit Quest turns the small things you do every day into a legend. A one-minute walk through the app, then you start.',
    },
    {
      id: 'hero',
      tab: 'character',
      target: '#character-panel',
      title: 'This is you',
      body: 'Every quest you log earns XP in one of five areas: Body, Mind, Career, Spirit and Hobby. Level up and your hero grows with you.',
    },
    {
      id: 'fire',
      tab: 'quests',
      target: '#journey-card',
      title: 'Your first week: the Starting Fire',
      body: 'Five small steps that get you going. Each one tells you what to do today and what you earn for it.',
    },
    {
      id: 'quests',
      tab: 'quests',
      target: '#quest-log-card',
      title: 'Pick your quests',
      body: 'Tap a node in the tree to make it a daily quest, or use Paths for a ready-made plan. Start smaller than feels worthy. To log one, tap its check, or swipe right on a phone. On a hard day the minimum version counts too.',
    },
    {
      id: 'shadows',
      tab: 'growth',
      target: '#shadow-lairs',
      title: 'Name your shadows',
      body: 'Something you want less of, like scrolling, sugar or putting things off, becomes a shadow. Give it a form, find what it gives you, and pick a swap.',
    },
    {
      id: 'resist',
      tab: 'growth',
      target: '#resist-fab',
      title: 'When an urge hits, Resist',
      body: 'Tap Resist and breathe for 90 seconds. Urges rise and fall like a wave. Ride it out and the shadow weakens.',
    },
    {
      id: 'rewards',
      tab: 'character',
      target: '#legend-card',
      title: 'Everything here is earned',
      body: 'Your legend, your gear in the Armory and your Renown come from real habits only. Nothing is bought, and nothing is lost on a bad week.',
    },
    {
      id: 'sync',
      target: '[data-tour="sync"]',
      title: 'Keep it safe',
      body: 'Your data stays on this device. Use Sync to back it up and play on other devices with a Character ID. Reminders are in the menu.',
    },
    {
      id: 'go',
      tab: 'quests',
      title: 'Strike the flint',
      body: 'Your first step: pick one quest and log it today. That lights your Starting Fire.',
    },
  ];
}

const PAD = 8;
/** On screen at all (fixed elements included, which have no offsetParent). */
const shown = (el: Element | null): el is HTMLElement => !!el && el.getClientRects().length > 0;
const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * A spotlight walk-through. Each step switches to its tab, scrolls its
 * target into view and dims everything else; the card sits above or below
 * the target. Esc skips, arrow keys step through.
 */
export default function IntroTour({
  name,
  cls,
  look,
  onTab,
  onDone,
}: {
  name: string;
  cls: UserClass;
  look?: string;
  onTab: (t: TourTab) => void;
  onDone: (finished: boolean) => void;
}) {
  const steps = tourSteps(name, cls);
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [cardH, setCardH] = useState(230);
  useLayoutEffect(() => {
    const h = cardRef.current?.offsetHeight;
    if (h && Math.abs(h - cardH) > 2) setCardH(h);
  });
  const step = steps[i];
  const last = i === steps.length - 1;
  const smooth = !reducedMotion();

  const measure = useCallback(() => {
    const el = step.target ? (document.querySelector(step.target) as HTMLElement | null) : null;
    setRect(shown(el) ? el.getBoundingClientRect() : null);
  }, [step.target]);

  // Go to the step's tab, then bring its target into view.
  useLayoutEffect(() => {
    if (step.tab) onTab(step.tab);
    setRect(null);
    let raf = 0;
    const t = setTimeout(() => {
      const el = step.target ? (document.querySelector(step.target) as HTMLElement | null) : null;
      if (shown(el)) {
        const tall = el.getBoundingClientRect().height > window.innerHeight * 0.55;
        el.scrollIntoView({ block: tall ? 'start' : 'center', behavior: 'auto' });
        if (tall) window.scrollBy(0, -72); // clear the sticky header
      } else if (!step.target) {
        window.scrollTo({ top: 0 });
      }
      raf = requestAnimationFrame(measure);
    }, 60);
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i]);

  useEffect(() => {
    const on = () => measure();
    window.addEventListener('resize', on);
    window.addEventListener('scroll', on, { passive: true });
    return () => {
      window.removeEventListener('resize', on);
      window.removeEventListener('scroll', on);
    };
  }, [measure]);

  useEffect(() => {
    nextRef.current?.focus({ preventScroll: true });
  }, [i]);

  const next = () => (last ? onDone(true) : setI(i + 1));
  const back = () => i > 0 && setI(i - 1);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDone(false);
      else if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') back();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Spotlight hole, clipped to the screen.
  const vw = typeof window !== 'undefined' ? window.innerWidth : 0;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 0;
  const GAP = 12;
  const EDGE = 8;
  const clipped = rect
    ? {
        top: Math.max(EDGE, rect.top - PAD),
        left: Math.max(4, rect.left - PAD),
        bottom: Math.min(vh - EDGE, rect.bottom + PAD),
        right: Math.min(vw - 4, rect.right + PAD),
      }
    : null;
  // The card goes where there is more room: below the spotlight or above it.
  const below = !clipped || (clipped.top + clipped.bottom) / 2 < vh / 2 || clipped.bottom - clipped.top > vh * 0.6;
  // A section taller than the screen: light up the part that fits and keep room for the card.
  const hole = clipped
    ? (() => {
        let { top, bottom } = clipped;
        if (below) bottom = Math.min(bottom, vh - EDGE - cardH - GAP);
        else top = Math.max(top, EDGE + cardH + GAP);
        return { top, left: clipped.left, width: Math.max(0, clipped.right - clipped.left), height: Math.max(48, bottom - top) };
      })()
    : null;
  // Horizontally: under the spotlight's centre, kept on screen.
  const cardW = Math.min(384, vw - 32);
  const cardLeft = hole ? Math.max(16, Math.min(vw - cardW - 16, hole.left + hole.width / 2 - cardW / 2)) : 0;
  const cardPos: React.CSSProperties = !hole
    ? { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }
    : below
      ? { top: Math.min(hole.top + hole.height + GAP, vh - EDGE - cardH), left: cardLeft }
      : { bottom: Math.min(vh - hole.top + GAP, vh - EDGE - cardH), left: cardLeft };

  return (
    <div className="fixed inset-0 z-[90]" data-tour-step={step.id}>
      {/* Blocks the app underneath; the dim comes from the spotlight's shadow. */}
      <div className="absolute inset-0" aria-hidden onClick={(e) => e.stopPropagation()} style={hole ? undefined : { background: 'rgba(5,5,16,.82)' }} />
      {hole && (
        <div
          aria-hidden
          data-tour-hole
          className={`pointer-events-none absolute rounded-xl ring-2 ring-[#d4af37] ${smooth ? 'transition-all duration-300 ease-out' : ''}`}
          style={{ ...hole, boxShadow: '0 0 0 9999px rgba(5,5,16,.82), 0 0 24px rgba(212,175,55,.35)' }}
        />
      )}
      <div ref={cardRef} className="absolute w-[calc(100%-32px)] max-w-sm" style={cardPos}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        aria-describedby="tour-body"
        className={`relative rounded-2xl border border-[#d4af37]/40 bg-[#15152a] p-4 shadow-2xl sm:p-5 ${smooth ? 'animate-fade-in' : ''}`}
        key={step.id}
      >
        <button type="button" onClick={() => onDone(false)} aria-label="Skip the tour" className="absolute right-2.5 top-2.5 rounded p-1.5 text-slate-500 hover:text-slate-200 cursor-pointer">
          <X className="h-4 w-4" />
        </button>
        {(step.id === 'welcome' || step.id === 'go') && (
          <ClassHero cls={cls} look={look} bust backdrop={false} className="mx-auto mb-2 h-20 w-20 rounded-full border border-[#d4af37]/40 bg-[#0c0c1b]" title={name} />
        )}
        <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#d4af37]/80">
          {i + 1} of {steps.length}
        </p>
        <h2 id="tour-title" className="mt-1 pr-6 font-serif text-lg font-bold leading-snug text-slate-100">{step.title}</h2>
        <p id="tour-body" className="mt-1.5 text-sm leading-relaxed text-slate-300">{step.body}</p>
        <div className="mt-4 flex items-center gap-2">
          <div className="flex flex-1 gap-1" aria-hidden>
            {steps.map((s, n) => (
              <span key={s.id} className={`h-1.5 rounded-full ${n === i ? 'w-4 bg-[#d4af37]' : n < i ? 'w-1.5 bg-[#d4af37]/50' : 'w-1.5 bg-white/15'}`} />
            ))}
          </div>
          {i > 0 && (
            <button type="button" onClick={back} aria-label="Back" className="rounded-lg border border-white/15 p-2 text-slate-300 hover:bg-white/5 cursor-pointer">
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <button
            ref={nextRef}
            type="button"
            onClick={next}
            className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#aa7c11] to-[#d4af37] px-4 py-2 font-sans text-[11px] font-bold uppercase tracking-widest text-[#050510] cursor-pointer"
          >
            {i === 0 ? 'Show me' : last ? 'Pick my first quest' : 'Next'}
            {!last && <ArrowRight className="h-3.5 w-3.5" />}
          </button>
        </div>
        {i === 0 && (
          <button type="button" onClick={() => onDone(false)} className="mt-3 w-full text-center font-mono text-[10px] uppercase tracking-widest text-slate-500 hover:text-slate-300 cursor-pointer">
            Skip, I'll explore
          </button>
        )}
      </div>
      </div>
    </div>
  );
}
