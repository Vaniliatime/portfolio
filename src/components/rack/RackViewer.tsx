"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Box, Minus, Plus, Rotate3D, RotateCcw } from "lucide-react";
import { rack } from "@/content/rack";
import { t, type Locale } from "@/lib/i18n";
import type { mountRack } from "./scene";

const button = "inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-full hover:bg-accent-wash hover:text-accent focus-visible:outline-accent";

export function RackViewer({ lang, cover }: { lang: Locale; cover: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<ReturnType<typeof mountRack> | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "fallback">("loading");
  const [closed, setClosed] = useState(true);

  useEffect(() => {
    let active = true;
    import("./scene").then(({ mountRack }) => {
      if (!active || !canvas.current) return;
      view.current = mountRack(canvas.current);
      setStatus("ready");
    }).catch(error => {
      console.error(error);
      if (active) setStatus("fallback");
    });
    return () => {
      active = false;
      view.current?.dispose();
      view.current = null;
    };
  }, []);

  return (
    <section id="rack" aria-label={t(rack.title, lang)} className="scroll-mt-24 overflow-hidden rounded-2xl border border-line bg-surface-2 shadow-card">
      <div className="relative h-[clamp(390px,71svh,810px)] bg-[radial-gradient(ellipse_at_center,var(--surface),transparent_76%)]">
        {status === "fallback" && <Image fill src={cover} alt={t(rack.title, lang)} className="object-contain" />}
        <canvas
          ref={canvas}
          aria-label={t(rack.description, lang)}
          tabIndex={status === "ready" ? 0 : -1}
          className="block h-full w-full cursor-grab active:cursor-grabbing focus-visible:outline-offset-[-3px]"
          onKeyDown={event => {
            const arrows: Record<string, [number, number]> = {
              ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, -0.2], ArrowDown: [0, 0.2],
            };
            const delta = arrows[event.key];
            if (delta) {
              event.preventDefault();
              view.current?.rotate(...delta);
            }
          }}
        />
      </div>
      <div className="flex min-h-16 flex-wrap items-center justify-center gap-1 border-t border-line bg-surface p-2 text-sm font-medium sm:px-5">
        {status !== "ready" ? <span role="status">{t(rack[status], lang)}</span> : (
          <>
            <span className="mr-auto hidden items-center gap-2 text-ink-muted sm:flex">
              <Rotate3D size={18} />{t(rack.hint, lang)}
            </span>
            <button type="button" className={button + " px-3"} onClick={() => {
              view.current?.panels(!closed);
              setClosed(!closed);
            }}>
              <Box size={17} />{t(closed ? rack.remove : rack.attach, lang)}
            </button>
            <span className="mx-1 h-5 w-px bg-line" />
            <button type="button" className={button} aria-label={t(rack.farther, lang)} onClick={() => view.current?.zoom(0.8)}><Minus size={18} /></button>
            <button type="button" className={button} aria-label={t(rack.closer, lang)} onClick={() => view.current?.zoom(1.25)}><Plus size={18} /></button>
            <button type="button" className={button} aria-label={t(rack.reset, lang)} onClick={() => view.current?.reset()}><RotateCcw size={17} /></button>
          </>
        )}
      </div>
    </section>
  );
}
