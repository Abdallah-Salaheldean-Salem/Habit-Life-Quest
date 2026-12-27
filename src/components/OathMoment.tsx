/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { UserClass } from '../types';
import { resolveLook } from '../data/classHeroes';
import { LegendProgress } from '../utils/legends';
import { burst, playSfx, buzz } from '../utils/feedback';
import ClassHero from './ClassHero';

/** Full-screen moment when a new player finishes the Starting Fire. */
export default function OathMoment({
  progress,
  grantTrack,
  userClass,
  heroLook,
  onClose,
}: {
  progress: LegendProgress | null;
  grantTrack: number | null;
  userClass: UserClass;
  heroLook: string;
  onClose: () => void;
}) {
  const look = resolveLook(userClass, heroLook);
  const piece = progress && grantTrack !== null ? progress.tracks[grantTrack] : null;

  useEffect(() => {
    const t = setTimeout(() => {
      burst(window.innerWidth / 2, window.innerHeight * 0.4, ['#f97316', '#fdba74', '#fde68a', look.light], { count: 70, speed: 0.38, life: 1400, size: 2.8, up: true });
      playSfx('mastery');
      buzz([30, 50, 30]);
    }, 250);
    return () => clearTimeout(t);
  }, [look.light]);

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#050510]/90 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="oath-title" onClick={onClose}>
      <div className="w-full max-w-sm text-center animate-fade-in" onClick={(e) => e.stopPropagation()}>
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.3em] text-orange-300">The Starting Fire</p>
        <ClassHero cls={userClass} look={heroLook} tiers={progress?.tiers} fire={2} idle className="hq-reveal mx-auto mt-3 w-40 aspect-[2/3]" title={look.name} />
        <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.25em] text-slate-400">Five days done</p>
        <h2 id="oath-title" className="mt-1 font-serif text-2xl font-bold uppercase tracking-[0.14em] text-orange-300">
          Firekeeper
        </h2>
        <p className="mt-2 font-serif text-sm italic leading-relaxed text-slate-300">
          {piece
            ? `Your first legend piece is yours: ${piece.track.names[piece.tier]}. You’ve logged on five days. Keep going at your own pace.`
            : 'You’ve logged on five days. Keep going at your own pace.'}
        </p>
        <button
          onClick={onClose}
          className="mt-5 rounded-lg bg-gradient-to-r from-orange-600 to-amber-400 px-6 py-2.5 font-sans text-xs font-bold uppercase tracking-widest text-[#050510] transition-all hover:from-orange-500 hover:to-amber-300 cursor-pointer"
        >
          Continue
        </button>
      </div>
    </div>
  );
}
