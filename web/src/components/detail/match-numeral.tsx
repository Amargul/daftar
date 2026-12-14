'use client';
// The score numeral. A new check counts up from 0 over 600ms. The count is written straight into
// the text node, so the page does not re-render on every frame. Reduced motion shows the value.
import { useLayoutEffect, useRef } from 'react';

const COUNT_MS = 600;

export function MatchNumeral({ value, animate }: { value: number; animate: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const node = ref.current?.firstChild;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!node || !animate || reduced) return;

    let frame = 0;
    const start = performance.now();
    node.nodeValue = '0';
    const tick = (now: number) => {
      const t = Math.min((now - start) / COUNT_MS, 1);
      node.nodeValue = String(Math.round(value * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, animate]);

  return (
    <p
      role="img"
      aria-label={`Match score ${value} out of 100`}
      className="tnum font-serif text-[120px] leading-[0.8] font-medium text-accent md:text-[200px]"
    >
      <span aria-hidden="true">{value}</span>
    </p>
  );
}
