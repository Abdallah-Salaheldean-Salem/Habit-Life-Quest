/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// App returns early while no character exists yet (the creation screen).
// Any hook below that return runs only after BEGIN, which changes the hook
// count between renders and crashes React (error #310). Keep them above it.
describe('App hooks', () => {
  it('has no hooks below the character-creation early return', () => {
    const src = readFileSync(fileURLToPath(new URL('./App.tsx', import.meta.url)), 'utf8').split('\n');
    const ret = src.findIndex((l) => l.startsWith('  if (!hasCreatedCharacter) {'));
    expect(ret).toBeGreaterThan(0);
    const late = src
      .map((l, i) => ({ l, n: i + 1 }))
      .slice(ret)
      .filter(({ l }) => /^ {2}\S.*\buse(State|Effect|LayoutEffect|Ref|Memo|Callback|Reducer|Context|IsDesktop|MediaQuery|StickyTop)\b\s*(<[^>]*>)?\(/.test(l));
    expect(late.map(({ l, n }) => `${n}: ${l.trim()}`)).toEqual([]);
  });
});
