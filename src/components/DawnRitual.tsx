/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Sunrise, Check, Plus, X, Pencil } from 'lucide-react';
import { Quest, LedgerEntry, UserClass, STATS, StatType } from '../types';
import StatPicker from './StatPicker';
import { DayPhase, calculateQuestXp, isDawnRitualComplete } from '../utils/logic';

interface DawnRitualProps {
  /** The active dawn-phase quests (the ritual's steps). */
  quests: Quest[];
  ledger: LedgerEntry[];
  currentDate: string;
  phase: DayPhase;
  userClass: UserClass;
  isLoggedToday: (questId: string) => boolean;
  onToggle: (q: Quest) => void;
  /** Add a step to the ritual (one step = a single checkbox, several = a checklist). */
  onAddStep: (title: string, stat: StatType) => void;
  /** Remove a step from the ritual. */
  onDeleteStep: (questId: string) => void;
}

/**
 * The Dawn Ritual — the morning "loadout". Finishing every step grants a +10%
 * XP buff on all other quests that day. Front-and-center before 9 AM, then it
 * recedes to a slim chip/strip. You choose the granularity: keep it to one step
 * for a single "Morning Routine" checkbox, or add several for a checklist.
 */
export default function DawnRitual({
  quests,
  ledger,
  currentDate,
  phase,
  userClass,
  isLoggedToday,
  onToggle,
  onAddStep,
  onDeleteStep,
}: DawnRitualProps) {
  const [draft, setDraft] = useState('');
  const [stepStat, setStepStat] = useState<StatType>('body');
  const [expanded, setExpanded] = useState(false);
  const prominent = phase === 'dawn';
  // "open" = show the full editable panel: either it's the morning, or the
  // user tapped the slim strip to set it up.
  const open = prominent || expanded;

  const complete = quests.length > 0 && isDawnRitualComplete(quests, ledger, currentDate);
  const doneCount = quests.filter((q) => isLoggedToday(q.id)).length;

  // Nothing set up and not open → a slim, always-visible entry point so the
  // ritual is discoverable at any hour without cluttering the board.
  if (quests.length === 0 && !open) {
    return (
      <button
        data-tour="dawn"
        onClick={() => setExpanded(true)}
        className="mb-5 flex w-full items-center gap-2 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3.5 py-2 text-left transition-all hover:border-amber-400/40"
      >
        <Sunrise className="h-3.5 w-3.5 text-amber-400" />
        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
          Dawn Ritual
        </span>
        <span className="hidden font-mono text-[9px] uppercase tracking-wider text-amber-400/50 sm:inline">
          · set up your morning loadout
        </span>
        <Plus className="ml-auto h-3.5 w-3.5 text-amber-400/70" />
      </button>
    );
  }

  // Ritual done and the morning has passed → collapse to a slim buff chip that
  // can be tapped to reopen the editor.
  if (complete && !open) {
    return (
      <button
        data-tour="dawn"
        onClick={() => setExpanded(true)}
        className="mb-5 flex w-full items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-left transition-all hover:border-amber-400/50"
        title="Edit the Dawn Ritual"
      >
        <Sunrise className="h-3.5 w-3.5 shrink-0 text-amber-400" />
        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
          Dawn Buff active · +10% XP on every quest today
        </span>
        <Pencil className="ml-auto h-3 w-3 shrink-0 text-amber-400/60" />
      </button>
    );
  }

  const submit = () => {
    if (!draft.trim()) return;
    onAddStep(draft, stepStat);
    setDraft('');
  };

  return (
    <div
      data-tour="dawn"
      className={`mb-6 rounded-xl border p-4 transition-all ${
        prominent
          ? 'border-amber-500/40 bg-gradient-to-b from-amber-500/10 to-transparent shadow-[0_0_24px_rgba(245,158,11,0.12)]'
          : 'border-amber-500/20 bg-amber-500/5'
      }`}
    >
      <div className="mb-3 flex items-center justify-between border-b border-amber-500/15 pb-2">
        <div className="flex items-center gap-2">
          <Sunrise className={`text-amber-400 ${prominent ? 'h-5 w-5' : 'h-4 w-4'}`} />
          <h3 className={`font-serif tracking-wide text-amber-200 ${prominent ? 'text-lg' : 'text-sm'}`}>
            Dawn Ritual
          </h3>
        </div>
        {quests.length > 0 ? (
          <div className="flex items-center gap-2">
            <span className="font-mono text-[9px] uppercase tracking-wider text-amber-400/80">
              {doneCount} of {quests.length} done
            </span>
            {!prominent && (
              <button
                onClick={() => setExpanded(!expanded)}
                className="p-1 text-slate-500 hover:text-amber-300"
                title={expanded ? 'Done editing' : 'Edit ritual'}
                aria-label="Edit ritual"
              >
                {expanded ? <X className="h-3.5 w-3.5" /> : <Pencil className="h-3 w-3" />}
              </button>
            )}
          </div>
        ) : (
          expanded && !prominent && (
            <button
              onClick={() => setExpanded(false)}
              className="p-1 text-slate-500 hover:text-amber-300"
              title="Collapse"
              aria-label="Collapse"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )
        )}
      </div>

      {open && (
        <p className="mb-3 font-serif text-[13px] italic leading-snug text-amber-100/70">
          {quests.length === 0
            ? 'Set up your morning loadout. Add one step for a single checkbox, or a few for a checklist.'
            : (
              <>
                Build your momentum. Finish the ritual to earn a{' '}
                <span className="font-bold not-italic text-amber-300">+10% XP buff</span> on everything
                else today.
              </>
            )}
        </p>
      )}

      {quests.length > 0 && (
        <div className="space-y-2">
          {quests.map((q) => {
            const done = isLoggedToday(q.id);
            const config = STATS[q.stat];
            const xp = calculateQuestXp(q.difficulty, q.type, q.stat, userClass);
            return (
              <div
                key={q.id}
                className={`flex items-center gap-2 rounded-lg border px-2 transition-all ${
                  done ? 'border-white/5 bg-black/20 opacity-60' : 'border-amber-500/20 bg-black/20'
                }`}
              >
                <button
                  onClick={() => onToggle(q)}
                  className="flex flex-1 items-center gap-3 py-2 text-left"
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                      done ? 'border-amber-400 bg-amber-400/90' : 'border-amber-500/50'
                    }`}
                  >
                    {done && <Check className="h-3 w-3 text-black" strokeWidth={3} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate text-sm ${done ? 'text-slate-500 line-through' : 'text-slate-100'}`}>
                      {q.title}
                    </span>
                    <span className={`font-mono text-[9px] uppercase tracking-wider ${config.textClass}`}>
                      {config.name} · {xp} XP
                    </span>
                  </span>
                </button>
                {open && (
                  <button
                    onClick={() => onDeleteStep(q.id)}
                    className="shrink-0 p-1 text-slate-600 hover:text-rose-400"
                    title="Remove this step"
                    aria-label="Remove step"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add-step input — how the user dials in the ritual's granularity. */}
      {open && (
        <div className="mt-2.5 space-y-2">
        <div className="flex items-center gap-1.5">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                submit();
              }
            }}
            maxLength={60}
            placeholder={quests.length === 0 ? 'e.g. Drink a glass of water' : 'Add another step…'}
            className="min-w-0 flex-1 rounded-md border border-amber-500/20 bg-black/30 px-2.5 py-1.5 text-[13px] text-slate-100 placeholder-slate-600 outline-none focus:border-amber-400/50"
          />
          <button
            onClick={submit}
            disabled={!draft.trim()}
            className="flex items-center gap-1 rounded-md border border-amber-400/40 bg-amber-500/10 px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-200 transition-all hover:bg-amber-500/20 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-3 w-3" /> Step
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-mono text-[8px] uppercase tracking-wider text-amber-300/50">Feeds</span>
          <StatPicker value={stepStat} onChange={setStepStat} label="Stat for new step" size="xs" />
        </div>
        </div>
      )}

      {quests.length > 0 && (
        <div className="mt-3 border-t border-amber-500/15 pt-2 text-center">
          {complete ? (
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
              Ritual complete · Dawn Buff active (+10% XP)
            </span>
          ) : (
            <span className="font-mono text-[10px] uppercase tracking-wider text-amber-400/60">
              Finish {quests.length === 1 ? 'it' : `all ${quests.length}`} to unlock today's buff
            </span>
          )}
        </div>
      )}
    </div>
  );
}
