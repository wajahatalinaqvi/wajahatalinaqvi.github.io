import * as THREE from "three";
import type { LayerId } from "@/content/layers";

// Each layer's top face is drawn on a canvas, so the stack shows real
// full-stack artefacts (a page, a dashboard, a request log, a service graph)
// without loading a single image or model.

const W = 1024;
const H = 724; // matches the slab's 3.4 x 2.4 top face

const INK = "#16181d";
const PAPER = "#f4f5f1";
const COBALT = "#2f45e8";
const KRAFT = "#e09a3e";
const MONO =
  "600 30px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const SANS =
  "600 34px ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif";

function rounded(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawInterface(ctx: CanvasRenderingContext2D) {
  // A page: browser chrome, nav, hero copy, call to action, three cards.
  ctx.fillStyle = "#ffffffcc";
  rounded(ctx, 40, 40, W - 80, H - 80, 28);
  ctx.fill();
  ctx.fillStyle = "#e3e5df";
  ctx.beginPath();
  ctx.roundRect(40, 40, W - 80, 64, [28, 28, 0, 0]);
  ctx.fill();
  [0, 1, 2].forEach((i) => {
    ctx.fillStyle = ["#d9725f", KRAFT, "#7fb07a"][i];
    ctx.beginPath();
    ctx.arc(80 + i * 34, 72, 10, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = "#c9cdc5";
  rounded(ctx, 220, 58, 480, 28, 14);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.fillRect(100, 168, 440, 40);
  ctx.fillRect(100, 224, 340, 40);
  ctx.fillStyle = "#9aa0a8";
  ctx.fillRect(100, 290, 400, 14);
  ctx.fillRect(100, 316, 360, 14);
  ctx.fillStyle = COBALT;
  rounded(ctx, 100, 360, 190, 56, 28);
  ctx.fill();
  ctx.fillStyle = PAPER;
  ctx.font = SANS;
  ctx.fillText("Sign up", 134, 398);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  rounded(ctx, 310, 360, 170, 56, 28);
  ctx.stroke();
  [0, 1, 2].forEach((i) => {
    const x = 100 + i * 280;
    ctx.fillStyle = "#e3e5df";
    rounded(ctx, x, 460, 250, 190, 18);
    ctx.fill();
    ctx.fillStyle = i === 1 ? KRAFT : "#c9cdc5";
    rounded(ctx, x + 20, 480, 210, 90, 10);
    ctx.fill();
    ctx.fillStyle = "#9aa0a8";
    ctx.fillRect(x + 20, 590, 150, 14);
    ctx.fillRect(x + 20, 614, 100, 14);
  });
  ctx.fillStyle = "#c9cdc5";
  rounded(ctx, 620, 160, 300, 260, 20);
  ctx.fill();
  ctx.fillStyle = COBALT;
  ctx.beginPath();
  ctx.arc(770, 290, 70, 0, Math.PI * 2);
  ctx.fill();
}

function drawApp(ctx: CanvasRenderingContext2D) {
  // A product dashboard: sidebar, KPI tiles, bar chart, table rows.
  const light = "#ffffffe0";
  const dim = "#ffffff55";
  ctx.fillStyle = "#1c2bb066";
  rounded(ctx, 30, 30, 200, H - 60, 22);
  ctx.fill();
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i === 1 ? light : dim;
    rounded(ctx, 56, 80 + i * 64, 148, 30, 10);
    ctx.fill();
  }
  ["128", "4.2k", "98%"].forEach((value, i) => {
    const x = 260 + i * 245;
    ctx.fillStyle = "#ffffff22";
    rounded(ctx, x, 40, 225, 130, 18);
    ctx.fill();
    ctx.fillStyle = dim;
    ctx.fillRect(x + 22, 66, 110, 14);
    ctx.fillStyle = light;
    ctx.font = "700 52px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText(value, x + 22, 142);
  });
  ctx.fillStyle = "#ffffff22";
  rounded(ctx, 260, 196, 720, 300, 18);
  ctx.fill();
  const bars = [0.42, 0.6, 0.5, 0.78, 0.66, 0.9, 0.72, 0.84, 0.58, 0.95];
  bars.forEach((v, i) => {
    const h = v * 220;
    ctx.fillStyle = i === 9 ? KRAFT : light;
    rounded(ctx, 296 + i * 66, 470 - h, 38, h, 8);
    ctx.fill();
  });
  for (let r = 0; r < 3; r++) {
    ctx.fillStyle = "#ffffff1a";
    rounded(ctx, 260, 522 + r * 56, 720, 44, 10);
    ctx.fill();
    ctx.fillStyle = dim;
    ctx.fillRect(284, 538 + r * 56, 220, 12);
    ctx.fillRect(760, 538 + r * 56, 120, 12);
  }
}

const LOG = [
  ["GET", "/api/projects", "200", "18ms"],
  ["POST", "/api/auth/token", "201", "42ms"],
  ["GET", "/api/users/me", "200", "9ms"],
  ["PUT", "/api/orders/4182", "200", "31ms"],
  ["POST", "/graphql", "200", "24ms"],
  ["GET", "/api/reports?week=49", "200", "57ms"],
  ["DELETE", "/api/sessions/77", "204", "6ms"],
  ["POST", "/webhooks/orders", "202", "12ms"],
  ["GET", "/api/health", "200", "2ms"],
  ["PATCH", "/api/settings", "200", "15ms"],
];

// Twice the face height so the log can scroll through its repeat seamlessly.
function drawBackend(ctx: CanvasRenderingContext2D, height: number) {
  ctx.font = MONO;
  const rowH = 58;
  const rows = Math.floor(height / rowH);
  for (let i = 0; i < rows; i++) {
    const [method, path, status, time] = LOG[i % LOG.length];
    const y = 50 + i * rowH;
    ctx.fillStyle = "#ffffff10";
    if (i % 2 === 0) ctx.fillRect(40, y - 38, W - 80, rowH);
    ctx.fillStyle = KRAFT;
    ctx.fillText(method, 70, y);
    ctx.fillStyle = "#e4e7e1";
    ctx.fillText(path, 230, y);
    ctx.fillStyle = status.startsWith("2") ? "#9fb0ff" : KRAFT;
    ctx.fillText(status, 760, y);
    ctx.fillStyle = "#8a909b";
    ctx.fillText(time, 860, y);
  }
}

const NODES: [string, number, number][] = [
  ["OAuth", 190, 170],
  ["Webhooks", 520, 110],
  ["Shopify", 840, 180],
  ["REST", 170, 560],
  ["GraphQL", 520, 620],
  ["Email", 850, 550],
];

function drawIntegrations(ctx: CanvasRenderingContext2D) {
  const hub = [W / 2, H / 2] as const;
  ctx.lineWidth = 5;
  NODES.forEach(([, x, y], i) => {
    ctx.strokeStyle = i % 2 ? "#4a505c" : "#2f45e8aa";
    ctx.setLineDash(i % 2 ? [14, 12] : []);
    ctx.beginPath();
    ctx.moveTo(hub[0], hub[1]);
    ctx.lineTo(x, y);
    ctx.stroke();
  });
  ctx.setLineDash([]);
  ctx.fillStyle = COBALT;
  ctx.beginPath();
  ctx.arc(hub[0], hub[1], 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PAPER;
  ctx.font = "700 40px ui-sans-serif, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("API", hub[0], hub[1] + 14);
  ctx.font = SANS;
  NODES.forEach(([label, x, y]) => {
    const w = ctx.measureText(label).width + 56;
    ctx.fillStyle = "#2a2e36";
    rounded(ctx, x - w / 2, y - 34, w, 68, 34);
    ctx.fill();
    ctx.strokeStyle = "#4a505c";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#e4e7e1";
    ctx.fillText(label, x, y + 12);
  });
}

export function createLayerTexture(id: LayerId): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = id === "backend" ? H * 2 : H;
  const ctx = canvas.getContext("2d")!;
  if (id === "interface") drawInterface(ctx);
  else if (id === "app") drawApp(ctx);
  else if (id === "backend") drawBackend(ctx, canvas.height);
  else drawIntegrations(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace; // canvas pixels are sRGB color
  texture.anisotropy = 8; // the stack is seen at a grazing angle
  if (id === "backend") {
    // Show half the log at a time and scroll it through its repeat.
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(1, 0.5);
  }
  return texture;
}
