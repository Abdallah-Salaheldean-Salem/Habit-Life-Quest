/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import SceneView from './SceneView';
import { SHADOW_SCENES, sceneById } from '../data/shadowScenes';

/** Pick a new shadow's form by looking: a swipeable row of the living forms, the chosen one named below. */
export default function FormStrip({ value, onChange, className = '' }: { value: string; onChange: (id: string) => void; className?: string }) {
  const chosen = sceneById(value);
  return (
    <div className={className}>
      <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-slate-500">Give it a form</p>
      <ul className="mt-1.5 flex snap-x gap-1.5 overflow-x-auto pb-1.5" aria-label="Forms">
        {SHADOW_SCENES.map((sc) => (
          <li key={sc.id} className="shrink-0 snap-start">
            <button type="button" onClick={() => onChange(sc.id)} aria-pressed={value === sc.id} aria-label={sc.graphic ? `${sc.name} (graphic)` : sc.name} data-pick={sc.id}
              className={`relative block w-14 overflow-hidden rounded-md border-2 cursor-pointer sm:w-16 ${value === sc.id ? 'border-fuchsia-500' : 'border-transparent opacity-70 hover:opacity-100'}`}>
              <SceneView id={sc.id} strength={0.85} animate className="aspect-[3/4]" />
              {sc.graphic && <span className="absolute inset-x-0 bottom-0 bg-rose-950/80 text-center font-mono text-[7px] font-bold uppercase tracking-wider text-rose-200">Graphic</span>}
            </button>
          </li>
        ))}
      </ul>
      {chosen && <p className="text-center font-serif text-sm italic text-fuchsia-200" data-chosen-form>{chosen.name}</p>}
    </div>
  );
}
