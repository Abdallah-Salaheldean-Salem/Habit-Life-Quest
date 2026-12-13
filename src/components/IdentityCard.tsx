/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Fingerprint, Award } from 'lucide-react';
import { LedgerEntry, Quest, STATS } from '../types';
import { identityVotes, traitName } from '../utils/cure';

/**
 * Who you are becoming: every completion is a vote for an identity, and every
 * graduated habit is a trait the hero keeps for good.
 */
export default function IdentityCard({ quests, ledger }: { quests: Quest[]; ledger: LedgerEntry[] }) {
  const votes = identityVotes(quests, ledger).slice(0, 5);
  const traits = quests.filter((q) => q.graduatedOn);
  if (!votes.length && !traits.length) return null;
  const max = Math.max(1, ...votes.map((v) => v.votes));
  return (
    <section id="identity-card" aria-label="Who you are becoming" className="mb-6 rounded-xl border border-[#d4af37]/20 bg-[#15152a] p-4 sm:p-6">
      <h3 className="flex items-center gap-1.5 font-serif text-sm uppercase tracking-widest text-[#d4af37]">
        <Fingerprint className="h-4 w-4" /> Who you are becoming
      </h3>
      <ul className="mt-3 space-y-2.5">
        {votes.map((v) => (
          <li key={v.identity}>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-serif text-sm text-slate-100">“{v.identity}”</span>
              <span className="shrink-0 font-mono text-[10px] text-slate-400">{v.votes} {v.votes === 1 ? 'vote' : 'votes'}</span>
            </div>
            <div className="mt-1 h-1 overflow-hidden rounded bg-[#1a1a2e]">
              <div className="h-full rounded" style={{ width: `${(v.votes / max) * 100}%`, backgroundColor: STATS[v.stat].color }} />
            </div>
          </li>
        ))}
      </ul>
      {traits.length > 0 && (
        <div className="mt-4 border-t border-white/5 pt-3">
          <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-slate-500">Traits earned · habits that graduated</p>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {traits.map((q) => (
              <li key={q.id} title={`${q.title} · graduated ${q.graduatedOn}`} className="flex items-center gap-1 rounded-full border border-[#d4af37]/40 bg-[#d4af37]/10 px-2.5 py-1 text-xs text-[#f3e5ab]">
                <Award className="h-3 w-3" /> {traitName(q)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
