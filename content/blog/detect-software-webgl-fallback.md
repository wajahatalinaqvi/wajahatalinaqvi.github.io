---
title: "Detecting software WebGL before a 3D scene stalls the page"
description: "getContext('webgl') succeeds on machines with no GPU. How I spot software renderers and serve a static layout instead of a 3D scene at a few fps."
date: 2026-12-15
tags:
  - WebGL
  - Three.js
  - Next.js
  - Performance
draft: false
---

The home page of this portfolio opens with a 3D "stack" built with React Three Fiber, and the work section swaps its project grid for a draggable 3D ribbon on desktop. Both were guarded by the check most WebGL examples I have seen use: try to create a context, and if you get one, render the scene.

That check passed on a machine with no GPU. The scenes rendered, at roughly 3 frames per second by my notes in the fix commit, and they stalled the rest of the page with them: the headline animation, scrolling, everything on the main thread. This post is about why "can I get a WebGL context?" is the wrong question, and the small function I replaced it with.

## The check that said yes

This is what both components used before the fix (React 19, Next.js 16 static export, three.js 0.182):

```ts
function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}
```

It answers "does this browser implement WebGL?" On a machine without hardware acceleration the answer is often still yes, because the browser falls back to a software rasteriser that runs the GPU's job on the CPU. Chromium ships one called SwiftShader, Mesa on Linux has llvmpipe and softpipe, and Windows has the Microsoft Basic Render Driver. As far as I can tell, that is what you get on CI runners, many virtual machines, and any desktop where someone turned hardware acceleration off.

The context works. Shaders compile. The scene draws correct pixels. It just does it slowly, and because these scenes render on the main thread, a slow scene drags down every other animation on the page.

## How I found it

I didn't find this on my own laptop, which has a GPU. The deploy workflow runs Playwright browser and motion QA against the static export before publishing, and after the redesign those tests had to be rewritten for the new hero. Rewriting them meant actually watching the page in environments that aren't mine, and the 3D scenes were the thing that fell over. The same commit records a second, related issue: even with a GPU, compiling the scene's materials froze the headline's letter animation partway through.

## Asking the better question

The replacement lives in `src/lib/webgl.ts`:

```ts
// Software renderers (no GPU: CI, some virtual machines, hardware
// acceleration turned off) run the scenes at a few frames per second and
// stall the whole page, so they get the static layouts instead.
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render/i;

export function hasFastWebGL(version: "webgl" | "webgl2" = "webgl") {
  try {
    const canvas = document.createElement("canvas");
    const options = { failIfMajorPerformanceCaveat: true };
    const gl = (canvas.getContext("webgl2", options) ||
      (version === "webgl" ? canvas.getContext("webgl", options) : null)) as
      WebGLRenderingContext | WebGL2RenderingContext | null;
    if (!gl) return false;
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = String(
      gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
    );
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return !SOFTWARE.test(renderer);
  } catch {
    return false;
  }
}
```

It makes three checks, each covering a gap in the one before.

**1. Ask the browser to refuse slow contexts.** [`failIfMajorPerformanceCaveat`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/getContext) is a context attribute that tells the browser not to create the context when performance would be low or there is no hardware GPU; `getContext` returns `null` instead. It's the browser's own judgement and the cheapest signal, so it goes first. I don't rely on it alone, because whether a given browser treats its software path as a "major caveat" is its decision, not mine.

**2. Read the renderer string.** If a context does come back, [`WEBGL_debug_renderer_info`](https://developer.mozilla.org/en-US/docs/Web/API/WEBGL_debug_renderer_info) exposes `UNMASKED_RENDERER_WEBGL`, the name of the driver doing the rendering. A software renderer names itself there, so a case-insensitive regex for the known names catches it. MDN notes the extension can be unavailable depending on privacy settings (Firefox disables it with `privacy.resistFingerprinting`), so the code falls back to `gl.RENDERER`. That fallback is usually a generic string, which means in those browsers the decision rests on check 1.

**3. Throw the probe context away.** [`loseContext()`](https://developer.mozilla.org/en-US/docs/Web/API/WEBGL_lose_context/loseContext) destroys the context and its resources right away. The probe canvas is never attached to the page, and the real scene is about to create its own context, so there's no reason to leave this one waiting for garbage collection.

The `version` argument exists because the two scenes need different things. The stack scene runs on WebGL 1 or 2, so it calls `hasFastWebGL()`. The project ribbon needs WebGL 2, so it calls `hasFastWebGL("webgl2")`, which never falls back to a WebGL 1 context.

## What the slow machines get instead

Detection is only half of it; the "no" branch has to be a real design, not an empty box. The stack stage renders a `data-ready` attribute from the result:

```tsx
<div
  className="stack-stage"
  ref={stage}
  data-ready={env?.webgl ? "3d" : "flat"}
>
```

With `flat`, CSS lays out the stack's legend as the hero's visual, and the work section keeps its static project grid instead of the ribbon. Same content, same links, no canvas. The ribbon also skips visitors who prefer reduced motion, since it's a moving surface:

```ts
setRibbon(!motion.matches && canRibbon());
```

The `data-ready` attribute also gives the QA scripts something to branch on. The motion test reads it and reports which version it saw (`"3D stack"` or `"Legend only (no WebGL)"`), then runs either the ribbon drag test or the grid test. A separate mobile pass blocks WebGL completely and asserts the stage comes up `flat`. A run on a GPU-less CI machine and a run on my laptop now test different code paths on purpose, and each one says which path it took.

## The other stall: shader compilation

Even on a real GPU, the first frame of a three.js scene compiles its shaders, and that can block the main thread for a moment. The hero headline is split into letters that rise into place over about 1.3 seconds, and the scene mounting in the middle of that froze the letters partway up. The fix was to wait until the entrance has landed:

```ts
const [mounted, setMounted] = useState(false);
useEffect(() => {
  if (reducedPref === undefined) return;
  const timer = window.setTimeout(
    () => setMounted(true),
    reducedPref ? 0 : 1400,
  );
  return () => window.clearTimeout(timer);
}, [reducedPref]);
```

With reduced motion there's no entrance to protect, so the delay is zero. The scene renders only when `env.webgl && mounted` are both true.

## Limitations

- **It's a denylist.** The regex matches the software renderer names I know about. A new one, or a renamed one, gets through and gets the 3D scene.
- **It doesn't measure anything.** A real but weak GPU passes every check and may still struggle. A runtime guard that watches frame times for the first second and downgrades to the flat layout would catch that; I haven't built one.
- **Masked renderer strings weaken check 2.** Where the debug extension is blocked, only `failIfMajorPerformanceCaveat` stands between a software renderer and the scene.
- **The 1400 ms delay is tied to the headline animation.** If the entrance timing changes, the number has to change with it. A callback from the animation's timeline would be sturdier than a timer.

## What I'd take from this

"Does WebGL exist?" and "will WebGL be fast enough?" are different questions, and the first one is answered yes far more often than the second. If a 3D scene is decoration on top of content, check for a performance caveat, check the renderer, and build the fallback as a designed layout you actually test. The test environment that has no GPU is the most useful one you have for that, because it's the closest thing to your slowest visitor.
