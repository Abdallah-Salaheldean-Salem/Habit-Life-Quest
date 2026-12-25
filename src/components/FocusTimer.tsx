/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Pause, Play, X } from 'lucide-react';
import { FocusRun, FOCUS_LENGTHS, BLOCKS_PER_SET, formatClock, remainingMs, breakMinutes } from '../utils/focus';

/** Re-render every `ms` while `active` — only the small timer pieces tick, never the whole app. */
export function useNow(active: boolean, ms = 500): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [active, ms]);
  return now;
}

const running = (run: FocusRun | null) => !!run && run.pausedLeft == null;

/** A candle that burns down: `left` is the share of the block still to go (1 → 0). */
export function FocusCandle({ left, paused = false, className = '' }: { left: number; paused?: boolean; className?: string }) {
  const h = 18 + 104 * Math.max(0, Math.min(1, left));
  const y = 190 - h;
  return (
    <svg viewBox="0 0 120 210" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="hq-candle-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#f59e0b" stopOpacity=".45" />
          <stop offset="1" stopColor="#f59e0b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hq-candle-wax" x1="0" x2="1">
          <stop offset="0" stopColor="#e8d9a8" />
          <stop offset=".5" stopColor="#f8eecb" />
          <stop offset="1" stopColor="#cdbb85" />
        </linearGradient>
      </defs>
      <g transform={`translate(0 ${y - 68})`} style={{ transition: 'transform 600ms linear' }} opacity={paused ? 0.35 : 1}>
        <circle cx="60" cy="52" r="46" fill="url(#hq-candle-glow)" />
        <g className={paused ? '' : 'focus-flame'} style={{ transformOrigin: '60px 60px' }}>
          <path d="M60 22 C72 40 70 56 60 62 C50 56 48 40 60 22Z" fill="#f59e0b" />
          <path d="M60 38 C65 47 64 55 60 58 C56 55 55 47 60 38Z" fill="#fde68a" />
        </g>
        <line x1="60" y1="60" x2="60" y2="68" stroke="#1c1917" strokeWidth="2" />
      </g>
      <rect x="40" y={y} width="40" height={h} rx="5" fill="url(#hq-candle-wax)" style={{ transition: 'all 600ms linear' }} />
      <ellipse cx="60" cy="196" rx="38" ry="7" fill="#d4af37" opacity=".85" />
      <ellipse cx="60" cy="193" rx="30" ry="4" fill="#a17f1a" />
    </svg>
  );
}

const MiniCandle = () => (
  <svg viewBox="0 0 12 14" className="h-3.5 w-3 shrink-0" aria-hidden="true">
    <path d="M6 0 C8 3 8 5 6 6 C4 5 4 3 6 0Z" fill="#f59e0b" />
    <rect x="3.5" y="7" width="5" height="7" rx="1" fill="#f3e5ab" />
  </svg>
);

/** The countdown in the browser tab's title while a block runs. Renders nothing. */
export function FocusTitle({ run }: { run: FocusRun | null }) {
  const now = useNow(running(run), 1000);
  useEffect(() => {
    if (!run) return;
    const base = document.title;
    return () => { document.title = base.replace(/^\S+ · (Focus|Break|Paused) · /, ''); };
  }, [run?.mode, run?.title, !!run]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!run) return;
    const base = document.title.replace(/^\S+ · (Focus|Break|Paused) · /, '');
    const label = run.pausedLeft != null ? 'Paused' : run.mode === 'break' ? 'Break' : 'Focus';
    document.title = `${formatClock(remainingMs(run, now))} · ${label} · ${base}`;
  }, [run, now]);
  return null;
}

/** PC: the running timer as a card in the sidebar, under Resist. */
export function FocusChip({ run, onOpen }: { run: FocusRun; onOpen: () => void }) {
  const now = useNow(running(run));
  const paused = run.pausedLeft != null;
  return (
    <button
      type="button"
      onClick={onOpen}
      data-testid="focus-chip"
      title="Open the focus timer"
      aria-label={`Focus timer, ${formatClock(remainingMs(run, now))} left. Open it.`}
      className={`hidden lg:flex lg:order-4 mt-2 items-center gap-2.5 rounded-[10px] border px-2.5 py-2 text-left transition-colors cursor-pointer ${
        paused ? 'border-white/10 hover:border-white/20' : run.mode === 'break' ? 'border-emerald-400/35 bg-emerald-500/[0.06]' : 'border-[#d4af37]/30 bg-[#d4af37]/[0.06] hover:bg-[#d4af37]/10'
      }`}
    >
      <MiniCandle />
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold text-slate-100">{paused ? 'Paused' : run.mode === 'break' ? 'Break' : 'Focus'}</span>
        <span className="block truncate text-[12px] text-slate-500">{run.title}</span>
      </span>
      <span className={`font-sans text-[14px] font-semibold tabular-nums ${paused ? 'text-slate-400' : 'text-[#f0d77a]'}`}>{formatClock(remainingMs(run, now))}</span>
    </button>
  );
}

