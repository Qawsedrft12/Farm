/**
 * Harvest Realms — Procedural 3D Asset Factory
 * Generates composite PBR THREE.Group models for:
 *  - Crops (4 distinct geometric forms per crop: sprout, mature, fruiting, golden)
 *  - Artisan Workshop (with rotating mill gear, chimney, copper cauldron, glass jars, lantern)
 *  - Timber Barn & Silo
 *  - Rotating Sail Windmill
 *  - Chicken Coop (with animated hens and visible 3D eggs)
 *  - Valley Props (well, fences, wheelbarrow, crates, barrels, lantern posts, trees, rocks)
 *
 * All meshes pivot at bottom-center (y = 0) so every object rests flush on terrain.
 */

import * as THREE from 'three';
import { CROPS } from './data';
import { TextureBundle } from './textures';
import { CropId, VisualGrowthStage } from './types';

export interface MaterialPalette {
  wood: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  barnRed: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  roofTile: THREE.MeshStandardMaterial;
  iron: THREE.MeshStandardMaterial;
  copper: THREE.MeshPhysicalMaterial;
  goldMetal: THREE.MeshPhysicalMaterial;
  galvanized: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  creamTrim: THREE.MeshStandardMaterial;
  windowGlow: THREE.MeshStandardMaterial;
  soilMound: THREE.MeshStandardMaterial;
  stemGreen: THREE.MeshStandardMaterial;
  leafDark: THREE.MeshStandardMaterial;
  leafMid: THREE.MeshStandardMaterial;
  leafLight: THREE.MeshStandardMaterial;
  straw: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createMaterialPalette(tex: TextureBundle, isSoftwareGl: boolean): MaterialPalette {
  const mats: THREE.Material[] = [];
  const reg = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const wood = reg(
    new THREE.MeshStandardMaterial({
      map: tex.woodMap,
      normalMap: tex.woodNormal,
      roughnessMap: tex.woodRoughness,
      roughness: 0.84,
      metalness: 0.02,
      color: 0xffffff,
    }),
  );

  const woodDark = reg(
    new THREE.MeshStandardMaterial({
      map: tex.woodMap,
      normalMap: tex.woodNormal,
      roughness: 0.9,
      metalness: 0.03,
      color: 0x6f523b,
    }),
  );

  const barnRed = reg(
    new THREE.MeshStandardMaterial({
      map: tex.barnRedMap,
      normalMap: tex.woodNormal,
      roughness: 0.82,
      metalness: 0.02,
    }),
  );

  const stone = reg(
    new THREE.MeshStandardMaterial({
      map: tex.stoneMap,
      normalMap: tex.stoneNormal,
      roughness: 0.92,
      metalness: 0.04,
    }),
  );

  const roofTile = reg(
    new THREE.MeshStandardMaterial({
      map: tex.roofTileMap,
      normalMap: tex.roofTileNormal,
      roughness: 0.72,
      metalness: 0.05,
    }),
  );

  const iron = reg(
    new THREE.MeshStandardMaterial({
      color: 0x323638,
      roughness: 0.42,
      metalness: 0.88,
    }),
  );

  const copper = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xc97b46,
      roughness: 0.24,
      metalness: 0.94,
      clearcoat: 0.25,
    }),
  );

  const goldMetal = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4c542,
      roughness: 0.2,
      metalness: 0.92,
      emissive: 0x5c3c00,
      emissiveIntensity: 0.28,
      clearcoat: 0.55,
      clearcoatRoughness: 0.12,
    }),
  );

  const galvanized = reg(
    new THREE.MeshStandardMaterial({
      color: 0xb7bec2,
      roughness: 0.34,
      metalness: 0.86,
    }),
  );

  const glass = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xdff1f5,
      roughness: 0.08,
      metalness: 0.05,
      transmission: isSoftwareGl ? 0 : 0.75,
      transparent: true,
      opacity: isSoftwareGl ? 0.42 : 0.9,
      ior: 1.5,
      thickness: 0.2,
      clearcoat: 1.0,
    }),
  );

  const creamTrim = reg(
    new THREE.MeshStandardMaterial({
      color: 0xebe3d0,
      roughness: 0.78,
      metalness: 0.0,
    }),
  );

  const windowGlow = reg(
    new THREE.MeshStandardMaterial({
      color: 0x4b5c66,
      roughness: 0.18,
      metalness: 0.12,
      emissive: 0xffb354,
      emissiveIntensity: 0.05,
    }),
  );

  const soilMound = reg(
    new THREE.MeshStandardMaterial({
      color: 0x422b1a,
      roughness: 0.96,
      metalness: 0.0,
    }),
  );

  const stemGreen = reg(
    new THREE.MeshStandardMaterial({
      color: 0x466d2e,
      roughness: 0.78,
      metalness: 0.0,
    }),
  );

  const leafDark = reg(
    new THREE.MeshStandardMaterial({
      color: 0x315c2d,
      roughness: 0.7,
      metalness: 0.0,
    }),
  );

  const leafMid = reg(
    new THREE.MeshStandardMaterial({
      color: 0x4c7d36,
      roughness: 0.68,
      metalness: 0.0,
    }),
  );

  const leafLight = reg(
    new THREE.MeshStandardMaterial({
      color: 0x6c9942,
      roughness: 0.66,
      metalness: 0.0,
    }),
  );

  const straw = reg(
    new THREE.MeshStandardMaterial({
      color: 0xd9b355,
      roughness: 0.92,
      metalness: 0.0,
    }),
  );

  return {
    wood,
    woodDark,
    barnRed,
    stone,
    roofTile,
    iron,
    copper,
    goldMetal,
    galvanized,
    glass,
    creamTrim,
    windowGlow,
    soilMound,
    stemGreen,
    leafDark,
    leafMid,
    leafLight,
    straw,
    dispose: () => {
      mats.forEach((m) => m.dispose());
    },
  };
}

/**
 * Shared Geometry & Material Cache for Crops (ensures high performance across 64 plots)
 */
export class AssetFactory {
  private readonly sharedGeos = new Map<string, THREE.BufferGeometry>();
  private readonly sharedMats = new Map<string, THREE.Material>();

  constructor(
    public readonly mats: MaterialPalette,
    public readonly tex: TextureBundle,
  ) {}

  private geo(key: string, builder: () => THREE.BufferGeometry): THREE.BufferGeometry {
    let g = this.sharedGeos.get(key);
    if (!g) {
      g = builder();
      this.sharedGeos.set(key, g);
    }
    return g;
  }

  private mat(key: string, builder: () => THREE.Material): THREE.Material {
    let m = this.sharedMats.get(key);
    if (!m) {
      m = builder();
      this.sharedMats.set(key, m);
    }
    return m;
  }

