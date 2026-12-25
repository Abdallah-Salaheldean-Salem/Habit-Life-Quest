/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';

/**
 * Phones: a big card folds into one row (icon, title, one line) that opens
 * in place. PC: the card renders as it is.
 */
export default function PhoneFold({
  fold,
  forceOpen = false,
  icon,
  tint,
  title,
  note,
  className = '',
  testId,
  children,
}: {
  fold: boolean;
  forceOpen?: boolean;
  icon: React.ReactNode;
  tint: string;
  title: string;
  note: string;
  className?: string;
  testId?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  if (!fold) return <>{children}</>;
  const shown = open || forceOpen;
  return (
    <div className={className} data-testid={testId}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={shown}
        className="flex w-full items-center gap-3 rounded-[14px] border border-white/[0.07] bg-[#12121e] px-3 py-3 text-left cursor-pointer active:bg-white/[0.03]"
      >
        <span className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[9px]" style={{ background: tint }} aria-hidden>
          {icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[14.5px] font-medium text-slate-100">{title}</span>
          <span className="block truncate text-[12.5px] text-slate-500">{note}</span>
        </span>
        <ChevronRight className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${shown ? 'rotate-90' : ''}`} aria-hidden />
      </button>
      {shown && <div className="mt-2 [&>*:last-child]:mb-0">{children}</div>}
    </div>
  );
}
