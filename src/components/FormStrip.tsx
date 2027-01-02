/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import SceneView from './SceneView';
import { SHADOW_SCENES, sceneById } from '../data/shadowScenes';

/**
 * Pick a new shadow's form by looking, the chosen one named below.
 * Phones: a swipeable row. PC: every form at once in a small grid (no
 * scrollbar), and pointing at a form shows its name.
 */
export default function FormStrip({ value, onChange, className = '', compact = false, onPoint, phoneGrid = false }: {
  value: string;
  onChange: (id: string) => void;
  className?: string;
  /** PC: one row of small thumbnails, for screens that already show the form big. */
  compact?: boolean;
  /** Phones: show every form in a grid of bigger thumbnails instead of a sideways strip. */
  phoneGrid?: boolean;
  /** Called with the form being pointed at (or null), so a big preview can follow it. */
  onPoint?: (id: string | null) => void;
}) {
  const [pointed, setPointedState] = useState<string | null>(null);
  const setPointed = (id: string | null) => { setPointedState(id); onPoint?.(id); };
  const chosen = sceneById(value);
  const named = (pointed && sceneById(pointed)) || chosen;
  return (
    <div className={className}>
      <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-slate-500">Give it a form</p>
      <ul
        className={`mt-1.5 ${phoneGrid ? 'grid grid-cols-4 gap-2 pb-1.5 max-lg:[&>li]:min-w-0' : 'flex snap-x gap-1.5 overflow-x-auto pb-1.5'} lg:grid lg:overflow-visible lg:pb-2 ${compact ? 'lg:grid-cols-[repeat(auto-fit,minmax(0,1fr))] lg:gap-1' : 'lg:grid-cols-[repeat(auto-fill,minmax(3.5rem,1fr))]'}`}
        aria-label="Forms"
        onMouseLeave={() => setPointed(null)}
      >
        {SHADOW_SCENES.map((sc) => (
          <li key={sc.id} className="shrink-0 snap-start">
            <button type="button" onClick={() => onChange(sc.id)} aria-pressed={value === sc.id} aria-label={sc.graphic ? `${sc.name} (graphic)` : sc.name} data-pick={sc.id}
              onMouseEnter={() => setPointed(sc.id)} onFocus={() => setPointed(sc.id)} onBlur={() => setPointed(null)} title={sc.name}
              className={`relative block overflow-hidden rounded-md border-2 cursor-pointer lg:w-full ${phoneGrid ? 'w-full' : 'w-14 sm:w-16'} lg:transition-all ${value === sc.id ? 'border-fuchsia-500 lg:shadow-[0_0_12px_rgba(217,70,239,0.45)]' : 'border-transparent opacity-70 hover:opacity-100 lg:hover:border-fuchsia-500/40'}`}>
              <SceneView id={sc.id} strength={0.85} animate className="aspect-[3/4]" />
              {sc.graphic && (
                <span className={`absolute inset-x-0 bottom-0 bg-rose-950/80 text-center font-mono text-[7px] font-bold uppercase tracking-wider text-rose-200 ${compact ? 'lg:text-[6px] lg:tracking-normal' : ''}`}>
                  Graphic
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
      {named && (
        <p className={`text-center font-serif text-sm italic ${named === chosen ? 'text-fuchsia-200' : 'text-fuchsia-200/60'}`} data-chosen-form={named === chosen ? '' : undefined}>
          {named.name}
        </p>
      )}
    </div>
  );
}
