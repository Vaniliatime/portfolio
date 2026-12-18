"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import type { mountRack } from "./scene";

interface Props {
  cover: string;
  alt: string;
  className?: string;
  animate?: boolean;
}

export function RackPreview({ cover, alt, className, animate = false }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const visible = useInView(canvas, { margin: "100px" });
  const reduced = useReducedMotion();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!visible || failed) return;
    let active = true;
    let view: ReturnType<typeof mountRack> | undefined;
    let frame = 0;
    import("./scene").then(({ mountRack }) => {
      if (!active || !canvas.current) return;
      view = mountRack(canvas.current, true);
      if (!animate || reduced) return;
      const start = performance.now();
      let previous = 0;
      const turn = (now: number) => {
        const progress = Math.min(1, (now - start) / 6000);
        const angle = 0.55 * (Math.cos(Math.PI * progress) - 1);
        view?.rotate(angle - previous, 0);
        previous = angle;
        if (progress < 1) frame = requestAnimationFrame(turn);
      };
      frame = requestAnimationFrame(turn);
    }).catch(error => {
      console.error(error);
      if (active) setFailed(true);
    });
    return () => {
      active = false;
      cancelAnimationFrame(frame);
      view?.dispose();
    };
  }, [visible, failed, animate, reduced]);

  return (
    <span className={cn("pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,var(--surface),var(--accent-wash))]", className)}>
      {failed ? (
        <Image src={cover} alt={alt} fill className="object-contain" />
      ) : (
        <canvas ref={canvas} aria-label={alt} className="block h-full w-full" />
      )}
    </span>
  );
}
