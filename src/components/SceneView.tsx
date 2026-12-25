/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { sceneLoop, sceneStill } from '../data/shadowScenes';

const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * A horror scene that reacts to the urge: at full strength it's close, sharp
 * and bright enough to see; as the urge drains it pulls back, greys out and
 * sinks into the dark. Beaten, it's a faded memory in warm light.
 * Animated only when asked, when the player allows motion, and once it is
 * actually on screen (a scene on a hidden tab never downloads its video).
 */
export default function SceneView({
  id,
  strength = 1,
  animate = false,
  beaten = false,
  className = '',
  title,
}: {
  id: string;
  strength?: number;
  animate?: boolean;
  beaten?: boolean;
  className?: string;
  title?: string;
}) {
  const [motionOk, setMotionOk] = useState(true);
  useEffect(() => setMotionOk(!reducedMotion()), []);
  const boxRef = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const wantsVideo = animate && motionOk && !beaten;
  useEffect(() => {
    const el = boxRef.current;
    if (!wantsVideo || seen || !el) return;
    if (typeof IntersectionObserver === 'undefined') { setSeen(true); return; }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { setSeen(true); io.disconnect(); }
    }, { rootMargin: '200px' });
    io.observe(el);
    return () => io.disconnect();
  }, [wantsVideo, seen]);
  const s = Math.max(0, Math.min(1, strength));
  const style: React.CSSProperties = beaten
    ? { filter: 'grayscale(1) brightness(1.35) sepia(.35)', opacity: 0.28, transform: 'scale(1)' }
    : {
        filter: `grayscale(1) brightness(${(0.45 + 0.55 * s).toFixed(2)}) contrast(${(1 + 0.15 * s).toFixed(2)})`,
        opacity: 0.4 + 0.6 * s,
        transform: `scale(${(1 + 0.14 * s).toFixed(3)})`,
      };
  const media = { className: 'absolute inset-0 h-full w-full object-cover transition-[filter,opacity,transform] duration-1000 ease-out', style };
  return (
    <div ref={boxRef} className={`relative overflow-hidden bg-black ${className}`} role={title ? 'img' : undefined} aria-label={title} data-scene={id}>
      {wantsVideo && seen ? (
        <video {...media} src={sceneLoop(id)} poster={sceneStill(id)} autoPlay loop muted playsInline preload="auto" aria-hidden="true" />
      ) : (
        <img {...media} src={sceneStill(id)} alt="" loading="lazy" decoding="async" />
      )}
      <div className="pointer-events-none absolute inset-0" style={{ background: beaten ? 'radial-gradient(circle at 30% 40%, rgba(243,217,164,.35), rgba(5,5,16,.2) 70%)' : `radial-gradient(circle at 50% 45%, transparent ${Math.round(30 + 25 * s)}%, rgba(0,0,0,.92))` }} />
    </div>
  );
}
