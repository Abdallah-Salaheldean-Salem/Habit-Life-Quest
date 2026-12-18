/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Compass, X } from 'lucide-react';
import ClassHero from './ClassHero';
import { CLASSES, Quest, QuestDraft, STATS, StatType, UserClass } from '../types';

/** Tiny first quests: small enough to do today, whatever kind of day it is. */
export const STARTERS: QuestDraft[] = [
  { title: 'Drink a glass of water', stat: 'body', difficulty: 'easy', type: 'daily', target: 1,
    intention: { cue: 'when I wake up', location: 'the kitchen', minVersion: 'a few sips' } },
  { title: 'Read one page', stat: 'mind', difficulty: 'easy', type: 'daily', target: 1,
    intention: { cue: 'before bed', location: 'my bed', minVersion: 'one paragraph' } },
  { title: 'Walk for 5 minutes', stat: 'body', difficulty: 'easy', type: 'daily', target: 1,
    intention: { cue: 'after lunch', location: 'outside', minVersion: 'to the door and back' } },
  { title: 'Two-minute tidy', stat: 'spirit', difficulty: 'easy', type: 'daily', target: 1,
    intention: { cue: 'after dinner', location: 'my room', minVersion: 'put away one thing' } },
];

/** A quest the player names themselves counts toward their class's bonus area. */
export function ownQuest(title: string, cls: UserClass): QuestDraft {
  return {
    title: title.trim().slice(0, 60), stat: CLASSES[cls].bonusStat, difficulty: 'easy', type: 'daily', target: 1,
    intention: { cue: 'once today', location: 'wherever I am', minVersion: 'the smallest version' },
  };
}

const STEPS = 4;

/**
 * A short first-run introduction, right after a hero is made: why this app,
 * one first quest, how showing up and logging work, then explore or take the
 * full tour. The 27-step tour stays optional and replayable.
 */
