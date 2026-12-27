/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { X, ShieldAlert } from 'lucide-react';
import { Debuff, TriggerEvent, UserClass } from '../types';
import { LegendTiers } from '../utils/legends';
import { shadowRecord, UNSHAKABLE, SURF_XP, HONEST_XP } from '../utils/cure';
import { CRISIS_RESOURCES } from '../utils/safety';
import { burst, playSfx, buzz } from '../utils/feedback';
import ClassHero, { HeroGear } from './ClassHero';
import SceneView from './SceneView';
import { SHADOW_SCENES, sceneFor } from '../data/shadowScenes';
import FormStrip from './FormStrip';

type Level = 1 | 2 | 3 | 4 | 5;
type Step = 'pick' | 'fight' | 'won' | 'lost';

/** How long the shadow takes to drain (seconds). Urges usually crest well within this. */
const FIGHT_SECONDS = 90;

/**
 * RESIST — the moment of craving, as a fight. Built on the urge-surfing engine
 * (trigger events with intensity before/after). One tap starts the fight
 * against the shadow fought last (or the one tapped in its lair), because a
 * pause and an easy way out are what help mid-craving; choosing and rating
 * can wait. "Change" picks another shadow. The first time, with no shadows
 * yet, the player names one before the timer starts. Rating the urge after
 * a win is optional.
 */
