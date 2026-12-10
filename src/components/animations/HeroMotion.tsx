"use client";
import { useRef, type ReactNode } from "react";
import { gsap, SplitText, useGSAP, motionConditions } from "@/lib/motion";

// The page's one orchestrated entrance: the headline rises line by line while
// the 3D stack opens beside it (the stack runs its own opening in the scene).
export function HeroMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add(motionConditions, (context) => {
        const { reduce, mobile } = context.conditions!;
        if (reduce) return;
        const split = SplitText.create(".stack-title > span:not(.sr-only)", {
          type: "chars",
          mask: "chars",
          charsClass: "stack-char",
          aria: "none",
        });
        gsap
          .timeline({ defaults: { ease: "expo.out", duration: 1.05 } })
          .from(split.chars, { yPercent: 110, stagger: 0.022 }, 0.1)
          .from(
            "[data-hero]",
            { y: 16, opacity: 0, stagger: 0.08, duration: 0.8 },
            0.45,
          )
          .from(
            ".stack-legend li",
            { x: 14, opacity: 0, stagger: 0.07, duration: 0.7 },
            0.9,
          );

        // The headline's width axis follows the stack: as the layers pull
        // apart on scroll, "Interface" condenses toward "to infrastructure."
        if (!mobile)
          gsap.to(".stack-title-wide", {
            "--wdth": 80,
            ease: "none",
            scrollTrigger: {
              trigger: root.current,
              start: "top top",
              end: "bottom top",
              scrub: 0.4,
            },
          });
        return () => split.revert();
      });
      return () => media.revert();
    },
    { scope: root },
  );
  return (
    <section ref={root} className="stack-hero" aria-labelledby="hero-heading">
      {children}
    </section>
  );
}
