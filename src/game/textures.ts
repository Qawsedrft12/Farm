/**
 * Harvest Realms — Procedural PBR Texture Factory
 * Generates albedo (SRGBColorSpace), normal, and roughness maps purely in code.
 */

import * as THREE from 'three';

export interface TextureBundle {
  grassMap: THREE.CanvasTexture;
  grassRoughness: THREE.CanvasTexture;
  grassNormal: THREE.CanvasTexture;
  soilDryMap: THREE.CanvasTexture;
  soilWetMap: THREE.CanvasTexture;
  soilNormal: THREE.CanvasTexture;
  soilRoughness: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  woodNormal: THREE.CanvasTexture;
  woodRoughness: THREE.CanvasTexture;
  barnRedMap: THREE.CanvasTexture;
  stoneMap: THREE.CanvasTexture;
  stoneNormal: THREE.CanvasTexture;
  roofTileMap: THREE.CanvasTexture;
  roofTileNormal: THREE.CanvasTexture;
  gravelMap: THREE.CanvasTexture;
  gravelNormal: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  smokePuff: THREE.CanvasTexture;
  dispose: () => void;
}

// Deterministic pseudo-random helper for repeatable rich textures
function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function heightToNormalCanvas(heightCanvas: HTMLCanvasElement, strength = 2.4): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d')!;
  const srcData = srcCtx.getImageData(0, 0, w, h).data;
  const [outCanvas, outCtx] = makeCanvas(w, h);
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return srcData[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const hL = sample(x - 1, y);
      const hR = sample(x + 1, y);
      const hD = sample(x, y + 1);
      const hU = sample(x, y - 1);
      const nx = (hL - hR) * strength;
      const ny = (hD - hU) * strength;
      const nz = 1.0;
      const invLen = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);
  return outCanvas;
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
  lowPower = false,
): THREE.CanvasTexture {
  let finalCanvas = canvas;
  if (lowPower && (canvas.width > 256 || canvas.height > 256)) {
    const scale = 256 / Math.max(canvas.width, canvas.height);
    const [smallC, sCtx] = makeCanvas(
      Math.max(64, Math.round(canvas.width * scale)),
      Math.max(64, Math.round(canvas.height * scale)),
    );
    sCtx.drawImage(canvas, 0, 0, smallC.width, smallC.height);
    finalCanvas = smallC;
  }
  const tex = new THREE.CanvasTexture(finalCanvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number, lowPower = false): TextureBundle {
  const aniso = lowPower ? 1 : Math.min(Math.max(1, maxAnisotropy), 8);
  const allTextures: THREE.CanvasTexture[] = [];
  const track = (t: THREE.CanvasTexture): THREE.CanvasTexture => {
    allTextures.push(t);
    return t;
  };

  // --- 1. LUSH MEADOW GRASS ---
  const [grassC, gCtx] = makeCanvas(512, 512);
  const [grassH, ghCtx] = makeCanvas(512, 512);
  const [grassR, grCtx] = makeCanvas(512, 512);
  const rGrass = seededRandom(101);
  gCtx.fillStyle = '#4c6d36';
  gCtx.fillRect(0, 0, 512, 512);
  ghCtx.fillStyle = '#808080';
  ghCtx.fillRect(0, 0, 512, 512);
  grCtx.fillStyle = '#e0e0e0';
  grCtx.fillRect(0, 0, 512, 512);

  // Soft macro meadow patches (sunlit sage, deep moss, hints of clover soil)
  for (let i = 0; i < 140; i++) {
    const x = rGrass() * 512;
    const y = rGrass() * 512;
    const rad = 24 + rGrass() * 75;
    const pick = rGrass();
    const color =
      pick < 0.35
        ? 'rgba(98, 129, 58, 0.24)'
        : pick < 0.72
          ? 'rgba(54, 82, 38, 0.26)'
          : 'rgba(116, 126, 62, 0.16)';
    const grad = gCtx.createRadialGradient(x, y, 2, x, y, rad);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    gCtx.fillStyle = grad;
    gCtx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // Fine individual grass blade strokes
  for (let i = 0; i < 4200; i++) {
    const x = rGrass() * 512;
    const y = rGrass() * 512;
    const len = 4 + rGrass() * 9;
    const ang = -Math.PI * 0.5 + (rGrass() - 0.5) * 0.9;
    const luma = 55 + Math.floor(rGrass() * 55);
    gCtx.strokeStyle = `rgb(${luma + 10}, ${luma + 42}, ${Math.max(20, luma - 14)})`;
    gCtx.lineWidth = 1 + rGrass() * 1.1;
    gCtx.beginPath();
    gCtx.moveTo(x, y);
    gCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    gCtx.stroke();

    const hVal = 90 + Math.floor(rGrass() * 130);
    ghCtx.strokeStyle = `rgb(${hVal},${hVal},${hVal})`;
    ghCtx.beginPath();
    ghCtx.moveTo(x, y);
    ghCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ghCtx.stroke();

    const rv = 185 + Math.floor(rGrass() * 55);
    grCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    grCtx.fillRect(x, y, 2, 2);
  }
  const grassMap = track(configureTexture(grassC, true, aniso, 14, 14, lowPower));
  const grassNormal = track(configureTexture(heightToNormalCanvas(grassH, 2.0), false, aniso, 14, 14, lowPower));
  const grassRoughness = track(configureTexture(grassR, false, aniso, 14, 14, lowPower));

  // --- 2. FURROWED TILLED SOIL (Dry & Wet) ---
  const [soilDryC, sdCtx] = makeCanvas(256, 256);
  const [soilWetC, swCtx] = makeCanvas(256, 256);
  const [soilH, shCtx] = makeCanvas(256, 256);
  const [soilR, srCtx] = makeCanvas(256, 256);
  const rSoil = seededRandom(202);
  sdCtx.fillStyle = '#5a3d27';
  sdCtx.fillRect(0, 0, 256, 256);
  swCtx.fillStyle = '#2d1c10';
  swCtx.fillRect(0, 0, 256, 256);

  // Horizontal plowed furrows
  for (let y = 0; y < 256; y++) {
    const furrow = Math.sin((y / 256) * Math.PI * 10); // 5 crisp furrows per plot
    const hVal = Math.round(128 + furrow * 92);
    shCtx.fillStyle = `rgb(${hVal},${hVal},${hVal})`;
    shCtx.fillRect(0, y, 256, 1);

    const shade = furrow * 18;
    sdCtx.fillStyle = `rgb(${Math.round(92 + shade)}, ${Math.round(62 + shade * 0.72)}, ${Math.round(39 + shade * 0.5)})`;
    sdCtx.fillRect(0, y, 256, 1);

    swCtx.fillStyle = `rgb(${Math.round(47 + shade * 0.55)}, ${Math.round(30 + shade * 0.4)}, ${Math.round(18 + shade * 0.28)})`;
    swCtx.fillRect(0, y, 256, 1);

    const rVal = Math.round(215 - furrow * 25);
    srCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    srCtx.fillRect(0, y, 256, 1);
  }
  // Soil clods and small mineral pebbles
  for (let i = 0; i < 2400; i++) {
    const x = rSoil() * 256;
    const y = rSoil() * 256;
    const sz = 1 + rSoil() * 3.2;
    const bright = (rSoil() - 0.5) * 36;
    sdCtx.fillStyle = `rgba(${Math.round(88 + bright)}, ${Math.round(58 + bright * 0.7)}, ${Math.round(36 + bright * 0.5)}, 0.55)`;
    sdCtx.fillRect(x, y, sz, sz);
    swCtx.fillStyle = `rgba(${Math.round(42 + bright * 0.5)}, ${Math.round(26 + bright * 0.35)}, ${Math.round(16 + bright * 0.2)}, 0.55)`;
    swCtx.fillRect(x, y, sz, sz);

    const hb = 128 + (rSoil() - 0.5) * 90;
    shCtx.fillStyle = `rgba(${hb},${hb},${hb},0.35)`;
    shCtx.fillRect(x, y, sz, sz);
  }
  const soilDryMap = track(configureTexture(soilDryC, true, aniso, 1, 1));
  const soilWetMap = track(configureTexture(soilWetC, true, aniso, 1, 1));
  const soilNormal = track(configureTexture(heightToNormalCanvas(soilH, 3.2), false, aniso, 1, 1));
  const soilRoughness = track(configureTexture(soilR, false, aniso, 1, 1));

  // --- 3. WEATHERED TIMBER PLANKS ---
  const [woodC, wCtx] = makeCanvas(512, 512);
  const [woodH, whCtx] = makeCanvas(512, 512);
  const [woodR, wrCtx] = makeCanvas(512, 512);
  const rWood = seededRandom(303);
  const planks = 8;
  const plankH = 512 / planks;
  for (let p = 0; p < planks; p++) {
    const py = p * plankH;
    const tone = (rWood() - 0.5) * 24;
    wCtx.fillStyle = `rgb(${Math.round(138 + tone)}, ${Math.round(98 + tone * 0.7)}, ${Math.round(64 + tone * 0.5)})`;
    wCtx.fillRect(0, py, 512, plankH);
    whCtx.fillStyle = '#a0a0a0';
    whCtx.fillRect(0, py, 512, plankH);
    wrCtx.fillStyle = '#c8c8c8';
    wrCtx.fillRect(0, py, 512, plankH);

    // Grain streaks
    for (let g = 0; g < 65; g++) {
      const gy = py + rWood() * plankH;
      const gTone = (rWood() - 0.5) * 28;
      wCtx.strokeStyle = `rgba(${Math.round(92 + gTone)}, ${Math.round(62 + gTone * 0.7)}, ${Math.round(38 + gTone * 0.4)}, 0.35)`;
      wCtx.lineWidth = 0.8 + rWood() * 1.4;
      wCtx.beginPath();
      wCtx.moveTo(0, gy);
      wCtx.bezierCurveTo(170, gy + (rWood() - 0.5) * 5, 340, gy + (rWood() - 0.5) * 5, 512, gy);
      wCtx.stroke();

      const gv = Math.round(150 + gTone);
      whCtx.strokeStyle = `rgba(${gv},${gv},${gv},0.4)`;
      whCtx.beginPath();
      whCtx.moveTo(0, gy);
      whCtx.lineTo(512, gy);
      whCtx.stroke();
    }
    // Seam groove
    wCtx.fillStyle = 'rgba(38, 22, 12, 0.85)';
    wCtx.fillRect(0, py, 512, 3);
    whCtx.fillStyle = '#202020';
    whCtx.fillRect(0, py, 512, 4);
    wrCtx.fillStyle = '#f0f0f0';
    wrCtx.fillRect(0, py, 512, 3);
  }
  const woodMap = track(configureTexture(woodC, true, aniso, 1, 1, lowPower));
  const woodNormal = track(configureTexture(heightToNormalCanvas(woodH, 2.2), false, aniso, 1, 1, lowPower));
  const woodRoughness = track(configureTexture(woodR, false, aniso, 1, 1, lowPower));

  // --- 4. BARN RED TIMBER ---
  const [barnC, bCtx] = makeCanvas(512, 512);
  bCtx.drawImage(woodC, 0, 0);
  bCtx.globalCompositeOperation = 'multiply';
  bCtx.fillStyle = '#a6382b';
  bCtx.fillRect(0, 0, 512, 512);
  bCtx.globalCompositeOperation = 'source-over';
  const barnRedMap = track(configureTexture(barnC, true, aniso, 1, 1, lowPower));

  // --- 5. FIELDSTONE MASONRY ---
  const [stoneC, stCtx] = makeCanvas(256, 256);
  const [stoneH, sthCtx] = makeCanvas(256, 256);
  const rStone = seededRandom(404);
  stCtx.fillStyle = '#5e5a52';
  stCtx.fillRect(0, 0, 256, 256);
  sthCtx.fillStyle = '#303030';
  sthCtx.fillRect(0, 0, 256, 256);
  const rows = 8;
  const rowH = 256 / rows;
  for (let r = 0; r < rows; r++) {
    let x = (r % 2) * -22;
    while (x < 256) {
      const w = 34 + rStone() * 32;
      const shade = 112 + Math.floor((rStone() - 0.5) * 42);
      const warm = Math.floor((rStone() - 0.5) * 18);
      stCtx.fillStyle = `rgb(${shade + warm}, ${shade + Math.floor(warm * 0.4)}, ${shade - warm * 0.4})`;
      stCtx.fillRect(x + 2, r * rowH + 2, w - 4, rowH - 4);
      const hv = 150 + Math.floor(rStone() * 65);
      sthCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
      sthCtx.fillRect(x + 3, r * rowH + 3, w - 6, rowH - 6);
      x += w;
    }
  }
  const stoneMap = track(configureTexture(stoneC, true, aniso, 2, 1));
  const stoneNormal = track(configureTexture(heightToNormalCanvas(stoneH, 2.8), false, aniso, 2, 1));

  // --- 6. TERRACOTTA / CEDAR ROOF SHINGLES ---
  const [roofC, rfCtx] = makeCanvas(256, 256);
  const [roofH, rfhCtx] = makeCanvas(256, 256);
  const rRoof = seededRandom(505);
  rfCtx.fillStyle = '#4e3528';
  rfCtx.fillRect(0, 0, 256, 256);
  rfhCtx.fillStyle = '#303030';
  rfhCtx.fillRect(0, 0, 256, 256);
  const shRows = 10;
  const shH = 256 / shRows;
  for (let r = 0; r < shRows; r++) {
    const off = (r % 2) * 16;
    for (let x = -16; x < 272; x += 32) {
      const tint = (rRoof() - 0.5) * 28;
      rfCtx.fillStyle = `rgb(${Math.round(132 + tint)}, ${Math.round(70 + tint * 0.5)}, ${Math.round(48 + tint * 0.35)})`;
      rfCtx.fillRect(x + off + 1, r * shH + 1, 30, shH - 2);
      rfCtx.fillStyle = 'rgba(20, 10, 6, 0.45)';
      rfCtx.fillRect(x + off + 1, (r + 1) * shH - 3, 30, 3);
      rfhCtx.fillStyle = '#d4d4d4';
      rfhCtx.fillRect(x + off + 2, r * shH + 2, 28, shH - 4);
    }
  }
  const roofTileMap = track(configureTexture(roofC, true, aniso, 3, 2));
  const roofTileNormal = track(configureTexture(heightToNormalCanvas(roofH, 2.2), false, aniso, 3, 2));

  // --- 7. GRAVEL PATH ---
  const [gravC, grvCtx] = makeCanvas(256, 256);
  const [gravH, grvhCtx] = makeCanvas(256, 256);
  const rGrav = seededRandom(606);
  grvCtx.fillStyle = '#9c927d';
  grvCtx.fillRect(0, 0, 256, 256);
  grvhCtx.fillStyle = '#7f7f7f';
  grvhCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const x = rGrav() * 256;
    const y = rGrav() * 256;
    const rad = 1 + rGrav() * 3.5;
    const v = 128 + Math.floor((rGrav() - 0.5) * 70);
    grvCtx.fillStyle = `rgb(${v + 8}, ${v + 2}, ${v - 12})`;
    grvCtx.beginPath();
    grvCtx.arc(x, y, rad, 0, Math.PI * 2);
    grvCtx.fill();

    const hv = 100 + Math.floor(rGrav() * 130);
    grvhCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    grvhCtx.beginPath();
    grvhCtx.arc(x, y, rad, 0, Math.PI * 2);
    grvhCtx.fill();
  }
  const gravelMap = track(configureTexture(gravC, true, aniso, 3, 3));
  const gravelNormal = track(configureTexture(heightToNormalCanvas(gravH, 1.8), false, aniso, 3, 3));

  // --- 8. SOFT CONTACT SHADOW DECAL ---
  const [shC, sCtx] = makeCanvas(128, 128);
  const sg = sCtx.createRadialGradient(64, 64, 8, 64, 64, 62);
  sg.addColorStop(0, 'rgba(10, 14, 8, 0.55)');
  sg.addColorStop(0.55, 'rgba(10, 14, 8, 0.22)');
  sg.addColorStop(1, 'rgba(10, 14, 8, 0)');
  sCtx.fillStyle = sg;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadow = track(configureTexture(shC, true, 1, 1, 1));
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;

  // --- 9. SOFT CHIMNEY SMOKE PUFF ---
  const [smC, smCtx] = makeCanvas(128, 128);
  const smg = smCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  smg.addColorStop(0, 'rgba(235, 232, 224, 0.72)');
  smg.addColorStop(0.5, 'rgba(218, 214, 206, 0.30)');
  smg.addColorStop(1, 'rgba(210, 208, 202, 0)');
  smCtx.fillStyle = smg;
  smCtx.fillRect(0, 0, 128, 128);
  const smokePuff = track(configureTexture(smC, true, 1, 1, 1));
  smokePuff.wrapS = THREE.ClampToEdgeWrapping;
  smokePuff.wrapT = THREE.ClampToEdgeWrapping;

  return {
    grassMap,
    grassRoughness,
    grassNormal,
    soilDryMap,
    soilWetMap,
    soilNormal,
    soilRoughness,
    woodMap,
    woodNormal,
    woodRoughness,
    barnRedMap,
    stoneMap,
    stoneNormal,
    roofTileMap,
    roofTileNormal,
    gravelMap,
    gravelNormal,
    contactShadow,
    smokePuff,
    dispose: () => {
      allTextures.forEach((t) => t.dispose());
    },
  };
}
