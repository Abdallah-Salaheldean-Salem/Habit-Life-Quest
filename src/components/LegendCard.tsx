/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { BookOpen, Eye, Lock, Sparkles, X } from 'lucide-react';
import { UserClass } from '../types';
import { CLASS_LOOKS, resolveLook } from '../data/classHeroes';
import { LegendProgress, LegendTiers, Tier, Track, metricLabel } from '../utils/legends';
import ClassHero, { HeroGear } from './ClassHero';

const ROMAN = ['I', 'II', 'III', 'IV'];

/**
 * Your hero's legend: the hero drawn at their current chapters, the chapter's
 * line of story, and the three upgrades with what earns the next step.
 * Peek shows the hero as they will look with the next piece (or the next
 * chapter), so there is always something concrete to chase.
 */

/** What is left to reach `target`, said the way a player would. */
const gapText = (track: Track, value: number, target: number) =>
  track.metric.kind === 'rank' ? `reach ${metricLabel(track.metric)} ${target}` : `${target - value} more ${metricLabel(track.metric)}`;

type Peek = { kind: 'piece'; index: number } | { kind: 'chapter' } | null;

/** How far a track is through its current step, 0–1. */
const stepProgress = (value: number, tier: Tier, steps: readonly number[], next: number | null) => {
  if (next === null) return 1;
  const prev = tier === 0 ? 0 : steps[tier - 1];
  return Math.max(0, Math.min(1, (value - prev) / (next - prev)));
};
export default function LegendCard({
  progress,
  userClass,
  heroLook,
  fire = 0,
  gear,
  aura,
}: {
  progress: LegendProgress | null;
  userClass: UserClass;
  heroLook: string;
  /** The Starting Fire beside the hero (see utils/journey). */
  fire?: number;
  gear?: HeroGear | null;
  aura?: string | null;
}) {
  const look = resolveLook(userClass, heroLook);
  const [peek, setPeek] = useState<Peek>(null);

  if (!progress) {
    const def = CLASS_LOOKS[userClass][0];
    return (
      <div id="legend-card" className="mb-6 rounded-xl border border-[#d4af37]/20 bg-[#15152a] p-4 sm:p-6">
        <h3 className="flex items-center gap-1.5 font-serif text-sm uppercase tracking-widest text-[#d4af37]">
          <BookOpen className="h-4 w-4" /> Legend
        </h3>
        <p className="mt-2 font-serif text-sm italic leading-relaxed text-slate-400">
          The {look.name}'s legend is still being written. The {def.name} already has one — switch looks in Edit Character to begin it.
        </p>
      </div>
    );
  }

  const { legend, tracks, chapter } = progress;
  // The open upgrade closest to its next piece gets an "almost there" nudge.
  const open = tracks.map((t, i) => ({ i, p: stepProgress(t.value, t.tier, t.track.steps, t.next) })).filter(({ i }) => tracks[i].next !== null);
  const closest = open.length ? open.reduce((a, b) => (b.p > a.p ? b : a)).i : -1;
  const nextChapter = chapter < 3 ? ((chapter + 1) as Tier) : null;

  let peekTiers: LegendTiers | null = null;
  let peekTitle = '';
  let peekLines: string[] = [];
  if (peek?.kind === 'piece') {
    const t = tracks[peek.index];
    if (t.next !== null) {
      peekTiers = progress.tiers.map((x, i) => (i === peek.index ? Math.min(3, x + 1) : x)) as LegendTiers;
      peekTitle = t.track.names[t.tier + 1];
      peekLines = [`${gapText(t.track, t.value, t.next)} to unlock`];
    }
  } else if (peek?.kind === 'chapter' && nextChapter !== null) {
    peekTiers = progress.tiers.map((x) => Math.max(x, nextChapter)) as LegendTiers;
    peekTitle = `Chapter ${ROMAN[nextChapter]} · ${legend.chapters[nextChapter]}`;
    peekLines = tracks
      .filter((t) => t.tier < nextChapter)
      .map((t) => `${t.track.names[nextChapter]}: ${gapText(t.track, t.value, t.track.steps[nextChapter - 1])}`);
  }

  return (
    <div id="legend-card" className="mb-6 rounded-xl border border-[#d4af37]/20 bg-[#15152a] p-4 shadow-[0_0_15px_rgba(212,175,55,0.05)] sm:p-6">
      <div className="mb-4 flex items-start justify-between gap-3 border-b border-white/5 pb-3">
        <div className="min-w-0">
          <h3 className="flex items-center gap-1.5 font-serif text-sm uppercase tracking-widest text-[#d4af37]">
            <BookOpen className="h-4 w-4" /> Legend
          </h3>
          <p className="mt-0.5 font-serif text-sm italic" style={{ color: look.light }}>
            {legend.title}
          </p>
        </div>
        <span className="shrink-0 rounded-md border border-[#d4af37]/40 px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-wider text-[#d4af37]">
          Chapter {ROMAN[chapter]}
        </span>
      </div>

      {peekTiers ? (
        <div id="legend-peek" role="region" aria-label="Peek at what you are unlocking" className="mb-1 rounded-xl border border-[#d4af37]/30 bg-[#0d0d1c] p-3 animate-fade-in">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 font-mono text-[9px] font-bold uppercase tracking-widest text-[#d4af37]">
              <Sparkles className="h-3 w-3" /> {peek?.kind === 'chapter' ? 'The hero you are becoming' : 'Your next piece'}
            </p>
            <button onClick={() => setPeek(null)} aria-label="Close peek" className="rounded p-1 text-slate-500 hover:text-slate-200 cursor-pointer">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-1 flex items-end justify-center gap-2">
            <div className="text-center">
              <ClassHero cls={userClass} look={heroLook} fire={fire} gear={gear} tiers={progress.tiers} className="w-20 sm:w-24 aspect-[2/3] opacity-60 grayscale-[40%]" title="Now" />
              <p className="font-mono text-[8px] uppercase tracking-widest text-slate-500">Now</p>
            </div>
            <span className="mb-16 font-serif text-xl text-[#d4af37]/70" aria-hidden="true">→</span>
            <div className="text-center">
              <div key={JSON.stringify(peekTiers)} className="hq-reveal rounded-lg" style={{ boxShadow: `0 0 28px ${look.color}33` }}>
                <ClassHero cls={userClass} look={heroLook} fire={fire} gear={gear} tiers={peekTiers} idle className="w-28 sm:w-32 aspect-[2/3]" title={peekTitle} />
              </div>
              <p className="font-mono text-[8px] font-bold uppercase tracking-widest" style={{ color: look.light }}>Soon</p>
            </div>
          </div>
          <p className="mt-2 text-center font-serif text-base font-bold" style={{ color: look.light }}>{peekTitle}</p>
          {peek?.kind === 'chapter' && nextChapter !== null ? (
            <p className="mt-0.5 text-center font-serif text-[13px] italic leading-snug text-slate-300">{legend.lines[nextChapter]}</p>
          ) : null}
          <ul className="mt-1.5 space-y-0.5 text-center">
            {peekLines.map((line) => (
              <li key={line} className="font-mono text-[9px] uppercase tracking-wider text-slate-400">{line}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className={`flex gap-4 ${peekTiers ? 'hidden' : ''}`}>
        <ClassHero cls={userClass} look={heroLook} fire={fire} gear={gear} aura={aura} tiers={progress.tiers} idle className="w-24 sm:w-32 aspect-[2/3] shrink-0" title={`${look.name}, ${legend.chapters[chapter]}`} />
        <div className="min-w-0 flex-1">
          <p className="font-serif text-lg font-bold uppercase tracking-[0.12em]" style={{ color: look.light }}>
            {legend.chapters[chapter]}
          </p>
          <p className="mt-1 font-serif text-[13px] italic leading-snug text-slate-300">{legend.lines[chapter]}</p>

          {/* The four chapters */}
          <ol className="mt-3 flex flex-wrap gap-1" aria-label="Chapters">
            {legend.chapters.map((name, i) => (
              <li
                key={name}
                aria-current={i === chapter ? 'step' : undefined}
                className={`rounded px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-wider ${
                  i < chapter ? 'text-slate-400' : i === chapter ? 'bg-[#d4af37]/15 text-[#d4af37]' : 'text-slate-600'
                }`}
              >
                {ROMAN[i]} · {name}
              </li>
            ))}
          </ol>
          {nextChapter !== null ? (
            <button
              onClick={() => setPeek({ kind: 'chapter' })}
              className="hq-shine mt-3 flex items-center gap-1.5 rounded-md border border-[#d4af37]/40 bg-[#d4af37]/10 px-2.5 py-1.5 font-mono text-[9px] font-bold uppercase tracking-widest text-[#d4af37] hover:bg-[#d4af37]/20 cursor-pointer"
            >
              <Eye className="h-3 w-3" /> Peek at Chapter {ROMAN[nextChapter]}
            </button>
          ) : null}
        </div>
      </div>

      {/* The three upgrades, each earned its own way */}
      <ul className="mt-4 space-y-3" aria-label="Upgrades">
        {tracks.map(({ track, tier, value, next }, i) => {
          const pct = Math.max(next === null ? 100 : 4, stepProgress(value, tier, track.steps, next) * 100);
          const isClosest = i === closest;
          return (
            <li key={track.id} data-track={track.id} className={isClosest ? '-mx-2 rounded-lg border px-2 py-1.5' : ''} style={isClosest ? { borderColor: `${look.color}55`, backgroundColor: `${look.color}0d` } : undefined}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="min-w-0 truncate">
                  {isClosest ? (
                    <span className="hq-pulse mr-1.5 inline-block rounded bg-[#d4af37]/15 px-1 align-middle font-mono text-[8px] font-bold uppercase tracking-wider text-[#d4af37]">
                      {pct >= 75 ? 'Almost there' : 'Closest unlock'}
                    </span>
                  ) : null}
                  <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-slate-500">{track.label} </span>
                  <span className="font-serif text-sm" style={{ color: tier ? look.light : '#cbd5e1' }}>
                    {track.names[tier]}
                  </span>
                </span>
                <span className="flex shrink-0 gap-0.5" aria-label={`Chapter ${ROMAN[tier]} of IV`}>
                  {[0, 1, 2, 3].map((i) => (
                    <span key={i} className="h-1.5 w-3 rounded-sm" style={{ backgroundColor: i <= tier ? look.color : '#1e293b' }} />
                  ))}
                </span>
              </div>
              <div className="mt-1 h-1 overflow-hidden rounded bg-[#1a1a2e]">
                <div className="h-full rounded transition-[width] duration-700" style={{ width: `${pct}%`, backgroundColor: next === null ? '#d4af37' : look.color }} />
              </div>
              <p className="mt-0.5 flex items-center gap-1 font-mono text-[9px] uppercase tracking-wider text-slate-500">
                {next === null ? (
                  <span className="text-[#d4af37]">Complete</span>
                ) : (
                  <>
                    <Lock className="h-2.5 w-2.5 shrink-0" />
                    <span className="min-w-0 truncate">{track.names[tier + 1]}: {value} / {next} {metricLabel(track.metric)}</span>
                    <button
                      onClick={() => setPeek({ kind: 'piece', index: i })}
                      aria-label={`Peek at ${track.names[tier + 1]}`}
                      className="ml-auto flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 font-bold text-slate-300 hover:text-[#d4af37] cursor-pointer"
                    >
                      <Eye className="h-3 w-3" /> Peek
                    </button>
                  </>
                )}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
