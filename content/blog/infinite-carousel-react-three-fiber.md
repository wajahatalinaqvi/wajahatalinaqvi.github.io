---
title: "Building an infinite carousel in React Three Fiber with modulo"
description: "How I made a draggable 3D carousel loop without ever resetting the scroll position: an unbounded offset, a wrap function, and the edge cases it left."
date: 2026-12-30
tags:
  - React Three Fiber
  - Three.js
  - React
  - TypeScript
draft: false
---

The work section of this portfolio shows projects on a 3D ribbon: textured planes on a curved strip that you drag, click, or step through with the arrow buttons. The first version had a start and an end. On the first project there was nothing to the left, so half the strip was empty and the "previous" button was disabled.

I wanted it to loop. The familiar DOM trick is to clone a few slides at each end and jump the scroll position when you reach a clone. In a 3D scene I could skip the jump, because I set every plane's position myself on every frame. The loop came down to one decision: **let the scroll position grow forever, and wrap only when placing a plane.**

This post covers that decision, the three places where it needed more care, and two edge cases it still has. The code is from this site: Next.js 16, React 19, React Three Fiber 9.8 and three.js 0.182.

## Two helpers

JavaScript's `%` is a remainder, and it [takes the sign of the left operand](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Remainder). `-1 % 4` is `-1`, which is no use as an array index. So the first helper is a modulo that is never negative, and the second uses it to get a signed distance on a loop:

```ts
/** Always-positive modulo. */
const mod = (value: number, n: number) => ((value % n) + n) % n;

/** Distance from 0 on a loop of length n, in [-n/2, n/2). */
const wrap = (value: number, n: number) => mod(value + n / 2, n) - n / 2;

mod(-1, 4); // 3
wrap(7, 8); // -1: seven steps right is one step left
```

`wrap` does most of the work from here on.

## Placing the planes

The ribbon keeps two numbers in a ref: `target`, where it should be, and `offset`, where it is now. Each frame moves `offset` towards `target` with damping. Before the change, each plane's position was a straight subtraction:

```ts
m.position.x = (index - s.offset) * GAP;
```

After it, the subtraction goes through `wrap`:

```ts
m.position.x = wrap(index - s.offset, count) * GAP;
```

With 8 planes and an offset of 5, the planes land in these slots:

| Plane | 0 | 1  | 2  | 3  | 4  | 5 | 6 | 7 |
| ----- | - | -- | -- | -- | -- | - | - | - |
| Slot  | 3 | -4 | -3 | -2 | -1 | 0 | 1 | 2 |

Plane 0 has moved round to the right of plane 7. There is no jump to hide, because `offset` itself never resets. It can reach 50 or -50 and the planes still land in the right slots.

That let me delete code. Dragging used to clamp the target between -0.4 and `items.length - 0.6`, and releasing clamped it again. Both clamps went, along with the `disabled` logic on the arrow buttons.

## Problem 1: short lists

A filter above the ribbon narrows the projects, and one category has only three. Three planes on a loop sit in slots -1, 0 and 1, so there is nothing spare to fill the sides while the strip moves.

The fix is to repeat the list until there are at least seven planes:

```ts
const MIN_PLATES = 7;

const n = items.length;
const copies = Math.max(1, Math.ceil(MIN_PLATES / n));
const plates = n * copies;
```

Three projects become nine planes, five become ten, and eight stay at eight. `copies` has to be a whole number. If I had padded three projects to exactly seven planes, the seam would put planes 6 and 0 side by side, and both would show project 0.

There are now two loop lengths in play: `plates` for where things sit, and `n` for which project they show. Most of the remaining work was using the right one in each place.

## Problem 2: which plane is in focus?

The centre plane is larger and in full colour, while the others are duotone. That used to be decided by `index === active`, where `active` is the selected project held in React state.

