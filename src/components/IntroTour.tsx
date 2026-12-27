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
  /** Element to spotlight (the first one on screen); none = a centred card. A step whose target isn't there is skipped. */
  target?: string;
  /** Which part of the app this step belongs to, shown on the card. */
  section: string;
  title: string;
  body: React.ReactNode;
}

/**
 * The optional tour, offered at the end of the welcome. It starts where the
 * player acts (logging a quest), then what they track, then Resist, and gives
 * each tab one line for everything else, so a new player learns a few things
 * well instead of every system at once. Each step can be skipped.
 */
export function tourSteps(name: string, cls: UserClass): TourStep[] {
  const C = 'Character tab';
  const Q = 'Quests tab';
  const G = 'Growth tab';
  const A = 'Anywhere';
  return [
    { id: 'welcome', section: 'Welcome', tab: 'quests', title: `Welcome, ${name} the ${CLASSES[cls].name}`,
      body: 'A quick look at the main parts: logging, what you track, and the Resist button. About a minute. Press Esc or the ✕ to stop any time.' },

    { id: 'tab-quests', section: Q, tab: 'quests', target: '[data-tour="tab-quests"]', title: 'Quests: your daily habits',
      body: 'Most of your time is spent here. Switch tabs here, or with the keys 1, 2 and 3 on a computer.' },
    { id: 'views', section: Q, tab: 'quests', target: '[data-tour="quest-views"]', title: 'Log a quest',
      body: 'Switch between Skill tree, My paths and List here. The tree and paths suggest quests; List shows yours. Tap the circle when one is done (on a phone you can also swipe right). On a hard day, log the minimum version: it still counts.' },
    { id: 'fire', section: Q, tab: 'quests', target: '#journey-card', title: 'Your first week',
      body: 'The Starting Fire: five small steps to get going. Each one says what to do today.' },
    { id: 'ledger', section: Q, tab: 'quests', target: '[data-tour="stats"], #ledger-stats-panel', title: 'At a glance',
      body: 'Your streak and what you are tracking. On the new design, tap a tile to open it.' },
    { id: 'pacts', section: Q, tab: 'quests', target: '#pacts', title: 'Pacts (optional)',
      body: 'A rule you set yourself, like "if I miss my run twice, I walk 20 minutes before anything fun". When one is due, it shows at the top.' },
    { id: 'rituals', section: Q, tab: 'quests', target: '[data-tour="dawn"], [data-tour="campfire"]', title: 'Morning and evening (optional)',
      body: 'Dawn is a short morning checklist. The Campfire is one line at night about what went well.' },

    { id: 'tab-character', section: C, tab: 'character', target: '[data-tour="tab-character"]', title: 'Character: your progress',
      body: 'Your hero levels up as you log. Achievements, the gear and story you unlock, your weekly recap and a calendar of every day you have logged are all here too.' },
    { id: 'renown', section: C, tab: 'character', target: '#renown-card', title: 'The ghost duel',
      body: 'Each week you race your own last week, never other people. Pick a vow by Tuesday if you want a different challenge.' },
    { id: 'buddy', section: C, tab: 'character', target: '#buddy-card', title: 'A buddy (optional)',
      body: 'Link up with one friend. You see whether each other showed up today and can send one cheer a day. Nothing else is shared.' },

    { id: 'tab-growth', section: G, tab: 'growth', target: '[data-tour="tab-growth"]', title: 'Growth: what you want less of',
      body: 'Name a habit you want to break, like scrolling or sugar. See what it gives you, then pick a swap to do instead.' },
    { id: 'resist', section: A, tab: 'growth', target: '#resist-fab, #resist-btn', title: 'When an urge hits',
      body: 'Tap Resist, on any tab. A 90-second timer starts straight away: breathe, try your swap, then say whether it passed. Either answer is fine. If it is more than an urge, help is one tap away.' },

    { id: 'reminders', section: A, target: '[data-tour="reminders"]', title: 'Reminders and settings',
      body: 'Reminders (even with the app closed), sound, Calm mode, the design, and this tour.' },
    { id: 'sync', section: A, target: '[data-tour="sync"]', title: 'Keep it safe',
      body: 'Your data stays on this device. Turn on sync to back it up and use it on other devices.' },

    { id: 'go', section: 'Ready', tab: 'quests', title: 'Your first step',
      body: 'Log one quest today. That is all it takes to start.' },
  ];
}

const PAD = 8;
/** On screen at all (fixed elements included, which have no offsetParent). */
const shown = (el: Element | null): el is HTMLElement => !!el && el.getClientRects().length > 0;
/** The first element matching `sel` that is actually on screen (the phone and desktop navs share anchors). */
const find = (sel?: string): HTMLElement | null => {
  if (!sel) return null;
  for (const el of Array.from(document.querySelectorAll(sel))) if (shown(el)) return el as HTMLElement;
  return null;
};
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
  // Count only the parts this player has (no pacts yet → that step is skipped and not counted).
  const avail = steps.filter((s) => !s.target || (typeof document !== 'undefined' && document.querySelector(s.target)));
  const pos = Math.max(1, avail.indexOf(step) + 1);
  const smooth = !reducedMotion();

  const dir = useRef<1 | -1>(1);
  const measure = useCallback(() => {
    const el = find(step.target);
    setRect(el ? el.getBoundingClientRect() : null);
  }, [step.target]);

  // Go to the step's tab, then bring its target into view.
  useLayoutEffect(() => {
    if (step.tab) onTab(step.tab);
    setRect(null);
    let raf = 0;
    const t = setTimeout(() => {
      const el = find(step.target);
      // Not there for this player yet (e.g. no pacts): move on the way we were going.
      if (step.target && !el) {
        const j = i + dir.current;
        if (j >= 0 && j < steps.length) setI(j);
        else dir.current = (dir.current * -1) as 1 | -1;
        return;
      }
      if (el) {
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

  const next = () => {
    dir.current = 1;
    if (last) onDone(true);
    else setI(i + 1);
  };
  const back = () => {
    dir.current = -1;
    if (i > 0) setI(i - 1);
  };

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
          {step.section} · {pos} of {avail.length}
        </p>
        <h2 id="tour-title" className="mt-1 pr-6 font-serif text-lg font-bold leading-snug text-slate-100">{step.title}</h2>
        <p id="tour-body" className="mt-1.5 text-sm leading-relaxed text-slate-300">{step.body}</p>
        <div className="mt-4 flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10" aria-hidden>
            <div className={`h-full rounded-full bg-gradient-to-r from-[#aa7c11] to-[#d4af37] ${smooth ? 'transition-[width] duration-300' : ''}`} style={{ width: `${(pos / avail.length) * 100}%` }} />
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
