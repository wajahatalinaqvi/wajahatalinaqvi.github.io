---
title: "4 GSAP bugs I hit building an interactive Next.js portfolio"
description: "Smooth scroll fighting ScrollTrigger snap, text stuck invisible in production, hidden elements stealing clicks: what caused each GSAP bug and how I fixed it."
date: 2026-12-02
tags:
  - GSAP
  - Next.js
  - Animation
  - Accessibility
draft: false
---

I recently rebuilt this portfolio as a statically exported Next.js site with a lot of motion: smooth scrolling with [Lenis](https://lenis.darkroom.engineering/), split-text headings, a pinned horizontal section, a drag-and-throw "Stack Lab", and a canvas dot field in the hero. Everything is driven by GSAP 3.15, which now ships SplitText, ScrambleText, Draggable, Inertia and Flip for free.

Most of it worked the first time. Four things didn't, and every one of them looked fine on my machine before it broke somewhere else. If you build with GSAP, at least one of these will save you an afternoon.

## 1. Lenis and ScrollTrigger snap fight each other

The process section pins while five cards slide sideways, and I gave its ScrollTrigger a `snap` so it would settle on a card:

```ts
scrollTrigger: {
  trigger: ".approach-stage",
  pin: true,
  scrub: 0.8,
  snap: { snapTo: 1 / (items.length - 1), duration: { min: 0.2, max: 0.6 } },
}
```

With native scrolling that's fine. With Lenis it wasn't: after jumping to another part of the page, the page would drift back towards the pinned section on its own, sometimes by thousands of pixels.

**Why:** snap animates the scroll position itself when it thinks scrolling has stopped. Lenis also owns the scroll position and interpolates towards its own target. Two systems were writing the same value, and snap won at the worst moments.

**Fix:** I removed `snap`. Lenis's inertia already gives the horizontal scroll a soft landing, so nothing was lost. If you really need snapping with Lenis, drive it through Lenis (`lenis.scrollTo`) rather than ScrollTrigger, so only one system moves the page.

## 2. Text that was invisible only in production

The hero has an intro line and a description that fade in on load, and I also wanted the hero copy to fade out as you scroll away:

```ts
// Entrance
tl.from(".hero-intro", { opacity: 0 }, 0.05).from(
  ".hero-description",
  { y: 20, opacity: 0 },
  0.55,
);

// Exit, scrubbed to scroll
gsap.to(".hero h1, .hero-intro, .hero-description", {
  opacity: 0.15,
  scrollTrigger: {
    trigger: hero,
    start: "top top",
    end: "45% top",
    scrub: 0.6,
  },
});
```

In development it looked perfect. On the live site, the intro line and description never appeared.

**Why:** a scrubbed `.to()` records its _starting_ values the first time it renders. In the production build that first render happened while the entrance `.from()` still had those elements at `opacity: 0`. So the exit tween's "start" was 0. At scroll position 0 it rendered its start value and kept the text invisible, overriding the finished entrance. Development timing happened to hide the race.

**Fix:** never let two tweens own the same property on the same element. I removed the intro and description from the exit fade; only the heading fades, and it has no opacity entrance of its own. The general rule: if an element has an entrance on a property, animate a **wrapper** for any scroll effect on that property, or use `fromTo()` with explicit values.

## 3. An invisible element stealing clicks

In Stack Lab, technology tokens drop into the arena with a bounce the first time it scrolls into view:

```ts
gsap.from(".lab-token", {
  y: -220,
  opacity: 0,
  ease: "bounce.out",
  scrollTrigger: { trigger: ".lab-arena", start: "top 80%", once: true },
});
```

Until that trigger fires, each token waits at `opacity: 0`, 220 pixels above its final spot, which put one right on top of the **Scatter** button. Invisible, but still clickable.

I didn't spot it. CI did: axe-core's `target-size` rule flagged the button as obscured on GitHub's Linux runner, where the timing differed from my Windows machine. A real visitor clicking Scatter early would have hit the hidden token instead.

**Fix:** a stacking order that can't be broken by animation state. The toolbar now sits above the token layer:

```css
.lab-toolbar {
  position: relative;
  z-index: 2;
}
.lab-tokens {
  position: relative;
  z-index: 1;
}
```

**Lesson:** an element at `opacity: 0` still takes clicks. If something waits off-screen before it animates in, make sure it can't cover controls, or add `pointer-events: none` until it arrives.

## 4. A photo stuck at zero size on mobile

The hero headline reads "Hi, I'm Wajahat" with my photo inline. The photo pops in with a scale animation, tilts on hover via a CSS transition, and slides with the headline on scroll. On mobile it ended up permanently at `scale(0)`.

Two things were wrong at once:

- The image sat **inside** the text that SplitText cuts into letters. Splitting and reverting rewrites that markup, so the image my tween targeted could be swapped for a fresh copy mid-animation.
- GSAP and a CSS `transition: transform` were both writing `transform` on the same element.

**Fix:** one layer per job.

```tsx
<span className="hero-line-group">            {/* GSAP: slides on scroll */}
  <span className="hero-line">Hi, I’m</span>  {/* SplitText: letters */}
  <span className="hero-avatar-wrap">          {/* CSS: hover tilt */}
    <Image className="hero-avatar" … />        {/* GSAP: pop-in scale */}
  </span>
</span>
```

No two systems touch the same element's `transform`, and nothing that animates lives inside text that gets re-split.

## What I'd tell myself before starting

- **Give every property one owner.** Most of these bugs were two animations, or an animation and a CSS transition, writing the same value.
- **Test production builds, on other machines.** Three of the four bugs depended on timing that differed between development, my laptop, and CI.
- **Let automated accessibility checks run in CI.** axe-core caught a usability bug I would never have found by clicking around.
- **Respect `prefers-reduced-motion`.** Every effect here sits inside a `gsap.matchMedia()` condition, so reduced-motion visitors get the same content with no spatial motion, and the smooth scroll and custom cursor switch off on touch devices.

The result scores 100 for accessibility, best practices and SEO in Lighthouse, with performance in the 90s, and everything still works with JavaScript disabled. You can see the animations on the [home page](/) and the case studies under [selected work](/#work).
