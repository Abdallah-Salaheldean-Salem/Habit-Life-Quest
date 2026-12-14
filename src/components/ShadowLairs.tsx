/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Plus, Swords, Map, Ghost, AlertTriangle, X } from 'lucide-react';
import { Debuff, Quest, StatType, TriggerEvent } from '../types';
import { shadowRecord, willpower as countWillpower, UNSHAKABLE, CUES, NEEDS } from '../utils/cure';
import ShadowArt from './ShadowArt';
import SceneView from './SceneView';
import { SHADOW_SCENES, sceneById } from '../data/shadowScenes';

export interface ReplacementPlan {
  debuffId: string | null;
  name: string;
  cue: string;
  need: string;
  swap: { title: string; stat: StatType; min: string };
  lapsePlan: string;
  makeQuest: boolean;
}

/**
 * Shadow lairs: each bad habit as a recurring boss you can watch losing. It
 * cracks and fades with every round won and every clean day.
 */
export default function ShadowLairs({
  debuffs,
  triggers,
  today,
  onFight,
  onPlan,
  onScene,
}: {
  debuffs: Debuff[];
  triggers: TriggerEvent[];
  today: string;
  onFight: (debuffId: string | null) => void;
  onPlan: (plan: ReplacementPlan) => void;
  onScene: (debuffId: string, sceneId: string | null) => void;
}) {
  const [wizard, setWizard] = useState<Debuff | 'new' | null>(null);
  const [picking, setPicking] = useState<Debuff | null>(null);
  const wp = countWillpower(triggers);

  return (
    <section id="shadow-lairs" aria-label="Your shadows" className="mb-6 rounded-xl border border-fuchsia-500/20 bg-[#120c1c] p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3 border-b border-white/5 pb-3">
        <div>
          <h3 className="font-serif text-sm uppercase tracking-widest text-fuchsia-200">Your shadows</h3>
          <p className="mt-0.5 font-mono text-[9px] uppercase tracking-widest text-slate-500">
            Willpower {wp} · {wp >= UNSHAKABLE ? 'Unshakable' : `${UNSHAKABLE - wp} to Unshakable`}
          </p>
        </div>
        <button type="button" onClick={() => setWizard('new')} className="flex shrink-0 items-center gap-1 rounded-md border border-fuchsia-500/40 px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-wider text-fuchsia-200 hover:bg-fuchsia-500/10 cursor-pointer">
          <Plus className="h-3 w-3" /> Name a shadow
        </button>
      </div>

      {debuffs.length === 0 ? (
        <p className="mt-3 font-serif text-sm italic text-slate-400">
          Something you want less of — scrolling, sugar, putting things off? Name it, find what it gives you, and pick a swap. Then fight it with Resist whenever it strikes.
        </p>
      ) : (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {debuffs.map((d) => {
            const r = shadowRecord(d, triggers, today);
            return (
              <li key={d.id} data-shadow={d.id} className="flex gap-3 rounded-lg border border-white/5 bg-[#0b0814] p-3">
                {sceneById(d.scene) ? (
                  <SceneView id={d.scene!} strength={r.strength} className="w-16 shrink-0 aspect-[3/4] rounded" title={`${d.name}, ${r.stage.toLowerCase()}`} />
                ) : (
                  <ShadowArt strength={r.strength} className="w-16 shrink-0 aspect-[2/3]" title={`${d.name}, ${r.stage.toLowerCase()}`} />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-serif text-base font-bold text-slate-100">{d.name}</p>
                  <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-fuchsia-300">{r.stage} · {Math.round(r.strength * 100)}% strength</p>
                  <div className="mt-1 h-1.5 overflow-hidden rounded bg-[#1e1b2e]">
                    <div className="h-full rounded bg-gradient-to-r from-rose-700 to-fuchsia-600" style={{ width: `${Math.round(r.strength * 100)}%` }} />
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {r.wins} {r.wins === 1 ? 'round' : 'rounds'} won · {r.cleanDays} clean {r.cleanDays === 1 ? 'day' : 'days'}
                  </p>
                  {d.replacement ? <p className="truncate text-[11px] text-emerald-300/90">Swap: {d.replacement}</p> : null}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <button type="button" onClick={() => onFight(d.id)} className="flex items-center gap-1 rounded bg-orange-600/80 px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-wider text-white hover:bg-orange-500 cursor-pointer">
                      <Swords className="h-3 w-3" /> Resist
                    </button>
                    <button type="button" onClick={() => setPicking(d)} className="flex items-center gap-1 rounded border border-white/15 px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-wider text-slate-300 hover:bg-white/5 cursor-pointer">
                      <Ghost className="h-3 w-3" /> {d.scene ? 'Change its form' : 'Give it a form'}
                    </button>
                    {!d.replacement && (
                      <button type="button" onClick={() => setWizard(d)} className="flex items-center gap-1 rounded border border-emerald-500/40 px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-wider text-emerald-300 hover:bg-emerald-500/10 cursor-pointer">
                        <Map className="h-3 w-3" /> Find your swap
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {picking && (
        <ScenePicker
          shadow={picking}
          onClose={() => setPicking(null)}
          onPick={(id) => {
            onScene(picking.id, id);
            setPicking(null);
          }}
        />
      )}

      {wizard && (
        <ReplacementWizard
          shadow={wizard === 'new' ? null : wizard}
          onCancel={() => setWizard(null)}
          onDone={(plan) => {
            onPlan(plan);
            setWizard(null);
          }}
        />
      )}
    </section>
  );
}

/** "What do you want less of? When does it hit? What does it give you?" → a swap with the same cue. */
function ReplacementWizard({ shadow, onCancel, onDone }: { shadow: Debuff | null; onCancel: () => void; onDone: (p: ReplacementPlan) => void }) {
  const [step, setStep] = useState(shadow ? 1 : 0);
  const [name, setName] = useState(shadow?.name ?? '');
  const [cue, setCue] = useState('');
  const [needId, setNeedId] = useState('');
  const [swapIdx, setSwapIdx] = useState(0);
  const [ownSwap, setOwnSwap] = useState('');
  const [plan, setPlan] = useState(shadow?.lapsePlan ?? '');
  const [makeQuest, setMakeQuest] = useState(true);
  const need = NEEDS.find((n) => n.id === needId);
  const swap = ownSwap.trim() ? { title: ownSwap.trim(), stat: 'spirit' as StatType, min: 'the smallest version of it' } : need?.swaps[swapIdx];

  const chip = (on: boolean) => `rounded-full border px-3 py-1.5 text-xs text-left cursor-pointer ${on ? 'border-fuchsia-500 bg-fuchsia-500/15 text-fuchsia-100' : 'border-white/15 text-slate-300'}`;
  const steps = [
    { q: 'What do you want less of?', ok: !!name.trim() },
    { q: 'When does it hit?', ok: !!cue.trim() },
    { q: 'What does it give you?', ok: !!need },
    { q: 'Your swap — same cue, a similar reward', ok: !!swap },
    { q: 'If it wins a round, I will…', ok: !!plan.trim() },
  ];

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-[#050510]/85 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="wizard-q">
      <div className="w-full max-w-md rounded-2xl border border-fuchsia-500/25 bg-[#120c1c] p-5">
        <p className="font-mono text-[9px] uppercase tracking-widest text-slate-500">Step {step + 1} of 5{name ? ` · ${name}` : ''}</p>
        <h3 id="wizard-q" className="mt-1 font-serif text-lg font-bold text-slate-100">{steps[step].q}</h3>
        <div className="mt-3">
          {step === 0 && (
            <input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Doomscrolling, sugar, smoking…" aria-label="What you want less of"
              className="w-full rounded-lg border border-white/10 bg-[#0d0d1c] px-3 py-2 text-sm outline-none focus:border-fuchsia-500/60" />
          )}
          {step === 1 && (
            <div className="flex flex-wrap gap-1.5">
              {CUES.map((c) => <button key={c} type="button" onClick={() => setCue(c)} className={chip(cue === c)}>{c}</button>)}
              <input value={CUES.includes(cue) ? '' : cue} onChange={(e) => setCue(e.target.value)} placeholder="or your own: when…" aria-label="Your own cue"
                className="mt-1 w-full rounded-lg border border-white/10 bg-[#0d0d1c] px-3 py-2 text-sm outline-none" />
            </div>
          )}
          {step === 2 && (
            <div className="flex flex-wrap gap-1.5">
              {NEEDS.map((n) => <button key={n.id} type="button" onClick={() => { setNeedId(n.id); setSwapIdx(0); }} className={chip(needId === n.id)}>{n.label}</button>)}
            </div>
          )}
          {step === 3 && need && (
            <div className="grid gap-1.5">
              {need.swaps.map((s, i) => (
                <button key={s.title} type="button" onClick={() => { setSwapIdx(i); setOwnSwap(''); }} className={chip(!ownSwap && swapIdx === i)}>
                  {s.title} <span className="text-slate-500">· {cue}</span>
                </button>
              ))}
              <input value={ownSwap} onChange={(e) => setOwnSwap(e.target.value)} maxLength={60} placeholder="or your own swap" aria-label="Your own swap"
                className="w-full rounded-lg border border-white/10 bg-[#0d0d1c] px-3 py-2 text-sm outline-none" />
            </div>
          )}
          {step === 4 && (
            <>
              <textarea value={plan} onChange={(e) => setPlan(e.target.value)} rows={2} maxLength={160} aria-label="Your plan if it wins a round"
                placeholder="…drink a glass of water, write one line about what happened, and start again tomorrow."
                className="w-full rounded-lg border border-white/10 bg-[#0d0d1c] px-3 py-2 text-sm outline-none" />
              <label className="mt-2 flex items-center gap-2 text-xs text-slate-300">
                <input type="checkbox" checked={makeQuest} onChange={(e) => setMakeQuest(e.target.checked)} />
                Make “{swap?.title}” a daily quest ({cue})
              </label>
            </>
          )}
        </div>
        <div className="mt-4 flex items-center justify-between">
          <button type="button" onClick={step === 0 || (shadow && step === 1) ? onCancel : () => setStep(step - 1)} className="font-mono text-[10px] uppercase tracking-widest text-slate-500 cursor-pointer">
            {step === 0 || (shadow && step === 1) ? 'Cancel' : 'Back'}
          </button>
          <button
            type="button"
            disabled={!steps[step].ok}
            onClick={() =>
              step < 4
                ? setStep(step + 1)
                : onDone({ debuffId: shadow?.id ?? null, name: name.trim(), cue: cue.trim(), need: need!.label, swap: swap!, lapsePlan: plan.trim(), makeQuest })
            }
            className="rounded-lg bg-gradient-to-r from-[#aa7c11] to-[#d4af37] px-4 py-2 font-sans text-[11px] font-bold uppercase tracking-widest text-[#050510] disabled:opacity-40 cursor-pointer"
          >
            {step < 4 ? 'Next' : 'Set the trap'}
          </button>
        </div>
      </div>
    </div>
  );
}

const HORROR_OK = 'habitquest:horror-ok';

/**
 * Give a shadow a form: the classic shadow, or one of the horror scenes.
 * Opt-in behind a one-time warning; graphic scenes are labelled.
 */
function ScenePicker({ shadow, onClose, onPick }: { shadow: Debuff; onClose: () => void; onPick: (id: string | null) => void }) {
  const [ok, setOk] = useState(() => {
    try {
      return localStorage.getItem(HORROR_OK) === '1';
    } catch {
      return false;
    }
  });
  const agree = () => {
    try {
      localStorage.setItem(HORROR_OK, '1');
    } catch {
      /* fine: ask again next time */
    }
    setOk(true);
  };
  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-[#050510]/90 p-3 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="scene-title">
      <div className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#0b0b10] p-4 sm:p-5">
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 rounded p-1.5 text-slate-500 hover:text-slate-200 cursor-pointer"><X className="h-4 w-4" /></button>
        <h3 id="scene-title" className="font-serif text-lg text-slate-100">Give “{shadow.name}” a form</h3>
        {!ok ? (
          <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
            <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-amber-300"><AlertTriangle className="h-3.5 w-3.5" /> Horror art</p>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              These are frightening horror-manga scenes, and three are marked <b>graphic</b>. Some people find that fear helps them fight an urge; for others it makes things worse. Choose one only if it helps you — you can switch back to the classic shadow any time.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={agree} className="rounded-lg bg-amber-500/90 px-3 py-2 font-sans text-[11px] font-bold uppercase tracking-widest text-[#050510] cursor-pointer">Show me the scenes</button>
              <button type="button" onClick={onClose} className="rounded-lg border border-white/15 px-3 py-2 font-sans text-[11px] font-bold uppercase tracking-widest text-slate-300 cursor-pointer">Keep the classic shadow</button>
            </div>
          </div>
        ) : (
          <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3" aria-label="Forms">
            <li>
              <button type="button" onClick={() => onPick(null)} aria-pressed={!shadow.scene} data-pick="classic"
                className={`w-full overflow-hidden rounded-lg border text-left cursor-pointer ${!shadow.scene ? 'border-fuchsia-500' : 'border-white/10'}`}>
                <div className="flex aspect-[3/4] items-center justify-center bg-[#120c1c]"><ShadowArt className="h-4/5" /></div>
                <p className="px-2 py-1.5 text-xs text-slate-200">The classic shadow</p>
              </button>
            </li>
            {SHADOW_SCENES.map((sc) => (
              <li key={sc.id}>
                <button type="button" onClick={() => onPick(sc.id)} aria-pressed={shadow.scene === sc.id} data-pick={sc.id}
                  className={`w-full overflow-hidden rounded-lg border text-left cursor-pointer ${shadow.scene === sc.id ? 'border-fuchsia-500' : 'border-white/10'}`}>
                  <SceneView id={sc.id} strength={0.85} className="aspect-[3/4]" />
                  <div className="px-2 py-1.5">
                    <p className="flex items-center gap-1 text-xs text-slate-200">
                      {sc.name}
                      {sc.graphic && <span className="rounded bg-rose-500/20 px-1 font-mono text-[8px] font-bold uppercase tracking-wider text-rose-300">Graphic</span>}
                    </p>
                    <p className="text-[10px] leading-snug text-slate-500">{sc.blurb}</p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
