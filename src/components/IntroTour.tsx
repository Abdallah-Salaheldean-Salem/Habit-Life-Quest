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

/** The walk-through a new hero gets right after naming themselves and picking a class: every tab, every part. */
export function tourSteps(name: string, cls: UserClass): TourStep[] {
  const C = 'Character tab';
  const Q = 'Quests tab';
  const G = 'Growth tab';
  const A = 'Anywhere';
  return [
    { id: 'welcome', section: 'Welcome', tab: 'character', title: `Welcome, ${name} the ${CLASSES[cls].name}`,
      body: 'Habit Quest turns the small things you do every day into a legend. Here is everything in the app: three tabs and a few tools. About two minutes.' },

    { id: 'tab-character', section: C, tab: 'character', target: '[data-tour="tab-character"]', title: 'Character: who you are becoming',
      body: 'Your hero, your progress and everything you have earned. Switch tabs here any time.' },
    { id: 'hero', section: C, tab: 'character', target: '[data-testid="hero-banner"], #character-panel', title: 'Your hero',
      body: 'Every quest earns XP in one of five areas: Body, Mind, Career, Spirit and Hobby. Level up and your hero grows. The pencil edits your name, class and look.' },
    { id: 'balance', section: C, tab: 'character', target: '#balance-panel', title: 'Balance',
      body: 'Where your effort goes, over 7 days, 30 days or all time. A lopsided shape shows what you are neglecting.' },
    { id: 'achievements', section: C, tab: 'character', target: '#achievements-panel', title: 'Achievements',
      body: 'Milestones for showing up: first steps, streaks, levels and more.' },
    { id: 'legend', section: C, tab: 'character', target: '#legend-card', title: 'Your legend',
      body: 'Your class has a four-chapter story. Each piece of your hero unlocks as you build habits. Tap Peek to see what is coming.' },
    { id: 'armory', section: C, tab: 'character', target: '#armory', title: 'The Armory',
      body: 'Weapons, armour, cloaks and charms, each earned by a real habit and never bought. Equip them to change your look. Gear gives boons: Might, Fortune, Ward and Resolve add bonus XP.' },
    { id: 'renown', section: C, tab: 'character', target: '#renown-card', title: 'Renown and the Ghost Duel',
      body: 'Each week you race your own last week. Beat your ghost to earn Renown, which never goes down. Choose a Vow early in the week to set the challenge.' },
    { id: 'buddy', section: C, tab: 'character', target: '#buddy-card', title: 'Your buddy',
      body: "Link up with one friend by Character ID. You each see the other's hero and whether they showed up today, and can send one cheer a day. Nothing else is shared." },
    { id: 'identity', section: C, tab: 'character', target: '#identity-card', title: 'Who you are becoming',
      body: 'Each quest is a vote for the person you want to be. Your votes add up here.' },
    { id: 'recap', section: C, tab: 'character', target: '#weekly-recap', title: 'Weekly recap',
      body: 'Every Sunday: your week in one card, with your best day, your streak and what to try next.' },
    { id: 'chronicle', section: C, tab: 'character', target: '#chronicle-panel', title: 'Chronicle',
      body: 'Every day you have logged, as a calendar. Tap a day to replay it. Streak shields protect a missed day.' },

    { id: 'tab-quests', section: Q, tab: 'quests', target: '[data-tour="tab-quests"]', title: 'Quests: what you do each day',
      body: 'Your habits live here. This is where you log them.' },
    { id: 'fire', section: Q, tab: 'quests', target: '#journey-card', title: 'Your first week: the Starting Fire',
      body: 'Five small steps that get you going. Each one tells you what to do today and what you earn.' },
    { id: 'views', section: Q, tab: 'quests', target: '[data-tour="quest-views"]', title: 'Tree, Paths and List',
      body: 'Tree: tap a node to make it a quest. Paths: ready-made plans, or forge your own. List: your quests. Tap the check, or swipe right on a phone, to log one. On a hard day the minimum version counts.' },
    { id: 'pacts', section: Q, tab: 'quests', target: '#pacts', title: 'Pacts',
      body: 'Set your own rule for a quest, like "if I miss, I do ten push-ups". Your words, your rule.' },
    { id: 'dawn', section: Q, tab: 'quests', target: '[data-tour="dawn"]', title: 'Dawn Ritual',
      body: 'A short morning checklist. Finish it and the rest of the day earns bonus XP.' },
    { id: 'campfire', section: Q, tab: 'quests', target: '[data-tour="campfire"]', title: 'The Campfire',
      body: 'Your evening: one line about what went well banks the day, even if nothing else did.' },
    { id: 'mvd', section: Q, tab: 'quests', target: '[data-tour="mvd"]', title: 'Minimum Viable Day',
      body: 'Six tiny daily pillars in one tap, for when you want a simple, complete day.' },
    { id: 'season', section: Q, tab: 'quests', target: '[data-tour="season"]', title: 'Season Loadout',
      body: 'A ready-made set of quests for a 12-week focus.' },
    { id: 'ledger', section: Q, tab: 'quests', target: '[data-tour="stats"], #ledger-stats-panel', title: 'Your ledger',
      body: 'Your streak and what you’re tracking, at a glance. On the new design, tap a tile to open it.' },

    { id: 'tab-growth', section: G, tab: 'growth', target: '[data-tour="tab-growth"]', title: 'Growth: what you want less of',
      body: 'Habits to break and the person you are growing into.' },
    { id: 'shadows', section: G, tab: 'growth', target: '#shadow-lairs', title: 'Name your shadows',
      body: 'Something you want less of, like scrolling or sugar, becomes a shadow. Give it a form, find what it gives you, and pick a swap.' },
    { id: 'debuffs', section: G, tab: 'growth', target: '#debuffs-panel', title: 'Map it first',
      body: 'Log when and where an urge hits for two weeks before you fight it. Write a plan for a slip. Need help now? Support is always one tap away here.' },
    { id: 'traits', section: G, tab: 'growth', target: '#traits-panel', title: 'Traits',
      body: 'Pick a facet of who you want to be, tie it to habits you already do, and check in once a week.' },

    { id: 'resist', section: A, tab: 'growth', target: '#resist-fab, #resist-btn', title: 'When an urge hits, Resist',
      body: 'On every tab. Tap Resist and breathe for 90 seconds. Urges rise and fall like a wave. Ride it out and the shadow weakens.' },
    { id: 'reminders', section: A, target: '[data-tour="reminders"]', title: 'Reminders and settings',
      body: 'Turn on reminders, even when the app is closed. Sound, Calm mode, theme and this tour live here too.' },
    { id: 'sync', section: A, target: '[data-tour="sync"]', title: 'Keep it safe',
      body: 'Your data stays on this device. Sync backs it up and lets you play on other devices with a Character ID.' },

    { id: 'go', section: 'Ready', tab: 'quests', title: 'Strike the flint',
      body: 'Your first step: pick one quest and log it today. That lights your Starting Fire.' },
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
