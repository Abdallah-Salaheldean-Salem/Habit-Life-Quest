/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { ARMORY, ALL_ARMORY, RELICS, SETS, SLOTS, itemById } from '../data/armory';
import { LEGENDS } from './legends';
import { cleanArmory, activeSet, collectionCount, COLLECTIBLE, isUnlocked, unlockLabel, perfectDays, temper, boonsOf, isCrit, fireLevel, renownOf, rankFor, ArmoryProgress, EMPTY_ARMORY } from './armory';
import { buildCloudSave, buildLocalSave } from './saveState';
import { migrate } from './migrate';
import { mergeSaves } from './syncService';
import { getDaysAgoStr } from './logic';
import { LedgerEntry, Quest, StatType } from '../types';

const TODAY = '2026-11-24';
const ago = (n: number) => getDaysAgoStr(TODAY, n);
const log = (date: string, over: Partial<LedgerEntry> = {}): LedgerEntry => ({ id: Math.random() + '', date, questId: 'q1', questTitle: 'q', xp: 10, stat: 'body' as StatType, difficulty: 'normal', type: 'daily', kind: 'full', ...over });
const none: ArmoryProgress = { shadows: 0, mastered: 0, perfectWeeks: 0, perfectDays: 0, level: 1, streak: 0, reflections: 0, renown: 0, journey: false, legend: false, fire: 0, duels: 0, collection: 0, relics: [] };

describe('armory items', () => {
  it('ids are unique, every slot has pieces, starters exist', () => {
    expect(new Set(ARMORY.map((i) => i.id)).size).toBe(ARMORY.length);
    for (const s of SLOTS) expect(ALL_ARMORY.some((i) => i.slot === s.id)).toBe(true);
    expect(ARMORY.filter((i) => i.unlock.kind === 'start').map((i) => i.slot).sort()).toEqual(['charm', 'finish', 'weapon']);
  });

  it('art is clean at every tier and legendary tempering looks different from day one', () => {
    for (const i of ALL_ARMORY) {
      const tiers = [0, 1, 2, 3].map((t) => i.art(t));
      if (i.slot === 'mood') {
        expect(tiers[0]).not.toMatch(/undefined|\bNaN\b|<script/i);
        continue;
      }
      for (const a of tiers) {
        expect(a).not.toMatch(/undefined|\bNaN\b|<script/i);
        expect(a.length).toBeGreaterThan(40);
      }
      expect(tiers[3]).not.toBe(tiers[0]);
    }
  });

  it('every unlock is a real-habit milestone with a label', () => {
    for (const i of ARMORY) expect(unlockLabel(i.unlock)).toMatch(/\w/);
    expect(ARMORY.filter((i) => isUnlocked(i, none)).every((i) => i.unlock.kind === 'start')).toBe(true);
    const lantern = ARMORY.find((i) => i.id === 'soulbound-lantern')!;
    expect(isUnlocked(lantern, { ...none, journey: true })).toBe(true);
    const fangs = ARMORY.find((i) => i.id === 'shadowfang')!;
    expect(isUnlocked(fangs, { ...none, shadows: 1 })).toBe(true);
  });
});

describe('relics, moods and sets', () => {
  it('every legend has a relic, unlocked only once that legend is finished', () => {
    expect(RELICS.map((r) => r.id).sort()).toEqual(LEGENDS.map((l) => `relic-${l.lookId}`).sort());
    const r = itemById('relic-ronin')!;
    expect(isUnlocked(r, none)).toBe(false);
    expect(isUnlocked(r, { ...none, relics: ['ronin'] })).toBe(true);
    expect(r.name).toBe('Relic: Shogun Kabuto');
  });

  it('only Dawn Vigil Gold recolours; Voidwalker needs the whole collection', () => {
    expect(ALL_ARMORY.filter((i) => i.recolor).map((i) => i.id)).toEqual(['dawn-vigil-gold']);
    const vw = itemById('voidwalker')!;
    expect(isUnlocked(vw, { ...none, collection: COLLECTIBLE.length - 1 })).toBe(false);
    expect(isUnlocked(vw, { ...none, collection: COLLECTIBLE.length })).toBe(true);
    expect(collectionCount(none)).toBe(3); // the three starters
  });

  it('a set is active only with all three pieces worn', () => {
    const iron = SETS.find((s) => s.id === 'iron')!;
    expect(iron.items.every((id) => itemById(id))).toBe(true);
    expect(activeSet({ equipped: { weapon: 'iron-broadsword', finish: 'sellsword' }, since: {} })).toBeNull();
    expect(activeSet({ equipped: { weapon: 'iron-broadsword', finish: 'sellsword', cloak: 'wolfpelt' }, since: {} })?.title).toBe('Ironclad');
  });
});