export default function QuickIntro({
  name,
  cls,
  look,
  quests,
  isLoggedToday,
  onAddQuest,
  onLog,
  onExplore,
  onTour,
}: {
  name: string;
  cls: UserClass;
  look?: string;
  /** Active quests (the first one is "your first quest"). */
  quests: Quest[];
  isLoggedToday: (questId: string) => boolean;
  onAddQuest: (q: QuestDraft) => void;
  onLog: (q: Quest) => void;
  onExplore: () => void;
  onTour: () => void;
}) {
  const [i, setI] = useState(0);
  const [own, setOwn] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const mainRef = useRef<HTMLButtonElement>(null);

  // The quest this intro is about: the one just picked, or one already on the board.
  const first = quests.find((q) => q.active && q.title === picked) ?? quests.find((q) => q.active && q.type !== 'milestone') ?? null;
  const logged = first ? isLoggedToday(first.id) : false;
  const bonus = CLASSES[cls].bonusStat;

  useEffect(() => {
    mainRef.current?.focus({ preventScroll: true });
  }, [i]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onExplore();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onExplore]);

  const add = (q: QuestDraft) => {
    onAddQuest(q);
    setPicked(q.title);
    setI(2);
  };

  const primary = 'inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#aa7c11] to-[#d4af37] px-5 py-3 font-sans text-xs font-bold uppercase tracking-widest text-[#050510] cursor-pointer disabled:opacity-40';
  const secondary = 'inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#d4af37]/40 px-5 py-3 font-sans text-xs font-bold uppercase tracking-widest text-[#f3e5ab] hover:bg-[#d4af37]/10 cursor-pointer';
  const quiet = 'font-mono text-[10px] uppercase tracking-widest text-slate-500 hover:text-slate-300 cursor-pointer';
  const statDot = (s: StatType) => <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: STATS[s].color }} />;

  return (
    <div className="fixed inset-0 z-[88] flex items-center justify-center bg-[#050510]/90 p-4 backdrop-blur-sm" data-intro-step={i + 1}>
      <div role="dialog" aria-modal="true" aria-labelledby="intro-title" className="relative w-full max-w-md rounded-2xl border border-[#d4af37]/35 bg-[#15152a] p-5 shadow-2xl sm:p-6 animate-fade-in" key={i}>
        <button type="button" onClick={onExplore} aria-label="Skip the introduction" className="absolute right-3 top-3 rounded p-1.5 text-slate-500 hover:text-slate-200 cursor-pointer">
          <X className="h-4 w-4" />
        </button>
        <div className="flex gap-1.5 pr-8" aria-label={`Step ${i + 1} of ${STEPS}`} role="img">
          {Array.from({ length: STEPS }, (_, n) => (
            <span key={n} className={`h-1 flex-1 rounded-full ${n <= i ? 'bg-[#d4af37]' : 'bg-white/10'}`} />
          ))}
        </div>

        {i === 0 && (
          <>
            <ClassHero cls={cls} look={look} bust backdrop={false} className="mx-auto mt-5 h-24 w-24 rounded-full border border-[#d4af37]/40 bg-[#0c0c1b]" title={name} />
            <h2 id="intro-title" className="mt-4 text-center font-serif text-2xl font-bold text-slate-100">Welcome, {name}</h2>
            <p className="mt-3 text-center text-[15px] leading-relaxed text-slate-300">
              Habit Quest is a space to build habits <b className="text-[#f3e5ab]">at your own pace</b>. Small steps count. A missed day never takes away what you've built.
            </p>
            <div className="mt-6 flex flex-col items-center gap-3">
              <button ref={mainRef} type="button" onClick={() => setI(1)} className={primary}>Let's begin <ArrowRight className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={onExplore} className={quiet}>Skip, I'll look around</button>
            </div>
          </>
        )}

        {i === 1 && (
          <>
            <h2 id="intro-title" className="mt-5 font-serif text-xl font-bold text-slate-100">{first ? 'Your first quest' : 'Pick your first quest'}</h2>
            {first ? (
              <>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">This is already on your board. One quest is all you need to start.</p>
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/10 bg-[#0d0d1c] px-4 py-3 text-sm text-slate-100" data-first-quest>
                  {statDot(first.stat)} {first.title}
                </div>
                <button ref={mainRef} type="button" onClick={() => setI(2)} className={`mt-6 w-full ${primary}`}>Next <ArrowRight className="h-3.5 w-3.5" /></button>
              </>
            ) : (
              <>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">Start smaller than feels worthy. Something you could do even on a bad day.</p>
                <ul className="mt-4 grid gap-2" aria-label="Starter quests">
                  {STARTERS.map((q, n) => (
                    <li key={q.title}>
                      <button ref={n === 0 ? mainRef : undefined} type="button" onClick={() => add(q)} data-starter={q.title}
                        className="flex w-full items-center gap-2.5 rounded-xl border border-white/10 bg-[#0d0d1c] px-4 py-3 text-left text-sm text-slate-100 hover:border-[#d4af37]/50 cursor-pointer">
                        {statDot(q.stat)}
                        <span className="flex-1">{q.title}</span>
                        <span className="font-mono text-[9px] uppercase tracking-widest text-slate-500">{STATS[q.stat].name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (own.trim()) add(ownQuest(own, cls)); }}>
                  <input value={own} onChange={(e) => setOwn(e.target.value)} maxLength={60} placeholder="Or write your own" aria-label="Your own first quest"
                    className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#0d0d1c] px-3 py-2.5 text-sm outline-none focus:border-[#d4af37]/60" />
                  <button type="submit" disabled={!own.trim()} className={`${secondary} px-4 disabled:opacity-40`}>Add</button>
                </form>
                <p className="mt-1.5 text-[11px] text-slate-500">Your own quest counts toward {STATS[bonus].name}, your class's bonus area.</p>
                <button type="button" onClick={() => setI(2)} className={`mt-4 w-full text-center ${quiet}`}>Not now</button>
              </>
            )}
          </>
        )}

        {i === 2 && (
          <>
            <h2 id="intro-title" className="mt-5 font-serif text-xl font-bold text-slate-100">Show up, then log it</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Each day you do a quest, tap its check to log it. That's showing up, and it's what grows your hero. On a hard day, the smallest version still counts.
            </p>
            {first ? (
              <div className="mt-4 flex items-center gap-3 rounded-xl border border-white/10 bg-[#0d0d1c] px-4 py-3" data-log-row>
                <button ref={mainRef} type="button" onClick={() => !logged && onLog(first)} aria-pressed={logged} aria-label={logged ? `${first.title}: logged today` : `Log ${first.title}`}
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 cursor-pointer ${logged ? 'border-emerald-400 bg-emerald-500 text-[#04120c]' : 'border-slate-500 hover:border-emerald-400'}`}>
                  {logged && <Check className="h-4 w-4" />}
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-slate-100">{first.title}</p>
                  <p className="text-[11px] text-slate-500">{logged ? 'Logged today. Your Starting Fire is lit.' : 'Done it already today? Tap the circle.'}</p>
                </div>
              </div>
            ) : (
              <p className="mt-4 rounded-xl border border-dashed border-white/10 px-4 py-3 text-sm text-slate-400">When you add a quest, it shows a circle like this: ◯. Tap it when it's done.</p>
            )}
            <p className="mt-3 text-[12px] leading-relaxed text-slate-400">Not done yet? That's fine. Come back when you've done it. A phone reminder can nudge you; turn it on any time.</p>
            <button ref={first ? undefined : mainRef} type="button" onClick={() => setI(3)} className={`mt-6 w-full ${primary}`}>Next <ArrowRight className="h-3.5 w-3.5" /></button>
          </>
        )}

        {i === 3 && (
          <>
            <ClassHero cls={cls} look={look} bust backdrop={false} className="mx-auto mt-5 h-20 w-20 rounded-full border border-[#d4af37]/40 bg-[#0c0c1b]" title={name} />
            <h2 id="intro-title" className="mt-4 text-center font-serif text-xl font-bold text-slate-100">You're ready</h2>
            <p className="mt-2 text-center text-sm leading-relaxed text-slate-300">
              That's all you need. Look around on your own, or let us show you every part of the app.
            </p>
            <div className="mt-6 grid gap-2.5">
              <button ref={mainRef} type="button" onClick={onExplore} className={primary}>Explore the app</button>
              <button type="button" onClick={onTour} className={secondary}><Compass className="h-3.5 w-3.5" /> Take the full tour</button>
            </div>
            <p className="mt-3 text-center text-[11px] text-slate-500">The full tour is always in the ⋯ menu (the compass on a computer).</p>
          </>
        )}
      </div>
    </div>
  );
}
