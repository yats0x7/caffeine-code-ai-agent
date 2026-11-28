"use client";

import { useEffect, type RefObject } from "react";
import { voice } from "@/lib/voice";

// Writes the teacher's current loudness into a --lvl CSS variable on the element,
// once per frame, without re-rendering React.
export function useVoiceLevel(ref: RefObject<HTMLElement | SVGElement | null>) {
  useEffect(() => {
    let raf = 0;
    let smooth = 0;
    const tick = () => {
      const target = voice().level();
      smooth += (target - smooth) * (target > smooth ? 0.55 : 0.2);
      ref.current?.style.setProperty("--lvl", smooth.toFixed(3));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ref]);
}
