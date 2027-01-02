import * as THREE from 'three';
import { MaterialPalette } from './assetFactory';
import { DecorationId } from './types';

export function buildDecorationMeshes(
  mats: MaterialPalette,
): Record<DecorationId, THREE.Group> {
  // 1. Flower Beds flanking south entrance & field apron
  const flowerBeds = new THREE.Group();
  const bedPositions: Array<[number, number, number]> = [
    [-4.8, 0, 10.6],
    [4.8, 0, 10.6],
    [-4.8, 0, -10.6],
    [4.8, 0, -10.6],
  ];
  const flowerColors = [0xd95f76, 0xf2c94c, 0x9b72cf, 0xf4ece1];
  const blossomGeo = new THREE.DodecahedronGeometry(0.18, 0);
  const bedGeo = new THREE.BoxGeometry(2.6, 0.24, 0.85);
  for (const [x, y, z] of bedPositions) {
    const bed = new THREE.Mesh(bedGeo, mats.woodDark);
    bed.position.set(x, y + 0.12, z);
    bed.receiveShadow = true;
    flowerBeds.add(bed);
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(
        blossomGeo,
        new THREE.MeshStandardMaterial({
          color: flowerColors[i % flowerColors.length],
          roughness: 0.7,
        }),
      );
      m.position.set(x - 0.95 + i * 0.38, y + 0.32, z + (i % 2 === 0 ? 0.14 : -0.14));
      flowerBeds.add(m);
    }
  }

  // 2. Heritage Brass Lantern Posts
  const lanterns = new THREE.Group();
  const lampPositions: Array<[number, number]> = [
    [-9.8, 9.8],
    [9.8, 9.8],
    [-9.8, -9.8],
    [9.8, -9.8],
  ];
  const poleGeo = new THREE.CylinderGeometry(0.08, 0.11, 2.5, 8);
  const capGeo = new THREE.ConeGeometry(0.28, 0.28, 4);
  const bulbGeo = new THREE.OctahedronGeometry(0.18, 0);
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffdf8c,
    emissive: 0xffb347,
    emissiveIntensity: 1.1,
    roughness: 0.2,
  });
  for (const [x, z] of lampPositions) {
    const post = new THREE.Mesh(poleGeo, mats.woodDark);
    post.position.set(x, 1.25, z);
    post.castShadow = true;
    lanterns.add(post);
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(x, 2.48, z);
    lanterns.add(bulb);
    const cap = new THREE.Mesh(capGeo, mats.copper);
    cap.position.set(x, 2.75, z);
    cap.rotation.y = Math.PI / 4;
    lanterns.add(cap);
  }

  // 3. Pair of Olive Trees
  const oliveTrees = new THREE.Group();
  const olivePos: Array<[number, number]> = [
    [-7.8, 12.6],
    [7.8, 12.6],
  ];
  const trunkGeo = new THREE.CylinderGeometry(0.24, 0.34, 2.2, 8);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x5c774a, roughness: 0.85 });
  for (const [x, z] of olivePos) {
    const trunk = new THREE.Mesh(trunkGeo, mats.woodDark);
    trunk.position.set(x, 1.1, z);
    trunk.castShadow = true;
    oliveTrees.add(trunk);
    const crownA = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45, 1), leafMat);
    crownA.position.set(x, 2.7, z);
    crownA.scale.set(1.15, 0.8, 1.05);
    crownA.castShadow = true;
    oliveTrees.add(crownA);
    const crownB = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), leafMat);
    crownB.position.set(x + 0.75, 2.35, z - 0.35);
    oliveTrees.add(crownB);
  }

  // 4. Marble Oasis Fountain (centered near south entrance court)
  const fountain = new THREE.Group();
  const fx = 0;
  const fz = 16.5;
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd0, roughness: 0.55 });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x3da7c9,
    emissive: 0x16495c,
    emissiveIntensity: 0.35,
    roughness: 0.12,
    metalness: 0.2,
  });
  const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 0.55, 16), stoneMat);
  baseRing.position.set(fx, 0.28, fz);
  baseRing.castShadow = true;
  baseRing.receiveShadow = true;
  fountain.add(baseRing);
  const waterDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.85, 0.45, 16), waterMat);
  waterDisc.position.set(fx, 0.36, fz);
  fountain.add(waterDisc);
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 1.7, 10), stoneMat);
  pillar.position.set(fx, 1.1, fz);
  fountain.add(pillar);
  const topBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.35, 0.32, 12), stoneMat);
  topBowl.position.set(fx, 1.95, fz);
  fountain.add(topBowl);
  const spout = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), waterMat);
  spout.position.set(fx, 2.28, fz);
  fountain.add(spout);

  // 5. Golden Arch Banners
  const archBanner = new THREE.Group();
  const bannerMat = new THREE.MeshStandardMaterial({
    color: 0xd6962a,
    emissive: 0x452b05,
    emissiveIntensity: 0.2,
    roughness: 0.55,
    side: THREE.DoubleSide,
  });
  const bannerGeo = new THREE.PlaneGeometry(0.65, 2.1);
  for (const bx of [-2.4, 2.4]) {
    const b = new THREE.Mesh(bannerGeo, bannerMat);
    b.position.set(bx, 3.0, 12.1);
    archBanner.add(b);
  }
  const topBunting = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.25, 0.14), bannerMat);
  topBunting.position.set(0, 4.15, 12.1);
  archBanner.add(topBunting);

  // 6. Heritage Shaded Gazebo / Majlis
  const gazebo = new THREE.Group();
  const gx = -7.6;
  const gz = 16.5;
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.4, 0.28, 8), mats.wood);
  deck.position.set(gx, 0.14, gz);
  deck.receiveShadow = true;
  gazebo.add(deck);
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 2.8, 8), mats.woodDark);
    p.position.set(gx + Math.cos(ang) * 1.65, 1.5, gz + Math.sin(ang) * 1.65);
    p.castShadow = true;
    gazebo.add(p);
  }
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0xb34332, roughness: 0.72 });
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.35, 8), canopyMat);
  roof.position.set(gx, 3.5, gz);
  roof.castShadow = true;
  gazebo.add(roof);
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.08, 1.6),
    new THREE.MeshStandardMaterial({ color: 0x8f2d27, roughness: 0.9 }),
  );
  rug.position.set(gx, 0.31, gz);
  gazebo.add(rug);

  const map: Record<DecorationId, THREE.Group> = {
    flower_beds: flowerBeds,
    lanterns,
    olive_trees: oliveTrees,
    fountain,
    arch_banner: archBanner,
    gazebo,
  };
  for (const g of Object.values(map)) {
    g.visible = false;
  }
  return map;
}

export type HabitatBadgeKind = 'none' | 'ready' | 'hungry' | 'care';

export function createHabitatBadgeTexture(kind: HabitatBadgeKind): THREE.CanvasTexture | null {
  if (kind === 'none') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, 96, 96);
  const bg =
    kind === 'ready' ? '#e2a735' : kind === 'hungry' ? '#c97b34' : '#4a9ec9';
  const stroke = '#171812';

  // Soft badge disc
  ctx.beginPath();
  ctx.arc(48, 46, 34, 0, Math.PI * 2);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = stroke;
  ctx.stroke();

  // Bottom pointer triangle
  ctx.beginPath();
  ctx.moveTo(38, 76);
  ctx.lineTo(58, 76);
  ctx.lineTo(48, 92);
  ctx.closePath();
  ctx.fillStyle = bg;
  ctx.fill();

  ctx.fillStyle = '#171812';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 40px sans-serif';
  if (kind === 'ready') {
    ctx.fillText('★', 48, 48);
  } else if (kind === 'hungry') {
    ctx.fillText('!', 48, 48);
  } else {
    ctx.fillText('♥', 48, 48);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
