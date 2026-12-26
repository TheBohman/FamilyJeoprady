"use client";

import { useLayoutEffect, useRef } from "react";

interface FitTextProps {
  text: string;
  className?: string;
  maxRem?: number;
  minRem?: number;
}

/**
 * Renders text at `maxRem`, shrinking the font until no word overflows the
 * element's width. Re-fits on resize and once web fonts have loaded.
 */
export default function FitText({
  text,
  className,
  maxRem = 3.2,
  minRem = 1.2,
}: FitTextProps) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const fit = () => {
      let size = maxRem;
      el.style.fontSize = `${size}rem`;
      while (size > minRem && el.scrollWidth > el.clientWidth) {
        size = Math.max(minRem, size - 0.1);
        el.style.fontSize = `${size}rem`;
      }
    };

    fit();
    document.fonts?.ready.then(fit);

    let lastWidth = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth !== lastWidth) {
        lastWidth = el.clientWidth;
        fit();
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [text, maxRem, minRem]);

  return (
    <div ref={ref} className={className}>
      {text}
    </div>
  );
}
