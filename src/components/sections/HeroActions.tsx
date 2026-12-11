"use client";

import { GlassButton } from "@/components/liquid-glass";

// GlassButton's asChild clones its one child, so the links must be created on
// the client: a child passed in from a server component arrives as a lazy
// reference that React.Children.only rejects.
export function HeroActions() {
  return (
    <>
      <GlassButton
        asChild
        size="lg"
        material="tinted"
        className="bg-[var(--cobalt)] text-white"
      >
        <a href="#work">See my work</a>
      </GlassButton>
      <GlassButton asChild size="lg" tint={0.35}>
        <a href="#contact">Start a project</a>
      </GlassButton>
    </>
  );
}
