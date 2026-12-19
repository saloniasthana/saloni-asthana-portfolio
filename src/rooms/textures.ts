import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from 'three';
import { mulberry32 } from '../lib/random';

/*
 * Every room texture is painted once on a canvas when the room first opens:
 * nothing to download, and each one is shared by all the meshes that use it.
 */

const cache = new Map<string, CanvasTexture>();

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, g: c.getContext('2d')! };
}

function finish(key: string, c: HTMLCanvasElement, wrap = true): CanvasTexture {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  if (wrap) t.wrapS = t.wrapT = RepeatWrapping;
  cache.set(key, t);
  return t;
}

/** A copy of a shared texture with its own tiling (the image itself is not duplicated). */
export function tiled(t: Texture, x: number, y: number): Texture {
  const c = t.clone();
  c.repeat.set(x, y);
  c.needsUpdate = true;
  return c;
}

/** Ashlar stone blocks in cool violet-greys, with soft mortar lines. */
export function stoneWall(): CanvasTexture {
  const hit = cache.get('stone');
  if (hit) return hit;
  const { c, g } = canvas(512, 512);
  const rnd = mulberry32(31);
  g.fillStyle = '#26243a';
  g.fillRect(0, 0, 512, 512);
  const rows = 8;
  const rh = 512 / rows;
  for (let r = 0; r < rows; r++) {
    let x = r % 2 ? -64 : 0;
    while (x < 512) {
      const w = 96 + Math.floor(rnd() * 64);
      const l = 30 + rnd() * 12;
      g.fillStyle = `hsl(${238 + rnd() * 16}, ${10 + rnd() * 8}%, ${l}%)`;
      g.fillRect(x + 3, r * rh + 3, w - 6, rh - 6);
      // weathering speckles
      for (let i = 0; i < 26; i++) {
        g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '0,0,0'},${0.03 + rnd() * 0.05})`;
        g.fillRect(x + 3 + rnd() * (w - 10), r * rh + 3 + rnd() * (rh - 10), 2 + rnd() * 6, 2 + rnd() * 4);
      }
      // a lighter top edge so each block reads as carved
      g.fillStyle = 'rgba(255,255,255,0.06)';
      g.fillRect(x + 3, r * rh + 3, w - 6, 3);
      x += w;
    }
  }
  return finish('stone', c);
}

/** Large flagstones with a worn sheen down the middle. */
export function flagstones(): CanvasTexture {
  const hit = cache.get('flag');
  if (hit) return hit;
  const { c, g } = canvas(512, 512);
  const rnd = mulberry32(47);
  g.fillStyle = '#17151f';
  g.fillRect(0, 0, 512, 512);
  const n = 4;
  const s = 512 / n;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const off = y % 2 ? s / 2 : 0;
      const l = 20 + rnd() * 9;
      g.fillStyle = `hsl(${240 + rnd() * 20}, 9%, ${l}%)`;
      for (const dx of [-512, 0]) g.fillRect(x * s + off + dx + 4, y * s + 4, s - 8, s - 8);
      for (let i = 0; i < 40; i++) {
        g.fillStyle = `rgba(0,0,0,${0.04 + rnd() * 0.06})`;
        g.fillRect(((x * s + off + rnd() * s) % 512), y * s + rnd() * s, 2 + rnd() * 10, 1 + rnd() * 3);
      }
    }
  }
  return finish('flag', c);
}

export type Crest = 'lens' | 'anvil' | 'key' | 'cloud' | 'eye';

export const CREST_BY_DISCIPLINE: Record<string, Crest> = {
  interfaces: 'lens',
  forge: 'anvil',
  vault: 'key',
  cloud: 'cloud',
  oracle: 'eye',
};

export function drawCrest(g: CanvasRenderingContext2D, crest: Crest) {
  g.save();
  g.strokeStyle = '#f2d68f';
  g.fillStyle = '#f2d68f';
  g.lineWidth = 9;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.shadowColor = 'rgba(255, 220, 140, 0.6)';
  g.shadowBlur = 12;
  g.beginPath();
  switch (crest) {
    case 'lens': // a reading lens: crafting what people see
      g.arc(-10, -12, 44, 0, Math.PI * 2);
      g.moveTo(22, 20);
      g.lineTo(58, 58);
      g.stroke();
      g.beginPath();
      g.lineWidth = 4;
      g.arc(-10, -12, 26, Math.PI * 1.1, Math.PI * 1.55);
      g.stroke();
      break;
    case 'anvil': // the forge
      g.moveTo(-62, -22);
      g.lineTo(52, -22);
      g.quadraticCurveTo(66, -22, 70, -36);
      g.lineTo(70, -8);
      g.lineTo(30, -2);
      g.lineTo(20, 24);
      g.lineTo(40, 40);
      g.lineTo(-40, 40);
      g.lineTo(-20, 24);
      g.lineTo(-30, -2);
      g.lineTo(-62, -8);
      g.closePath();
      g.fill();
      break;
    case 'key': // the vault
      g.arc(0, -36, 24, 0, Math.PI * 2);
      g.moveTo(0, -12);
      g.lineTo(0, 62);
      g.moveTo(0, 36);
      g.lineTo(22, 36);
      g.moveTo(0, 54);
      g.lineTo(16, 54);
      g.stroke();
      break;
    case 'cloud': // the cloud realm, with a rune inside
      g.moveTo(-60, 26);
      g.bezierCurveTo(-82, 26, -82, -12, -54, -12);
      g.bezierCurveTo(-50, -46, -2, -52, 8, -24);
      g.bezierCurveTo(28, -44, 66, -30, 58, -4);
      g.bezierCurveTo(84, -2, 82, 26, 60, 26);
      g.closePath();
      g.stroke();
      g.beginPath();
      g.lineWidth = 6;
      g.moveTo(-14, 14);
      g.lineTo(0, -12);
      g.lineTo(14, 14);
      g.moveTo(-8, 4);
      g.lineTo(8, 4);
      g.stroke();
      break;
    case 'eye': // the oracle's sight
      g.moveTo(-70, 0);
      g.quadraticCurveTo(0, -60, 70, 0);
      g.quadraticCurveTo(0, 60, -70, 0);
      g.stroke();
      g.beginPath();
      g.arc(0, 0, 18, 0, Math.PI * 2);
      g.fill();
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i - 2) * 0.42;
        g.moveTo(Math.cos(a) * 46, Math.sin(a) * 46 - 6);
        g.lineTo(Math.cos(a) * 64, Math.sin(a) * 64 - 6);
      }
      g.stroke();
      break;
  }
  g.restore();
}

/** A swallow-tailed banner in a discipline's color, bearing its crest. */
export function banner(color: string, crest: Crest): CanvasTexture {
  const key = `banner:${color}:${crest}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const W = 256;
  const H = 576;
  const { c, g } = canvas(W, H);

  const shape = () => {
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(W, 0);
    g.lineTo(W, H);
    g.lineTo(W / 2, H - 90);
    g.lineTo(0, H);
    g.closePath();
  };
  shape();
  const cloth = g.createLinearGradient(0, 0, W, 0);
  cloth.addColorStop(0, shade(color, -0.55));
  cloth.addColorStop(0.5, shade(color, -0.25));
  cloth.addColorStop(1, shade(color, -0.6));
  g.fillStyle = cloth;
  g.fill();
  // vertical folds
  for (let i = 0; i < 6; i++) {
    const x = (i + 0.5) * (W / 6);
    const f = g.createLinearGradient(x - 22, 0, x + 22, 0);
    f.addColorStop(0, 'rgba(0,0,0,0)');
    f.addColorStop(0.5, 'rgba(0,0,0,0.18)');
    f.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = f;
    g.fillRect(x - 22, 0, 44, H);
  }
  // gold border, inset
  g.save();
  shape();
  g.clip();
  g.strokeStyle = '#d9b66a';
  g.lineWidth = 10;
  g.beginPath();
  g.moveTo(14, 0);
  g.lineTo(14, H - 26);
  g.moveTo(W - 14, 0);
  g.lineTo(W - 14, H - 26);
  g.stroke();
  g.fillStyle = '#d9b66a';
  g.fillRect(0, 0, W, 26);
  g.restore();

  // the crest inside a gold roundel
  g.save();
  g.translate(W / 2, 232);
  g.strokeStyle = 'rgba(242, 214, 143, 0.75)';
  g.lineWidth = 4;
  g.beginPath();
  g.arc(0, 0, 100, 0, Math.PI * 2);
  g.stroke();
  drawCrest(g, crest);
  g.restore();

  return finish(key, c, false);
}

/** Lightens (amt > 0) or darkens (amt < 0) a #rrggbb color. */
export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) =>
    Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt),
  );
  return `rgb(${ch[0]}, ${ch[1]}, ${ch[2]})`;
}