describe('armory state', () => {
  it('keeps valid vows and relics only', () => {
    const out = cleanArmory({ equipped: {}, since: {}, vows: { '2026-11-23': 'aggressive', x: 'aggressive', '2026-11-16': 'reckless' }, relics: ['ronin', 'ronin', 'nobody', 3] });
    expect(out.vows).toEqual({ '2026-11-23': 'aggressive' });
    expect(out.relics).toEqual(['ronin']);
  });

  it('keeps only known pieces in their own slot', () => {
    expect(cleanArmory({ equipped: { weapon: 'shadowfang', finish: 'shadowfang', cloak: 'nope', charm: 'travel-sash' }, since: { weapon: TODAY, charm: 'x' } }))
      .toEqual({ equipped: { weapon: 'shadowfang', charm: 'travel-sash' }, since: { weapon: TODAY } });
    expect(cleanArmory(null)).toEqual(EMPTY_ARMORY);
  });

  it('survives save, migrate and cloud merge', () => {
    const armory = { equipped: { weapon: 'iron-broadsword' }, since: { weapon: TODAY } };
    const fields = { userName: 'a', userClass: 'monk', armory, quests: [], ledger: [], frictionItems: [], debuffs: [], triggerEvents: [], traitGoals: [], customPaths: [], focusSessions: [], deletedIds: [], liveClock: true, debuffLocalOnly: false, currentMockDate: TODAY, hasCreatedCharacter: true };
    expect(cleanArmory(migrate(JSON.parse(JSON.stringify(buildLocalSave(fields)))).armory)).toEqual(armory);
    const cloud = buildCloudSave(fields);
    expect(cloud.armory).toEqual(armory);
    expect(mergeSaves(buildCloudSave({ ...fields, armory: EMPTY_ARMORY }), cloud).armory).toEqual(armory);
  });
});

describe('progress and boons', () => {
  it('perfect days need every daily that existed that day', () => {
    const qs = [
      { id: 'q1', type: 'daily', active: true, createdAt: ago(30) },
      { id: 'q2', type: 'daily', active: true, createdAt: ago(2) },
    ] as Quest[];
    const ledger = [log(ago(5)), log(ago(1)), log(ago(1), { questId: 'q2' }), log(TODAY)];
    expect(perfectDays(qs, ledger, TODAY)).toBe(2); // ago(5) (q2 didn't exist yet) and ago(1)
  });

  it('tempering counts fitting quests since the piece was put on', () => {
    const sword = ARMORY.find((i) => i.id === 'iron-broadsword')!;
    const ledger = [...Array.from({ length: 12 }, () => log(ago(1))), log(ago(1), { stat: 'mind' }), log(ago(9))];
    expect(temper(sword, ago(3), ledger, TODAY)).toEqual({ tier: 1, count: 12, next: 30 });
    expect(temper(sword, undefined, ledger, TODAY).tier).toBe(0);
  });

  it('boons add up, and tempering raises them', () => {
    const st = { equipped: { weapon: 'iron-broadsword', charm: 'travel-sash' }, since: {} };
    expect(boonsOf(st, {})).toEqual({ might: 2, fortune: 2, ward: 0, resolve: 1 });
    expect(boonsOf(st, { weapon: 3 }).might).toBe(4);
  });

  it('critical successes are rare, deterministic and never without Fortune', () => {
    const ids = Array.from({ length: 4000 }, (_, i) => `log_${i}_x`);
    const rate = ids.filter((id) => isCrit(id, 10)).length / ids.length;
    expect(rate).toBeGreaterThan(0.07);
    expect(rate).toBeLessThan(0.13);
    expect(ids.some((id) => isCrit(id, 0))).toBe(false);
    expect(isCrit('abc', 10)).toBe(isCrit('abc', 10));
    expect(ids.filter((id) => isCrit(id, 90)).length / ids.length).toBeLessThan(0.3); // capped at 25%
  });

  it('the fire grows with total days logged and never goes out', () => {
    expect(fireLevel([], TODAY)).toBe(0);
    expect(fireLevel([log(ago(40)), log(ago(1))], TODAY)).toBe(1);
    expect(fireLevel(Array.from({ length: 30 }, (_, i) => log(ago(i * 3))), TODAY)).toBe(3);
    expect(fireLevel([log(ago(1)), log(ago(1)), log(ago(1), { kind: 'friction' })], TODAY)).toBe(0);
  });

  it('renown ranks', () => {
    expect(renownOf(10, 5)).toBe(100);
    expect([0, 99, 100, 450, 1000].map((n) => rankFor(n).name)).toEqual(['Bronze', 'Bronze', 'Silver', 'Platinum', 'Grandmaster']);
  });
});

