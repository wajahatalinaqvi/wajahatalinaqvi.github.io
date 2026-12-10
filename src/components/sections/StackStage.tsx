"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { FILTER_EVENT, layers, type LayerId } from "@/content/layers";
import { hasFastWebGL } from "@/lib/webgl";
import { ScrollTrigger } from "@/lib/motion";

const StackScene = dynamic(() => import("@/components/three/StackScene"), {
  ssr: false,
});

export function selectLayer(id: LayerId) {
  const layer = layers.find((item) => item.id === id);
  if (!layer) return;
  if (layer.filter)
    window.dispatchEvent(
      new CustomEvent(FILTER_EVENT, { detail: layer.filter }),
    );
  const target = document.querySelector<HTMLElement>(layer.href);
  if (!target) return;
  const lenis = (
    window as unknown as {
      __lenis?: { scrollTo: (el: HTMLElement, o: object) => void };
    }
  ).__lenis;
  const go = () => {
    if (lenis) lenis.scrollTo(target, { offset: -96 });
    else
      target.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
      });
  };
  go();
  // The filter change resizes the page, and a scroll-trigger refresh
  // restores the scroll position, which stops a smooth scroll where it is.
  // If one lands while this scroll is under way, carry on to the target.
  // Stop as soon as the visitor scrolls on their own.
  const inputs = ["wheel", "touchstart", "keydown"] as const;
  const done = () => {
    window.clearTimeout(timer);
    ScrollTrigger.removeEventListener("refresh", go);
    inputs.forEach((type) => window.removeEventListener(type, done));
  };
  ScrollTrigger.addEventListener("refresh", go);
  inputs.forEach((type) =>
    window.addEventListener(type, done, { passive: true }),
  );
  const timer = window.setTimeout(done, 2500);
}

export function StackStage() {
  const stage = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const [hovered, setHovered] = useState<LayerId | null>(null);
  const [env, setEnv] = useState<{
    webgl: boolean;
    reduced: boolean;
    fine: boolean;
  } | null>(null);
  const [visible, setVisible] = useState(true);
  // Compiling the scene's materials can stall the main thread for a moment,
  // so the scene mounts only once the headline entrance (~1.3s) has landed.
  const [mounted, setMounted] = useState(false);
  const reducedPref = env?.reduced;
  useEffect(() => {
    if (reducedPref === undefined) return;
    const timer = window.setTimeout(
      () => setMounted(true),
      reducedPref ? 0 : 1400,
    );
    return () => window.clearTimeout(timer);
  }, [reducedPref]);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () =>
      setEnv({
        webgl: hasFastWebGL(),
        reduced: reduce.matches,
        fine: fine.matches,
      });
    update();
    reduce.addEventListener("change", update);
    fine.addEventListener("change", update);
    return () => {
      reduce.removeEventListener("change", update);
      fine.removeEventListener("change", update);
    };
  }, []);

  // Scroll progress lives in a ref, read by the render loop; no React updates.
  useEffect(() => {
    const el = stage.current!;
    const onScroll = () => {
      const height = el.closest("section")?.offsetHeight ?? window.innerHeight;
      progress.current = Math.min(
        1,
        Math.max(0, window.scrollY / (height * 0.8)),
      );
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    observer.observe(el);
    return () => {
      window.removeEventListener("scroll", onScroll);
      observer.disconnect();
    };
  }, []);

  return (
    <div
      className="stack-stage"
      ref={stage}
      data-ready={env?.webgl ? "3d" : "flat"}
    >
      <div className="stack-canvas">
        {env?.webgl && mounted && (
          <StackScene
            hovered={hovered}
            onHover={setHovered}
            onSelect={selectLayer}
            progress={progress}
            reduced={env.reduced}
            interactive={env.fine && !env.reduced}
            active={visible}
          />
        )}
      </div>
      <nav className="stack-legend" aria-label="What I build, layer by layer">
        <ol>
          {layers.map((layer) => (
            <li key={layer.id}>
              <a
                href={layer.href}
                data-layer={layer.id}
                data-active={hovered === layer.id || undefined}
                onPointerEnter={() => setHovered(layer.id)}
                onPointerLeave={() => setHovered(null)}
                onFocus={() => setHovered(layer.id)}
                onBlur={() => setHovered(null)}
                onClick={(event) => {
                  event.preventDefault();
                  selectLayer(layer.id);
                }}
              >
                <span
                  className="stack-swatch"
                  style={{ background: layer.color }}
                />
                <span className="stack-name">{layer.name}</span>
                <span className="stack-line">{layer.line}</span>
                <span className="stack-tools">{layer.tools}</span>
              </a>
            </li>
          ))}
        </ol>
        <p className="stack-hint">
          {env?.fine
            ? "Drag to turn the stack. Pick a layer to see that work."
            : "Pick a layer to see that work."}
        </p>
      </nav>
    </div>
  );
}
