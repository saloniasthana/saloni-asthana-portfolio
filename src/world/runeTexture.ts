import { CanvasTexture, SRGBColorSpace } from 'three';
import { mulberry32 } from '../lib/random';

let cached: CanvasTexture | null = null;

/** A rune circle drawn once on a canvas: nothing to download, shared by every place marker. */
export function getRuneTexture(): CanvasTexture {
  if (cached) return cached;
  const size = 512;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  g.translate(size / 2, size / 2);
  g.strokeStyle = '#ffffff';
  g.fillStyle = '#ffffff';
  g.lineCap = 'round';

  const ring = (r: number, w: number) => {
    g.lineWidth = w;
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.stroke();
  };
  ring(244, 9);
  ring(206, 3);
  ring(128, 2);

  // glyphs between the outer rings
  const rnd = mulberry32(5);
  const glyphs = 18;
  for (let i = 0; i < glyphs; i++) {
    g.save();
    g.rotate((i / glyphs) * Math.PI * 2);
    g.translate(0, -225);
    g.lineWidth = 3.5;
    g.beginPath();
    const kind = Math.floor(rnd() * 4);
    if (kind === 0) {
      g.moveTo(-7, -9); g.lineTo(0, 9); g.lineTo(7, -9);
    } else if (kind === 1) {
      g.moveTo(0, -10); g.lineTo(0, 10); g.moveTo(-7, -3); g.lineTo(7, 3);
    } else if (kind === 2) {
      g.moveTo(-8, 8); g.lineTo(0, -9); g.lineTo(8, 8); g.closePath();
    } else {
      g.arc(0, 0, 7, 0, Math.PI * 1.5);
    }
    g.stroke();
    g.restore();
  }

  // diamonds on the inner ring
  for (let i = 0; i < 8; i++) {
    g.save();
    g.rotate((i / 8) * Math.PI * 2 + Math.PI / 8);
    g.translate(0, -167);
    g.beginPath();
    g.moveTo(0, -13); g.lineTo(7, 0); g.lineTo(0, 13); g.lineTo(-7, 0); g.closePath();
    g.fill();
    g.restore();
  }

  cached = new CanvasTexture(c);
  cached.colorSpace = SRGBColorSpace;
  cached.anisotropy = 4;
  return cached;
}
