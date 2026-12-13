/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Trophy, Ghost } from 'lucide-react';
import { RANKS, rankFor, Vow } from '../utils/armory';
import { VOW_TEXT, liveDuel } from '../utils/renown';

/**
 * Renown: a rank earned by consistency that never goes down, and the weekly
 * Ghost Duel against your own last week, with a Vow that sets the rules.
 */
export default function RenownCard({
  renown,
  parts,
  duelWins,
  live,
  vow,
  canVow,
  onVow,
}: {
  renown: number;
  parts: { active: number; perfect: number; duels: number };
  duelWins: number;
  live: ReturnType<typeof liveDuel>;
  vow: Vow | undefined;
  canVow: boolean;
  onVow: (v: Vow | null) => void;
}) {
  const rank = rankFor(renown);
  const next = RANKS.find((r) => r.at > renown) ?? null;
  const pct = next ? ((renown - rank.at) / (next.at - rank.at)) * 100 : 100;
  const rule = VOW_TEXT[vow ?? 'steady'];
  const isDays = vow === 'defensive';
  const meV = isDays ? live.me.days : live.me.xp;
  const ghV = isDays ? live.ghost.days : live.ghost.xp;
  const max = Math.max(1, meV, ghV, isDays ? live.ghostTotal.days : live.ghostTotal.xp);
  const day = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][live.dayIndex];

  return (
    <section id="renown-card" aria-label="Renown" className="mb-6 rounded-xl border border-[#d4af37]/20 bg-[#15152a] p-4 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-1.5 font-serif text-sm uppercase tracking-widest text-[#d4af37]"><Trophy className="h-4 w-4" /> Renown</h3>
          <p className="mt-1 font-serif text-xl font-bold text-slate-100">{rank.name} <span className="font-mono text-xs font-normal text-slate-400">· {renown} LP</span></p>
        </div>
        <p className="shrink-0 text-right font-mono text-[9px] uppercase tracking-widest text-slate-500">{duelWins} {duelWins === 1 ? 'duel' : 'duels'} won</p>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded bg-[#1a1a2e]">
        <div className="h-full rounded bg-gradient-to-r from-[#aa7c11] to-[#d4af37]" style={{ width: `${Math.max(3, pct)}%` }} />
      </div>
      <p className="mt-1 font-mono text-[9px] uppercase tracking-widest text-slate-500">
        {next ? `${next.at - renown} LP to ${next.name}` : 'The highest rank'} · never goes down
      </p>
      <p className="mt-1 text-[11px] text-slate-400">+{parts.active} from days you showed up · +{parts.perfect} from perfect days · +{parts.duels} from duels</p>

      <div className="mt-4 rounded-lg border border-white/5 bg-[#0d0d1c] p-3" id="ghost-duel">
        <p className="flex items-center gap-1.5 font-mono text-[9px] font-bold uppercase tracking-widest text-slate-300"><Ghost className="h-3 w-3" /> Ghost Duel · you vs your last week</p>
        <p className="mt-0.5 text-[11px] text-slate-400">{rule.name}: {rule.rule.toLowerCase()} · win +{rule.lp} LP</p>
        {[
          { who: 'You', v: meV, color: '#d4af37' },
          { who: `Ghost by ${day}`, v: ghV, color: '#64748b' },
        ].map((r) => (
          <div key={r.who} className="mt-2">
            <p className="flex justify-between font-mono text-[9px] uppercase tracking-widest text-slate-500"><span>{r.who}</span><span className="text-slate-300">{r.v} {isDays ? 'days' : 'XP'}</span></p>
            <div className="mt-0.5 h-2 overflow-hidden rounded bg-[#1a1a2e]"><div className="h-full rounded" style={{ width: `${(r.v / max) * 100}%`, backgroundColor: r.color }} /></div>
          </div>
        ))}
        <p className={`mt-2 font-serif text-sm italic ${live.leading ? 'text-emerald-300' : 'text-slate-400'}`}>
          {live.leading ? 'You’re ahead of your ghost.' : `Your ghost finished last week on ${isDays ? `${live.ghostTotal.days} days` : `${live.ghostTotal.xp} XP`}. Catch it.`}
        </p>

        <div className="mt-3 border-t border-white/5 pt-2">
          <p className="font-mono text-[9px] uppercase tracking-widest text-slate-500">This week’s Vow {canVow ? '· choose by Tuesday' : '· sworn'}</p>
          <div role="radiogroup" aria-label="Weekly Vow" className="mt-1.5 grid grid-cols-3 gap-1">
            {(['steady', 'aggressive', 'defensive'] as const).map((k) => {
              const on = (vow ?? 'steady') === k;
              return (
                <button key={k} type="button" role="radio" aria-checked={on} disabled={!canVow && !on} onClick={() => onVow(k === 'steady' ? null : k)}
                  className={`rounded-md border px-1.5 py-1.5 text-left disabled:opacity-35 cursor-pointer disabled:cursor-default ${on ? 'border-[#d4af37]/60 bg-[#d4af37]/10' : 'border-white/10'}`}>
                  <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-slate-200">{VOW_TEXT[k].name}</p>
                  <p className="text-[10px] leading-tight text-slate-500">{VOW_TEXT[k].rule} · +{VOW_TEXT[k].lp}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
