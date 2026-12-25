/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Shield, Lock, Swords, Sparkles, ShieldCheck, Heart, Flame } from 'lucide-react';
import { LedgerEntry, UserClass } from '../types';
import { ALL_ARMORY, RARITY, SETS, SLOTS, Slot, itemById } from '../data/armory';
import {
  ArmoryState, ArmoryProgress, activeSet, isUnlocked, unlockValue, unlockLabel, temper, boonsOf, TEMPER_NAMES, CRIT_CAP, MIGHT_CAP, RESOLVE_STEP, RESOLVE_CAP, FIRE_NAMES, FIRE_STEPS,
} from '../utils/armory';
import { LegendTiers } from '../utils/legends';
import ClassHero, { HeroGear } from './ClassHero';

/** The equipped pieces, each at its tempering tier — ready for <ClassHero gear>. */
export function gearOf(state: ArmoryState, ledger: LedgerEntry[], today: string): HeroGear {
  const out: HeroGear = {};
  for (const s of SLOTS) {
    const item = itemById(state.equipped[s.id]);
    if (item) out[s.id] = { id: item.id, tier: temper(item, state.since[s.id], ledger, today).tier };
  }
  return out;
}

/**
 * The Armory: shared cosmetics earned by real habits. Pick a slot, tap a
 * piece to see it on your hero (at badge, card and full size), equip it, and
 * temper it by doing fitting quests while you wear it.
 */
