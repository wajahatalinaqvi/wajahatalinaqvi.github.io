---
title: "Why ScrollTrigger.refresh() stopped my smooth scrolls halfway"
description: "A filter changed the page height, ScrollTrigger refreshed, and a smooth scroll stopped dead. How I deferred refreshes around Lenis and resumed the scroll."
date: 2026-12-10
tags:
  - GSAP
  - Lenis
  - Next.js
  - Debugging
draft: false
---

The hero of this portfolio is a 3D stack of layers: interface, API, data, infrastructure. Click a layer and two things happen. The project list below filters to work on that layer, and the page smooth-scrolls down to it.

Sometimes the scroll stopped partway down and just sat there. No error, nothing in the console. The fix took two commits. The first made the page hold back its scroll-trigger refreshes while anything was scrolling, which needed three separate checks. The second accepted that a refresh can still slip through and made the scroll recover from it. Each piece covers a gap the others leave, so this post goes through them one at a time.

The setup, so you can tell whether this applies to you: Next.js 16 (static export), GSAP 3.15.1 with ScrollTrigger, and [Lenis](https://github.com/darkroomengineering/lenis) 1.3.11 for smooth wheel scrolling. Lenis only runs for fine pointers without reduced motion. Touch and keyboard users get native scrolling, and that detail matters later.

## The click handler

Here is what a layer click did before the fix (trimmed: the real version also uses an instant scroll under reduced motion):

```ts
export function selectLayer(id: LayerId) {
  const layer = layers.find((item) => item.id === id);
  if (!layer) return;
  if (layer.filter)
    window.dispatchEvent(
      new CustomEvent(FILTER_EVENT, { detail: layer.filter }),
    );
  const target = document.querySelector<HTMLElement>(layer.href);
  if (!target) return;
  if (lenis) lenis.scrollTo(target, { offset: -96 });
  else target.scrollIntoView({ behavior: "smooth" });
}
```

Filter, then scroll. Nothing wrong with it on its own.

## The other half: re-measuring scroll triggers

ScrollTrigger measures trigger positions once and caches them. When the page height changes after that, every trigger below the change fires in the wrong place, so the site already had a page-level re-measure, driven by a `ResizeObserver`:

```ts
let refreshTimer = 0;
const refresh = () => {
  window.clearTimeout(refreshTimer);
  refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 120);
};
let lastHeight = root.current?.offsetHeight ?? 0;
const resize = new ResizeObserver(([entry]) => {
  const height = Math.round(entry.contentRect.height);
  if (height === lastHeight) return;
  lastHeight = height;
  refresh();
});
```

The project section also called `ScrollTrigger.refresh()` on its own whenever the filter changed.

Put the two halves together and you have the bug. Filtering the projects changes the page height. The height change schedules a refresh. The refresh lands while the smooth scroll is still travelling, and the scroll stops where it is.

Why does a refresh stop a scroll? As far as I can tell, ScrollTrigger records the scroll position before it re-measures and puts it back afterwards (it has to undo pins to measure them). Putting the position back is a scroll write. Lenis was interpolating towards its target and a native smooth scroll was animating, and the write cut both short. I didn't dig into GSAP's source to confirm the exact mechanism. What I can confirm is the behaviour: delay the refresh until the scroll ends and the bug goes away.

## Check 1: Lenis's `isScrolling` isn't enough

The natural fix is to hold the refresh while Lenis reports it is moving, and try again 120ms later. But a layer click starts the scroll with `lenis.scrollTo()`, and `isScrolling` lags a frame behind a programmatic `scrollTo`. A refresh checked in that gap sees "not scrolling" and goes ahead. So the check also compares where Lenis is going with where it is:

```ts
lenis.isScrolling ||
  Math.abs(lenis.targetScroll - lenis.animatedScroll) > 1;
```

If there is still more than a pixel left to travel, the scroll isn't finished, whatever the flag says.

## Check 2: visitors without Lenis

That covers desktop with a mouse. But Lenis is off for touch and reduced-motion users, so `window.__lenis` is undefined for them and the Lenis check never applies. Their native smooth scrolls and touch flings stop on a refresh just the same.

Native scrolling has no "am I moving" flag, so I used the next best signal: a scroll event in the last 200 milliseconds.

```ts
let lastScroll = 0;
const onScroll = () => (lastScroll = performance.now());
window.addEventListener("scroll", onScroll, { passive: true });

const moving =
  performance.now() - lastScroll < 200 ||
  (lenis &&
    (lenis.isScrolling ||
      Math.abs(lenis.targetScroll - lenis.animatedScroll) > 1));
if (moving) refresh();
else ScrollTrigger.refresh();
```

That 200ms is a judgement call, not a measured value. It is long enough to bridge gaps between scroll events during a fling, and short enough that the refresh should run soon after the page comes to rest.

## Check 3: ScrollTrigger's own refreshes

A careful deferred refresh doesn't help if something else calls refresh directly. ScrollTrigger refreshes itself on a list of window events, and by default that list includes `load` ([`autoRefreshEvents` in the ScrollTrigger docs](https://gsap.com/docs/v3/Plugins/ScrollTrigger/static.config())). A visitor who clicks a layer while the page is still loading can get a refresh that skips every check above.

The fix was to take `load` out of ScrollTrigger's list and send it through the same deferred path:

```ts
ScrollTrigger.config({
  autoRefreshEvents: "visibilitychange,DOMContentLoaded,resize",
});
if (document.readyState !== "complete")
  window.addEventListener("load", refresh, { once: true });
```

The same commit deleted the project section's own refresh call on filter change. The `ResizeObserver` already catches the height change, and a second refresh path would bypass the checks.

## The fix that closed it: let the scroll resume

Those three checks hold back the refreshes I route myself. They don't cover every refresh: a window resize still goes straight to ScrollTrigger, since `resize` stays in its list, and the checks only look at motion that has already started. Each check made the window smaller without closing it.

So the second commit flipped the approach. Instead of only stopping refreshes from interrupting the scroll, the click handler now listens for refreshes and, if one lands, starts the scroll again towards the same target:

```ts
const go = () => {
  if (lenis) lenis.scrollTo(target, { offset: -96 });
  else target.scrollIntoView({ behavior: "smooth" });
};
go();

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
```

The exits matter most here. A listener that keeps pulling the page to a target is a trap if it outlives its purpose, so it removes itself in two cases:

- **The visitor scrolls on their own** (wheel, touch or a key). Whatever they're doing now matters more than where the click was going.
- **2.5 seconds pass.** My reasoning: long enough to cover the refresh the filter change causes, short enough that an unrelated refresh much later can't drag the page back.

If a refresh fires after the scroll has already arrived, calling `go()` again scrolls to where the page already is, so it does nothing visible.

(The real code also switches `behavior` to `"auto"` under reduced motion. I trimmed that from the snippet.)

## What I'd take from this

- **`ScrollTrigger.refresh()` isn't free while the page is moving.** It's easy to treat a refresh as a pure re-measure. In my case it also wrote the scroll position, and that write interrupted whatever was animating it.
- **Count your refresh callers.** I had three: my observer, a component's own effect, and ScrollTrigger's automatic events. Making one careful didn't help while the other two weren't.
- **"Is it moving?" needs more than one signal.** Lenis's flag lagged a programmatic scroll, and native scrolling has no flag at all.
- **When you can't close a race, make the loser recover.** Holding refreshes back narrowed the window. Making the scroll resume after one covers what's left.

## Limitations

- The resume trick only works for scrolls you start yourself. A touch fling interrupted by a refresh from the `resize` event still stops. I think that's acceptable, since resizing during a fling is rare, but it's a gap.
- The 200ms scroll window and 2.5s timeout come from reasoning, not measurement. I haven't tested them on a wide range of slow devices.
- Reading `targetScroll` and `animatedScroll` relies on Lenis instance properties. If a future Lenis version renames them, the check quietly becomes `undefined - undefined`, which is `NaN`, and `NaN > 1` is false, so refreshes would stop waiting for Lenis. Pin the version or re-check after upgrading.

You can try it on the [home page](/): pick a layer in the hero and the page filters the projects and scrolls down to them. My [earlier post on GSAP bugs](/blog/gsap-lenis-nextjs-portfolio-lessons/) covers a related fight between Lenis and ScrollTrigger's `snap`.
