// "Only what I mark" on the visitor's own photo, without AI and without sending the photo anywhere.
// Fills the marked area with pieces taken from the rest of the picture (PatchMatch, coarse to fine).
// Good for small things in front of a wall or on the floor; a whole sofa still needs the real AI.

type Level = { w: number; h: number; img: Float32Array; hole: Uint8Array };
const R = 3; // patch = 7 × 7

function half(l: Level): Level {
  const w = l.w >> 1, h = l.h >> 1, img = new Float32Array(w * h * 3), hole = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const o = y * w + x;
      let n = 0, a = 0, b = 0, c = 0;
      for (let k = 0; k < 4; k++) {
        const p = (y * 2 + (k >> 1)) * l.w + x * 2 + (k & 1);
        if (l.hole[p]) { hole[o] = 1; continue; }
        a += l.img[p * 3]; b += l.img[p * 3 + 1]; c += l.img[p * 3 + 2]; n++;
      }
      if (n) { img[o * 3] = a / n; img[o * 3 + 1] = b / n; img[o * 3 + 2] = c / n; }
    }
  return { w, h, img, hole };
}

/** First guess: colours flow in from the edge of the hole. */
function flow({ w, h, img, hole }: Level) {
  const todo = Uint8Array.from(hole);
  for (let again = true; again; ) {
    again = false;
    const done: number[] = [];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const p = y * w + x;
        if (!todo[p]) continue;
        let n = 0, a = 0, b = 0, c = 0;
        for (let j = -1; j <= 1; j++)
          for (let i = -1; i <= 1; i++) {
            const X = x + i, Y = y + j, q = Y * w + X;
            if (X < 0 || Y < 0 || X >= w || Y >= h || todo[q]) continue;
            a += img[q * 3]; b += img[q * 3 + 1]; c += img[q * 3 + 2]; n++;
          }
        if (n) { img[p * 3] = a / n; img[p * 3 + 1] = b / n; img[p * 3 + 2] = c / n; done.push(p); }
      }
    for (const p of done) { todo[p] = 0; again = true; }
  }
}

const rest = () => new Promise((r) => setTimeout(r)); // lets the page breathe

