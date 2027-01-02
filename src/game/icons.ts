/**
 * Harvest Realms — Procedural Item Icon Factory
 * Generates crisp 96x96 canvas icons matching the 3D color palettes
 * for all 10 crops, 16 animal/fish products, and 15 heritage dishes.
 */

import { ITEMS } from './data';
import { ItemId } from './types';

const iconCache = new Map<string, string>();

function drawGoldenAura(ctx: CanvasRenderingContext2D, s: number): void {
  const grad = ctx.createRadialGradient(s * 0.5, s * 0.5, s * 0.08, s * 0.5, s * 0.5, s * 0.48);
  grad.addColorStop(0, 'rgba(255, 224, 118, 0.58)');
  grad.addColorStop(0.6, 'rgba(232, 174, 48, 0.22)');
  grad.addColorStop(1, 'rgba(232, 174, 48, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);
}

function drawMeatCut(
  ctx: CanvasRenderingContext2D,
  primary: string,
  secondary: string,
  accent: string,
  hasBone = true,
): void {
  const mg = ctx.createRadialGradient(-8, -6, 3, 0, 2, 28);
  mg.addColorStop(0, '#f0a698');
  mg.addColorStop(0.25, primary);
  mg.addColorStop(1, secondary);
  ctx.fillStyle = mg;
  ctx.beginPath();
  ctx.ellipse(-2, 2, 24, 17, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  if (hasBone) {
    ctx.fillStyle = '#f2ead8';
    ctx.beginPath();
    ctx.ellipse(6, 0, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.arc(6, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,244,230,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-14, -4);
  ctx.quadraticCurveTo(-5, 2, -10, 10);
  ctx.stroke();
}

function drawMilkBottle(ctx: CanvasRenderingContext2D, primary: string, secondary: string, accent: string): void {
  ctx.fillStyle = secondary;
  ctx.beginPath();
  ctx.roundRect(-14, -6, 28, 32, 8);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(-9, -20, 18, 16, 4);
  ctx.fill();

  ctx.fillStyle = primary;
  ctx.beginPath();
  ctx.roundRect(-11, 2, 22, 21, 5);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.fillRect(-10, -24, 20, 6);
  ctx.fillStyle = '#f4eedf';
  ctx.fillRect(-11, 8, 22, 7);
  ctx.fillStyle = accent;
  ctx.fillRect(-6, 10.5, 12, 2);
}

export function getItemIcon(itemId: ItemId, isGolden = false): string {
  const key = `${itemId}:${isGolden ? 'g' : 'n'}`;
  const cached = iconCache.get(key);
  if (cached) return cached;

  const s = 96;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;
  const def = ITEMS[itemId];

  const bgGrad = ctx.createRadialGradient(s * 0.5, s * 0.42, 6, s * 0.5, s * 0.5, s * 0.48);
  bgGrad.addColorStop(0, isGolden ? 'rgba(110, 82, 24, 0.55)' : 'rgba(255, 250, 236, 0.08)');
  bgGrad.addColorStop(1, 'rgba(18, 22, 16, 0)');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, s, s);
  if (isGolden) drawGoldenAura(ctx, s);

  const primary = isGolden ? '#f2c144' : def.palette.primary;
  const secondary = isGolden ? '#b87a18' : def.palette.secondary;
  const accent = isGolden ? '#fff2b0' : def.palette.accent;

  ctx.save();
  ctx.translate(s * 0.5, s * 0.52);

  switch (itemId) {
    case 'wheat': {
      const drawStalk = (ang: number, tx: number, len: number) => {
        ctx.save();
        ctx.translate(tx, 26);
        ctx.rotate(ang);
        ctx.strokeStyle = secondary;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(3, -len * 0.5, 0, -len);
        ctx.stroke();
        for (let i = 0; i < 6; i++) {
          const y = -len * 0.48 - i * 6.5;
          ctx.fillStyle = i % 2 === 0 ? primary : accent;
          ctx.beginPath();
          ctx.ellipse(-4.5, y, 4.5, 7, -0.45, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(4.5, y - 2, 4.5, 7, 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      };
      drawStalk(-0.34, -8, 52);
      drawStalk(0.32, 8, 52);
      drawStalk(0.02, 0, 58);
      ctx.fillStyle = '#8b5e34';
      ctx.fillRect(-10, 14, 20, 5);
      break;
    }

    case 'tomato': {
      const grad = ctx.createRadialGradient(-9, -8, 4, 0, 2, 28);
      grad.addColorStop(0, accent);
      grad.addColorStop(0.28, primary);
      grad.addColorStop(1, secondary);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 3, 25, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isGolden ? '#8fa83b' : '#3d6e35';
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.translate(0, -17);
        ctx.rotate((i * Math.PI * 2) / 5);
        ctx.beginPath();
        ctx.ellipse(0, -6, 3.5, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }

    case 'carrot': {
      ctx.save();
      ctx.rotate(-0.42);
      ctx.fillStyle = isGolden ? '#a3b33d' : '#4f8a42';
      for (const a of [-0.5, -0.15, 0.2, 0.5]) {
        ctx.save();
        ctx.translate(0, -20);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.ellipse(0, -11, 4.5, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.moveTo(-13, -18);
      ctx.lineTo(13, -18);
      ctx.lineTo(2, 28);
      ctx.lineTo(-2, 28);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'corn': {
      ctx.save();
      ctx.rotate(-0.22);
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.ellipse(0, -4, 13, 25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = secondary;
      ctx.lineWidth = 1.5;
      for (let y = -18; y <= 10; y += 7) {
        ctx.beginPath();
        ctx.moveTo(-11, y);
        ctx.lineTo(11, y);
        ctx.stroke();
      }
      ctx.fillStyle = '#4a7a30';
      ctx.beginPath();
      ctx.moveTo(0, 26);
      ctx.quadraticCurveTo(-24, 16, -22, -10);
      ctx.quadraticCurveTo(-12, 2, -6, 16);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 26);
      ctx.quadraticCurveTo(24, 16, 22, -8);
      ctx.quadraticCurveTo(12, 4, 6, 16);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'mint': {
      ctx.strokeStyle = secondary;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 26);
      ctx.quadraticCurveTo(-2, 2, 0, -18);
      ctx.stroke();
      const leaves: Array<[number, number, number]> = [
        [-11, 8, -0.7],
        [11, 8, 0.7],
        [-12, -4, -0.55],
        [12, -4, 0.55],
        [0, -18, 0],
      ];
      leaves.forEach(([x, y, r], i) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(r);
        ctx.fillStyle = i % 2 === 0 ? primary : accent;
        ctx.beginPath();
        ctx.ellipse(0, 0, 8, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      break;
    }

    case 'strawberry': {
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.bezierCurveTo(24, -14, 25, 10, 0, 28);
      ctx.bezierCurveTo(-25, 10, -24, -14, 0, -14);
      ctx.fill();
      ctx.fillStyle = '#f5d27a';
      for (const [px, py] of [[-9, -2], [0, -4], [9, -2], [-9, 8], [0, 7], [9, 8], [0, 18]]) {
        ctx.beginPath();
        ctx.arc(px, py, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#3a7239';
      for (let i = -2; i <= 2; i++) {
        ctx.save();
        ctx.translate(i * 4, -15);
        ctx.rotate(i * 0.4);
        ctx.beginPath();
        ctx.ellipse(0, -6, 4.5, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }

    case 'pumpkin': {
      for (const [ox, rx, ry, col] of [[-16, 12, 18, secondary], [16, 12, 18, secondary], [-8, 13, 20, primary], [8, 13, 20, primary], [0, 11, 21, accent]] as const) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(ox, 4, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#5c4a26';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.quadraticCurveTo(2, -26, 9, -27);
      ctx.stroke();
      break;
    }

    case 'dates': {
      // Cluster of plump Medjool dates
      const pts: Array<[number, number, number]> = [[-11, 2, -0.3], [11, 2, 0.3], [0, -6, 0.1], [-8, 15, 0.2], [9, 14, -0.25]];
      ctx.strokeStyle = '#a87d3d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -26);
      ctx.lineTo(0, -10);
      ctx.stroke();
      pts.forEach(([x, y, r], i) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(r);
        ctx.fillStyle = i % 2 === 0 ? primary : secondary;
        ctx.beginPath();
        ctx.ellipse(0, 0, 8.5, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.ellipse(-2.5, -4, 2.5, 4, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      break;
    }

    case 'olives': {
      // Silvery olive branch + olives
      ctx.strokeStyle = '#5b6c3e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-18, -18);
      ctx.quadraticCurveTo(0, -2, 18, 14);
      ctx.stroke();
      for (const [lx, ly, lr] of [[-12, -16, -0.8], [6, -12, 0.7], [-10, 6, -1.1]] as const) {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(lr);
        ctx.fillStyle = '#7e9669';
        ctx.beginPath();
        ctx.ellipse(0, 0, 5, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      for (const [ox, oy] of [[-4, 10], [10, 2], [4, 18]] as const) {
        ctx.fillStyle = primary;
        ctx.beginPath();
        ctx.ellipse(ox, oy, 8, 10, 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(ox - 2.5, oy - 3, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'melon': {
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.arc(0, 2, 23, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(232,212,152,0.58)';
      ctx.lineWidth = 2;
      for (const a of [-12, 0, 12]) {
        ctx.beginPath();
        ctx.ellipse(0, 2, Math.abs(a) + 4, 22, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = '#5b6c2c';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(4, -29);
      ctx.stroke();
      break;
    }

    case 'egg':
    case 'duck_egg':
    case 'quail_egg': {
      const count = itemId === 'quail_egg' ? 2 : 1;
      for (let i = 0; i < count; i++) {
        ctx.save();
        if (count === 2) ctx.translate(i === 0 ? -9 : 10, i === 0 ? -2 : 6);
        const rad = itemId === 'quail_egg' ? 14 : 20;
        const eg = ctx.createRadialGradient(-6, -6, 2, 0, 2, rad);
        eg.addColorStop(0, '#fffaf0');
        eg.addColorStop(0.6, primary);
        eg.addColorStop(1, secondary);
        ctx.fillStyle = eg;
        ctx.beginPath();
        ctx.moveTo(0, -rad * 1.15);
        ctx.bezierCurveTo(rad * 0.9, -rad * 1.05, rad, rad * 0.85, 0, rad * 1.08);
        ctx.bezierCurveTo(-rad, rad * 0.85, -rad * 0.9, -rad * 1.05, 0, -rad * 1.15);
        ctx.fill();
        if (itemId === 'quail_egg') {
          ctx.fillStyle = '#594732';
          for (const [dx, dy, r] of [[-4, -3, 2.5], [5, 2, 3], [-2, 8, 2.2], [3, -8, 1.8]]) {
            ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
          }
        }
        ctx.restore();
      }
      break;
    }

    case 'rabbit_meat':
    case 'goat_meat':
    case 'goose_meat':
    case 'lamb_meat':
    case 'turkey_meat':
    case 'beef': {
      drawMeatCut(ctx, primary, secondary, accent, itemId !== 'turkey_meat');
      break;
    }

    case 'pigeon': {
      // Stylized white village pigeon silhouette
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.ellipse(-2, 4, 20, 14, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(14, -10, 9.5, 0, Math.PI * 2);
      ctx.fill();
      // Wing
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.ellipse(-6, 4, 13, 8, 0.3, 0, Math.PI * 2);
      ctx.fill();
      // Beak
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(22, -10);
      ctx.lineTo(30, -7);
      ctx.lineTo(22, -5);
      ctx.closePath();
      ctx.fill();
      // Tail
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.moveTo(-18, 6);
      ctx.lineTo(-30, 18);
      ctx.lineTo(-14, 16);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'fish': {
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.ellipse(2, 2, 22, 13, -0.1, 0, Math.PI * 2);
      ctx.fill();
      // Tail
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.moveTo(-16, 4);
      ctx.lineTo(-30, -9);
      ctx.lineTo(-28, 17);
      ctx.closePath();
      ctx.fill();
      // Fin & highlight
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.ellipse(4, -2, 13, 4, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#182429';
      ctx.beginPath();
      ctx.arc(16, -2, 2.6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'wool': {
      // Fluffy cloud wool skein
      ctx.fillStyle = secondary;
      for (const [x, y, r] of [[-12, 6, 12], [12, 6, 12], [0, -10, 13], [-10, -5, 11], [10, -5, 11], [0, 8, 13]] as const) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = primary;
      for (const [x, y, r] of [[-10, 4, 10], [10, 4, 10], [0, -10, 11], [0, 5, 11]] as const) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'honey': {
      // Golden honeycomb hex cluster
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.roundRect(-20, -18, 40, 38, 9);
      ctx.fill();
      ctx.fillStyle = primary;
      for (const [hx, hy] of [[-8, -6], [8, -6], [0, 6], [-8, 10], [8, 10]] as const) {
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3;
          const px = hx + Math.cos(a) * 7.5;
          const py = hy + Math.sin(a) * 7.5;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'goat_milk':
    case 'cow_milk':
    case 'camel_milk': {
      drawMilkBottle(ctx, primary, secondary, accent);
      break;
    }

    case 'goat_cheese': {
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.ellipse(0, 10, 24, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = primary;
      ctx.fillRect(-24, -4, 48, 14);
      ctx.beginPath();
      ctx.ellipse(0, -4, 24, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.ellipse(-5, -5, 5, 3, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(7, -2, 4, 2.5, 0.5, 0, Math.PI * 2); ctx.fill();
      break;
    }

    case 'flour': {
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.moveTo(-14, -14);
      ctx.quadraticCurveTo(-24, 6, -18, 24);
      ctx.quadraticCurveTo(0, 29, 18, 24);
      ctx.quadraticCurveTo(24, 6, 14, -14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.fillRect(-13, -15, 26, 5);
      break;
    }

    case 'tomato_sauce':
    case 'berry_jam':
    case 'golden_preserve':
    case 'sidr_honey':
    case 'olive_oil': {
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.roundRect(-16, -12, 32, 38, 9);
      ctx.fill();
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.roundRect(-13, -4, 26, 27, 6);
      ctx.fill();
      ctx.fillStyle = '#f2ead7';
      ctx.fillRect(-13, 4, 26, 12);
      ctx.fillStyle = primary;
      ctx.fillRect(-8, 9, 16, 3);
      ctx.fillStyle = itemId === 'sidr_honey' || itemId === 'golden_preserve' ? '#d49d2a' : '#8a5a36';
      ctx.beginPath();
      ctx.roundRect(-12, -21, 24, 9, 3);
      ctx.fill();
      break;
    }

    case 'bread': {
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.ellipse(0, 4, 25, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      for (const ox of [-9, 0, 9]) {
        ctx.beginPath();
        ctx.moveTo(ox - 4, -4);
        ctx.lineTo(ox + 4, 5);
        ctx.stroke();
      }
      break;
    }

    case 'cornmeal': {
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.roundRect(-18, -14, 36, 38, 6);
      ctx.fill();
      ctx.fillStyle = primary;
      ctx.fillRect(-15, -4, 30, 22);
      break;
    }

    case 'harvest_stew':
    case 'lamb_kabsa':
    case 'beef_roast':
    case 'stuffed_pigeon':
    case 'grilled_fish':
    case 'date_platter': {
      // Copper / ceramic heritage serving platter
      ctx.fillStyle = '#8b6830';
      ctx.beginPath();
      ctx.ellipse(0, 12, 28, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.ellipse(0, 8, 25, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.ellipse(0, 2, 19, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = accent;
      for (const [ox, oy] of [[-7, 0], [6, 1], [0, -5]] as const) {
        ctx.beginPath();
        ctx.arc(ox, oy, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle steam wisps
      if (itemId !== 'date_platter') {
        ctx.strokeStyle = 'rgba(255,250,235,0.6)';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        for (const ox of [-7, 0, 7]) {
          ctx.beginPath();
          ctx.moveTo(ox, -12);
          ctx.quadraticCurveTo(ox + 3, -19, ox - 2, -25);
          ctx.stroke();
        }
      }
      break;
    }

    case 'clover': {
      ctx.strokeStyle = secondary;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, 26); ctx.quadraticCurveTo(-2, 4, 0, -6); ctx.stroke();
      for (const [cx, cy] of [[-12, -4], [12, -4], [0, -18]] as const) {
        ctx.fillStyle = primary;
        ctx.beginPath(); ctx.arc(cx, cy, 11, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.arc(14, -20, 7, 0, Math.PI * 2); ctx.fill();
      break;
    }

    case 'potato': {
      for (const [px, py, rx, ry, rot, col] of [[-8, 6, 17, 12, -0.3, secondary], [6, -2, 18, 13, 0.25, primary]] as const) {
        ctx.save(); ctx.translate(px, py); ctx.rotate(rot);
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = accent;
        ctx.beginPath(); ctx.arc(-4, -3, 2, 0, Math.PI * 2); ctx.arc(6, 2, 1.8, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      break;
    }

    case 'onion': {
      ctx.fillStyle = '#4f8a42';
      for (const dx of [-5, 0, 5]) {
        ctx.beginPath(); ctx.moveTo(dx, -6); ctx.quadraticCurveTo(dx * 2.2, -22, dx * 2.6, -30);
        ctx.lineWidth = 4; ctx.strokeStyle = '#4f8a42'; ctx.stroke();
      }
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.bezierCurveTo(22, -4, 24, 22, 0, 24);
      ctx.bezierCurveTo(-24, 22, -22, -4, 0, -16);
      ctx.fill();
      ctx.strokeStyle = accent; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 5, 10, 14, 0, 0, Math.PI * 2); ctx.stroke();
      break;
    }

    case 'rice': {
      for (const ang of [-0.35, 0, 0.35]) {
        ctx.save(); ctx.translate(0, 24); ctx.rotate(ang);
        ctx.strokeStyle = '#5e9642'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(4, -22, 10, -44); ctx.stroke();
        for (let k = 0; k < 5; k++) {
          ctx.fillStyle = k % 2 === 0 ? primary : accent;
          ctx.beginPath(); ctx.ellipse(8 - k * 1.4, -30 - k * 4.5, 4.5, 6.5, 0.4, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
      break;
    }

    case 'sesame': {
      ctx.fillStyle = secondary;
      ctx.beginPath(); ctx.ellipse(0, 10, 22, 12, 0, 0, Math.PI * 2); ctx.fill();
      for (const [ox, oy, r] of [[-10, 4, 0.3], [0, -2, -0.2], [10, 5, 0.5], [-5, 12, -0.4], [7, 13, 0.2], [-2, -12, 0.1], [8, -9, -0.3]] as const) {
        ctx.save(); ctx.translate(ox, oy); ctx.rotate(r);
        ctx.fillStyle = primary;
        ctx.beginPath(); ctx.ellipse(0, 0, 4.2, 7.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      break;
    }

    case 'grape': {
      ctx.strokeStyle = '#5c4128'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(0, -14); ctx.stroke();
      ctx.fillStyle = '#4a7a36';
      ctx.beginPath(); ctx.ellipse(-10, -18, 10, 6, -0.4, 0, Math.PI * 2); ctx.fill();
      const berries: Array<[number, number]> = [
        [-11, -8], [0, -8], [11, -8],
        [-14, 2], [-5, 2], [5, 2], [14, 2],
        [-9, 12], [0, 12], [9, 12],
        [-4, 22], [4, 22],
      ];
      for (const [bx, by] of berries) {
        ctx.fillStyle = primary;
        ctx.beginPath(); ctx.arc(bx, by, 7.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = accent;
        ctx.beginPath(); ctx.arc(bx - 2, by - 2, 2.2, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }

    case 'fig':
    case 'dried_figs': {
      const count = itemId === 'dried_figs' ? 2 : 1;
      for (let i = 0; i < count; i++) {
        ctx.save();
        if (count === 2) ctx.translate(i === 0 ? -11 : 11, i === 0 ? -2 : 5);
        const sc = count === 2 ? 0.78 : 1.0;
        ctx.scale(sc, sc);
        ctx.fillStyle = primary;
        ctx.beginPath();
        ctx.moveTo(0, -26);
        ctx.bezierCurveTo(6, -12, 24, -4, 22, 12);
        ctx.bezierCurveTo(20, 26, -20, 26, -22, 12);
        ctx.bezierCurveTo(-24, -4, -6, -12, 0, -26);
        ctx.fill();
        ctx.fillStyle = accent;
        ctx.beginPath(); ctx.ellipse(-5, 8, 5, 8, -0.25, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      break;
    }

    case 'pomegranate': {
      ctx.fillStyle = primary;
      ctx.beginPath(); ctx.arc(0, 4, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.moveTo(-9, -15); ctx.lineTo(-11, -26); ctx.lineTo(-3, -21); ctx.lineTo(0, -28);
      ctx.lineTo(3, -21); ctx.lineTo(11, -26); ctx.lineTo(9, -15);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.arc(-7, -2, 6, 0, Math.PI * 2); ctx.fill();
      break;
    }

    case 'saffron': {
      for (let p = 0; p < 6; p++) {
        ctx.save(); ctx.rotate((p * Math.PI) / 3);
        ctx.fillStyle = primary;
        ctx.beginPath(); ctx.ellipse(0, -14, 7.5, 14, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.strokeStyle = secondary; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
      for (const ang of [-0.5, 0, 0.5]) {
        ctx.save(); ctx.rotate(ang);
        ctx.beginPath(); ctx.moveTo(0, 4); ctx.quadraticCurveTo(4, -10, 8, -18); ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.arc(0, 2, 5, 0, Math.PI * 2); ctx.fill();
      break;
    }

    case 'peacock_feather': {
      ctx.save(); ctx.rotate(0.45);
      ctx.strokeStyle = accent; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(0, -10); ctx.stroke();
      ctx.fillStyle = primary;
      ctx.beginPath(); ctx.ellipse(0, -10, 17, 22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = secondary;
      ctx.beginPath(); ctx.ellipse(0, -12, 10, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.arc(0, -14, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      break;
    }

    case 'buffalo_milk': {
      drawMilkBottle(ctx, primary, secondary, accent);
      break;
    }

    case 'shrimp_catch': {
      ctx.strokeStyle = primary; ctx.lineWidth = 11; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(2, 2, 16, -2.4, 0.85); ctx.stroke();
      ctx.strokeStyle = accent; ctx.lineWidth = 2.5;
      for (const a of [-1.8, -1.0, -0.2]) {
        ctx.beginPath();
        ctx.moveTo(2 + Math.cos(a) * 11, 2 + Math.sin(a) * 11);
        ctx.lineTo(2 + Math.cos(a) * 21, 2 + Math.sin(a) * 21);
        ctx.stroke();
      }
      ctx.fillStyle = secondary;
      ctx.beginPath(); ctx.moveTo(14, 15); ctx.lineTo(26, 20); ctx.lineTo(18, 28); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1d1d22';
      ctx.beginPath(); ctx.arc(-10, -11, 2.5, 0, Math.PI * 2); ctx.fill();
      break;
    }

    case 'musk_essence': {
      ctx.fillStyle = secondary;
      ctx.beginPath(); ctx.roundRect(-14, -10, 28, 34, 12); ctx.fill();
      ctx.fillStyle = primary;
      ctx.beginPath(); ctx.roundRect(-10, -2, 20, 22, 8); ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.arc(0, -18, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(-6, -12, 12, 4);
      break;
    }

    case 'ostrich_egg': {
      const eg = ctx.createRadialGradient(-8, -8, 3, 0, 2, 26);
      eg.addColorStop(0, '#fffdf6'); eg.addColorStop(0.65, primary); eg.addColorStop(1, secondary);
      ctx.fillStyle = eg;
      ctx.beginPath(); ctx.ellipse(0, 2, 21, 26, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = accent; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(-5, -2, 2, 0, Math.PI * 2); ctx.arc(8, 10, 1.8, 0, Math.PI * 2); ctx.stroke();
      break;
    }

    case 'royal_token': {
      ctx.fillStyle = secondary;
      ctx.beginPath(); ctx.arc(0, 2, 24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = primary;
      ctx.beginPath(); ctx.arc(0, 2, 19, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const r = i % 2 === 0 ? 12 : 5;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, 2 + Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, 2 + Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill();
      break;
    }

    case 'tahini':
    case 'grape_molasses':
    case 'ghee':
    case 'pomegranate_molasses': {
      ctx.fillStyle = secondary;
      ctx.beginPath(); ctx.roundRect(-16, -12, 32, 38, 9); ctx.fill();
      ctx.fillStyle = primary;
      ctx.beginPath(); ctx.roundRect(-13, -4, 26, 27, 6); ctx.fill();
      ctx.fillStyle = '#f2ead7'; ctx.fillRect(-13, 5, 26, 11);
      ctx.fillStyle = primary; ctx.fillRect(-8, 9, 16, 3);
      ctx.fillStyle = itemId === 'ghee' ? '#d49d2a' : '#8a5a36';
      ctx.beginPath(); ctx.roundRect(-12, -21, 24, 9, 3); ctx.fill();
      break;
    }

    case 'potato_stew':
    case 'shrimp_kabsa': {
      ctx.fillStyle = '#8b6830';
      ctx.beginPath(); ctx.ellipse(0, 12, 28, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = secondary;
      ctx.beginPath(); ctx.ellipse(0, 8, 25, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = primary;
      ctx.beginPath(); ctx.ellipse(0, 2, 19, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = accent;
      for (const [ox, oy] of [[-7, 0], [6, 1], [0, -5]] as const) {
        ctx.beginPath(); ctx.arc(ox, oy, 4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,250,235,0.6)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      for (const ox of [-7, 0, 7]) {
        ctx.beginPath(); ctx.moveTo(ox, -12); ctx.quadraticCurveTo(ox + 3, -19, ox - 2, -25); ctx.stroke();
      }
      break;
    }

    case 'arabic_coffee': {
      // Classic golden dallah coffee pot
      ctx.fillStyle = primary;
      ctx.beginPath(); ctx.ellipse(0, 8, 15, 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = secondary;
      ctx.beginPath(); ctx.moveTo(-8, -8); ctx.lineTo(8, -8); ctx.lineTo(5, -20); ctx.lineTo(-5, -20); ctx.closePath(); ctx.fill();
      // Spout & handle
      ctx.strokeStyle = primary; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-11, -2); ctx.quadraticCurveTo(-26, -10, -24, -22); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(12, -2); ctx.quadraticCurveTo(24, 6, 13, 18); ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.arc(0, -22, 4, 0, Math.PI * 2); ctx.fill();
      break;
    }
  }

  ctx.restore();
  const dataUrl = canvas.toDataURL('image/png');
  iconCache.set(key, dataUrl);
  return dataUrl;
}
