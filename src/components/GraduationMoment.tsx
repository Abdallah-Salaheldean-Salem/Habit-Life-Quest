/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { Award } from 'lucide-react';
import { Quest, STATS } from '../types';
import { identityOf, traitName } from '../utils/cure';
import { burst, playSfx, buzz } from '../utils/feedback';

/**
 * Graduation: a habit done so long it's now automatic becomes a permanent
 * trait. The player is offered the next challenge — raising the bar — or can
 * simply keep it as it is.
 */
export default function GraduationMoment({ quest, onRaise, onKeep }: { quest: Quest; onRaise: () => void; onKeep: () => void }) {
  const color = STATS[quest.stat].color;
  useEffect(() => {
    const t = setTimeout(() => {
      burst(window.innerWidth / 2, window.innerHeight * 0.4, ['#d4af37', '#f3e5ab', color], { count: 60, speed: 0.36, life: 1300, size: 2.8, up: true });
      playSfx('mastery');
      buzz([30, 50, 30]);
    }, 250);
    return () => clearTimeout(t);
  }, [color]);
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#050510]/90 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="grad-title">
      <div className="w-full max-w-sm text-center animate-fade-in">
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.3em] text-[#d4af37]">Graduation</p>
        <div className="mx-auto mt-4 flex h-20 w-20 items-center justify-center rounded-full border border-[#d4af37]/60 bg-[#d4af37]/10 shadow-[0_0_40px_rgba(212,175,55,0.3)] hq-reveal">
          <Award className="h-9 w-9 text-[#f3e5ab]" />
        </div>
        <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.25em] text-slate-400">“{quest.title}” is automatic now</p>
        <h2 id="grad-title" className="mt-1 font-serif text-2xl font-bold uppercase tracking-[0.12em]" style={{ color }}>
          {traitName(quest)}
        </h2>
        <p className="mt-2 font-serif text-sm italic leading-relaxed text-slate-300">
          It took real days to get here. It’s not a quest anymore — it’s who you are: “{identityOf(quest)}”. The trait is yours for good.
        </p>
        <div className="mt-5 grid gap-2">
          {quest.difficulty !== 'hard' && (
            <button type="button" onClick={onRaise} className="rounded-lg bg-gradient-to-r from-[#aa7c11] to-[#d4af37] px-6 py-2.5 font-sans text-xs font-bold uppercase tracking-widest text-[#050510] cursor-pointer">
              Raise the bar · make it {quest.difficulty === 'easy' ? 'normal' : 'hard'}
            </button>
          )}
          <button type="button" onClick={onKeep} className="rounded-lg border border-white/15 px-6 py-2.5 font-sans text-xs font-bold uppercase tracking-widest text-slate-200 cursor-pointer">
            Keep it as it is
          </button>
        </div>
      </div>
    </div>
  );
}
