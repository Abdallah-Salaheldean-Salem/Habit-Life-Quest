/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { shadowRecord, willpower, pactDue, pactMissedDays, identityVotes, identityOf, graduationReady, nextDifficulty, traitName, NEEDS, DEFAULT_IDENTITY } from './cure';
import { getDaysAgoStr } from './logic';
import { Debuff, LedgerEntry, Quest, TriggerEvent } from '../types';

const TODAY = '2026-11-24';
const ago = (n: number) => getDaysAgoStr(TODAY, n);
const debuff = (over: Partial<Debuff> = {}): Debuff => ({ id: 'd1', name: 'The Scroll', stage: 'active', cueRemovals: [], mode: 'abstinence', cleanSince: TODAY, totalCleanDays: 0, lapsePlan: '', createdAt: ago(30), ...over });
const trig = (acted: boolean, over: Partial<TriggerEvent> = {}): TriggerEvent => ({ id: Math.random() + '', debuffId: 'd1', at: TODAY, place: '', mood: '', precededBy: 'urge', acted, intensity: 4, ...over });
const quest = (over: Partial<Quest> = {}): Quest => ({ id: 'q1', title: 'Read 10 pages', stat: 'mind', difficulty: 'normal', type: 'daily', target: 1, active: true, createdAt: ago(100), ...over });
const log = (date: string, over: Partial<LedgerEntry> = {}): LedgerEntry => ({ id: Math.random() + '', date, questId: 'q1', questTitle: 'q', xp: 10, stat: 'mind', difficulty: 'normal', type: 'daily', kind: 'full', ...over });

describe('shadows', () => {
  it('a fresh shadow is at full strength and looming', () => {
    expect(shadowRecord(debuff(), [], TODAY)).toMatchObject({ wins: 0, strength: 1, stage: 'Looming' });
  });

  it('weakens with every round won and every clean day; losses never erase wins', () => {
    const triggers = [...Array.from({ length: 10 }, () => trig(false, { intensityAfter: 2 })), trig(true), trig(false, { debuffId: 'other' })];
    const r = shadowRecord(debuff({ cleanSince: ago(20), totalCleanDays: 10 }), triggers, TODAY);
    expect(r).toMatchObject({ wins: 10, losses: 1, cleanDays: 30 });
    expect(r.strength).toBeCloseTo(1 - 60 / 150);
    expect(r.stage).toBe('Wavering');
    expect(r.recent).toHaveLength(10);
  });

  it('a mapping-stage shadow counts no clean days yet, and never drops below a sliver', () => {
    expect(shadowRecord(debuff({ stage: 'mapping', cleanSince: ago(40) }), [], TODAY).cleanDays).toBe(0);
    const many = Array.from({ length: 100 }, () => trig(false));
    expect(shadowRecord(debuff(), many, TODAY)).toMatchObject({ strength: 0.08, stage: 'Broken' });
  });

  it('willpower counts every round won against any shadow', () => {
    expect(willpower([trig(false), trig(false, { debuffId: 'x' }), trig(true)])).toBe(2);
  });

  it('every need offers swaps', () => {
    for (const n of NEEDS) expect(n.swaps.length).toBeGreaterThan(0);
  });
});

describe('pacts', () => {
  const pact = { misses: 2 as const, owe: 'a 20-minute walk', createdAt: ago(10) };

  it('comes due after the chosen number of missed days in a row (today never counts)', () => {
    const q = quest({ pact });
    expect(pactMissedDays(q, [log(ago(1))], TODAY)).toBe(0);
    expect(pactDue(q, [log(ago(2))], TODAY)).toBe(false); // missed yesterday only
    expect(pactDue(q, [log(ago(3))], TODAY)).toBe(true); // missed 2 days
    expect(pactDue(q, [log(ago(3)), log(TODAY)], TODAY)).toBe(false); // done today
  });

  it('paying it clears the slate; a new pact starts fresh', () => {
    expect(pactDue(quest({ pact: { ...pact, paidOn: ago(1) } }), [], TODAY)).toBe(false);
    expect(pactDue(quest({ pact: { ...pact, createdAt: ago(1) } }), [], TODAY)).toBe(false);
  });

  it('minimum days count as done; archived and non-daily quests are never due', () => {
    expect(pactDue(quest({ pact }), [log(ago(1), { kind: 'minimum' })], TODAY)).toBe(false);
    expect(pactDue(quest({ pact, active: false }), [], TODAY)).toBe(false);
    expect(pactDue(quest({ pact, type: 'weekly' }), [], TODAY)).toBe(false);
  });
});

describe('identity votes', () => {
  it('each completion votes for its identity; custom identities group across quests', () => {
    const qs = [quest(), quest({ id: 'q2', identity: 'I am a reader' }), quest({ id: 'q3', identity: 'I am a reader', stat: 'spirit' })];
    const ledger = [log(TODAY), log(TODAY, { questId: 'q2' }), log(TODAY, { questId: 'q3', kind: 'minimum' }), log(TODAY, { questId: 'q3', kind: 'reflection' })];
    expect(identityVotes(qs, ledger)).toEqual([
      { identity: 'I am a reader', votes: 2, stat: 'mind' },
      { identity: DEFAULT_IDENTITY.mind, votes: 1, stat: 'mind' },
    ]);
    expect(identityOf({ stat: 'body', identity: '  ' })).toBe('I am strong');
  });
});

describe('graduation', () => {
  it('a habit done daily for ~66 days graduates once', () => {
    const daily = Array.from({ length: 30 }, (_, i) => log(ago(i)));
    expect(graduationReady(quest({ createdAt: ago(70) }), daily, TODAY)).toBe(true);
    expect(graduationReady(quest({ createdAt: ago(20) }), daily, TODAY)).toBe(false);
    expect(graduationReady(quest({ createdAt: ago(70), graduatedOn: ago(1) }), daily, TODAY)).toBe(false);
    expect(graduationReady(quest({ createdAt: ago(70) }), daily.slice(0, 15), TODAY)).toBe(false);
  });

  it('names the trait and raises the bar', () => {
    expect(traitName({ stat: 'mind', identity: 'I am a reader' })).toBe('Reader');
    expect(traitName({ stat: 'body' })).toBe('Strong');
    expect([nextDifficulty('easy'), nextDifficulty('normal'), nextDifficulty('hard')]).toEqual(['normal', 'hard', 'hard']);
  });
});
