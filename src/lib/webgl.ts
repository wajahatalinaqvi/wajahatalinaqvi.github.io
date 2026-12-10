// Whether this browser can run the WebGL scenes at a usable frame rate.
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