/** Wraps text to a width, returning the lines. */
function wrap(g: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (g.measureText(next).width > width && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** A hanging wooden sign for a staircase landing: floor, place, role and dates. */
export function landingSign(id: string, floor: string, org: string, role: string, period: string): CanvasTexture {
  const key = `sign:${id}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const W = 512;
  const H = 288;
  const { c, g } = canvas(W, H);
  const wood = g.createLinearGradient(0, 0, 0, H);
  wood.addColorStop(0, '#3a2516');
  wood.addColorStop(1, '#24160c');
  g.fillStyle = wood;
  g.fillRect(0, 0, W, H);
  const rand = mulberry32(id.length * 977);
  g.strokeStyle = 'rgba(0,0,0,0.25)';
  g.lineWidth = 2;
  for (let i = 0; i < 18; i++) {
    const y = rand() * H;
    g.beginPath();
    g.moveTo(0, y);
    g.bezierCurveTo(W * 0.3, y + (rand() - 0.5) * 18, W * 0.7, y + (rand() - 0.5) * 18, W, y + (rand() - 0.5) * 10);
    g.stroke();
  }
  g.strokeStyle = '#d9b66a';
  g.lineWidth = 6;
  g.strokeRect(12, 12, W - 24, H - 24);
  g.textAlign = 'center';
  g.fillStyle = '#f2d68f';
  g.font = "600 26px 'Cinzel Variable', Georgia, serif";
  g.fillText(floor.toUpperCase(), W / 2, 62);
  g.fillStyle = '#f4ead2';
  g.font = "600 34px 'Cinzel Variable', Georgia, serif";
  const orgLines = wrap(g, org, W - 70).slice(0, 2);
  orgLines.forEach((l, i) => g.fillText(l, W / 2, 112 + i * 40));
  g.fillStyle = 'rgba(244, 234, 210, 0.8)';
  g.font = 'italic 24px Georgia, serif';
  const y0 = 112 + orgLines.length * 40 + 8;
  wrap(g, role, W - 80)
    .slice(0, 2)
    .forEach((l, i) => g.fillText(l, W / 2, y0 + i * 30));
  g.fillStyle = '#d9b66a';
  g.font = '20px Georgia, serif';
  g.fillText(period, W / 2, H - 34);
  return finish(key, c, false);
}

/** A leather book cover in a discipline's color: a gold frame, its crest and the tome's name. */
export function bookCover(id: string, color: string, crest: Crest, title: string): CanvasTexture {
  const key = `cover:${id}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const W = 320;
  const H = 448;
  const { c, g } = canvas(W, H);
  const leather = g.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, W);
  leather.addColorStop(0, shade(color, -0.35));
  leather.addColorStop(1, shade(color, -0.75));
  g.fillStyle = leather;
  g.fillRect(0, 0, W, H);
  const rand = mulberry32(id.length * 131 + 7);
  for (let i = 0; i < 1400; i++) {
    g.fillStyle = `rgba(0,0,0,${rand() * 0.12})`;
    g.fillRect(rand() * W, rand() * H, 2, 2);
  }
  g.strokeStyle = '#d9b66a';
  g.lineWidth = 5;
  g.strokeRect(18, 18, W - 36, H - 36);
  g.lineWidth = 2;
  g.strokeRect(30, 30, W - 60, H - 60);
  for (const [x, y] of [
    [30, 30],
    [W - 30, 30],
    [30, H - 30],
    [W - 30, H - 30],
  ]) {
    g.fillStyle = '#d9b66a';
    g.beginPath();
    g.arc(x, y, 9, 0, Math.PI * 2);
    g.fill();
  }
  g.save();
  g.translate(W / 2, 175);
  g.scale(0.85, 0.85);
  g.strokeStyle = 'rgba(242, 214, 143, 0.75)';
  g.lineWidth = 4;
  g.beginPath();
  g.arc(0, 0, 100, 0, Math.PI * 2);
  g.stroke();
  drawCrest(g, crest);
  g.restore();
  g.textAlign = 'center';
  g.fillStyle = '#f2d68f';
  g.font = "600 30px 'Cinzel Variable', Georgia, serif";
  wrap(g, title.toUpperCase(), W - 80)
    .slice(0, 3)
    .forEach((l, i) => g.fillText(l, W / 2, 320 + i * 36));
  return finish(key, c, false);
}

/** The open book's right-hand page: the project's name and tagline in ink on parchment. */
export function bookPage(id: string, name: string, tagline: string): CanvasTexture {
  const key = `page:${id}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const W = 320;
  const H = 448;
  const { c, g } = canvas(W, H);
  const p = g.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, W * 0.8);
  p.addColorStop(0, '#f6ecd2');
  p.addColorStop(1, '#d8c39a');
  g.fillStyle = p;
  g.fillRect(0, 0, W, H);
  g.textAlign = 'center';
  g.fillStyle = '#3b2412';
  g.font = "700 30px 'Cinzel Variable', Georgia, serif";
  const nameLines = wrap(g, name, W - 60).slice(0, 3);
  nameLines.forEach((l, i) => g.fillText(l, W / 2, 90 + i * 36));
  g.strokeStyle = '#8a6a3a';
  g.lineWidth = 2;
  const y = 90 + nameLines.length * 36;
  g.beginPath();
  g.moveTo(W / 2 - 60, y);
  g.lineTo(W / 2 + 60, y);
  g.stroke();
  g.fillStyle = '#4a3220';
  g.font = 'italic 22px Georgia, serif';
  wrap(g, tagline, W - 60)
    .slice(0, 6)
    .forEach((l, i) => g.fillText(l, W / 2, y + 44 + i * 30));
  // faint ruled lines below, as if more is written
  g.strokeStyle = 'rgba(80, 50, 20, 0.18)';
  for (let ly = H - 130; ly < H - 30; ly += 18) {
    g.beginPath();
    g.moveTo(40, ly);
    g.lineTo(W - 40, ly);
    g.stroke();
  }
  return finish(key, c, false);
}

/** A note pinned up in the secret study: the spells, in a hurried hand. */
export function secretBoard(): CanvasTexture {
  const key = 'secret-board';
  const hit = cache.get(key);
  if (hit) return hit;
  const W = 512;
  const H = 384;
  const { c, g } = canvas(W, H);
  const p = g.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, W * 0.7);
  p.addColorStop(0, '#f4e8c8');
  p.addColorStop(1, '#cdb487');
  g.fillStyle = p;
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#9c1f22';
  g.beginPath();
  g.arc(W / 2, 22, 9, 0, Math.PI * 2);
  g.fill();
  g.textAlign = 'center';
  g.fillStyle = '#3b2412';
  g.font = "700 34px 'Cinzel Variable', Georgia, serif";
  g.fillText('Spells that work here', W / 2, 78);
  g.font = 'italic 30px Georgia, serif';
  ['lumos', 'nox', 'revelio', 'accio resume'].forEach((w, i) => {
    g.save();
    g.translate(W / 2 + (i % 2 ? 14 : -14), 140 + i * 52);
    g.rotate((i % 2 ? 1 : -1) * 0.03);
    g.fillText(`~ ${w} ~`, 0, 0);
    g.restore();
  });
  g.font = 'italic 18px Georgia, serif';
  g.fillStyle = '#6b4524';
  g.fillText('(type them anywhere)', W / 2, H - 22);
  return finish(key, c, false);
}

/** The small glowing line under the climb arrows on each landing ("Scroll up to climb"). */
export function climbHint(text: string): CanvasTexture {
  const key = `climb:${text}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const W = 640;
  const H = 96;
  const { c, g } = canvas(W, H);
  g.clearRect(0, 0, W, H);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = "600 40px 'Cinzel Variable', Georgia, serif";
  g.shadowColor = 'rgba(255, 196, 90, 0.9)';
  g.shadowBlur = 18;
  g.fillStyle = '#ffe3a0';
  g.fillText(text, W / 2, H / 2);
  g.shadowBlur = 0;
  g.fillText(text, W / 2, H / 2);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}