export default function ResistFlow({
  shadows,
  triggers,
  today,
  initialShadowId,
  willpower,
  userClass,
  heroLook,
  tiers,
  fire,
  gear,
  winXp = SURF_XP,
  onNewShadow,
  onWin,
  onRateAfter,
  onLose,
  onClose,
}: {
  shadows: Debuff[];
  triggers: TriggerEvent[];
  today: string;
  initialShadowId?: string | null;
  willpower: number;
  userClass: UserClass;
  heroLook: string;
  tiers?: LegendTiers | null;
  fire?: number;
  gear?: HeroGear | null;
  /** XP for a win, after Ward. */
  winXp?: number;
  onNewShadow: (name: string, scene: string) => string;
  onWin: (debuffId: string, before: Level) => void;
  /** Optional, after a win: how strong the urge is now. */
  onRateAfter?: (debuffId: string, after: Level) => void;
  onLose: (debuffId: string, before: Level) => void;
  onClose: () => void;
}) {
  // The shadow fought most recently, so a repeat urge is one tap away.
  const lastFought = [...triggers].reverse().find((t) => shadows.some((s) => s.id === t.debuffId))?.debuffId;
  const [shadowId, setShadowId] = useState<string | null>(initialShadowId ?? lastFought ?? shadows[0]?.id ?? null);
  const [step, setStep] = useState<Step>(shadows.length > 0 ? 'fight' : 'pick');
  const [newName, setNewName] = useState('');
  const [newScene, setNewScene] = useState(SHADOW_SCENES[0].id);
  // PC: the big picture previews the form being pointed at in the picker.
  const [pointedScene, setPointedScene] = useState<string | null>(null);
  const [adding, setAdding] = useState(shadows.length === 0);
  const [before, setBefore] = useState<Level>(4);
  const [after, setAfter] = useState<Level | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [help, setHelp] = useState(false);
  const start = useRef(0);

  const shadow = shadows.find((s) => s.id === shadowId) ?? null;
  const record = shadow ? shadowRecord(shadow, triggers, today) : null;
  // Every shadow wears a horror form; a new one wears the form picked from the strip.
  const scene = adding || !shadow ? (adding && pointedScene) || newScene : sceneFor(shadow).id;
  const foe = (strength: number, cls: string, opts: { animate?: boolean; beaten?: boolean; title?: string } = {}) => (
    <SceneView id={scene} strength={strength} animate={opts.animate ?? true} beaten={opts.beaten} title={opts.title} className={`${cls} aspect-[3/4] rounded-xl`} />
  );

  useEffect(() => {
    if (step !== 'fight') return;
    start.current = Date.now();
    setElapsed(0);
    const t = setInterval(() => setElapsed((Date.now() - start.current) / 1000), 250);
    return () => clearInterval(t);
  }, [step]);

  // Escape closes (except mid-fight, where an accidental key shouldn't end the round).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && step !== 'fight' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step, onClose]);

  const startHp = before / 5;
  const hp = step === 'fight' ? startHp * (1 - Math.min(elapsed, FIGHT_SECONDS) / FIGHT_SECONDS * 0.85) : startHp;
  const inhale = Math.floor(elapsed / 5) % 2 === 0;
  const mmss = `${Math.floor(elapsed / 60)}:${String(Math.floor(elapsed % 60)).padStart(2, '0')}`;

  const begin = () => {
    let id = shadowId;
    if (adding) {
      if (!newName.trim()) return;
      id = onNewShadow(newName.trim(), newScene);
      setShadowId(id);
      setAdding(false);
    }
    if (id) setStep('fight');
  };

  const win = () => {
    onWin(shadowId!, before);
    setStep('won');
    setTimeout(() => {
      burst(window.innerWidth / 2, window.innerHeight * 0.35, ['#fb923c', '#fde68a', '#f0abfc'], { count: 50, speed: 0.34, life: 1200, size: 2.6, up: true });
      playSfx('mastery');
      buzz([30, 50, 30]);
    }, 150);
  };

  const lose = () => {
    onLose(shadowId!, before);
    setStep('lost');
  };

  const bar = (v: number, cls = 'from-rose-700 to-fuchsia-600') => (
    <div className="mt-1 h-2 overflow-hidden rounded bg-[#1e1b2e]">
      <div className={`h-full rounded bg-gradient-to-r ${cls} transition-[width] duration-500`} style={{ width: `${Math.round(v * 100)}%` }} />
    </div>
  );
  const levels = (value: Level, set: (l: Level) => void, label: string) => (
    <div role="radiogroup" aria-label={label} className="flex justify-center gap-2">
      {([1, 2, 3, 4, 5] as Level[]).map((i) => (
        <button key={i} type="button" role="radio" aria-checked={value === i} onClick={() => set(i)}
          className={`h-9 w-9 rounded-full border font-mono text-xs transition-all cursor-pointer ${value >= i ? 'border-rose-400 bg-rose-500/70 text-[#050510]' : 'border-white/20 text-slate-500'}`}>
          {i}
        </button>
      ))}
    </div>
  );

  // Phones: one column, top → stage → bottom. PC (lg+): the stage (the shadow) fills
  // the left column; the title and controls sit on the right, so nothing falls
  // below the fold and the window keeps one size through every step.
  const layout = (top: React.ReactNode, stage: React.ReactNode, bottom: React.ReactNode) => (
    <>
      <div className="contents lg:col-start-2 lg:row-start-1 lg:flex lg:min-h-0 lg:flex-col lg:justify-end">{top}</div>
      <div data-resist-stage className="contents lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:flex lg:min-h-0 lg:items-center lg:justify-center">{stage}</div>
      <div className="contents lg:col-start-2 lg:row-start-2 lg:flex lg:min-h-0 lg:flex-col lg:overflow-y-auto lg:pb-1">{bottom}</div>
    </>
  );
  const BIG = ' lg:mt-0 lg:h-full lg:max-h-[560px] lg:w-auto';

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#050510]/90 backdrop-blur-sm sm:p-5" role="dialog" aria-modal="true" aria-labelledby="resist-title">
      <div id="resist" className="relative flex h-full w-full max-w-[760px] flex-col overflow-y-auto bg-[radial-gradient(circle_at_50%_30%,#1c0d26,#08080f_70%)] px-4 py-6 text-slate-200 sm:h-auto sm:max-h-[94vh] sm:rounded-3xl sm:border sm:border-[#3b1f45] sm:px-9 sm:py-7 lg:grid lg:h-[min(640px,calc(100vh-40px))] lg:max-h-none lg:max-w-[1040px] lg:grid-cols-2 lg:grid-rows-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-x-10 lg:gap-y-2 lg:overflow-hidden lg:bg-[radial-gradient(circle_at_25%_45%,#1c0d26,#08080f_70%)] lg:px-10 lg:py-8">
        <button onClick={onClose} aria-label="Close" className="absolute right-3 top-3 z-10 rounded p-2 text-slate-500 hover:text-slate-200 cursor-pointer">
          <X className="h-4 w-4" />
        </button>

        {step === 'pick' && layout(
          <>
            <p id="resist-title" className="text-center font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-fuchsia-300">An urge hit. Name the shadow.</p>
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              {shadows.map((s) => (
                <button key={s.id} type="button" onClick={() => { setShadowId(s.id); setAdding(false); }}
                  aria-pressed={!adding && s.id === shadowId}
                  className={`rounded-full border px-3 py-1.5 text-xs cursor-pointer ${!adding && s.id === shadowId ? 'border-fuchsia-500 bg-fuchsia-500/15 text-fuchsia-100' : 'border-white/15 text-slate-300'}`}>
                  {s.name}
                </button>
              ))}
              <button type="button" onClick={() => setAdding(true)} aria-pressed={adding}
                className={`rounded-full border border-dashed px-3 py-1.5 text-xs cursor-pointer ${adding ? 'border-fuchsia-500 text-fuchsia-100' : 'border-white/20 text-slate-500'}`}>
                + new
              </button>
            </div>
            {adding && (
              <input autoFocus value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={40} placeholder="Name it (e.g. The Scroll, Sugar)"
                aria-label="Name of the shadow"
                className="mx-auto mt-3 w-full max-w-xs rounded-lg border border-white/10 bg-[#0d0d1c] px-3 py-2 text-center text-sm outline-none focus:border-fuchsia-500/60" />
            )}
            {adding && <FormStrip value={newScene} onChange={setNewScene} compact onPoint={setPointedScene} className="mx-auto mt-3 w-full max-w-md lg:max-w-none" />}
          </>,
          foe(record?.strength ?? 1, 'mx-auto mt-3 w-40 sm:w-48' + BIG),
          <>
            <p className="mt-1 text-center font-serif text-[15px] lg:mt-5">How strong is it right now?</p>
            <div className="mt-2">{levels(before, setBefore, 'Urge strength')}</div>
            <div className="flex-1 lg:hidden" />
            <button type="button" onClick={begin} disabled={adding ? !newName.trim() : !shadowId}
              className="mt-5 rounded-xl bg-gradient-to-r from-[#aa7c11] to-[#d4af37] py-3 font-sans text-xs font-bold uppercase tracking-widest text-[#050510] disabled:opacity-40 cursor-pointer">
              Stand your ground
            </button>
            <p className="mt-2 text-center font-serif text-xs italic text-slate-500">No shame either way. Just honest.</p>
          </>,
        )}

        {step === 'fight' && shadow && layout(
          <>
            <p id="resist-title" className="text-center font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-fuchsia-300">Hold the line · {mmss}</p>
            <p className="mt-2 flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-fuchsia-300">
              {shadow.name}
              <button type="button" onClick={() => setStep('pick')} className="normal-case tracking-normal text-slate-500 underline hover:text-slate-200 cursor-pointer">Change</button>
            </p>
            {bar(hp)}
          </>,
          <div className="relative mx-auto mt-3 w-full max-w-sm lg:mt-0 lg:aspect-[3/4] lg:h-full lg:max-h-[560px] lg:w-auto lg:max-w-none">
              {foe(hp, 'w-full lg:h-full', { animate: true, title: shadow.name })}
              <div className="absolute bottom-3 left-1/2 flex h-16 w-16 -translate-x-1/2 items-center justify-center sm:h-20 sm:w-20" aria-live="polite">
                <div className="absolute inset-0 rounded-full border border-emerald-300/70 bg-black/50" style={{ transform: `scale(${inhale ? 1 : 0.6})`, transition: 'transform 5s ease-in-out' }} />
                <span className="relative text-center font-mono text-[9px] font-bold uppercase leading-tight tracking-widest text-emerald-200">Breathe<br />{inhale ? 'in' : 'out'}</span>
              </div>
              <ClassHero cls={userClass} look={heroLook} tiers={tiers} gear={gear} bust backdrop={false} className="absolute bottom-3 left-3 h-10 w-10 rounded-full border border-[#d4af37]/50 bg-[#0c0c1b]" title="Your hero" />
          </div>,
          <>
            <p className="mx-auto mt-2 max-w-md lg:mt-4 text-center font-serif text-sm italic text-slate-300">The urge is a wave. It rises, crests, and falls on its own.</p>
            <div className="mx-auto mt-3 w-full max-w-md rounded-xl border border-emerald-500/30 bg-[#0d1f19] px-3.5 py-2.5">
              <p className="font-mono text-[9px] font-bold tracking-[0.14em] text-emerald-400">YOUR SWAP</p>
              <p className="mt-0.5 text-sm font-semibold">{shadow.replacement || 'Walk to the window. Drink a glass of water.'}</p>
            </div>
            {shadow.needsMedicalNotice && (
              <p className="mx-auto mt-2 flex max-w-md gap-1.5 text-[11px] text-amber-200/90">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Stopping some substances suddenly can be dangerous. Please involve a doctor.
              </p>
            )}
            <div className="flex-1 lg:hidden" />
            <div className="mx-auto mt-4 flex w-full max-w-md items-center justify-between">
              <button type="button" onClick={lose} className="font-mono text-[11px] text-slate-500 underline cursor-pointer">It got me</button>
              <button type="button" onClick={win} className="rounded-lg bg-gradient-to-r from-[#aa7c11] to-[#d4af37] px-4 py-2.5 font-sans text-[11px] font-bold uppercase tracking-widest text-[#050510] cursor-pointer">
                The wave passed
              </button>
            </div>
            <button type="button" onClick={() => setHelp((v) => !v)} className="mt-3 text-center text-[11px] text-slate-500 cursor-pointer">
              Struggling with more than an urge? <span className="font-semibold text-rose-300">Talk to someone now →</span>
            </button>
            {help && (
              <ul className="mx-auto mt-2 w-full max-w-md space-y-1 rounded-lg border border-rose-500/25 bg-[#0c0c1b] p-3">
                {CRISIS_RESOURCES.map((r) => (
                  <li key={r.name} className="flex justify-between gap-3 font-mono text-[10px] text-slate-300">
                    <span className="text-slate-500">{r.region}</span>
                    <span className="text-right">{r.name} · <span className="text-rose-300">{r.contact}</span></span>
                  </li>
                ))}
              </ul>
            )}
          </>,
        )}

        {step === 'won' && shadow && record && layout(
          <p id="resist-title" className="text-center font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#d4af37]">Shadow beaten</p>,
          <div className="mt-2 flex items-end justify-center gap-6 lg:mt-0">
            <ClassHero cls={userClass} look={heroLook} tiers={tiers} fire={fire} gear={gear} idle className="w-32 sm:w-44 lg:w-60 aspect-[2/3]" title="Your hero" />
            {foe(0, 'w-24 sm:w-32 lg:w-40', { beaten: true })}
          </div>,
          <>
            <h2 className="mt-1 lg:mt-4 text-center font-serif text-xl font-bold tracking-wide text-orange-400 sm:text-2xl">+{winXp} XP · Willpower +1</h2>
            <p className="mt-1 text-center font-serif text-sm italic text-slate-300">
              You’ve beaten <b className="not-italic">{shadow.name}</b> {record.wins} {record.wins === 1 ? 'time' : 'times'}. It gets weaker every time.
            </p>
            {onRateAfter && (
              <div className="mx-auto mt-3 w-full max-w-md">
                <p className="mb-1.5 text-center font-mono text-[9px] tracking-widest text-slate-500">{after ? 'SAVED · URGE STRENGTH NOW' : 'HOW STRONG IS IT NOW? · OPTIONAL'}</p>
                {levels(after ?? 0 as Level, (l) => { setAfter(l); onRateAfter(shadowId!, l); }, 'Urge strength now')}
              </div>
            )}
            <div className="mx-auto mt-3 grid w-full max-w-lg gap-2 sm:grid-cols-2">
              <div className="rounded-lg border border-white/10 bg-[#11111f] px-3 py-2">
                <p className="font-mono text-[9px] tracking-widest text-slate-500">URGE STRENGTH AFTER EACH FIGHT</p>
                {record.recent.length < 2 && <p className="mt-2 font-serif text-xs italic text-slate-400">Your first ride. The line fills in as you fight — watch it fall.</p>}
                <svg viewBox="0 0 200 40" className={`mt-1 w-full ${record.recent.length > 1 ? 'h-10' : 'h-0'}`} aria-hidden="true">
                  {record.recent.length > 1 && (
                    <polyline fill="none" stroke="#34d399" strokeWidth="2"
                      points={record.recent.map((v, i) => `${(i / (record.recent.length - 1)) * 198 + 1},${38 - (v - 1) * 8.5}`).join(' ')} />
                  )}
                </svg>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#11111f] px-3 py-2">
                <p className="font-mono text-[9px] tracking-widest text-slate-500">TITLE · UNSHAKABLE</p>
                {bar(Math.min(1, willpower / UNSHAKABLE), 'from-orange-600 to-amber-400')}
                <p className="mt-1 font-mono text-[9px] tracking-widest text-slate-500">{Math.min(willpower, UNSHAKABLE)} / {UNSHAKABLE} shadows beaten</p>
              </div>
            </div>
            <div className="flex-1 lg:hidden" />
            <button type="button" onClick={onClose} className="mx-auto mt-5 rounded-xl bg-gradient-to-r from-[#aa7c11] to-[#d4af37] px-6 py-3 font-sans text-xs font-bold uppercase tracking-widest text-[#050510] cursor-pointer">
              Back to the quest
            </button>
          </>,
        )}

        {step === 'lost' && shadow && record && layout(
          <p id="resist-title" className="text-center font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">The shadow won this round</p>,
          foe(record.strength, 'mx-auto mt-3 w-36 sm:w-44' + BIG),
          <>
            <p className="mx-auto mt-2 lg:mt-4 max-w-md text-center font-serif text-sm italic text-slate-300">
              That’s one round, not the fight. Your {record.wins} {record.wins === 1 ? 'win stays' : 'wins stay'} — they’re never wiped.
            </p>
            {shadow.lapsePlan && (
              <div className="mx-auto mt-3 w-full max-w-md rounded-xl border border-orange-400/30 bg-[#1a0f0a] px-3.5 py-2.5">
                <p className="font-mono text-[9px] font-bold tracking-[0.14em] text-orange-300">YOUR PLAN, IN YOUR WORDS</p>
                <p className="mt-0.5 text-sm">{shadow.lapsePlan}</p>
              </div>
            )}
            <p className="mt-3 text-center font-mono text-[10px] uppercase tracking-widest text-emerald-300">+{HONEST_XP} XP for logging it honestly</p>
            <div className="flex-1 lg:hidden" />
            <button type="button" onClick={onClose} className="mx-auto mt-5 rounded-xl border border-white/15 px-6 py-3 font-sans text-xs font-bold uppercase tracking-widest text-slate-200 cursor-pointer">
              Back to the quest
            </button>
          </>,
        )}
      </div>
    </div>
  );
}