With repeats, that breaks. If there are three projects and nine planes, planes 0, 3 and 6 all show project 0, but `index === active` can only ever match plane 0, even when plane 3 is the one in the centre. Focus has to depend on position:

```ts
const isActive = Math.abs(wrap(index - s.target, count)) < 0.5;
```

It compares against `target` rather than `offset`, so the plane you're heading for starts to light up as soon as you ask for it.

## Problem 3: which way round?

React state holds a project index from 0 to `n - 1`. The ribbon holds an unbounded number. When an arrow button moves `active` from 7 to 0, copying that into `target` would send the strip back through every project.

`wrap` also answers this one. Take the difference on the project loop and add it to where the ribbon already is:

```ts
useEffect(() => {
  activeRef.current = active;
  const s = state.current;
  const here = Math.round(s.target);
  s.target = here + wrap(active - mod(here, n), n);
}, [active, n]);
```

Going from project 7 to project 0 out of 8 gives `wrap(-7, 8)`, which is 1. The target moves from 7 to 8, and the strip carries on forwards.

Clicking a plane needs one more step. Suppose there are three projects, project 0 is in the centre, and you click the plane two to the right. That's project 2. The effect above would see `wrap(2, 3)`, which is -1, and glide left to a different copy of the same project. So the click handler moves the target to the plane you clicked before it tells React:

```ts
onPick={(plate) => {
  const s = state.current;
  const offset = Math.round(wrap(plate - s.target, plates));
  if (offset === 0) return onOpen(mod(plate, n));
  // Glide to the picked plate where it is, then report its project.
  s.target = Math.round(s.target) + offset;
  activeRef.current = mod(plate, n);
  onActive(activeRef.current);
}}
```

By the time the effect runs, the ribbon is already on the right project, the difference is 0, and nothing moves twice. Releasing a drag follows the same order: snap the target, then report `mod(snapped, n)`.

## Where it still falls short

**Very wide windows show the ends.** Looping guarantees that a plane exists in each slot, not that the slots fill the screen. In a 1440px window the strip runs off both sides. When I checked the production build at 2560px for this post, both ends were visible, with empty background beyond them.

Adding more planes wouldn't help, and the reason surprised me. The vertex shader curves the strip away from the camera:

```glsl
world.z -= world.x * world.x * uBend;
```

A plane at distance `x` along the strip is therefore `6.1 + 0.045 * x²` units from the camera, and its position on screen is proportional to `x / (6.1 + 0.045 * x²)`. That fraction doesn't keep growing. It peaks at `x = √(6.1 / 0.045)`, about 11.6 units or just over three planes out, and then shrinks. Planes beyond that point fold back behind their neighbours. Filling a wider window means a gentler bend or a camera that adapts to the aspect ratio, and I haven't done either yet.

**A list of exactly two would step the wrong way.** On a loop of two, one step right and one step left are the same distance, and `wrap(1, 2)` returns -1. I ran the follow logic for lists of one to five: only a list of two fails, where "next" always glides left. My filters give 8, 5 and 3 projects, so nobody can hit it today. The cleaner design would have the arrows add 1 to or subtract 1 from `target` directly, instead of working the direction out from an index.

The automated coverage is thin too. The motion test drags the ribbon and checks that filtering resets the count, but it doesn't assert that the ribbon wraps.

## What I'd reuse

- **Keep the position unbounded and wrap when you read it.** Wrapping the stored value means every animation in progress has to survive a jump.
- **Give each loop length its own name.** I had one for planes and one for projects, and mixing them up still looks right until the list is short enough to repeat.
- **Move first, then update React state.** An index can't say which copy you meant or which direction you were going. The code handling the click or drag can.

None of this is specific to three.js. The same two helpers should work for any carousel where you compute each item's transform yourself. You can drag the ribbon in the [work section](/#work) on a desktop with a GPU; other visitors get a static grid, for reasons covered in [detecting software WebGL](/blog/detect-software-webgl-fallback/).
