"use client";

import { useEffect, useRef } from "react";

interface PsxCowProps {
  className?: string;
  resolution?: number;
  speed?: number;
  label?: string;
}

export function PsxCow({ className = "", resolution = 180, speed = 0.7, label = "Vaca amarela girando" }: PsxCowProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let dispose: (() => void) | undefined;
    let cancelled = false;
    import("@/lib/psx-cow")
      .then(({ mountCow }) => {
        if (!cancelled) dispose = mountCow(canvas, { resolution, speed });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [resolution, speed]);

  return <canvas ref={canvasRef} role="img" aria-label={label} className={`pixelated block ${className}`} />;
}