export default function ArmoryCard({
  state,
  progress,
  ledger,
  today,
  userClass,
  heroLook,
  tiers,
  fire,
  onEquip,
}: {
  state: ArmoryState;
  progress: ArmoryProgress;
  ledger: LedgerEntry[];
  today: string;
  userClass: UserClass;
  heroLook: string;
  tiers?: LegendTiers | null;
  fire: number;
  onEquip: (slot: Slot, id: string | null) => void;
}) {
  const [slot, setSlot] = useState<Slot>('weapon');
  const [picked, setPicked] = useState<string | null>(null);
  const gear = gearOf(state, ledger, today);
  const tierMap = Object.fromEntries(Object.entries(gear).map(([k, v]) => [k, v!.tier])) as Partial<Record<Slot, number>>;
  const boons = boonsOf(state, tierMap);
  const item = itemById(picked ?? undefined);
  const preview: HeroGear = item ? { ...gear, [item.slot]: { id: item.id, tier: gear[item.slot]?.id === item.id ? gear[item.slot]!.tier : 0 } } : gear;
  const unlockedCount = ALL_ARMORY.filter((i) => isUnlocked(i, progress)).length;
  const set = activeSet(state);
  const nextFire = fire < 5 ? FIRE_STEPS[fire] : null;

  const boonChips = [
    { k: 'might', label: 'Might', icon: Swords, v: boons.might, note: `+${Math.min(boons.might, MIGHT_CAP)}% XP on hard quests` },
    { k: 'fortune', label: 'Fortune', icon: Sparkles, v: boons.fortune, note: `${Math.min(boons.fortune, CRIT_CAP)}% chance of a critical success (+50% XP)` },
    { k: 'ward', label: 'Ward', icon: ShieldCheck, v: boons.ward, note: `+${boons.ward}% XP for every shadow beaten` },
    { k: 'resolve', label: 'Resolve', icon: Heart, v: boons.resolve, note: `+${Math.min(boons.resolve * RESOLVE_STEP, RESOLVE_CAP)}% XP on your first quest after a missed day` },
  ];

  return (
    <section id="armory" aria-label="Armory" className="mb-6 rounded-xl border border-[#d4af37]/20 bg-[#15152a] p-4 sm:p-6">
      <div className="flex items-start justify-between gap-3 border-b border-white/5 pb-3">
        <div>
          <h3 className="flex items-center gap-1.5 font-serif text-sm uppercase tracking-widest text-[#d4af37]">
            <Shield className="h-4 w-4" /> Armory
          </h3>
          <p className="mt-0.5 font-mono text-[9px] uppercase tracking-widest text-slate-500">{unlockedCount} / {ALL_ARMORY.length} earned · every piece is earned by real habits</p>
        </div>
      </div>

      {/* Boons */}
      <ul className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4" aria-label="Boons">
        {boonChips.map(({ k, label, icon: Icon, v, note }) => (
          <li key={k} title={note} className="rounded-lg border border-white/5 bg-[#0d0d1c] px-2 py-1.5">
            <p className="flex items-center gap-1 font-mono text-[9px] font-bold uppercase tracking-widest text-slate-400"><Icon className="h-3 w-3" /> {label} <span className="ml-auto text-slate-100">{v}</span></p>
            <p className="mt-0.5 text-[10px] leading-tight text-slate-500">{note}</p>
          </li>
        ))}
      </ul>

      {/* Preview at the three sizes the hero is seen at */}
      <div className="mt-3 flex items-end gap-3 rounded-xl border border-white/5 bg-[#0d0d1c] p-3">
        <ClassHero key={picked ?? 'eq'} cls={userClass} look={heroLook} tiers={tiers} fire={fire} gear={preview} aura={set?.color} idle className={`w-28 sm:w-36 aspect-[2/3] shrink-0 ${picked ? 'hq-reveal' : ''}`} title={item ? `Your hero wearing ${item.name}` : 'Your hero'} />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex items-end gap-2">
            <ClassHero cls={userClass} look={heroLook} tiers={tiers} fire={fire} gear={preview} className="w-14 aspect-[2/3]" />
            <ClassHero cls={userClass} look={heroLook} tiers={tiers} gear={preview} bust backdrop={false} className="h-7 w-7 rounded-full border border-[#d4af37]/40 bg-[#0c0c1b]" />
          </div>
          <p className="font-mono text-[8px] uppercase tracking-widest text-slate-600">full · card · badge</p>
          <p className="text-[11px] leading-snug text-orange-200/90">
            <Flame className="mr-1 inline h-3 w-3 align-[-2px]" />
            {fire ? `Starting Fire: ${FIRE_NAMES[fire]}` : 'Starting Fire: not yet lit'}
            {nextFire ? <span className="text-slate-500"> · {FIRE_NAMES[fire + 1]} at {nextFire} days</span> : null}
          </p>
        </div>
      </div>

      {/* Slots */}
      <div role="tablist" aria-label="Armory slots" className="mt-3 grid grid-cols-3 gap-1 sm:grid-cols-6">
        {SLOTS.map((s) => {
          const eq = itemById(state.equipped[s.id]);
          return (
            <button key={s.id} role="tab" aria-selected={slot === s.id} onClick={() => { setSlot(s.id); setPicked(null); }}
              className={`min-w-0 rounded-lg border px-1.5 py-1.5 text-left cursor-pointer ${slot === s.id ? 'border-[#d4af37]/60 bg-[#d4af37]/10' : 'border-white/5 bg-[#0d0d1c]'}`}>
              <p className="truncate font-mono text-[8px] font-bold uppercase tracking-widest text-slate-500">{s.label}</p>
              <p className="truncate text-[11px]" style={{ color: eq ? RARITY[eq.rarity].color : '#475569' }}>{eq ? eq.name : 'Empty'}</p>
            </button>
          );
        })}
      </div>
      <p className="mt-1.5 text-[11px] text-slate-500">{SLOTS.find((s) => s.id === slot)!.hint}</p>

      {/* The equipped piece's tempering */}
      {(() => {
        const eq = itemById(state.equipped[slot]);
        if (!eq || eq.slot === 'mood') return null;
        const t = temper(eq, state.since[slot], ledger, today);
        const prev = t.tier === 0 ? 0 : [10, 30, 75][t.tier - 1];
        return (
          <div className="mt-2 rounded-lg border border-white/5 bg-[#0d0d1c] px-3 py-2" data-temper={t.tier}>
            <p className="flex justify-between font-mono text-[9px] uppercase tracking-widest">
              <span className="text-slate-300">{eq.name} · {TEMPER_NAMES[t.tier]}</span>
              <span className="text-slate-500">{t.next === null ? 'Fully tempered' : `${t.count} / ${t.next} ${eq.stat} quests`}</span>
            </p>
            <div className="mt-1 h-1 overflow-hidden rounded bg-[#1a1a2e]">
              <div className="h-full rounded bg-[#d4af37]" style={{ width: `${t.next === null ? 100 : Math.max(4, ((t.count - prev) / (t.next - prev)) * 100)}%` }} />
            </div>
          </div>
        );
      })()}

      {/* Collection */}
      <ul className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3" aria-label="Pieces">
        {ALL_ARMORY.filter((i) => i.slot === slot).map((i) => {
          const open = isUnlocked(i, progress);
          const on = state.equipped[slot] === i.id;
          return (
            <li key={i.id}>
              <button type="button" onClick={() => setPicked(picked === i.id ? null : i.id)} aria-pressed={picked === i.id} data-item={i.id}
                className={`h-full w-full rounded-lg border px-2.5 py-2 text-left cursor-pointer ${picked === i.id ? 'border-[#d4af37]/70 bg-[#d4af37]/10' : on ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-white/5 bg-[#0d0d1c]'}`}>
                <p className="flex items-center gap-1 text-xs" style={{ color: open ? '#e2e8f0' : '#64748b' }}>
                  {!open && <Lock className="h-3 w-3 shrink-0" />}
                  <span className="truncate">{i.name}</span>
                </p>
                <p className="font-mono text-[8px] font-bold uppercase tracking-widest" style={{ color: RARITY[i.rarity].color }}>
                  {RARITY[i.rarity].label}{on ? ' · worn' : ''}
                </p>
              </button>
            </li>
          );
        })}
      </ul>

      {item && (
        <div className="mt-2 rounded-lg border border-[#d4af37]/30 bg-[#0d0d1c] p-3" id="armory-detail">
          <p className="font-serif text-base font-bold" style={{ color: RARITY[item.rarity].color }}>{item.name}</p>
          <p className="mt-0.5 font-serif text-[13px] italic text-slate-300">{item.blurb}</p>
          <p className="mt-1 font-mono text-[9px] uppercase tracking-widest text-slate-500">
            {item.slot === 'mood' ? 'Atmosphere only — no boons' : `${Object.entries(item.boons).map(([k, v]) => `${k} +${v}`).join(' · ')} · tempered by ${item.stat} quests`}
          </p>
          {isUnlocked(item, progress) ? (
            state.equipped[item.slot] === item.id ? (
              <button type="button" onClick={() => { onEquip(item.slot, null); setPicked(null); }} className="mt-2 rounded border border-white/15 px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-slate-300 cursor-pointer">Take it off</button>
            ) : (
              <button type="button" onClick={() => { onEquip(item.slot, item.id); setPicked(null); }} className="mt-2 rounded bg-gradient-to-r from-[#aa7c11] to-[#d4af37] px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#050510] cursor-pointer">Equip</button>
            )
          ) : (
            (() => {
              const { have, need } = unlockValue(item.unlock, progress);
              return (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
                  <Lock className="h-3 w-3" /> {unlockLabel(item.unlock)}
                  {need > 1 ? <span className="text-slate-500"> · {Math.min(have, need)} / {need}</span> : null}
                </p>
              );
            })()
          )}
        </div>
      )}

      {/* Sets: wear all three for a title and a flourish */}
      <div className="mt-3 border-t border-white/5 pt-3" id="armory-sets">
        <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-slate-500">
          Sets{set ? <span className="text-[#d4af37]"> · title: {set.title}</span> : ' · wear all three for a title'}
        </p>
        <ul className="mt-1.5 grid gap-1.5 sm:grid-cols-3">
          {SETS.map((st) => {
            const worn = st.items.filter((id) => Object.values(state.equipped).includes(id)).length;
            return (
              <li key={st.id} className={`min-w-0 rounded-lg border px-2.5 py-1.5 ${set?.id === st.id ? 'border-[#d4af37]/50 bg-[#d4af37]/5' : 'border-white/5 bg-[#0d0d1c]'}`}>
                <p className="flex justify-between text-xs"><span style={{ color: st.color }}>{st.name}</span><span className="font-mono text-[9px] text-slate-500">{worn}/3</span></p>
                <p className="truncate text-[10px] text-slate-500">{st.items.map((id) => itemById(id)!.name).join(' · ')}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