  private cropFruitMat(cropId: CropId, isGolden: boolean): THREE.Material {
    if (isGolden) return this.mats.goldMetal;
    return this.mat(`fruit:${cropId}`, () => {
      const p = CROPS[cropId].palette;
      return new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(p.primary),
        roughness: cropId === 'tomato' || cropId === 'strawberry' ? 0.28 : 0.62,
        metalness: 0.02,
        clearcoat: cropId === 'tomato' ? 0.65 : cropId === 'strawberry' ? 0.35 : 0.08,
        clearcoatRoughness: 0.25,
      });
    });
  }

  private enableShadow(obj: THREE.Object3D, cast = true, receive = true): void {
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = cast;
        child.receiveShadow = receive;
      }
    });
  }

  /**
   * Generates a distinct procedural 3D crop model for a given crop, growth stage, and golden variant.
   * Each of the 4 visual forms ('sprout', 'mature', 'fruiting', 'golden') uses distinct geometry.
   */
  public createCropMesh(cropId: CropId, form: VisualGrowthStage): THREE.Group {
    const group = new THREE.Group();
    const isGolden = form === 'golden';
    const isFruiting = form === 'fruiting' || isGolden;
    const isMature = form === 'mature' || isFruiting;

    const moundGeo = this.geo('soilMound', () => new THREE.SphereGeometry(0.24, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5));
    const leafBladeGeo = this.geo('leafBlade', () => {
      const s = new THREE.Shape();
      s.moveTo(0, 0);
      s.quadraticCurveTo(0.08, 0.14, 0, 0.32);
      s.quadraticCurveTo(-0.08, 0.14, 0, 0);
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false });
      g.rotateX(-Math.PI * 0.22);
      return g;
    });
    const cotyledonGeo = this.geo('cotyledon', () => new THREE.SphereGeometry(0.075, 8, 6));
    const stemGeo = this.geo('stemThin', () => new THREE.CylinderGeometry(0.018, 0.025, 0.18, 6));

    // Tiny soil mounds anchored to cell bottom
    const positions =
      cropId === 'pumpkin' || cropId === 'melon'
        ? [[0, 0]]
        : cropId === 'wheat'
          ? [
              [-0.4, -0.35],
              [0.35, -0.38],
              [0, 0],
              [-0.36, 0.38],
              [0.38, 0.34],
            ]
          : [
              [-0.36, -0.32],
              [0.36, -0.3],
              [-0.34, 0.34],
              [0.35, 0.34],
            ];

    // 1. SPROUT FORM (distinct small cotyledon seedlings)
    if (!isMature) {
      for (const [ox, oz] of positions) {
        const tuft = new THREE.Group();
        tuft.position.set(ox, 0, oz);
        const mound = new THREE.Mesh(moundGeo, this.mats.soilMound);
        mound.scale.set(0.75, 0.32, 0.75);
        tuft.add(mound);

        const stem = new THREE.Mesh(stemGeo, this.mats.leafLight);
        stem.position.y = 0.09;
        tuft.add(stem);

        const l1 = new THREE.Mesh(cotyledonGeo, this.mats.leafLight);
        l1.scale.set(1.25, 0.3, 0.7);
        l1.position.set(0.06, 0.19, 0);
        l1.rotation.z = -0.35;
        tuft.add(l1);

        const l2 = new THREE.Mesh(cotyledonGeo, this.mats.leafLight);
        l2.scale.set(1.25, 0.3, 0.7);
        l2.position.set(-0.06, 0.19, 0);
        l2.rotation.z = 0.35;
        tuft.add(l2);

        tuft.rotation.y = (ox * 7 + oz * 13) % Math.PI;
        group.add(tuft);
      }
      this.enableShadow(group, false, true);
      return group;
    }

    // 2. MATURE / FRUITING / GOLDEN FORMS — bespoke geometry per crop type
    const foliageMat = isGolden
      ? this.mat('foliage:golden', () =>
          new THREE.MeshStandardMaterial({
            color: 0x9eb83a,
            roughness: 0.45,
            metalness: 0.25,
            emissive: 0x473800,
            emissiveIntensity: 0.15,
          }),
        )
      : this.mat(`foliage:${cropId}`, () =>
          new THREE.MeshStandardMaterial({
            color: new THREE.Color(CROPS[cropId].palette.foliage),
            roughness: 0.72,
            metalness: 0.0,
          }),
        );
    const fruitMat = this.cropFruitMat(cropId, isGolden);

    switch (cropId) {
      case 'wheat': {
        const stalkGeo = this.geo('wheatStalk', () => new THREE.CylinderGeometry(0.012, 0.018, 0.85, 5));
        const headGeo = this.geo('wheatHead', () => {
          const g = new THREE.CapsuleGeometry(0.038, 0.22, 4, 7);
          return g;
        });
        const wheatMat = isGolden
          ? this.mats.goldMetal
          : isFruiting
            ? this.mats.straw
            : foliageMat;

        const stalksPerClump = isGolden ? 7 : 5;
        for (let ci = 0; ci < positions.length; ci++) {
          const [ox, oz] = positions[ci];
          for (let s = 0; s < stalksPerClump; s++) {
            const ang = (s / stalksPerClump) * Math.PI * 2 + ci * 0.7;
            const r = 0.08 + (s % 2) * 0.09;
            const sg = new THREE.Group();
            sg.position.set(ox + Math.cos(ang) * r, 0, oz + Math.sin(ang) * r);
            const tilt = 0.08 + (s % 3) * 0.05 + (isFruiting ? 0.12 : 0);
            sg.rotation.set(Math.sin(ang) * tilt, ang, -Math.cos(ang) * tilt);

            const stalkH = isGolden ? 1.15 : isFruiting ? 0.98 : 0.72;
            const stalk = new THREE.Mesh(stalkGeo, isFruiting ? wheatMat : foliageMat);
            stalk.scale.y = stalkH / 0.85;
            stalk.position.y = stalkH * 0.5;
            sg.add(stalk);

            if (isFruiting) {
              const head = new THREE.Mesh(headGeo, wheatMat);
              head.position.set(0.04, stalkH + 0.04, 0);
              head.rotation.z = -0.35; // drooping ripe grain head
              sg.add(head);
            } else {
              const leaf = new THREE.Mesh(leafBladeGeo, foliageMat);
              leaf.position.set(0, stalkH * 0.65, 0);
              leaf.scale.set(0.7, 0.8, 1);
              sg.add(leaf);
            }
            group.add(sg);
          }
        }
        break;
      }

      case 'tomato': {
        const stakeGeo = this.geo('tomatoStake', () => new THREE.CylinderGeometry(0.025, 0.032, 1.28, 6));
        const crossGeo = this.geo('tomatoCross', () => new THREE.CylinderGeometry(0.015, 0.015, 0.95, 5));
        const bushGeo = this.geo('tomatoBush', () => new THREE.DodecahedronGeometry(0.24, 1));
        const fruitGeo = this.geo('tomatoFruit', () => new THREE.SphereGeometry(0.088, 10, 8));
        const calyxGeo = this.geo('tomatoCalyx', () => new THREE.ConeGeometry(0.045, 0.028, 5));

        // Wooden trellis crossbars for fruiting plants
        const crossbar = new THREE.Mesh(crossGeo, this.mats.woodDark);
        crossbar.position.set(0, 0.82, -0.31);
        crossbar.rotation.z = Math.PI * 0.5;
        group.add(crossbar);
        const crossbar2 = crossbar.clone();
        crossbar2.position.z = 0.34;
        group.add(crossbar2);

        for (let i = 0; i < positions.length; i++) {
          const [ox, oz] = positions[i];
          const plant = new THREE.Group();
          plant.position.set(ox, 0, oz);

          const mound = new THREE.Mesh(moundGeo, this.mats.soilMound);
          mound.scale.set(1, 0.45, 1);
          plant.add(mound);

          // Wooden bamboo/oak stake
          const stake = new THREE.Mesh(stakeGeo, this.mats.woodDark);
          stake.position.set(0.04, 0.62, -0.02);
          plant.add(stake);

          // Layered asymmetric foliage puffs
          const bushCount = isGolden ? 5 : isFruiting ? 4 : 3;
          for (let b = 0; b < bushCount; b++) {
            const puff = new THREE.Mesh(bushGeo, b % 2 === 0 ? foliageMat : this.mats.leafDark);
            const h = 0.3 + b * 0.22;
            puff.position.set(Math.cos(b * 2.1) * 0.08, h, Math.sin(b * 2.1) * 0.08);
            const sc = (isGolden ? 1.05 : 0.9) - b * 0.12;
            puff.scale.set(sc * 1.1, sc * 0.82, sc);
            puff.rotation.set(b * 0.4, b * 1.1, 0);
            plant.add(puff);
          }

          if (isFruiting) {
            const tomatoes = isGolden ? 6 : 4;
            for (let t = 0; t < tomatoes; t++) {
              const ang = (t / tomatoes) * Math.PI * 2 + i * 0.9;
              const y = 0.28 + (t % 3) * 0.24;
              const r = 0.19;
              const tom = new THREE.Mesh(fruitGeo, fruitMat);
              tom.scale.set(1.08, 0.88, 1.08); // slightly flattened heirloom silhouette
              tom.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
              plant.add(tom);

              const cap = new THREE.Mesh(calyxGeo, this.mats.leafDark);
              cap.position.set(tom.position.x, y + 0.075, tom.position.z);
              plant.add(cap);
            }
          }
          group.add(plant);
        }
        break;
      }

      case 'carrot': {
        const rootTopGeo = this.geo('carrotTop', () => new THREE.CylinderGeometry(0.095, 0.06, 0.16, 10));
        const frondGeo = this.geo('carrotFrond', () => new THREE.ConeGeometry(0.055, 0.38, 5));

        for (let i = 0; i < positions.length; i++) {
          const [ox, oz] = positions[i];
          const plant = new THREE.Group();
          plant.position.set(ox, 0, oz);

          const mound = new THREE.Mesh(moundGeo, this.mats.soilMound);
          mound.scale.set(1.1, 0.52, 1.1);
          plant.add(mound);

          // Feathery green fern crown
          const fronds = isGolden ? 8 : isFruiting ? 6 : 4;
          for (let f = 0; f < fronds; f++) {
            const ang = (f / fronds) * Math.PI * 2 + i * 0.5;
            const fr = new THREE.Mesh(frondGeo, foliageMat);
            fr.position.set(Math.cos(ang) * 0.06, isFruiting ? 0.28 : 0.2, Math.sin(ang) * 0.06);
            fr.rotation.set(Math.sin(ang) * 0.52, ang, -Math.cos(ang) * 0.52);
            fr.scale.set(1, isFruiting ? 1.18 : 0.85, 0.55);
            plant.add(fr);
          }

          if (isFruiting) {
            // Visible plump orange carrot shoulders poking through soil!
            const crownCount = isGolden ? 3 : 2;
            for (let c = 0; c < crownCount; c++) {
              const ca = (c / crownCount) * Math.PI * 2;
              const root = new THREE.Mesh(rootTopGeo, fruitMat);
              root.position.set(Math.cos(ca) * 0.065, 0.09, Math.sin(ca) * 0.065);
              root.rotation.z = (c - 0.5) * 0.14;
              plant.add(root);
            }
          }
          group.add(plant);
        }
        break;
      }

      case 'corn': {
        const stalkGeo = this.geo('cornStalk', () => new THREE.CylinderGeometry(0.032, 0.048, 1.65, 7));
        const cobGeo = this.geo('cornCob', () => new THREE.CapsuleGeometry(0.055, 0.22, 5, 8));
        const tasselGeo = this.geo('cornTassel', () => new THREE.ConeGeometry(0.08, 0.24, 6));
        const longLeafGeo = this.geo('cornLeaf', () => {
          const s = new THREE.Shape();
          s.moveTo(0, 0);
          s.quadraticCurveTo(0.06, 0.25, 0, 0.58);
          s.quadraticCurveTo(-0.06, 0.25, 0, 0);
          const g = new THREE.ExtrudeGeometry(s, { depth: 0.01, bevelEnabled: false });
          g.rotateX(Math.PI * 0.36);
          return g;
        });

        for (let i = 0; i < positions.length; i++) {
          const [ox, oz] = positions[i];
          const plant = new THREE.Group();
          plant.position.set(ox, 0, oz);

          const hScale = isGolden ? 1.18 : isFruiting ? 1.0 : 0.68;
          const stalk = new THREE.Mesh(stalkGeo, foliageMat);
          stalk.scale.y = hScale;
          stalk.position.y = (1.65 * hScale) * 0.5;
          plant.add(stalk);

          // Cascading broad leaves
          const leaves = isFruiting ? 5 : 4;
          for (let l = 0; l < leaves; l++) {
            const lf = new THREE.Mesh(longLeafGeo, l % 2 === 0 ? foliageMat : this.mats.leafLight);
            lf.position.y = 0.28 + l * 0.24 * hScale;
            lf.rotation.y = l * 1.45 + i;
            plant.add(lf);
          }

          if (isFruiting) {
            const tassel = new THREE.Mesh(tasselGeo, isGolden ? this.mats.goldMetal : this.mats.straw);
            tassel.position.y = 1.65 * hScale + 0.1;
            plant.add(tassel);

            const cobs = isGolden ? 3 : 2;
            for (let c = 0; c < cobs; c++) {
              const cob = new THREE.Mesh(cobGeo, fruitMat);
              const ang = c * 2.1 + i * 0.7;
              cob.position.set(Math.cos(ang) * 0.095, 0.68 + c * 0.22, Math.sin(ang) * 0.095);
              cob.rotation.set(Math.sin(ang) * 0.45, ang, -Math.cos(ang) * 0.45);
              plant.add(cob);
            }
          }
          group.add(plant);
        }
        break;
      }

      case 'strawberry': {
        const moundBushGeo = this.geo('berryBush', () => new THREE.IcosahedronGeometry(0.22, 1));
        const berryGeo = this.geo('berryFruit', () => {
          const pts = [
            new THREE.Vector2(0, 0),
            new THREE.Vector2(0.045, 0.05),
            new THREE.Vector2(0.072, 0.11),
            new THREE.Vector2(0.055, 0.16),
            new THREE.Vector2(0, 0.175),
          ];
          return new THREE.LatheGeometry(pts, 8);
        });
        const blossomGeo = this.geo('berryBlossom', () => new THREE.CylinderGeometry(0.04, 0.04, 0.015, 6));
        const blossomMat = this.mat('blossomWhite', () =>
          new THREE.MeshStandardMaterial({ color: 0xf9f5eb, roughness: 0.65 }),
        );

        for (let i = 0; i < positions.length; i++) {
          const [ox, oz] = positions[i];
          const plant = new THREE.Group();
          plant.position.set(ox, 0, oz);

          const bush = new THREE.Mesh(moundBushGeo, foliageMat);
          bush.position.y = 0.16;
          bush.scale.set(1.25, isFruiting ? 0.78 : 0.62, 1.25);
          plant.add(bush);

          const topBush = new THREE.Mesh(moundBushGeo, this.mats.leafLight);
          topBush.position.set(0.04, 0.25, -0.02);
          topBush.scale.set(0.85, 0.58, 0.85);
          plant.add(topBush);

          if (!isFruiting) {
            // White strawberry blossoms in mature stage
            for (let b = 0; b < 3; b++) {
              const ba = b * 2.1 + i;
              const fl = new THREE.Mesh(blossomGeo, blossomMat);
              fl.position.set(Math.cos(ba) * 0.2, 0.24, Math.sin(ba) * 0.2);
              fl.rotation.z = 0.4;
              plant.add(fl);
            }
          } else {
            const berries = isGolden ? 5 : 4;
            for (let b = 0; b < berries; b++) {
              const ba = (b / berries) * Math.PI * 2 + i * 0.8;
              const br = new THREE.Mesh(berryGeo, fruitMat);
              br.position.set(Math.cos(ba) * 0.22, 0.06, Math.sin(ba) * 0.22);
              br.rotation.set(Math.sin(ba) * 0.3, ba, -Math.cos(ba) * 0.3);
              plant.add(br);
            }
          }
          group.add(plant);
        }
        break;
      }

      case 'pumpkin': {
        const vineGeo = this.geo('pumpkinVine', () => {
          const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.62, 0.04, -0.35),
            new THREE.Vector3(-0.18, 0.07, 0.15),
            new THREE.Vector3(0.28, 0.06, -0.18),
            new THREE.Vector3(0.62, 0.05, 0.38),
          ]);
          return new THREE.TubeGeometry(curve, 14, 0.028, 5, false);
        });
        const gourdLeafGeo = this.geo('gourdLeaf', () => new THREE.CylinderGeometry(0.19, 0.15, 0.025, 7));
        const ribGeo = this.geo('pumpkinRib', () => new THREE.SphereGeometry(0.28, 10, 8));
        const stemCurvedGeo = this.geo('pumpkinStem', () => new THREE.CylinderGeometry(0.032, 0.05, 0.2, 6));

        const vine = new THREE.Mesh(vineGeo, this.mats.stemGreen);
        group.add(vine);

        const leafPts = [
          [-0.45, -0.25],
          [-0.12, 0.42],
          [0.42, -0.32],
          [0.48, 0.24],
          [-0.42, 0.28],
        ];
        for (const [lx, lz] of leafPts) {
          const lf = new THREE.Mesh(gourdLeafGeo, foliageMat);
          lf.position.set(lx, 0.13, lz);
          lf.rotation.set(0.18 * (lz > 0 ? 1 : -1), lx * 2, 0.12);
          group.add(lf);
        }

        if (isFruiting) {
          const buildGourd = (x: number, z: number, scale: number) => {
            const p = new THREE.Group();
            p.position.set(x, 0.2 * scale, z);
            // 5 overlapping lobes create true ribbed pumpkin silhouette!
            for (let l = 0; l < 5; l++) {
              const a = (l / 5) * Math.PI * 2;
              const lobe = new THREE.Mesh(ribGeo, fruitMat);
              lobe.position.set(Math.cos(a) * 0.1 * scale, 0, Math.sin(a) * 0.1 * scale);
              lobe.scale.set(0.85 * scale, 0.72 * scale, 0.85 * scale);
              p.add(lobe);
            }
            const stem = new THREE.Mesh(stemCurvedGeo, this.mats.woodDark);
            stem.position.set(0.02 * scale, 0.22 * scale, 0);
            stem.rotation.z = -0.25;
            stem.scale.setScalar(scale);
            p.add(stem);
            return p;
          };

          group.add(buildGourd(0, 0.04, isGolden ? 1.25 : 1.08));
          if (isGolden) {
            group.add(buildGourd(-0.42, -0.18, 0.56));
          }
        }
        break;
      }

      case 'melon': {
        const vineGeo = this.geo('melonVine', () => {
          const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.6, 0.05, 0.35),
            new THREE.Vector3(-0.1, 0.08, -0.12),
            new THREE.Vector3(0.45, 0.05, 0.22),
          ]);
          return new THREE.TubeGeometry(curve, 12, 0.025, 5, false);
        });
        const melonBodyGeo = this.geo('melonBody', () => new THREE.SphereGeometry(0.32, 14, 12));
        const stripeGeo = this.geo('melonStripe', () => new THREE.TorusGeometry(0.315, 0.015, 6, 18));
        const leafGeo = this.geo('melonLeaf', () => new THREE.CylinderGeometry(0.18, 0.14, 0.022, 6));

        group.add(new THREE.Mesh(vineGeo, this.mats.stemGreen));
        for (const [lx, lz] of [
          [-0.42, -0.3],
          [0.42, -0.26],
          [-0.36, 0.36],
          [0.36, 0.36],
        ]) {
          const lf = new THREE.Mesh(leafGeo, foliageMat);
          lf.position.set(lx, 0.12, lz);
          lf.rotation.x = 0.15;
          group.add(lf);
        }

        if (isFruiting) {
          const melon = new THREE.Mesh(melonBodyGeo, fruitMat);
          const sc = isGolden ? 1.22 : 1.02;
          melon.scale.set(sc * 1.12, sc * 0.96, sc);
          melon.position.set(0, 0.3 * sc, 0);
          group.add(melon);

          // Decorative netted meridian bands
          const bandMat = isGolden ? this.mats.creamTrim : this.mat('melonNet', () =>
            new THREE.MeshStandardMaterial({ color: 0xe6d294, roughness: 0.8 }),
          );
          for (let b = 0; b < 3; b++) {
            const band = new THREE.Mesh(stripeGeo, bandMat);
            band.position.copy(melon.position);
            band.rotation.y = (b * Math.PI) / 3;
            band.scale.set(sc * 1.12, sc * 0.96, sc);
            group.add(band);
          }

          const stem = new THREE.Mesh(
            this.geo('melonStem', () => new THREE.CylinderGeometry(0.025, 0.036, 0.18, 6)),
            this.mats.woodDark,
          );
          stem.position.set(0, 0.61 * sc, 0);
          stem.rotation.z = 0.25;
          group.add(stem);
        }
        break;
      }

      case 'mint': {
        const sprigGeo = this.geo('mintSprig', () => new THREE.CylinderGeometry(0.015, 0.02, 0.42, 5));
        const mintLeafGeo = this.geo('mintLeaf', () => new THREE.SphereGeometry(0.09, 7, 5));
        for (let i = 0; i < positions.length; i++) {
          const [ox, oz] = positions[i];
          const plant = new THREE.Group();
          plant.position.set(ox, 0, oz);
          const stems = isGolden ? 6 : isFruiting ? 5 : 3;
          for (let s = 0; s < stems; s++) {
            const a = (s / stems) * Math.PI * 2 + i * 0.6;
            const sg = new THREE.Group();
            sg.position.set(Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12);
            sg.rotation.set(Math.sin(a) * 0.22, a, -Math.cos(a) * 0.22);
            const st = new THREE.Mesh(sprigGeo, this.mats.stemGreen);
            const h = isFruiting ? 0.56 : 0.36;
            st.scale.y = h / 0.42;
            st.position.y = h * 0.5;
            sg.add(st);
            const tiers = isFruiting ? 3 : 2;
            for (let t = 0; t < tiers; t++) {
              const lf1 = new THREE.Mesh(mintLeafGeo, isGolden ? this.mats.goldMetal : fruitMat);
              lf1.scale.set(1.2, 0.32, 0.78);
              lf1.position.set(0.06, 0.16 + t * 0.14, 0);
              sg.add(lf1);
              const lf2 = lf1.clone();
              lf2.position.x = -0.06;
              sg.add(lf2);
            }
            plant.add(sg);
          }
          group.add(plant);
        }
        break;
      }

      case 'dates': {
        // Young oasis date palm sapling in field bed with drooping fronds & golden date bunches
        const trunkGeo = this.geo('dateSaplingTrunk', () => new THREE.CylinderGeometry(0.11, 0.16, 1.35, 8));
        const frondGeo = this.geo('dateSaplingFrond', () => new THREE.BoxGeometry(0.14, 0.03, 0.88));
        const dateGeo = this.geo('dateCluster', () => new THREE.SphereGeometry(0.065, 7, 6));
        const trunk = new THREE.Mesh(trunkGeo, this.mats.woodDark);
        const h = isGolden ? 1.55 : isFruiting ? 1.35 : 0.82;
        trunk.scale.y = h / 1.35;
        trunk.position.y = h * 0.5;
        group.add(trunk);

        const fronds = isGolden ? 9 : isFruiting ? 7 : 5;
        for (let f = 0; f < fronds; f++) {
          const a = (f / fronds) * Math.PI * 2;
          const pivot = new THREE.Group();
          pivot.position.y = h;
          pivot.rotation.y = a;
          const fr = new THREE.Mesh(frondGeo, isGolden ? this.mats.leafLight : foliageMat);
          fr.position.z = 0.42;
          fr.rotation.x = 0.35;
          pivot.add(fr);
          group.add(pivot);
        }
        if (isFruiting) {
          const bunches = isGolden ? 4 : 3;
          for (let b = 0; b < bunches; b++) {
            const ba = (b / bunches) * Math.PI * 2 + 0.4;
            for (let k = 0; k < 4; k++) {
              const dt = new THREE.Mesh(dateGeo, fruitMat);
              dt.scale.set(0.85, 1.25, 0.85);
              dt.position.set(
                Math.cos(ba) * 0.24,
                h - 0.16 - k * 0.08,
                Math.sin(ba) * 0.24,
              );
              group.add(dt);
            }
          }
        }
        break;
      }

      case 'olives': {
        // Miniature Mediterranean olive sapling with silvery foliage & olives
        const trunkGeo = this.geo('oliveSaplingTrunk', () => new THREE.CylinderGeometry(0.08, 0.12, 0.9, 7));
        const puffGeo = this.geo('olivePuff', () => new THREE.DodecahedronGeometry(0.28, 1));
        const oliveGeo = this.geo('oliveBerry', () => new THREE.SphereGeometry(0.06, 7, 6));
        const trunk = new THREE.Mesh(trunkGeo, this.mats.woodDark);
        trunk.position.y = 0.45;
        group.add(trunk);

        const puffs = isGolden ? 5 : isFruiting ? 4 : 3;
        for (let p = 0; p < puffs; p++) {
          const a = (p / puffs) * Math.PI * 2;
          const pf = new THREE.Mesh(puffGeo, isGolden ? this.mats.leafLight : foliageMat);
          pf.position.set(
            p === 0 ? 0 : Math.cos(a) * 0.28,
            p === 0 ? 1.08 : 0.92,
            p === 0 ? 0 : Math.sin(a) * 0.28,
          );
          pf.scale.set(1.05, 0.78, 1.0);
          group.add(pf);
        }
        if (isFruiting) {
          const count = isGolden ? 8 : 6;
          for (let o = 0; o < count; o++) {
            const oa = (o / count) * Math.PI * 2;
            const ol = new THREE.Mesh(oliveGeo, fruitMat);
            ol.scale.set(0.85, 1.2, 0.85);
            ol.position.set(Math.cos(oa) * 0.36, 0.86 + (o % 2) * 0.18, Math.sin(oa) * 0.36);
            group.add(ol);
          }
        }
        break;
      }

      case 'clover': {
        // Lush trefoil clover patches with tiny magenta flower heads
        const stemGeo = this.geo('cloverStem', () => new THREE.CylinderGeometry(0.01, 0.013, 0.24, 5));
        const lobeGeo = this.geo('cloverLobe', () => new THREE.SphereGeometry(0.055, 6, 4));
        const bloomGeo = this.geo('cloverBloom', () => new THREE.DodecahedronGeometry(0.048, 0));
        const bloomMat = isGolden
          ? this.mats.goldMetal
          : this.mat('cloverBloomMat', () =>
              new THREE.MeshStandardMaterial({ color: 0xd87fb0, roughness: 0.72 }),
            );
        const tuftOffsets = [
          [-0.44, -0.36],
          [0.0, -0.4],
          [0.44, -0.34],
          [-0.38, 0.02],
          [0.05, 0.04],
          [0.42, 0.06],
          [-0.4, 0.38],
          [0.02, 0.42],
          [0.4, 0.36],
        ];
        for (let i = 0; i < tuftOffsets.length; i++) {
          const [ox, oz] = tuftOffsets[i];
          const tuft = new THREE.Group();
          tuft.position.set(ox, 0, oz);
          const stems = isFruiting ? 4 : 3;
          for (let s = 0; s < stems; s++) {
            const ang = (s / stems) * Math.PI * 2 + i * 0.7;
            const sg = new THREE.Group();
            sg.rotation.y = ang;
            const h = isFruiting ? 0.26 + (s % 2) * 0.07 : 0.17;
            const st = new THREE.Mesh(stemGeo, foliageMat);
            st.scale.y = h / 0.24;
            st.position.set(0.04, h * 0.5, 0);
            st.rotation.z = -0.18;
            sg.add(st);
            // Trefoil 3-lobe leaf cluster
            for (let l = 0; l < 3; l++) {
              const la = (l / 3) * Math.PI * 2;
              const lobe = new THREE.Mesh(lobeGeo, foliageMat);
              lobe.scale.set(1.1, 0.28, 0.85);
              lobe.position.set(0.06 + Math.cos(la) * 0.048, h, Math.sin(la) * 0.048);
              sg.add(lobe);
            }
            tuft.add(sg);
          }
          if (isFruiting && i % 2 === 0) {
            const bl = new THREE.Mesh(bloomGeo, bloomMat);
            bl.position.set(0, 0.34, 0);
            bl.scale.set(1.0, 0.82, 1.0);
            tuft.add(bl);
          }
          group.add(tuft);
        }
        break;
      }

      case 'potato': {
        // Ridged soil mounds with bushy foliage, white blossoms & half-buried golden tubers
        const stalkGeo = this.geo('potatoStalk', () => new THREE.CylinderGeometry(0.016, 0.022, 0.42, 5));
        const leafGeo = this.geo('potatoLeaf', () => new THREE.SphereGeometry(0.11, 7, 5));
        const tuberGeo = this.geo('potatoTuber', () => new THREE.SphereGeometry(0.1, 9, 7));
        const blossomGeo = this.geo('potatoBlossom', () => new THREE.SphereGeometry(0.036, 6, 5));
        const blossomMat = this.mat('potatoBlossomMat', () =>
          new THREE.MeshStandardMaterial({ color: 0xf4f0e4, roughness: 0.65 }),
        );
        for (let i = 0; i < positions.length; i++) {
          const [ox, oz] = positions[i];
          const plant = new THREE.Group();
          plant.position.set(ox, 0, oz);
          const mound = new THREE.Mesh(moundGeo, this.mats.soilMound);
          mound.scale.set(1.35, 0.72, 1.15);
          plant.add(mound);
          const stems = isFruiting ? 4 : 3;
          for (let s = 0; s < stems; s++) {
            const a = (s / stems) * Math.PI * 2 + i * 0.5;
            const st = new THREE.Mesh(stalkGeo, this.mats.stemGreen);
            st.position.set(Math.cos(a) * 0.08, 0.28, Math.sin(a) * 0.08);
            st.rotation.set(Math.sin(a) * 0.28, 0, -Math.cos(a) * 0.28);
            plant.add(st);
            const lf = new THREE.Mesh(leafGeo, foliageMat);
            lf.scale.set(1.15, 0.52, 0.85);
            lf.position.set(Math.cos(a) * 0.17, 0.44, Math.sin(a) * 0.17);
            plant.add(lf);
          }
          if (isFruiting) {
            const bl = new THREE.Mesh(blossomGeo, isGolden ? this.mats.goldMetal : blossomMat);
            bl.position.set(0.06, 0.54, -0.04);
            plant.add(bl);
            for (let t = 0; t < (isGolden ? 3 : 2); t++) {
              const ta = t * 2.1 + i;
              const tb = new THREE.Mesh(tuberGeo, fruitMat);
              tb.scale.set(1.32, 0.76, 0.92);
              tb.position.set(Math.cos(ta) * 0.2, 0.06, Math.sin(ta) * 0.18);
              tb.rotation.y = ta;
              plant.add(tb);
            }
          }
          group.add(plant);
        }
        break;
      }

      case 'onion': {
        // Plump purple-burgundy onion bulbs peeking out with tall hollow tubular green stalks
        const bulbGeo = this.geo('onionBulb', () => new THREE.SphereGeometry(0.145, 11, 8));
        const neckGeo = this.geo('onionNeck', () => new THREE.CylinderGeometry(0.036, 0.062, 0.16, 7));
        const tubeGeo = this.geo('onionTube', () => new THREE.CylinderGeometry(0.011, 0.022, 0.62, 6));
        const bulbMat = isGolden
          ? fruitMat
          : this.mat('onionBulbMat', () =>
              new THREE.MeshStandardMaterial({ color: 0xb24b6b, roughness: 0.44, metalness: 0.04 }),
            );
        for (let i = 0; i < positions.length; i++) {
          const [ox, oz] = positions[i];
          const plant = new THREE.Group();
          plant.position.set(ox, 0, oz);
          const mound = new THREE.Mesh(moundGeo, this.mats.soilMound);
          mound.scale.set(1.1, 0.46, 1.1);
          plant.add(mound);
          const bulb = new THREE.Mesh(bulbGeo, isFruiting ? bulbMat : this.mats.leafLight);
          const bsc = isFruiting ? (isGolden ? 1.18 : 1.0) : 0.45;
          bulb.scale.set(bsc * 1.12, bsc * 0.88, bsc * 1.12);
          bulb.position.y = 0.09 * bsc;
          plant.add(bulb);
          const neck = new THREE.Mesh(neckGeo, isFruiting ? bulbMat : foliageMat);
          neck.position.y = 0.2 * bsc;
          plant.add(neck);
          const blades = isFruiting ? 5 : 3;
          for (let b = 0; b < blades; b++) {
            const ba = (b / blades) * Math.PI * 2 + i * 0.4;
            const stalk = new THREE.Mesh(tubeGeo, foliageMat);
            const h = isFruiting ? 0.56 + (b % 2) * 0.14 : 0.36;
            stalk.scale.y = h / 0.62;
            stalk.position.set(Math.cos(ba) * 0.045, 0.22 + h * 0.46, Math.sin(ba) * 0.045);
            stalk.rotation.set(Math.sin(ba) * 0.26, 0, -Math.cos(ba) * 0.26);
            plant.add(stalk);
          }
          group.add(plant);
        }
        break;
      }

      case 'rice': {
        // Dense graceful arched paddy rice stalks with drooping golden-ivory grain panicles
        const stalkGeo = this.geo('riceStalk', () => {
          const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(0.02, 0.36, 0),
            new THREE.Vector3(0.11, 0.66, 0),
            new THREE.Vector3(0.24, 0.58, 0),
          ]);
          return new THREE.TubeGeometry(curve, 10, 0.011, 5, false);
        });
        const panicleGeo = this.geo('ricePanicle', () => new THREE.CapsuleGeometry(0.028, 0.19, 3, 6));
        const waterGlintGeo = this.geo('ricePaddyRing', () => new THREE.CircleGeometry(0.72, 16));
        const paddyMat = this.mat('ricePaddyWater', () =>
          new THREE.MeshStandardMaterial({
            color: 0x5c8e8a,
            roughness: 0.18,
            metalness: 0.12,
            transparent: true,
            opacity: 0.42,
          }),
        );
        const puddle = new THREE.Mesh(waterGlintGeo, paddyMat);
        puddle.rotation.x = -Math.PI * 0.5;
        puddle.position.y = 0.025;
        group.add(puddle);

        for (let i = 0; i < positions.length; i++) {
          const [ox, oz] = positions[i];
          const clump = new THREE.Group();
          clump.position.set(ox, 0, oz);
          const count = isFruiting ? 7 : 5;
          for (let s = 0; s < count; s++) {
            const ang = (s / count) * Math.PI * 2 + i * 0.5;
            const sg = new THREE.Group();
            sg.rotation.y = ang;
            const st = new THREE.Mesh(stalkGeo, foliageMat);
            const hsc = isFruiting ? 1.0 + (s % 2) * 0.1 : 0.68;
            st.scale.set(0.95, hsc, 0.95);
            sg.add(st);
            if (isFruiting) {
              const pan = new THREE.Mesh(panicleGeo, fruitMat);
              pan.position.set(0.26, 0.52 * hsc, 0);
              pan.rotation.z = -1.18;
              sg.add(pan);
            }
            clump.add(sg);
          }
          group.add(clump);
        }
        break;
      }

      case 'sesame': {
        // Tall upright sesame stalks with opposite green leaves, cream bell flowers & seed pods
        const stemGeo = this.geo('sesameStem', () => new THREE.CylinderGeometry(0.014, 0.022, 0.88, 6));
        const podGeo = this.geo('sesamePod', () => new THREE.CapsuleGeometry(0.026, 0.08, 3, 5));
        const flwGeo = this.geo('sesameFlw', () => new THREE.ConeGeometry(0.036, 0.06, 6));
        const flwMat = this.mat('sesameFlwMat', () =>
          new THREE.MeshStandardMaterial({ color: 0xf7ebd0, roughness: 0.6 }),
        );
        for (let i = 0; i < positions.length; i++) {
          const [ox, oz] = positions[i];
          const plant = new THREE.Group();
          plant.position.set(ox, 0, oz);
          const stems = isFruiting ? 3 : 2;
          for (let s = 0; s < stems; s++) {
            const a = (s / stems) * Math.PI * 2 + i * 0.8;
            const sg = new THREE.Group();
            sg.position.set(Math.cos(a) * 0.09, 0, Math.sin(a) * 0.09);
            sg.rotation.y = a;
            const h = isFruiting ? 0.88 + (s % 2) * 0.14 : 0.52;
            const st = new THREE.Mesh(stemGeo, this.mats.stemGreen);
            st.scale.y = h / 0.88;
            st.position.y = h * 0.5;
            sg.add(st);
            for (let t = 0; t < (isFruiting ? 4 : 2); t++) {
              const py = 0.22 + t * 0.16;
              const lf = new THREE.Mesh(leafBladeGeo, foliageMat);
              lf.scale.set(0.65, 0.65, 0.65);
              lf.position.set(0.02, py, 0);
              lf.rotation.y = t % 2 === 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
              sg.add(lf);
              if (isFruiting) {
                const pod = new THREE.Mesh(podGeo, fruitMat);
                pod.position.set(t % 2 === 0 ? 0.042 : -0.042, py + 0.04, 0.01);
                pod.rotation.z = t % 2 === 0 ? -0.25 : 0.25;
                sg.add(pod);
              }
            }
            if (isFruiting) {
              const topFlw = new THREE.Mesh(flwGeo, isGolden ? this.mats.goldMetal : flwMat);
              topFlw.position.y = h;
              topFlw.rotation.x = Math.PI;
              sg.add(topFlw);
            }
            plant.add(sg);
          }
          group.add(plant);
        }
        break;
      }

      case 'grape': {
        // Heritage wooden vineyard trellis/arbor with twisting vine, broad leaves & glossy grape clusters
        const postGeo = this.geo('grapePost', () => new THREE.CylinderGeometry(0.045, 0.055, 1.15, 7));
        const beamGeo = this.geo('grapeBeam', () => new THREE.BoxGeometry(1.36, 0.055, 0.065));
        const grapeGeo = this.geo('grapeBerry', () => new THREE.SphereGeometry(0.046, 7, 6));
        const vineLeafGeo = this.geo('grapeLeaf', () => new THREE.DodecahedronGeometry(0.16, 0));
        const grapeMat = isGolden
          ? fruitMat
          : this.mat('grapeGlossMat', () =>
              new THREE.MeshStandardMaterial({ color: 0x6f327e, roughness: 0.26, metalness: 0.06 }),
            );
        for (const px of [-0.58, 0.58]) {
          const post = new THREE.Mesh(postGeo, this.mats.woodDark);
          post.position.set(px, 0.57, 0);
          group.add(post);
        }
        const beam = new THREE.Mesh(beamGeo, this.mats.woodDark);
        beam.position.set(0, 1.08, 0);
        group.add(beam);
        // Winding woody vine stem
        const vine = new THREE.Mesh(
          this.geo('grapeVineStem', () => {
            const c = new THREE.CatmullRomCurve3([
              new THREE.Vector3(-0.56, 0.02, 0.04),
              new THREE.Vector3(-0.46, 0.45, -0.04),
              new THREE.Vector3(-0.52, 0.92, 0.05),
              new THREE.Vector3(0.0, 1.12, 0.0),
              new THREE.Vector3(0.52, 1.1, -0.04),
            ]);
            return new THREE.TubeGeometry(c, 14, 0.032, 6, false);
          }),
          this.mats.woodDark,
        );
        group.add(vine);
        // Leaf canopy along top beam
        const leafCount = isFruiting ? 8 : 5;
        for (let l = 0; l < leafCount; l++) {
          const lx = -0.5 + (l / Math.max(1, leafCount - 1)) * 1.0;
          const lf = new THREE.Mesh(vineLeafGeo, foliageMat);
          lf.scale.set(1.25, 0.5, 1.05);
          lf.position.set(lx, 1.12 + (l % 2) * 0.06, (l % 2 === 0 ? 1 : -1) * 0.14);
          group.add(lf);
        }
        if (isFruiting) {
          const clusterXs = isGolden ? [-0.4, -0.13, 0.15, 0.42] : [-0.34, 0.0, 0.34];
          for (const cx of clusterXs) {
            const cg = new THREE.Group();
            cg.position.set(cx, 0.96, cx % 0.2 === 0 ? 0.1 : -0.08);
            const rows: Array<[number, number, number]> = [
              [-0.045, 0, 0], [0.045, 0, 0], [0, 0, 0.045],
              [-0.035, -0.075, 0.02], [0.035, -0.075, -0.02], [0, -0.075, -0.04],
              [0, -0.145, 0],
            ];
            for (const [bx, by, bz] of rows) {
              const b = new THREE.Mesh(grapeGeo, grapeMat);
              b.position.set(bx, by, bz);
              cg.add(b);
            }
            group.add(cg);
          }
        }
        break;
      }

      case 'fig': {
        // Gnarled heritage fig sapling with wide lobed canopy & teardrop purple figs
        const trunkGeo = this.geo('figTrunk', () => new THREE.CylinderGeometry(0.085, 0.135, 0.78, 8));
        const canopyGeo = this.geo('figCanopy', () => new THREE.DodecahedronGeometry(0.32, 1));
        const figGeo = this.geo('figFruit', () => {
          const pts = [
            new THREE.Vector2(0.001, 0),
            new THREE.Vector2(0.055, 0.025),
            new THREE.Vector2(0.068, 0.07),
            new THREE.Vector2(0.042, 0.115),
            new THREE.Vector2(0.016, 0.145),
            new THREE.Vector2(0.001, 0.155),
          ];
          return new THREE.LatheGeometry(pts, 10);
        });
        const trunk = new THREE.Mesh(trunkGeo, this.mats.woodDark);
        trunk.position.y = 0.39;
        group.add(trunk);
        for (let p = 0; p < (isFruiting ? 5 : 3); p++) {
          const a = (p / 5) * Math.PI * 2;
          const pf = new THREE.Mesh(canopyGeo, foliageMat);
          pf.position.set(
            p === 0 ? 0 : Math.cos(a) * 0.28,
            p === 0 ? 1.02 : 0.88,
            p === 0 ? 0 : Math.sin(a) * 0.28,
          );
          pf.scale.set(1.12, 0.72, 1.08);
          group.add(pf);
        }
        if (isFruiting) {
          const count = isGolden ? 7 : 5;
          for (let f = 0; f < count; f++) {
            const fa = (f / count) * Math.PI * 2 + 0.3;
            const fg = new THREE.Mesh(figGeo, fruitMat);
            fg.position.set(Math.cos(fa) * 0.34, 0.7 + (f % 2) * 0.14, Math.sin(fa) * 0.34);
            group.add(fg);
          }
        }
        break;
      }

      case 'pomegranate': {
        // Branching pomegranate shrub with glossy foliage & ruby fruits crowned with calyxes
        const trunkGeo = this.geo('pomTrunk', () => new THREE.CylinderGeometry(0.07, 0.11, 0.68, 7));
        const bushGeo = this.geo('pomBush', () => new THREE.DodecahedronGeometry(0.28, 1));
        const fruitGeo = this.geo('pomFruit', () => new THREE.SphereGeometry(0.095, 11, 9));
        const crownGeo = this.geo('pomCrown', () => new THREE.ConeGeometry(0.036, 0.055, 5));
        const trunk = new THREE.Mesh(trunkGeo, this.mats.woodDark);
        trunk.position.y = 0.34;
        group.add(trunk);
        for (let b = 0; b < (isFruiting ? 4 : 3); b++) {
          const ba = (b / 4) * Math.PI * 2 + 0.4;
          const bf = new THREE.Mesh(bushGeo, foliageMat);
          bf.position.set(b === 0 ? 0 : Math.cos(ba) * 0.26, b === 0 ? 0.92 : 0.78, b === 0 ? 0 : Math.sin(ba) * 0.26);
          bf.scale.set(1.08, 0.85, 1.08);
          group.add(bf);
        }
        if (isFruiting) {
          const pomMat = isGolden
            ? fruitMat
            : this.mat('pomGlossMat', () =>
                new THREE.MeshStandardMaterial({ color: 0xb5282c, roughness: 0.32, metalness: 0.05 }),
              );
          const count = isGolden ? 7 : 5;
          for (let p = 0; p < count; p++) {
            const pa = (p / count) * Math.PI * 2;
            const pg = new THREE.Group();
            pg.position.set(Math.cos(pa) * 0.34, 0.78 + (p % 2) * 0.16, Math.sin(pa) * 0.34);
            const ball = new THREE.Mesh(fruitGeo, pomMat);
            ball.scale.set(1.05, 0.94, 1.05);
            pg.add(ball);
            const cr = new THREE.Mesh(crownGeo, pomMat);
            cr.position.y = 0.095;
            cr.rotation.x = Math.PI;
            pg.add(cr);
            group.add(pg);
          }
        }
        break;
      }

      case 'saffron': {
        // Rare violet saffron crocus flowers with vivid crimson stigma threads & golden anthers
        const bladeGeo = this.geo('saffronBlade', () => new THREE.CylinderGeometry(0.008, 0.015, 0.42, 4));
        const petalGeo = this.geo('saffronPetal', () => new THREE.SphereGeometry(0.08, 8, 6));
        const threadGeo = this.geo('saffronThread', () => new THREE.CylinderGeometry(0.006, 0.01, 0.14, 4));
        const petalMat = isGolden
          ? this.mats.goldMetal
          : this.mat('saffronPetalMat', () =>
              new THREE.MeshStandardMaterial({ color: 0x9e53b8, roughness: 0.42, metalness: 0.04 }),
            );
        const stigmaMat = this.mat('saffronStigmaMat', () =>
          new THREE.MeshStandardMaterial({ color: 0xc73a1f, roughness: 0.45, emissive: 0x3b0c04, emissiveIntensity: 0.2 }),
        );
        const spots = [
          [-0.38, -0.32],
          [0.36, -0.34],
          [0, 0],
          [-0.34, 0.34],
          [0.38, 0.32],
        ];
        for (let i = 0; i < spots.length; i++) {
          const [ox, oz] = spots[i];
          const tuft = new THREE.Group();
          tuft.position.set(ox, 0, oz);
          // Thin arching grass blades
          for (let g = 0; g < 6; g++) {
            const ga = (g / 6) * Math.PI * 2 + i;
            const bl = new THREE.Mesh(bladeGeo, foliageMat);
            bl.position.set(Math.cos(ga) * 0.05, 0.18, Math.sin(ga) * 0.05);
            bl.rotation.set(Math.sin(ga) * 0.42, 0, -Math.cos(ga) * 0.42);
            tuft.add(bl);
          }
          if (isFruiting) {
            const cup = new THREE.Group();
            cup.position.y = 0.36;
            for (let p = 0; p < 6; p++) {
              const pa = (p / 6) * Math.PI * 2;
              const pet = new THREE.Mesh(petalGeo, petalMat);
              pet.scale.set(0.62, 1.38, 0.28);
              pet.position.set(Math.cos(pa) * 0.075, 0.03, Math.sin(pa) * 0.075);
              pet.rotation.set(Math.sin(pa) * 0.48, -pa, -Math.cos(pa) * 0.48);
              cup.add(pet);
            }
            // Iconic 3 vivid red saffron threads draping outward
            for (let s = 0; s < 3; s++) {
              const sa = (s / 3) * Math.PI * 2 + 0.3;
              const th = new THREE.Mesh(threadGeo, stigmaMat);
              th.position.set(Math.cos(sa) * 0.055, 0.09, Math.sin(sa) * 0.055);
              th.rotation.set(Math.sin(sa) * 0.72, 0, -Math.cos(sa) * 0.72);
              cup.add(th);
            }
            tuft.add(cup);
          }
          group.add(tuft);
        }
        break;
      }
    }

    // Subtle golden sparkle halo ring at base of Golden Variant crops
    if (isGolden) {
      const ring = new THREE.Mesh(
        this.geo('goldenRing', () => new THREE.RingGeometry(0.56, 0.65, 24)),
        this.mat('goldenRingMat', () =>
          new THREE.MeshBasicMaterial({
            color: 0xffd666,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.65,
            depthWrite: false,
          }),
        ),
      );
      ring.rotation.x = -Math.PI * 0.5;
      ring.position.y = 0.04;
      group.add(ring);
    }

    this.enableShadow(group, true, true);
    return group;
  }

  /**
   * Artisan Workshop Building (12+ part composite with chimney, awning, spinning gear,
   * copper cauldron, glass jars, glowing windows, hanging lantern).
   */
  public createWorkshopBuilding(): {
    group: THREE.Group;
    gearMesh: THREE.Object3D;
    chimneyTop: THREE.Vector3;
    lanternLight: THREE.PointLight;
  } {
    const g = new THREE.Group();

    // Stone foundation plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.55, 5.2), this.mats.stone);
    plinth.position.y = 0.275;
    g.add(plinth);

    // Main timber workshop hall
    const body = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.1, 4.6), this.mats.wood);
    body.position.y = 0.55 + 1.55;
    g.add(body);

    // Cream corner timber framing posts
    const postGeo = new THREE.BoxGeometry(0.24, 3.2, 0.24);
    for (const sx of [-2.8, 2.8]) {
      for (const sz of [-2.3, 2.3]) {
        const post = new THREE.Mesh(postGeo, this.mats.woodDark);
        post.position.set(sx, 2.15, sz);
        g.add(post);
      }
    }

    // Gable pitched roof (two angled slabs + ridge cap)
    const roofSlabGeo = new THREE.BoxGeometry(6.6, 0.22, 3.1);
    const roofLeft = new THREE.Mesh(roofSlabGeo, this.mats.roofTile);
    roofLeft.position.set(0, 4.42, -1.25);
    roofLeft.rotation.x = 0.56;
    g.add(roofLeft);

    const roofRight = new THREE.Mesh(roofSlabGeo, this.mats.roofTile);
    roofRight.position.set(0, 4.42, 1.25);
    roofRight.rotation.x = -0.56;
    g.add(roofRight);

    const ridge = new THREE.Mesh(new THREE.BoxGeometry(6.75, 0.26, 0.34), this.mats.iron);
    ridge.position.set(0, 5.25, 0);
    g.add(ridge);

    // Gable triangle fillers
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-2.3, 0);
    gableShape.lineTo(2.3, 0);
    gableShape.lineTo(0, 1.58);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 5.56, bevelEnabled: false });
    gableGeo.rotateY(Math.PI * 0.5);
    const gable = new THREE.Mesh(gableGeo, this.mats.wood);
    gable.position.set(-2.78, 3.65, 0);
    g.add(gable);

    // Stone Chimney
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.2, 0.95), this.mats.stone);
    chimney.position.set(-2.1, 4.45, -1.35);
    g.add(chimney);
    const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.18, 1.18), this.mats.iron);
    chimneyCap.position.set(-2.1, 6.1, -1.35);
    g.add(chimneyCap);

    // Open side crafting awning facing the farm plots
    const awning = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.14, 2.2), this.mats.roofTile);
    awning.position.set(0, 2.85, 3.25);
    awning.rotation.x = 0.28;
    g.add(awning);
    for (const px of [-2.25, 2.25]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.6, 8), this.mats.woodDark);
      col.position.set(px, 1.3, 4.1);
      g.add(col);
    }

    // Workbench under the awning
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.16, 1.05), this.mats.wood);
    bench.position.set(0, 0.95, 3.2);
    g.add(bench);
    for (const lx of [-1.5, 1.5]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.9, 0.85), this.mats.woodDark);
      leg.position.set(lx, 0.45, 3.2);
      g.add(leg);
    }

    // Copper cauldron on workbench
    const cauldron = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), this.mats.copper);
    cauldron.scale.set(1, 0.82, 1);
    cauldron.position.set(-0.85, 1.24, 3.2);
    g.add(cauldron);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.04, 8, 16), this.mats.iron);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.set(-0.85, 1.46, 3.2);
    g.add(rim);

    // Artisan sauce jars on bench
    const jarColors = [0xb52b20, 0xa62040, 0xe6b13c];
    jarColors.forEach((col, i) => {
      const jar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.28, 10),
        new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.2, clearcoat: 0.9 }),
      );
      jar.position.set(0.35 + i * 0.34, 1.18, 3.2);
      g.add(jar);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 10), this.mats.copper);
      lid.position.set(0.35 + i * 0.34, 1.34, 3.2);
      g.add(lid);
    });

    // Double arched workshop door
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.05, 0.12), this.mats.woodDark);
    door.position.set(-1.3, 1.55, 2.34);
    g.add(door);
    const doorHandle = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), this.mats.copper);
    doorHandle.position.set(-0.82, 1.48, 2.43);
    g.add(doorHandle);

    // Glowing paned window
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.15, 0.14), this.mats.creamTrim);
    winFrame.position.set(1.25, 2.15, 2.33);
    g.add(winFrame);
    const winGlass = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.92, 0.18), this.mats.windowGlow);
    winGlass.position.set(1.25, 2.15, 2.33);
    g.add(winGlass);

    // Spinning side mill wheel / gear mechanism
    const gearGroup = new THREE.Group();
    gearGroup.position.set(2.96, 2.1, 0);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.3, 12), this.mats.iron);
    hub.rotation.z = Math.PI * 0.5;
    gearGroup.add(hub);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.09, 8, 20), this.mats.woodDark);
    ring.rotation.y = Math.PI * 0.5;
    gearGroup.add(ring);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.3, 0.16), this.mats.wood);
      spoke.rotation.x = a;
      gearGroup.add(spoke);
    }
    g.add(gearGroup);

    // Hanging warm brass lantern
    const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 6), this.mats.iron);
    lanternCap.position.set(0, 2.55, 4.18);
    g.add(lanternCap);
    const lanternBulb = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.1, 0.24, 8),
      this.mats.windowGlow,
    );
    lanternBulb.position.set(0, 2.38, 4.18);
    g.add(lanternBulb);

    const lanternLight = new THREE.PointLight(0xffb661, 1.2, 16, 1.6);
    lanternLight.position.set(0, 2.3, 4.35);
    g.add(lanternLight);

    // Soft contact shadow decal under footprint
    const cShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(8.5, 8.2),
      new THREE.MeshBasicMaterial({
        map: this.tex.contactShadow,
        transparent: true,
        depthWrite: false,
        opacity: 0.45,
      }),
    );
    cShadow.rotation.x = -Math.PI * 0.5;
    cShadow.position.set(0, 0.02, 0.6);
    g.add(cShadow);

    this.enableShadow(g, true, true);
    return {
      group: g,
      gearMesh: gearGroup,
      chimneyTop: new THREE.Vector3(-2.1, 6.25, -1.35),
      lanternLight,
    };
  }

  /**
   * Classic Timber Barn & Galvanized Grain Silo
   */
  public createBarnAndSilo(): { group: THREE.Group; lanternLight: THREE.PointLight } {
    const g = new THREE.Group();

    const foundation = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.5, 6.2), this.mats.stone);
    foundation.position.y = 0.25;
    g.add(foundation);

    const barnBody = new THREE.Mesh(new THREE.BoxGeometry(8.2, 4.2, 5.6), this.mats.barnRed);
    barnBody.position.y = 0.5 + 2.1;
    g.add(barnBody);

    // Cream corner trims
    for (const sx of [-4.12, 4.12]) {
      for (const sz of [-2.82, 2.82]) {
        const trim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.3, 0.24), this.mats.creamTrim);
        trim.position.set(sx, 2.6, sz);
        g.add(trim);
      }
    }

    // Gambrel roof using ExtrudeGeometry
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-3.2, 0);
    roofShape.lineTo(-2.45, 1.85);
    roofShape.lineTo(0, 2.95);
    roofShape.lineTo(2.45, 1.85);
    roofShape.lineTo(3.2, 0);
    roofShape.lineTo(2.9, -0.1);
    roofShape.lineTo(0, 2.6);
    roofShape.lineTo(-2.9, -0.1);
    roofShape.closePath();

    const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 8.85, bevelEnabled: false });
    roofGeo.rotateY(Math.PI * 0.5);
    const roof = new THREE.Mesh(roofGeo, this.mats.roofTile);
    roof.position.set(-4.425, 4.68, 0);
    g.add(roof);

    // Inner gable fill
    const gableFillShape = new THREE.Shape();
    gableFillShape.moveTo(-2.8, 0);
    gableFillShape.lineTo(-2.35, 1.75);
    gableFillShape.lineTo(0, 2.7);
    gableFillShape.lineTo(2.35, 1.75);
    gableFillShape.lineTo(2.8, 0);
    gableFillShape.closePath();
    const gableFillGeo = new THREE.ExtrudeGeometry(gableFillShape, { depth: 8.15, bevelEnabled: false });
    gableFillGeo.rotateY(Math.PI * 0.5);
    const gableFill = new THREE.Mesh(gableFillGeo, this.mats.barnRed);
    gableFill.position.set(-4.075, 4.68, 0);
    g.add(gableFill);

    // Cupola on ridge
    const cupola = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.9, 1.35), this.mats.creamTrim);
    cupola.position.y = 7.8;
    g.add(cupola);
    const cupolaRoof = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.72, 4), this.mats.iron);
    cupolaRoof.position.y = 8.6;
    cupolaRoof.rotation.y = Math.PI * 0.25;
    g.add(cupolaRoof);

    // Sliding double barn doors with X cross-bracing
    const door = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.9, 0.14), this.mats.barnRed);
    door.position.set(0, 1.95, 2.86);
    g.add(door);
    const dFrame = new THREE.Mesh(new THREE.BoxGeometry(3.05, 3.05, 0.1), this.mats.creamTrim);
    dFrame.position.set(0, 1.98, 2.82);
    g.add(dFrame);
    for (const rot of [0.76, -0.76]) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.65, 0.18), this.mats.creamTrim);
      brace.position.set(0, 1.95, 2.9);
      brace.rotation.z = rot;
      g.add(brace);
    }

    // Hayloft window glowing gently
    const loftWin = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 0.16), this.mats.windowGlow);
    loftWin.position.set(0, 5.5, 2.84);
    g.add(loftWin);

    // Galvanized Grain Silo beside barn
    const siloBase = new THREE.Mesh(new THREE.CylinderGeometry(1.82, 1.88, 0.6, 18), this.mats.stone);
    siloBase.position.set(6.0, 0.3, -0.6);
    g.add(siloBase);
    const siloBody = new THREE.Mesh(new THREE.CylinderGeometry(1.72, 1.72, 7.6, 20), this.mats.galvanized);
    siloBody.position.set(6.0, 4.4, -0.6);
    g.add(siloBody);
    for (let i = 0; i < 4; i++) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.055, 6, 24), this.mats.iron);
      band.rotation.x = Math.PI * 0.5;
      band.position.set(6.0, 1.9 + i * 1.8, -0.6);
      g.add(band);
    }
    const siloDome = new THREE.Mesh(
      new THREE.SphereGeometry(1.74, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      this.mats.galvanized,
    );
    siloDome.position.set(6.0, 8.2, -0.6);
    g.add(siloDome);

    const lanternLight = new THREE.PointLight(0xffb45c, 0.9, 14, 1.6);
    lanternLight.position.set(0, 3.8, 3.6);
    g.add(lanternLight);

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 10),
      new THREE.MeshBasicMaterial({
        map: this.tex.contactShadow,
        transparent: true,
        depthWrite: false,
        opacity: 0.48,
      }),
    );
    shadow.rotation.x = -Math.PI * 0.5;
    shadow.position.set(1.2, 0.02, 0);
    g.add(shadow);

    this.enableShadow(g, true, true);
    return { group: g, lanternLight };
  }

  /**
   * Classic Rural Windmill with animated 4-sail rotor
   */
  public createWindmill(): { group: THREE.Group; rotor: THREE.Group } {
    const g = new THREE.Group();

    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 2.05, 2.0, 8), this.mats.stone);
    base.position.y = 1.0;
    g.add(base);

    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.62, 6.2, 8), this.mats.creamTrim);
    tower.position.y = 5.1;
    g.add(tower);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.28, 1.75, 8), this.mats.roofTile);
    cap.position.y = 9.05;
    g.add(cap);

    const rotor = new THREE.Group();
    rotor.position.set(0, 7.6, 1.3);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.65, 10), this.mats.iron);
    hub.rotation.x = Math.PI * 0.5;
    rotor.add(hub);

    const sailMat = new THREE.MeshStandardMaterial({
      color: 0xebe1c8,
      roughness: 0.88,
      side: THREE.DoubleSide,
    });
    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Group();
      blade.rotation.z = (i * Math.PI) / 2;

      const spar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 4.3, 0.1), this.mats.woodDark);
      spar.position.y = 2.15;
      blade.add(spar);

      const sail = new THREE.Mesh(new THREE.BoxGeometry(0.78, 3.25, 0.03), sailMat);
      sail.position.set(0.38, 2.45, 0.04);
      sail.rotation.y = 0.22; // wind pitch angle
      blade.add(sail);

      rotor.add(blade);
    }
    g.add(rotor);

    this.enableShadow(g, true, true);
    return { group: g, rotor };
  }

  /**
   * Chicken Coop with animated pecking hens and visible 3D eggs in the nesting tray
   */
  public createChickenCoop(): {
    group: THREE.Group;
    chickens: THREE.Group[];
    eggMeshes: THREE.Mesh[];
  } {
    const g = new THREE.Group();

    // Raised wooden house
    for (const lx of [-1.2, 1.2]) {
      for (const lz of [-0.9, 0.9]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.14), this.mats.woodDark);
        leg.position.set(lx, 0.36, lz);
        g.add(leg);
      }
    }
    const house = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.6, 2.0), this.mats.wood);
    house.position.y = 0.72 + 0.8;
    g.add(house);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 2.55), this.mats.roofTile);
    roof.position.y = 2.4;
    roof.rotation.x = 0.22;
    g.add(roof);

    // Side nesting tray with 4 egg slots
    const tray = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.48, 1.45), this.mats.woodDark);
    tray.position.set(1.62, 1.0, 0);
    g.add(tray);
    const hay = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 1.28), this.mats.straw);
    hay.position.set(1.62, 1.24, 0);
    g.add(hay);

    const eggMat = new THREE.MeshPhysicalMaterial({
      color: 0xf4ebd6,
      roughness: 0.36,
      clearcoat: 0.25,
    });
    const eggMeshes: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const egg = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), eggMat);
      egg.scale.set(0.85, 1.18, 0.85);
      egg.position.set(1.62 + (i % 2 === 0 ? -0.14 : 0.14), 1.38, -0.34 + Math.floor(i / 2) * 0.46);
      egg.visible = false;
      g.add(egg);
      eggMeshes.push(egg);
    }

    // Chicken ramp
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 1.35), this.mats.woodDark);
    ramp.position.set(0, 0.4, 1.55);
    ramp.rotation.x = 0.56;
    g.add(ramp);

    // Scratch yard enclosure
    const postGeo = new THREE.CylinderGeometry(0.06, 0.07, 0.9, 6);
    const yardPosts = [
      [-1.8, 1.1],
      [1.8, 1.1],
      [-1.8, 3.6],
      [1.8, 3.6],
      [0, 3.6],
    ];
    for (const [px, pz] of yardPosts) {
      const post = new THREE.Mesh(postGeo, this.mats.woodDark);
      post.position.set(px, 0.45, pz);
      g.add(post);
    }
    const railGeo = new THREE.BoxGeometry(3.6, 0.08, 0.08);
    const frontRail = new THREE.Mesh(railGeo, this.mats.wood);
    frontRail.position.set(0, 0.72, 3.6);
    g.add(frontRail);
    const sideRailGeo = new THREE.BoxGeometry(0.08, 0.08, 2.55);
    for (const sx of [-1.8, 1.8]) {
      const sr = new THREE.Mesh(sideRailGeo, this.mats.wood);
      sr.position.set(sx, 0.72, 2.35);
      g.add(sr);
    }

    // 3 Procedural Hens
    const chickenColors = [0xf2ead6, 0xb8683a, 0xd8a86a];
    const chickens: THREE.Group[] = [];
    chickenColors.forEach((col, idx) => {
      const hen = new THREE.Group();
      const featherMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 });
      const combMat = new THREE.MeshStandardMaterial({ color: 0xc42f26, roughness: 0.5 });
      const beakMat = new THREE.MeshStandardMaterial({ color: 0xe6a128, roughness: 0.45 });

      const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), featherMat);
      body.scale.set(0.88, 0.82, 1.15);
      body.position.y = 0.28;
      hen.add(body);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), featherMat);
      head.position.set(0, 0.48, 0.2);
      hen.add(head);

      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.1, 5), beakMat);
      beak.rotation.x = Math.PI * 0.5;
      beak.position.set(0, 0.47, 0.34);
      hen.add(beak);

      const comb = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 0.12), combMat);
      comb.position.set(0, 0.6, 0.19);
      hen.add(comb);

      hen.position.set(-0.9 + idx * 0.9, 0, 2.45 + (idx % 2) * 0.4);
      hen.rotation.y = idx * 2.1;
      g.add(hen);
      chickens.push(hen);
    });

    this.enableShadow(g, true, true);
    return { group: g, chickens, eggMeshes };
  }

  /**
   * Rustic Stone Wishing Well
   */
  public createWell(): THREE.Group {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.85, 12), this.mats.stone);
    ring.position.y = 0.425;
    g.add(ring);

    const water = new THREE.Mesh(
      new THREE.CircleGeometry(0.75, 12),
      new THREE.MeshPhysicalMaterial({ color: 0x2d6875, roughness: 0.08, clearcoat: 1.0 }),
    );
    water.rotation.x = -Math.PI * 0.5;
    water.position.y = 0.82;
    g.add(water);

    for (const sx of [-0.82, 0.82]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.7, 0.14), this.mats.woodDark);
      post.position.set(sx, 1.55, 0);
      g.add(post);
    }
    const roof1 = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 1.1), this.mats.roofTile);
    roof1.position.set(0, 2.55, -0.34);
    roof1.rotation.x = 0.55;
    g.add(roof1);
    const roof2 = roof1.clone();
    roof2.position.z = 0.34;
    roof2.rotation.x = -0.55;
    g.add(roof2);

    this.enableShadow(g, true, true);
    return g;
  }

  /**
   * Farmyard Wooden Fence Segment
   */
  public createFenceSegment(length = 3.2): THREE.Group {
    const g = new THREE.Group();
    const postGeo = new THREE.BoxGeometry(0.15, 1.08, 0.15);
    const p1 = new THREE.Mesh(postGeo, this.mats.woodDark);
    p1.position.set(-length * 0.5, 0.54, 0);
    g.add(p1);
    const p2 = new THREE.Mesh(postGeo, this.mats.woodDark);
    p2.position.set(length * 0.5, 0.54, 0);
    g.add(p2);
    for (const y of [0.38, 0.78]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(length, 0.1, 0.08), this.mats.wood);
      rail.position.set(0, y, 0);
      g.add(rail);
    }
    this.enableShadow(g, true, true);
    return g;
  }

  /**
   * Lantern Post that casts warm amber pool at twilight/night
   */
  public createLanternPost(): { group: THREE.Group; light: THREE.PointLight } {
    const g = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 2.75, 8), this.mats.woodDark);
    post.position.y = 1.375;
    g.add(post);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.1, 0.1), this.mats.iron);
    arm.position.set(0.32, 2.65, 0);
    g.add(arm);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 6), this.mats.iron);
    cap.position.set(0.62, 2.48, 0);
    g.add(cap);
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.22, 8), this.mats.windowGlow);
    bulb.position.set(0.62, 2.31, 0);
    g.add(bulb);

    const light = new THREE.PointLight(0xffb55a, 0.8, 12, 1.8);
    light.position.set(0.62, 2.25, 0);
    g.add(light);

    this.enableShadow(g, true, false);
    return { group: g, light };
  }

  /**
   * Wooden Wheelbarrow prop
   */
  public createWheelbarrow(): THREE.Group {
    const g = new THREE.Group();
    const bin = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.42, 1.05), this.mats.wood);
    bin.position.set(0, 0.52, 0);
    g.add(bin);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 16), this.mats.iron);
    wheel.rotation.y = Math.PI * 0.5;
    wheel.position.set(0, 0.28, 0.65);
    g.add(wheel);
    for (const sx of [-0.32, 0.32]) {
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.55, 6), this.mats.woodDark);
      h.rotation.x = Math.PI * 0.5;
      h.position.set(sx, 0.45, -0.2);
      g.add(h);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.06), this.mats.woodDark);
      leg.position.set(sx, 0.17, -0.35);
      g.add(leg);
    }
    this.enableShadow(g, true, true);
    return g;
  }

  /**
   * Stacked Wooden Harvest Crates & Barrel
   */
  public createSupplyCluster(): THREE.Group {
    const g = new THREE.Group();
    const crate1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.65, 0.72), this.mats.wood);
    crate1.position.set(0, 0.325, 0);
    g.add(crate1);

    const crate2 = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.55, 0.62), this.mats.woodDark);
    crate2.position.set(0.08, 0.92, -0.04);
    crate2.rotation.y = 0.24;
    g.add(crate2);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.34, 0.92, 12), this.mats.wood);
    barrel.position.set(1.0, 0.46, 0.18);
    g.add(barrel);
    for (const y of [0.22, 0.7]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.375, 0.025, 6, 16), this.mats.iron);
      hoop.rotation.x = Math.PI * 0.5;
      hoop.position.set(1.0, y, 0.18);
      g.add(hoop);
    }
    this.enableShadow(g, true, true);
    return g;
  }

  /**
   * Composite Stylized-Realistic Deciduous Tree (curved trunk + layered organic canopies)
   */
  public createTree(seed: number, isPine = false): THREE.Group {
    const g = new THREE.Group();
    const r = (n: number) => {
      const x = Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453;
      return x - Math.floor(x);
    };

    const trunkH = isPine ? 3.2 : 2.6 + r(1) * 1.1;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.34, trunkH, 7),
      this.mats.woodDark,
    );
    trunk.position.y = trunkH * 0.5;
    trunk.rotation.z = (r(2) - 0.5) * 0.08;
    g.add(trunk);

    if (isPine) {
      const pineMat = this.mat(`pine:${Math.floor(r(3) * 3)}`, () => {
        const shades = [0x29482c, 0x335531, 0x243e29];
        return new THREE.MeshStandardMaterial({
          color: shades[Math.floor(r(3) * 3)],
          roughness: 0.84,
        });
      });
      for (let tier = 0; tier < 4; tier++) {
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(1.95 - tier * 0.36, 2.3 - tier * 0.2, 8),
          pineMat,
        );
        cone.position.y = 2.6 + tier * 1.25;
        cone.rotation.y = tier * 0.6;
        g.add(cone);
      }
    } else {
      const leafPick = Math.floor(r(4) * 3);
      const canopyMat = this.mat(`treeLeaf:${leafPick}`, () => {
        const colors = [0x446d33, 0x567f36, 0x6f8b38];
        return new THREE.MeshStandardMaterial({
          color: colors[leafPick],
          roughness: 0.8,
        });
      });
      const puffs = 5;
      for (let p = 0; p < puffs; p++) {
        const rad = 1.15 + r(10 + p) * 0.65;
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 1), canopyMat);
        const a = (p / puffs) * Math.PI * 2;
        puff.position.set(
          Math.cos(a) * (p === 0 ? 0 : 0.95),
          trunkH + 0.9 + (p === 0 ? 0.65 : r(20 + p) * 0.5),
          Math.sin(a) * (p === 0 ? 0 : 0.95),
        );
        puff.scale.set(1.05, 0.82, 1.0);
        g.add(puff);
      }
    }

    const sc = 0.82 + r(9) * 0.42;
    g.scale.setScalar(sc);
    this.enableShadow(g, true, true);
    return g;
  }

  public dispose(): void {
    this.sharedGeos.forEach((g) => g.dispose());
    this.sharedMats.forEach((m) => m.dispose());
    this.sharedGeos.clear();
    this.sharedMats.clear();
  }
}