/** Phones: a slim bar above the tab bar while a block runs. */
export function FocusBar({ run, onOpen, onTogglePause, classic = false }: { run: FocusRun; onOpen: () => void; onTogglePause: () => void; classic?: boolean }) {
  const now = useNow(running(run));
  const paused = run.pausedLeft != null;
  return (
    <div data-testid="focus-bar" className={`lg:hidden fixed ${classic ? 'left-3 right-[8.5rem] bottom-[calc(env(safe-area-inset-bottom)+5.25rem)]' : 'inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+5.75rem)] mx-auto max-w-md'} z-40 flex items-center gap-2 rounded-xl border border-[#d4af37]/40 bg-[#1c1626]/95 py-2 pl-3 pr-2 shadow-[0_8px_20px_rgba(0,0,0,0.6)] backdrop-blur-md`}>
      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer" aria-label="Open the focus timer">
        <MiniCandle />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[12px] font-semibold text-slate-100">{run.mode === 'break' ? 'Break' : run.title}</span>
          <span className="block font-mono text-[9px] uppercase tracking-wider text-slate-500">{paused ? 'paused' : run.mode === 'break' ? 'resting' : `block ${run.block} of ${BLOCKS_PER_SET}`}</span>
        </span>
        <span className={`font-mono text-base font-bold tabular-nums ${paused ? 'text-slate-400' : 'text-[#f3e5ab]'}`}>{formatClock(remainingMs(run, now))}</span>
      </button>
      <button type="button" onClick={onTogglePause} aria-label={paused ? 'Resume' : 'Pause'} className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/15 text-slate-200 cursor-pointer">
        {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
      </button>
    </div>
  );
}

/** On a quest row: start a block, or show the time left while this quest's block runs. */
export function FocusRowButton({ run, questId, onClick }: { run: FocusRun | null; questId: string; onClick: () => void }) {
  const mine = !!run && run.mode === 'focus' && run.questId === questId;
  const now = useNow(mine && running(run));
  return (
    <button
      type="button"
      onClick={onClick}
      data-focus={questId}
      title={mine ? 'Open the focus timer' : 'Focus on this quest (a Pomodoro block)'}
      aria-label={mine ? `Focus timer, ${formatClock(remainingMs(run!, now))} left` : 'Focus on this quest'}
      className={`flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-[10px] font-bold tabular-nums tracking-wider transition-colors cursor-pointer ${
        mine ? 'border-[#d4af37] bg-[#d4af37] text-[#050510]' : 'border-[#d4af37]/35 bg-[#d4af37]/5 text-[#d4af37] hover:bg-[#d4af37]/15'
      }`}
    >
      {mine ? formatClock(remainingMs(run!, now)) : (<><Play className="h-3 w-3" aria-hidden /><span className="hidden sm:inline">FOCUS</span></>)}
    </button>
  );
}

export type FocusView =
  | { kind: 'pick'; questId: string; title: string }
  | { kind: 'run' }
  | { kind: 'done'; minutes: number; block: number; questId?: string; title: string; logged?: boolean }
  | { kind: 'stopped'; minutes: number; questId?: string; title: string; logged?: boolean }
  | { kind: 'breakover'; questId?: string; title: string; planned: number };

interface PanelProps {
  view: FocusView;
  run: FocusRun | null;
  /** Can the quest still be logged today (and is it a daily/weekly)? */
  canLog: (questId?: string, minimum?: boolean) => boolean;
  breakIdea: { text: string; questTitle?: string };
  onPick: (minutes: number) => void;
  onTogglePause: () => void;
  onStop: () => void;
  onHide: () => void;
  onUrge: () => void;
  onLog: () => void;
  onLogMinimum: () => void;
  onBreak: () => void;
  onNextBlock: () => void;
  onClose: () => void;
}

const btn = 'rounded-lg border px-3.5 py-2.5 font-sans text-[11px] font-bold uppercase tracking-[0.12em] transition-all cursor-pointer';
const gold = `${btn} border-transparent bg-gradient-to-r from-[#aa7c11] to-[#d4af37] text-[#050510] hover:brightness-110`;
const plain = `${btn} border-white/15 text-slate-200 hover:border-white/30 hover:bg-white/5`;

/** The timer itself: pick a length, run, block done, stopped. */
export default function FocusPanel(p: PanelProps) {
  const { view, run } = p;
  const now = useNow(view.kind === 'run' && running(run));
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Resist can open over the timer; Escape belongs to it then.
      if (e.key !== 'Escape' || document.querySelector('[aria-labelledby="resist-title"]')) return;
      (view.kind === 'run' ? p.onHide : p.onClose)();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view.kind, p.onHide, p.onClose]); // eslint-disable-line react-hooks/exhaustive-deps

  const left = run ? remainingMs(run, now) : 0;
  const share = run ? left / (run.minutes * 60_000) : view.kind === 'pick' ? 1 : 0.08;
  const paused = !!run && run.pausedLeft != null;
  const isBreak = run?.mode === 'break';

  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-[#050510]/85 backdrop-blur-sm sm:p-5" role="dialog" aria-modal="true" aria-labelledby="focus-title" data-testid="focus-panel">
      <div className="relative w-full sm:max-w-xl rounded-t-2xl sm:rounded-2xl border border-[#d4af37]/30 bg-[#120f1c] px-5 pt-6 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] sm:p-6 shadow-[0_0_60px_rgba(212,175,55,0.08)] sm:grid sm:grid-cols-[140px_1fr] sm:items-center sm:gap-6">
        <button type="button" onClick={view.kind === 'run' ? p.onHide : p.onClose} className="absolute right-3 top-3 p-1.5 text-slate-500 hover:text-slate-200 cursor-pointer"
          aria-label={view.kind === 'run' ? 'Hide the timer (it keeps running)' : 'Close'} title={view.kind === 'run' ? 'Hide · keeps running' : 'Close'}>
          <X className="h-4 w-4" />
        </button>
        <div className="flex justify-center">
          <FocusCandle left={share} paused={paused} className="h-36 w-24 sm:h-52 sm:w-32" />
        </div>

        <div className="mt-3 text-center sm:mt-0 sm:text-left">
          {view.kind === 'pick' && (
            <>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#d4af37]">Focus</p>
              <h3 id="focus-title" className="mt-1 font-serif text-lg text-slate-100">{view.title}</h3>
              <p className="mt-1 text-[13px] text-slate-400">How long? This quest will remember it.</p>
              <div className="mt-4 grid grid-cols-4 gap-2">
                {FOCUS_LENGTHS.map((m) => (
                  <button key={m} type="button" onClick={() => p.onPick(m)} data-len={m}
                    className={`rounded-lg border py-3 font-mono text-sm font-bold transition-all cursor-pointer ${m === 25 ? 'border-[#d4af37] text-[#f3e5ab] bg-[#d4af37]/10' : 'border-white/15 text-slate-200 hover:border-[#d4af37]/60'}`}>
                    {m}<span className="block font-mono text-[9px] font-normal text-slate-500">min</span>
                  </button>
                ))}
              </div>
            </>
          )}

          {view.kind === 'run' && run && (
            <>
              <p className={`font-mono text-[10px] font-bold uppercase tracking-[0.16em] ${isBreak ? 'text-emerald-300' : 'text-[#d4af37]'}`}>
                {paused ? 'Paused' : isBreak ? `Break · ${run.minutes} min` : `Focus · block ${run.block} of ${BLOCKS_PER_SET}`}
              </p>
              <h3 id="focus-title" className="mt-1 font-serif text-lg text-slate-100">{isBreak ? p.breakIdea.text : run.title}</h3>
              <p className={`mt-2 font-mono text-5xl font-bold tabular-nums ${paused ? 'text-slate-400' : 'text-[#f3e5ab]'}`} aria-live="off">{formatClock(left)}</p>
              <p className="mt-1.5 text-[12px] text-slate-500">
                {isBreak ? 'No screen needed. The bell rings when it ends.' : 'The candle burns down as you work. Close this and the timer keeps going.'}
              </p>
              {!isBreak && (
                <div className="mt-3 flex justify-center gap-1.5 sm:justify-start" aria-hidden>
                  {Array.from({ length: BLOCKS_PER_SET }, (_, i) => (
                    <span key={i} className={`h-2 w-2 rounded-full border border-[#d4af37]/60 ${i < run.block - 1 ? 'bg-[#d4af37]' : ''}`} />
                  ))}
                </div>
              )}
              <div className="mt-5 flex flex-wrap justify-center gap-2 sm:justify-start">
                <button type="button" onClick={p.onTogglePause} className={plain}>{paused ? 'Resume' : 'Pause'}</button>
                <button type="button" onClick={p.onStop} className={plain}>{isBreak ? 'End break' : 'Stop'}</button>
                {!isBreak && (
                  <button type="button" onClick={p.onUrge} data-testid="focus-urge"
                    className={`${btn} border-orange-300/80 bg-gradient-to-br from-orange-900 to-orange-700 text-orange-50 hover:brightness-110`}>
                    ⛨ Urge to check?
                  </button>
                )}
              </div>
            </>
          )}

          {view.kind === 'done' && (
            <>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#d4af37]">Block done ✓</p>
              <h3 id="focus-title" className="mt-1 font-serif text-lg text-slate-100">{view.minutes} minutes on “{view.title}”.</h3>
              {view.questId && p.canLog(view.questId) && !view.logged ? (
                <>
                  <p className="mt-1 text-[13px] text-slate-400">Log the quest for today?</p>
                  <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                    <button type="button" onClick={p.onLog} className={gold}>Log it</button>
                    <button type="button" onClick={p.onClose} className={plain}>Not yet</button>
                  </div>
                </>
              ) : (
                <p className="mt-1 text-[13px] text-emerald-300/90">{view.logged ? 'Logged for today ✓' : 'Those minutes are counted.'}</p>
              )}
              <div className="mt-4 rounded-xl border border-dashed border-emerald-500/40 bg-emerald-500/[0.06] p-3 text-left text-[13px] text-emerald-100/90">
                {view.block >= BLOCKS_PER_SET ? (
                  <><b className="text-emerald-50">{BLOCKS_PER_SET} blocks. Take a longer break.</b> {breakMinutes(view.block)} minutes away from the screen: walk, eat, or just rest.</>
                ) : (
                  <>☕ <b className="text-emerald-50">{breakMinutes(view.block)}-minute break.</b> {p.breakIdea.text}{p.breakIdea.questTitle && <> (that's your <i>{p.breakIdea.questTitle}</i> quest)</>} <span className="text-emerald-300/80">Or skip it, that's fine too.</span></>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={p.onBreak} className={plain}>Start break</button>
                  <button type="button" onClick={p.onNextBlock} className={plain}>Next block</button>
                  {(view.logged || !view.questId || !p.canLog(view.questId)) && <button type="button" onClick={p.onClose} className={plain}>Done for now</button>}
                </div>
              </div>
            </>
          )}

          {view.kind === 'breakover' && (
            <>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-300">Break over</p>
              <h3 id="focus-title" className="mt-1 font-serif text-lg text-slate-100">Another block on “{view.title}”?</h3>
              <p className="mt-1 text-[13px] text-slate-400">{view.planned} minutes, same as before. Or call it here.</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
                <button type="button" onClick={p.onNextBlock} className={gold}>Next block</button>
                <button type="button" onClick={p.onClose} className={plain}>Done for now</button>
              </div>
            </>
          )}

          {view.kind === 'stopped' && (
            <>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Stopped</p>
              <h3 id="focus-title" className="mt-1 font-serif text-lg text-slate-100">{view.minutes} minute{view.minutes === 1 ? '' : 's'} of focus counted.</h3>
              <p className="mt-1 text-[13px] text-slate-400">Stopping early isn't failing: those minutes are yours.{view.questId && p.canLog(view.questId, true) && !view.logged ? ' A short block can count as the quest’s minimum version.' : ''}</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
                {view.questId && p.canLog(view.questId, true) && !view.logged && <button type="button" onClick={p.onLogMinimum} className={gold}>Log the minimum</button>}
                {view.logged && <span className="self-center text-[13px] text-emerald-300/90">Minimum logged ✓</span>}
                <button type="button" onClick={p.onClose} className={plain}>Close</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
