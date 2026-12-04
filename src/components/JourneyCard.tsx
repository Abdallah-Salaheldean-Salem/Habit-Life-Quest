/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Flame, Check, Lightbulb } from 'lucide-react';
import { UserClass } from '../types';
import { resolveLook } from '../data/classHeroes';
import { JOURNEY, JourneyState } from '../utils/journey';
import { LegendProgress, LegendTiers } from '../utils/legends';
import ClassHero from './ClassHero';

/**
 * The Starting Fire: a new player's five-step first week. Shows where they
 * are, what today's step asks and gives, a tip, and — from step four — a
 * glimpse of the legend piece the Oath will grant.
 */
export default function JourneyCard({
  journey,
  legend,
  grantTrack,
  userClass,
  heroLook,
}: {
  journey: JourneyState;
  legend: LegendProgress | null;
  /** The upgrade the Oath grants (or would grant today). */
  grantTrack: number | null;
  userClass: UserClass;
  heroLook: string;
}) {
  const look = resolveLook(userClass, heroLook);
  const done = journey.step >= JOURNEY.length;
  const current = JOURNEY[Math.min(journey.step, JOURNEY.length - 1)];
  // The tip for the step just reached (or the first one before you start).
  const tip = JOURNEY[Math.max(0, Math.min(journey.step, JOURNEY.length) - 1)].tip;

  // From "A glimpse" on, show the hero with the piece the Oath grants.
  const glimpse = legend && grantTrack !== null && journey.step >= 4;
  const grantTiers = glimpse ? (legend!.tiers.map((t, i) => (i === grantTrack ? Math.max(1, t) : t)) as LegendTiers) : null;
  const grantName = glimpse ? legend!.tracks[grantTrack!].track.names[1] : '';

  return (
    <section id="journey-card" aria-label="The Starting Fire" className="mb-6 overflow-hidden rounded-xl border border-orange-400/30 bg-gradient-to-br from-orange-500/10 via-[#15152a] to-[#15152a] p-4">
      <div className="flex gap-3">
        <ClassHero
          cls={userClass}
          look={heroLook}
          tiers={done ? legend?.tiers : grantTiers ?? legend?.tiers}
          fire={journey.fire}
          idle
          className={`w-20 aspect-[2/3] shrink-0 ${grantTiers && !done ? 'hq-reveal' : ''}`}
          title={grantTiers && !done ? `${look.name} with ${grantName}` : look.name}
        />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-mono text-[9px] font-bold uppercase tracking-widest text-orange-300">
            <Flame className="h-3 w-3" /> The Starting Fire · {done ? 'complete' : `step ${journey.step + 1} of 5`}
            {journey.step > 0 ? <span className="ml-1 rounded bg-orange-500/15 px-1 text-orange-200">{done ? 'Firekeeper' : 'Kindler'}</span> : null}
          </p>
          <h3 className="mt-0.5 font-serif text-lg font-bold text-slate-100">{done ? 'The Oath is sworn' : current.title}</h3>

          {/* five embers */}
          <ol className="mt-1.5 flex gap-1.5" aria-label="Journey steps">
            {JOURNEY.map((s, i) => (
              <li
                key={s.id}
                title={s.title}
                aria-label={`${s.title}${i < journey.step ? ', done' : ''}`}
                className={`flex h-5 w-5 items-center justify-center rounded-full border text-[9px] ${
                  i < journey.step
                    ? 'border-orange-400 bg-orange-500/80 text-[#050510] shadow-[0_0_8px_rgba(249,115,22,0.6)]'
                    : i === journey.step
                      ? 'hq-pulse border-orange-300/70 text-orange-200'
                      : 'border-white/10 text-slate-600'
                }`}
              >
                {i < journey.step ? <Check className="h-3 w-3" /> : i + 1}
              </li>
            ))}
          </ol>

          {done ? (
            <p className="mt-2 font-serif text-[13px] italic leading-snug text-slate-300">
              Five days lit. You are a <span className="not-italic font-bold text-orange-300">Firekeeper</span> now{grantName ? ` — and ${grantName} is yours.` : '.'}
            </p>
          ) : (
            <div className="mt-2 rounded-lg border border-white/5 bg-[#0d0d1c]/70 px-2.5 py-1.5">
              <p className="text-xs text-slate-200">{current.task}</p>
              <p className="mt-0.5 font-mono text-[9px] uppercase tracking-wider text-orange-300/90">Reward · {current.reward}</p>
            </div>
          )}
        </div>
      </div>

      {glimpse && !done ? (
        <p className="mt-2 font-mono text-[9px] uppercase tracking-wider text-[#d4af37]">
          ✦ One more day and the Oath grants your first legend piece: {grantName}
        </p>
      ) : null}

      <p className="mt-2.5 flex gap-1.5 border-t border-white/5 pt-2 text-[11px] leading-snug text-slate-400">
        <Lightbulb className="mt-0.5 h-3 w-3 shrink-0 text-orange-300/80" />
        <span>{tip}</span>
      </p>
    </section>
  );
}
