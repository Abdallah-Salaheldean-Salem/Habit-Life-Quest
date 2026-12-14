/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// ---------------------------------------------------------
// RETENTION COUNTS — anonymous, opt-out.
// Once a day (and again when the day's quest count changes) the app tells
// the server: a random ID made on this device, the local date, how many
// quests were logged today, and whether the player is signed in. Nothing
// else: no name, no account, no habit names. The server turns these into
// day-1 / day-7 / day-30 retention (see supabase/migrations/0003).
// ---------------------------------------------------------

import { supabase } from './supabase';

const ID_KEY = 'habitquest:metrics-id';
const SENT_KEY = 'habitquest:metrics-sent';
const OFF_KEY = 'habitquest:metrics-off';
/** Set to '1' to send from localhost (tests intercept the request). */
const DEV_KEY = 'habitquest:metrics-dev';

const read = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string | null) => {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch {
    /* storage blocked: nothing to remember, nothing sent twice matters */
  }
};

export const metricsOn = () => read(OFF_KEY) !== '1';
export const setMetricsOn = (on: boolean) => write(OFF_KEY, on ? null : '1');

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]', ''];

/** Whether this device should send at all: on, real time (not the time-travel tester), and a real site. */
export function canTrack(o: { on: boolean; live: boolean; host: string; dev: boolean }): boolean {
  return o.on && o.live && (o.dev || !LOCAL_HOSTS.includes(o.host));
}

export interface DayPing {
  day: string;
  logs: number;
  signedIn: boolean;
}

/** Send only when something changed since the last successful send. */
export const pingKey = (p: DayPing) => `${p.day}|${p.logs}|${p.signedIn ? 1 : 0}`;
export const shouldSend = (p: DayPing, last: string | null) => pingKey(p) !== last;

function playerId(): string {
  let id = read(ID_KEY);
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
    id =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
            const r = (Math.random() * 16) | 0;
            return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
          });
    write(ID_KEY, id);
  }
  return id;
}

let inFlight = false;

/** Fire-and-forget: never throws, never blocks the app; a failed send is retried next time. */
export async function trackDay(p: DayPing, live: boolean): Promise<void> {
  if (inFlight) return;
  const host = typeof location !== 'undefined' ? location.hostname : '';
  if (!canTrack({ on: metricsOn(), live, host, dev: read(DEV_KEY) === '1' })) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  if (!shouldSend(p, read(SENT_KEY))) return;
  inFlight = true;
  try {
    const { error } = await supabase.rpc('hq_track', {
      p_player: playerId(),
      p_day: p.day,
      p_logs: Math.max(0, Math.min(500, Math.round(p.logs))),
      p_signed_in: p.signedIn,
    });
    if (!error) write(SENT_KEY, pingKey(p));
  } catch {
    /* offline or blocked: try again on the next change or open */
  } finally {
    inFlight = false;
  }
}