import { applyBoons, isComeback, MIGHT_CAP, RESOLVE_CAP } from './armory';

describe('Might and Resolve', () => {
  const e = (date: string, kind?: 'full' | 'minimum' | 'reflection') => ({ id: date + (kind ?? ''), date, questId: 'q', questTitle: 'q', xp: 10, stat: 'body', difficulty: 'normal', type: 'daily', kind }) as never;
  const none = { might: 0, fortune: 0, ward: 0, resolve: 0 };

  it('a comeback is the first quest of today after a day with none, by someone who showed up before', () => {
    expect(isComeback([e('2026-12-10')], '2026-12-14')).toBe(true);
    expect(isComeback([e('2026-12-13')], '2026-12-14')).toBe(false); // logged yesterday
    expect(isComeback([e('2026-12-10'), e('2026-12-14')], '2026-12-14')).toBe(false); // not the first today
    expect(isComeback([], '2026-12-14')).toBe(false); // brand new: nothing to come back from
    expect(isComeback([e('2026-12-10'), e('2026-12-13', 'reflection')], '2026-12-14')).toBe(true); // a reflection isn't a quest
  });

  it('Might adds % to hard quests only, capped', () => {
    const b = { ...none, might: 10 };
    expect(applyBoons({ id: 'x', xp: 100 }, 'hard', [], '2026-12-14', b)).toMatchObject({ xp: 110, might: 10, comeback: 0 });
    expect(applyBoons({ id: 'x', xp: 100 }, 'normal', [], '2026-12-14', b).xp).toBe(100);
    expect(applyBoons({ id: 'x', xp: 100 }, 'hard', [], '2026-12-14', { ...none, might: 90 }).might).toBe(MIGHT_CAP);
  });

  it('Resolve boosts the comeback quest by 5% a point, capped', () => {
    const hist = [e('2026-12-10')];
    expect(applyBoons({ id: 'x', xp: 100 }, 'easy', hist, '2026-12-14', { ...none, resolve: 3 })).toMatchObject({ xp: 115, comeback: 15 });
    expect(applyBoons({ id: 'x', xp: 100 }, 'easy', hist, '2026-12-14', { ...none, resolve: 40 }).comeback).toBe(RESOLVE_CAP);
    expect(applyBoons({ id: 'x', xp: 100 }, 'easy', [e('2026-12-13')], '2026-12-14', { ...none, resolve: 3 }).comeback).toBe(0);
  });

  it('with no boons nothing changes', () => {
    expect(applyBoons({ id: 'x', xp: 37 }, 'hard', [e('2026-12-01')], '2026-12-14', none)).toEqual({ xp: 37, crit: false, might: 0, comeback: 0 });
  });
});
