/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Users, Copy, Check, Flame, X } from 'lucide-react';
import ClassHero from './ClassHero';
import { buddyApi, buddyShowedUp, BuddyHero, BuddyState, REQUEST_TEXT } from '../utils/buddy';

const REFRESH_MS = 90_000;
const CHEER_SEEN = 'habitquest:cheer-seen';

/**
 * The buddy: one friend, linked by Character ID. Both heroes, whether each of
 * you showed up today, each streak, and one cheer a day. Needs Sync.
 */
export default function BuddyCard({
  signedIn,
  today,
  name,
  hero,
  showedUp,
  streak,
  onOpenSync,
  onToast,
}: {
  signedIn: boolean;
  today: string;
  name: string;
  hero: BuddyHero;
  showedUp: boolean;
  streak: number;
  onOpenSync: () => void;
  onToast: (msg: string) => void;
}) {
  const [state, setState] = useState<BuddyState | null>(null);
  const [failed, setFailed] = useState(false);
  const [theirId, setTheirId] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const published = useRef('');

  const mine = { name, hero, day: today, showedUp, streak };
  const mineKey = JSON.stringify(mine);

  const refresh = useCallback(async () => {
    if (!signedIn) return;
    try {
      const s = await buddyApi.state(today);
      setState(s);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [signedIn, today]);

  useEffect(() => {
    if (!signedIn) {
      setState(null);
      return;
    }
    refresh();
    const t = setInterval(() => document.visibilityState === 'visible' && refresh(), REFRESH_MS);
    const onShow = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', onShow);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', onShow);
    };
  }, [signedIn, refresh]);

  // Share your status only once someone is linked or asking, and only when it changed.
  const involved = !!state && (!!state.buddy || !!state.outgoing || state.incoming.length > 0);
  useEffect(() => {
    if (!signedIn || !involved || published.current === mineKey) return;
    published.current = mineKey;
    buddyApi.publish(mine).catch(() => {
      published.current = '';
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn, involved, mineKey]);

  // A cheer received: say so once a day, in the app too.
  const buddy = state?.buddy ?? null;
  useEffect(() => {
    if (!buddy?.cheered_me) return;
    try {
      if (localStorage.getItem(CHEER_SEEN) === today) return;
      localStorage.setItem(CHEER_SEEN, today);
    } catch {
      /* show it anyway */
    }
    onToast(`🔥 ${buddy.name} cheered you on`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buddy?.cheered_me, today]);

  const act = async (fn: () => Promise<unknown>, after?: (r: unknown) => void) => {
    setBusy(true);
    setNote('');
    try {
      const r = await fn();
      after?.(r);
      await refresh();
    } catch {
      setNote("Couldn't reach the server. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  };

  const copyId = async () => {
    if (!state?.me) return;
    try {
      await navigator.clipboard.writeText(state.me);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* the ID is on screen to copy by hand */
    }
  };

  const shell = (children: React.ReactNode) => (
    <section id="buddy-card" aria-label="Your buddy" className="mb-6 rounded-xl border border-emerald-500/25 bg-gradient-to-br from-emerald-500/[0.06] via-[#15152a] to-[#15152a] p-4 sm:p-6">
      <h3 className="flex items-center gap-1.5 font-serif text-sm uppercase tracking-widest text-emerald-300">
        <Users className="h-4 w-4" /> Your buddy
      </h3>
      {children}
    </section>
  );
  const btn = 'rounded-lg px-3 py-2 font-sans text-[11px] font-bold uppercase tracking-widest cursor-pointer disabled:opacity-50';
  const primary = `${btn} bg-gradient-to-r from-emerald-500 to-emerald-300 text-[#052e1f]`;
  const ghost = `${btn} border border-white/15 text-slate-300 hover:bg-white/5`;
  const pill = (on: boolean) =>
    `inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-widest ${on ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' : 'border-white/10 text-slate-400'}`;

  if (!signedIn) {
    return shell(
      <>
        <p className="mt-2 text-sm leading-relaxed text-slate-300">
          One friend. You'll each see the other's hero and whether they showed up today, and you can cheer each other on. Nothing else is shared.
        </p>
        <button type="button" onClick={onOpenSync} className={`mt-3 ${primary}`}>Turn on Sync to add a buddy</button>
      </>,
    );
  }

  if (!state) {
    return shell(<p className="mt-2 text-sm text-slate-400">{failed ? "Couldn't load your buddy. You may be offline." : 'Loading…'}</p>);
  }

  if (buddy) {
    const theyShowedUp = buddyShowedUp(buddy, today);
    return shell(
      <>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {[
            { who: 'You', h: hero, on: showedUp, n: streak },
            { who: buddy.name, h: buddy.hero, on: theyShowedUp, n: buddy.streak },
          ].map((p, k) => (
            <div key={k} className="flex flex-col items-center text-center" data-buddy-side={k === 0 ? 'me' : 'them'}>
              {p.h ? (
                <ClassHero cls={p.h.cls} look={p.h.look} tiers={p.h.tiers} fire={p.h.fire} gear={p.h.gear} aura={p.h.aura} className="w-24 sm:w-32 aspect-[2/3]" title={p.who} />
              ) : (
                <div className="flex w-24 sm:w-32 aspect-[2/3] items-center justify-center rounded-lg border border-dashed border-white/10 text-[10px] text-slate-500">Not synced yet</div>
              )}
              <p className="mt-1 truncate max-w-full font-serif text-sm font-bold text-slate-100">{p.who}</p>
              <span className={`mt-1 ${pill(p.on)}`}>{p.on ? '✓ Showed up' : 'Not yet today'}</span>
              <p className="mt-2 font-serif text-lg font-bold leading-none text-[#f3e5ab]">{p.n}</p>
              <p className="text-[10px] text-slate-500">{p.n === 1 ? 'day' : 'days'} in a row</p>
            </div>
          ))}
        </div>
        <button
          type="button"
          disabled={busy || buddy.i_cheered}
          onClick={() => act(() => buddyApi.cheer(today), (r) => r === 'ok' && onToast(`🔥 Cheer sent to ${buddy.name}`))}
          className={`mt-4 w-full ${buddy.i_cheered ? `${btn} border border-emerald-500/30 text-emerald-300` : primary}`}
        >
          {buddy.i_cheered ? `✓ You cheered ${buddy.name} today` : <span className="inline-flex items-center gap-1.5"><Flame className="h-3.5 w-3.5" /> Cheer {buddy.name} on</span>}
        </button>
        <p className="mt-1.5 text-center text-[11px] text-slate-500">One cheer a day. {buddy.name} gets a gentle nudge.</p>
        {buddy.cheered_me && <p className="mt-2 text-center font-serif text-sm italic text-emerald-200">✦ {buddy.name} cheered you on</p>}
        {note && <p className="mt-2 text-center text-xs text-rose-300">{note}</p>}
        <div className="mt-3 border-t border-white/5 pt-2 text-center">
          {confirmEnd ? (
            <span className="text-xs text-slate-400">
              End your buddy link with {buddy.character_id}?{' '}
              <button type="button" className="font-bold text-rose-300 underline cursor-pointer" onClick={() => act(() => buddyApi.remove(buddy.pair), () => setConfirmEnd(false))}>End it</button>{' '}
              <button type="button" className="underline cursor-pointer" onClick={() => setConfirmEnd(false)}>Keep</button>
            </span>
          ) : (
            <button type="button" onClick={() => setConfirmEnd(true)} className="font-mono text-[9px] uppercase tracking-widest text-slate-500 hover:text-slate-300 cursor-pointer">
              {buddy.character_id} · End buddy link
            </button>
          )}
        </div>
      </>,
    );
  }

  return shell(
    <>
      {state.incoming.map((r) => (
        <div key={r.id} className="mt-3 rounded-lg border border-[#d4af37]/30 bg-[#d4af37]/5 p-3" data-buddy-request={r.character_id}>
          <p className="text-sm text-slate-200"><b className="font-mono">{r.character_id}</b> wants to be your buddy.</p>
          <div className="mt-2 flex gap-2">
            <button type="button" disabled={busy} className={`flex-1 ${primary}`} onClick={() => act(() => buddyApi.respond(r.id, true), (x) => setNote(REQUEST_TEXT[String(x)] ?? ''))}>Accept</button>
            <button type="button" disabled={busy} className={`flex-1 ${ghost}`} onClick={() => act(() => buddyApi.respond(r.id, false))}>Decline</button>
          </div>
        </div>
      ))}
      <p className="mt-2 text-sm leading-relaxed text-slate-300">
        One friend. You'll each see the other's hero and whether they showed up today. Nothing else.
      </p>
      <p className="mt-3 font-mono text-[9px] font-bold uppercase tracking-widest text-slate-500">Your Character ID</p>
      <div className="mt-1 flex items-center justify-between rounded-lg border border-white/10 bg-[#0d0d1c] px-3 py-2">
        <span className="font-mono text-sm text-[#f3e5ab]">{state.me}</span>
        <button type="button" onClick={copyId} className="flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-widest text-emerald-300 cursor-pointer" aria-label="Copy your Character ID">
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      {state.outgoing ? (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-white/10 p-3 text-sm text-slate-300">
          <span>Waiting for <b className="font-mono">{state.outgoing.character_id}</b> to accept.</span>
          <button type="button" disabled={busy} onClick={() => act(() => buddyApi.remove(state.outgoing!.id))} aria-label="Cancel request" className="rounded p-1 text-slate-500 hover:text-slate-200 cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <form
          className="mt-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!theirId.trim()) return;
            act(() => buddyApi.request(theirId), (r) => {
              setNote(REQUEST_TEXT[String(r)] ?? '');
              if (r === 'sent' || r === 'linked') setTheirId('');
            });
          }}
        >
          <label className="font-mono text-[9px] font-bold uppercase tracking-widest text-slate-500" htmlFor="buddy-id">Or enter theirs</label>
          <input
            id="buddy-id"
            value={theirId}
            onChange={(e) => setTheirId(e.target.value)}
            maxLength={40}
            autoComplete="off"
            placeholder="e.g. kenji#1093"
            className="mt-1 w-full rounded-lg border border-white/10 bg-[#0d0d1c] px-3 py-2 text-sm outline-none focus:border-emerald-500/60"
          />
          <button type="submit" disabled={busy || !theirId.trim()} className={`mt-2 w-full ${primary}`}>Send buddy request</button>
        </form>
      )}
      {note && <p className="mt-2 text-xs text-emerald-200" role="status">{note}</p>}
      <p className="mt-3 border-t border-dashed border-white/10 pt-2 text-[11px] text-slate-500">Either of you can end it any time. Nothing is shown to anyone else.</p>
    </>,
  );
}
