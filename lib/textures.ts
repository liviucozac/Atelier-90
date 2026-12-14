"use client";

import * as THREE from "three";
import type { Material } from "./materials";

// Procedural tile/plank textures. One texture = 2 columns × 2 rows of tiles (8 rows for planks).
// Geometry UVs are in metres, so texture.repeat = 1 / (2 × tile size in m) gives true scale.

const cache = new Map<string, THREE.CanvasTexture>();

function rng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, ((n >> 16) & 255) + amt));
  const g = Math.min(255, Math.max(0, ((n >> 8) & 255) + amt));
  const b = Math.min(255, Math.max(0, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

function drawTile(ctx: CanvasRenderingContext2D, m: Material, x: number, y: number, w: number, h: number, r: () => number, img?: HTMLImageElement) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  if (m.pattern === "image" && img) {
    ctx.drawImage(img, x, y, w, h);
  } else if (m.pattern === "wood") {
    ctx.fillStyle = shade(m.base, Math.round((r() - 0.5) * 26));
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = m.accent;
    ctx.globalAlpha = 0.35;
    for (let i = 0; i < 7; i++) {
      const yy = y + r() * h;
      ctx.lineWidth = 0.6 + r() * 1.4;
      ctx.beginPath();
      ctx.moveTo(x, yy);
      for (let k = 1; k <= 6; k++) ctx.lineTo(x + (w * k) / 6, yy + (r() - 0.5) * h * 0.25);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.4;
    if (r() > 0.5) {
      ctx.fillStyle = m.accent;
      ctx.beginPath();
      ctx.ellipse(x + r() * w, y + h / 2, w * 0.02, h * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (m.pattern === "marble") {
    ctx.fillStyle = shade(m.base, Math.round((r() - 0.5) * 8));
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = m.accent;
    for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = 0.25 + r() * 0.3;
      ctx.lineWidth = 0.8 + r() * 1.6;
      ctx.beginPath();
      let px = x + r() * w, py = y;
      ctx.moveTo(px, py);
      for (let k = 0; k < 8; k++) {
        px += (r() - 0.3) * w * 0.25;
        py += h / 8;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  } else if (m.pattern === "zellige") {
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, shade(m.base, Math.round((r() - 0.5) * 40)));
    g.addColorStop(1, shade(m.accent, Math.round((r() - 0.5) * 30)));
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.ellipse(x + w * 0.35, y + h * 0.3, w * 0.25, h * 0.12, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = shade(m.base, Math.round((r() - 0.5) * 6));
    ctx.fillRect(x, y, w, h);
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, "rgba(255,255,255,0.18)");
    g.addColorStop(1, "rgba(0,0,0,0.04)");
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();
}

// planks get 8 rows per texture with varied offsets, so the floor doesn't look tiled
const rowsFor = (m: Material) => (m.kind === "parquet" || m.pattern === "wood" ? 8 : 2);

export function tileTexture(m: Material, grout: string): THREE.CanvasTexture {
  const key = `${m.id}|${grout}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const S = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext("2d")!;
  const tex = new THREE.CanvasTexture(canvas);

  const paint = (img?: HTMLImageElement) => {
    const r = rng(m.id.split("").reduce((a, c) => a + c.charCodeAt(0), 7));
    const isPlank = m.kind === "parquet" || m.pattern === "wood";
    const rows = rowsFor(m);
    const cw = S / 2; // one tile width in px
    const ch = S / rows;
    const groutCm = isPlank ? 0.08 : 0.3;
    const gx = Math.max(1, (groutCm / m.w) * cw);
    const gy = Math.max(1, (groutCm / m.h) * ch);
    ctx.fillStyle = isPlank ? shade(m.accent, -25) : grout;
    ctx.fillRect(0, 0, S, S);
    for (let row = 0; row < rows; row++) {
      const off = m.stagger ? (isPlank ? ((row * 5) % 8) * (cw / 8) : row % 2 ? cw / 2 : 0) : 0;
      for (let col = -1; col < 3; col++) {
        const x = col * cw + off;
        if (x >= S || x + cw <= 0) continue;
        drawTile(ctx, m, x + gx / 2, row * ch + gy / 2, cw - gx, ch - gy, r, img);
      }
    }
    tex.needsUpdate = true;
  };

  if (m.pattern === "image" && m.image) {
    paint();
    const img = new Image();
    img.onload = () => paint(img);
    img.src = m.image;
  } else paint();

  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.repeat.set(1 / ((2 * m.w) / 100), 1 / ((rowsFor(m) * m.h) / 100));
  cache.set(key, tex);
  return tex;
}

/** Small preview (CSS background) of a material for swatches. */
const previews = new Map<string, string>();
export function materialPreview(m: Material, grout: string): string {
  if (typeof document === "undefined") return m.base;
  const key = `${m.id}|${grout}`;
  const hit = previews.get(key);
  if (hit) return hit;
  const src = tileTexture(m, grout).image as HTMLCanvasElement;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  c.getContext("2d")!.drawImage(src, 0, 0, 128, 128);
  const url = c.toDataURL("image/jpeg", 0.8);
  if (m.pattern !== "image") previews.set(key, url);
  return url;
}
