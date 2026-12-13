/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ScrollText, Share2 } from 'lucide-react';
import { LedgerEntry, Quest, QuestPact } from '../types';
import { pactDue, pactMissedDays } from '../utils/cure';

/**
 * Pacts: contracts the player writes with themselves — the force they choose.
 * "If I miss my run twice in a row, I owe a 20-minute walk before anything fun."
 * When one comes due it says so plainly; paying it is honoured, never shamed.
 */
export default function PactsCard({
  quests,
  ledger,
  today,
  onSetPact,
  onPay,
}: {
  quests: Quest[];
  ledger: LedgerEntry[];
  today: string;
  onSetPact: (questId: string, pact: QuestPact | undefined) => void;
  onPay: (questId: string) => void;
}) {
  const dailies = quests.filter((q) => q.active && q.type === 'daily');
  const withPacts = dailies.filter((q) => q.pact);
  const due = withPacts.filter((q) => pactDue(q, ledger, today));
  const [open, setOpen] = useState(false);
  const [questId, setQuestId] = useState('');
  const [misses, setMisses] = useState<1 | 2 | 3>(2);
  const [owe, setOwe] = useState('');
  const [witness, setWitness] = useState('');

  const share = async (q: Quest) => {
    const text = `My pact: if I miss “${q.title}” ${q.pact!.misses === 1 ? 'a day' : `${q.pact!.misses} days in a row`}, I owe ${q.pact!.owe}. Hold me to it?`;
    try {
      if (navigator.share) await navigator.share({ text });
      else await navigator.clipboard.writeText(text);
    } catch {
      /* cancelled */
    }
  };

  if (!dailies.length) return null;

  return (
    <section id="pacts" aria-label="Pacts" className="mb-6 rounded-xl border border-orange-400/25 bg-[#17110c] p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 font-serif text-sm uppercase tracking-widest text-orange-200">
          <ScrollText className="h-4 w-4" /> Pacts
        </h3>
        <button type="button" onClick={() => setOpen((v) => !v)} className="rounded-md border border-orange-400/40 px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-wider text-orange-200 hover:bg-orange-500/10 cursor-pointer">
          {open ? 'Close' : 'Make a pact'}
        </button>
      </div>

      {due.map((q) => (
        <div key={q.id} role="status" className="mt-3 rounded-lg border border-orange-400/50 bg-orange-500/10 p-3">
          <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-orange-300">Pact due · {pactMissedDays(q, ledger, today)} days without “{q.title}”</p>
          <p className="mt-1 text-sm text-slate-100">You owe {q.pact!.owe}.</p>
          <p className="mt-0.5 font-serif text-xs italic text-slate-400">Your words, your rule. Pay it and the slate is clean.</p>
          <button type="button" onClick={() => onPay(q.id)} className="mt-2 rounded bg-gradient-to-r from-orange-600 to-amber-400 px-3 py-1.5 font-sans text-[10px] font-bold uppercase tracking-widest text-[#050510] cursor-pointer">
            I paid it
          </button>
        </div>
      ))}

      {withPacts.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {withPacts.map((q) => (
            <li key={q.id} className="flex items-center gap-2 text-xs text-slate-300">
              <span className="min-w-0 flex-1">
                Miss <b className="text-slate-100">{q.title}</b> {q.pact!.misses === 1 ? 'a day' : `${q.pact!.misses} days running`} → {q.pact!.owe}
                {q.pact!.witness ? <span className="text-slate-500"> · witnessed by {q.pact!.witness}</span> : null}
              </span>
              <button type="button" onClick={() => share(q)} aria-label={`Share the pact for ${q.title}`} className="rounded p-1 text-slate-500 hover:text-orange-200 cursor-pointer"><Share2 className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={() => onSetPact(q.id, undefined)} className="font-mono text-[9px] uppercase text-slate-600 hover:text-slate-300 cursor-pointer">End</button>
            </li>
          ))}
        </ul>
      )}

      {open && (
        <form
          className="mt-3 grid gap-2 rounded-lg border border-white/5 bg-[#0d0d1c] p-3 text-xs"
          onSubmit={(e) => {
            e.preventDefault();
            if (!questId || !owe.trim()) return;
            onSetPact(questId, { misses, owe: owe.trim(), witness: witness.trim() || undefined, createdAt: today });
            setOpen(false);
            setOwe('');
            setWitness('');
          }}
        >
          <label className="grid gap-1">If I miss
            <select value={questId} onChange={(e) => setQuestId(e.target.value)} className="rounded border border-white/10 bg-[#15152a] px-2 py-1.5">
              <option value="">choose a daily quest…</option>
              {dailies.map((q) => <option key={q.id} value={q.id}>{q.title}</option>)}
            </select>
          </label>
          <label className="grid gap-1">this many days in a row
            <select value={misses} onChange={(e) => setMisses(Number(e.target.value) as 1 | 2 | 3)} className="rounded border border-white/10 bg-[#15152a] px-2 py-1.5">
              <option value={1}>1 day</option><option value={2}>2 days</option><option value={3}>3 days</option>
            </select>
          </label>
          <label className="grid gap-1">I owe
            <input value={owe} onChange={(e) => setOwe(e.target.value)} maxLength={80} placeholder="a 20-minute walk before anything fun" className="rounded border border-white/10 bg-[#15152a] px-2 py-1.5" />
          </label>
          <label className="grid gap-1">Witness (optional — you tell them, the app never contacts anyone)
            <input value={witness} onChange={(e) => setWitness(e.target.value)} maxLength={30} placeholder="a friend’s name" className="rounded border border-white/10 bg-[#15152a] px-2 py-1.5" />
          </label>
          <button type="submit" disabled={!questId || !owe.trim()} className="rounded bg-gradient-to-r from-orange-600 to-amber-400 py-2 font-sans text-[10px] font-bold uppercase tracking-widest text-[#050510] disabled:opacity-40 cursor-pointer">
            Sign the pact
          </button>
        </form>
      )}
    </section>
  );
}