/** Changes `data` in place. mask: 1 = remove. Returns false when almost everything is marked. */
export async function inpaint(data: ImageData, mask: Uint8Array): Promise<boolean> {
  const { width: W, height: H } = data;
  const k = Math.max(1, Math.max(W, H) / 440);
  const w = Math.floor(W / k), h = Math.floor(H / k);

  // working copy; the hole grows a little so no edge of the object stays behind
  const top: Level = { w, h, img: new Float32Array(w * h * 3), hole: new Uint8Array(w * h) };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (mask[y * W + x]) top.hole[Math.min(h - 1, Math.floor(y / k)) * w + Math.min(w - 1, Math.floor(x / k))] = 1;
  const grown = Uint8Array.from(top.hole);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (top.hole[y * w + x]) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (x + i >= 0 && y + j >= 0 && x + i < w && y + j < h) grown[(y + j) * w + x + i] = 1;
  top.hole = grown;
  const cnt = Math.ceil(k);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 3;
      let n = 0;
      for (let j = 0; j < cnt; j++) for (let i = 0; i < cnt; i++) {
        const p = (Math.min(H - 1, Math.floor(y * k) + j) * W + Math.min(W - 1, Math.floor(x * k) + i)) * 4;
        for (let c = 0; c < 3; c++) top.img[o + c] += data.data[p + c];
        n++;
      }
      for (let c = 0; c < 3; c++) top.img[o + c] /= n;
    }

  const levels = [top];
  while (Math.min(levels[0].w, levels[0].h) > 48) levels.unshift(half(levels[0]));
  // not enough picture left to copy from
  if (top.hole.reduce((s, v) => s + v, 0) > w * h * 0.6) return false;

  let near: Int32Array | null = null, prev: Level | null = null; // for every pixel: where its patch is copied from
  for (const l of levels) {
    const { w, h, img, hole } = l;
    // which patches can be copied, and which have to be found
    const ok: number[] = [], can = new Uint8Array(w * h), need: number[] = [];
    const sum = new Int32Array((w + 1) * (h + 1));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) sum[(y + 1) * (w + 1) + x + 1] = hole[y * w + x] + sum[y * (w + 1) + x + 1] + sum[(y + 1) * (w + 1) + x] - sum[y * (w + 1) + x];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const x0 = Math.max(0, x - R), x1 = Math.min(w, x + R + 1), y0 = Math.max(0, y - R), y1 = Math.min(h, y + R + 1);
        const inside = sum[y1 * (w + 1) + x1] - sum[y0 * (w + 1) + x1] - sum[y1 * (w + 1) + x0] + sum[y0 * (w + 1) + x0];
        const p = y * w + x;
        if (inside) need.push(p);
        else if (x >= R && y >= R && x < w - R && y < h - R) { can[p] = 1; ok.push(p); }
      }
    if (ok.length < 20) { prev = l; continue; }

    const nn = new Int32Array(w * h).fill(-1), cost = new Float32Array(w * h).fill(Infinity);
    if (near && prev) {
      for (const p of need) {
        const x = p % w, y = (p - x) / w, q = near[Math.min(prev.h - 1, y >> 1) * prev.w + Math.min(prev.w - 1, x >> 1)];
        if (q < 0) continue;
        const X = (q % prev.w) * 2 + (x & 1), Y = Math.floor(q / prev.w) * 2 + (y & 1), s = Y * w + X;
        if (X < w && Y < h && can[s]) nn[p] = s;
      }
    }
    for (const p of need) if (nn[p] < 0) nn[p] = ok[Math.floor(Math.random() * ok.length)];

    const diff = (p: number, q: number, best: number) => {
      const px = p % w, py = (p - px) / w;
      let d = 0;
      for (let j = -R; j <= R; j++) {
        const y = py + j;
        if (y < 0 || y >= h) continue;
        for (let i = -R; i <= R; i++) {
          const x = px + i;
          if (x < 0 || x >= w) continue;
          const a = (y * w + x) * 3, b = (q + j * w + i) * 3;
          const r = img[a] - img[b], g = img[a + 1] - img[b + 1], u = img[a + 2] - img[b + 2];
          d += r * r + g * g + u * u;
        }
        if (d >= best) return Infinity;
      }
      return d;
    };
    const vote = () => {
      const out = new Map<number, [number, number, number]>();
      for (const p of need) {
        if (!hole[p]) continue;
        const x = p % w, y = (p - x) / w;
        let s = 0, a = 0, b = 0, c = 0;
        for (let j = -R; j <= R; j++)
          for (let i = -R; i <= R; i++) {
            const X = x + i, Y = y + j;
            if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
            const q = nn[Y * w + X];
            if (q < 0) continue;
            const f = 1 / (1 + cost[Y * w + X] / 400 + (i * i + j * j) * 0.3), from = (q - j * w - i) * 3;
            a += img[from] * f; b += img[from + 1] * f; c += img[from + 2] * f; s += f;
          }
        if (s) out.set(p, [a / s, b / s, c / s]);
      }
      for (const [p, v] of out) img.set(v, p * 3);
    };

    if (!near) flow(l);
    else { for (const p of need) cost[p] = 1; vote(); }
    const rounds = l === top ? 2 : 5;
    for (let r = 0; r < rounds; r++) {
      for (const p of need) cost[p] = diff(p, nn[p], Infinity);
      for (let pass = 0; pass < 3; pass++) {
        const back = pass % 2 === 1, step = back ? 1 : -1;
        for (let t = 0; t < need.length; t++) {
          const p = need[back ? need.length - 1 - t : t], x = p % w, y = (p - x) / w;
          const tryIt = (q: number) => {
            if (q < 0 || q >= can.length || !can[q] || q === nn[p]) return;
            const d = diff(p, q, cost[p]);
            if (d < cost[p]) { cost[p] = d; nn[p] = q; }
          };
          if (x + step >= 0 && x + step < w && nn[p + step] >= 0) tryIt(nn[p + step] - step);
          if (y + step >= 0 && y + step < h && nn[p + step * w] >= 0) tryIt(nn[p + step * w] - step * w);
          const cx = nn[p] % w, cy = Math.floor(nn[p] / w);
          for (let rad = Math.max(w, h); rad > 1; rad >>= 1) {
            const X = Math.round(cx + (Math.random() * 2 - 1) * rad), Y = Math.round(cy + (Math.random() * 2 - 1) * rad);
            if (X >= 0 && Y >= 0 && X < w && Y < h) tryIt(Y * w + X);
          }
        }
      }
      vote();
      await rest();
    }
    near = nn; prev = l;
  }
  if (!near) return false;

  // the found places, copied at full size so the filled part is as sharp as the photo
  const src = new Uint8ClampedArray(data.data), img = top.img;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const lx = Math.min(w - 1, Math.floor(x / k)), ly = Math.min(h - 1, Math.floor(y / k)), p = ly * w + lx;
      if (!top.hole[p]) continue;
      let s = 0, a = 0, b = 0, c = 0;
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          if (lx + i < 0 || ly + j < 0 || lx + i >= w || ly + j >= h) continue;
          const q = near[p + j * w + i];
          if (q < 0) continue;
          const f = i || j ? 0.35 : 1;
          const X = Math.min(W - 1, Math.max(0, Math.round(x + ((q % w) - lx - i) * k))), Y = Math.min(H - 1, Math.max(0, Math.round(y + (Math.floor(q / w) - ly - j) * k)));
          // detail from the source, overall tone from the smooth result: no visible seams
          const o = (Y * W + X) * 4, m = (Math.min(h - 1, Math.floor(Y / k)) * w + Math.min(w - 1, Math.floor(X / k))) * 3;
          a += (src[o] - img[m] + img[p * 3]) * f; b += (src[o + 1] - img[m + 1] + img[p * 3 + 1]) * f; c += (src[o + 2] - img[m + 2] + img[p * 3 + 2]) * f; s += f;
        }
      const o = (y * W + x) * 4;
      if (s) { data.data[o] = a / s; data.data[o + 1] = b / s; data.data[o + 2] = c / s; }
    }
  return true;
}
