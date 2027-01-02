/**
 * Harvest Realms — Arab & Islamic Heritage 3D Asset & Livestock Factory
 * Creates authentic, articulated procedural 3D habitats & animated creatures:
 *  - Cattle Ranch & Beef Cows / Bulls (أبقار للحوم والحليب)
 *  - Sheep & Goat Pastures (خراف عواسي وماعز جبلي)
 *  - Traditional Mudbrick Pigeon Tower (برج الحمام التقليدي) with circling pigeons
 *  - Stone Oasis Fish Pond (بركة الأسماك) with swimming fish, ducks & geese
 *  - Small Animal Yard (أرانب، سمان، ديوك رومية)
 *  - Sidr Beehives (مناحل السدر)
 *  - Arabian Dromedary Camel Oasis (إبل الواحة)
 *  - Date Palms (نخيل التمر), Olive Trees (أشجار الزيتون), Limestone Arch Gate (بوابة المزرعة)
 */

import * as THREE from 'three';
import { MaterialPalette } from './assetFactory';
import { TextureBundle } from './textures';

export interface AnimatedEntity {
  obj: THREE.Object3D;
  kind:
    | 'cow'
    | 'sheep'
    | 'goat'
    | 'rabbit'
    | 'quail'
    | 'turkey'
    | 'duck'
    | 'goose'
    | 'fish'
    | 'pigeon'
    | 'camel'
    | 'bee'
    | 'buffalo'
    | 'peacock'
    | 'gazelle'
    | 'shrimp'
    | 'ostrich'
    | 'horse';
  phase: number;
  basePos: THREE.Vector3;
  orbitRadius: number;
  orbitSpeed: number;
}

export interface HabitatHandle {
  group: THREE.Group;
  entities: AnimatedEntity[];
  hitMeshes: THREE.Object3D[];
  indicatorMesh: THREE.Mesh; // glows amber when products are ready to collect!
}

export class HeritageAssetFactory {
  private readonly matCache = new Map<string, THREE.Material>();

  constructor(
    private readonly mats: MaterialPalette,
    private readonly tex: TextureBundle,
  ) {}

  private std(key: string, params: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
    const existing = this.matCache.get(key);
    if (existing) return existing as THREE.MeshStandardMaterial;
    const mat = new THREE.MeshStandardMaterial(params);
    this.matCache.set(key, mat);
    return mat;
  }

  public dispose(): void {
    for (const mat of this.matCache.values()) {
      mat.dispose();
    }
    this.matCache.clear();
  }

  private enableShadow(obj: THREE.Object3D, cast = true, receive = true): void {
    obj.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        c.castShadow = cast;
        c.receiveShadow = receive;
      }
    });
  }

  private makeReadyBeacon(x: number, y: number, z: number): THREE.Mesh {
    let mat = this.matCache.get('beacon') as THREE.MeshBasicMaterial | undefined;
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({ color: 0xf4c44e, transparent: true, opacity: 0.92 });
      this.matCache.set('beacon', mat);
    }
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), mat);
    m.position.set(x, y, z);
    m.visible = false;
    return m;
  }

  private makeMudbrickMat(): THREE.MeshStandardMaterial {
    return this.std('mudbrick', {
      color: 0xc49a6c,
      normalMap: this.tex.stoneNormal,
      roughness: 0.92,
      metalness: 0.0,
    });
  }

  private makeTerracottaMat(): THREE.MeshStandardMaterial {
    return this.std('terracotta', {
      color: 0xb6603c,
      roughness: 0.78,
      metalness: 0.02,
    });
  }

  private makeFenceLine(g: THREE.Group, x1: number, z1: number, x2: number, z2: number, height = 1.0): void {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const angle = Math.atan2(x2 - x1, z2 - z1);
    const midX = (x1 + x2) * 0.5;
    const midZ = (z1 + z2) * 0.5;

    const railGeo = new THREE.BoxGeometry(0.08, 0.09, len);
    for (const y of [height * 0.42, height * 0.8]) {
      const rail = new THREE.Mesh(railGeo, this.mats.wood);
      rail.position.set(midX, y, midZ);
      rail.rotation.y = angle;
      g.add(rail);
    }

    const posts = Math.max(2, Math.round(len / 2.2) + 1);
    const postGeo = new THREE.BoxGeometry(0.14, height + 0.14, 0.14);
    for (let i = 0; i < posts; i++) {
      const t = i / (posts - 1);
      const p = new THREE.Mesh(postGeo, this.mats.woodDark);
      p.position.set(THREE.MathUtils.lerp(x1, x2, t), (height + 0.14) * 0.5, THREE.MathUtils.lerp(z1, z2, t));
      g.add(p);
    }
  }

  // --- 1. DATE PALM (نخلة التمر) ---
  public createDatePalm(scale = 1): THREE.Group {
    const g = new THREE.Group();
    const trunkMat = this.std('palm_trunk', { color: 0x7b5a3c, roughness: 0.94 });
    const frondMat = this.std('palm_frond', { color: 0x456e30, roughness: 0.78 });
    const dateMat = this.std('palm_dates', { color: 0xb35d22, roughness: 0.52 });

    // Segmented gently curved palm trunk
    let curY = 0;
    let curX = 0;
    const segs = 10;
    for (let i = 0; i < segs; i++) {
      const t = i / segs;
      const rTop = 0.24 - t * 0.07;
      const rBot = 0.34 - t * 0.1;
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, 0.72, 7), trunkMat);
      seg.position.set(curX, curY + 0.35, 0);
      seg.rotation.z = -0.06 * (1 - t * 0.4);
      g.add(seg);
      curY += 0.65;
      curX += 0.06 * (1 - t * 0.4);
    }

    // Crown with radiating drooping fronds
    const crown = new THREE.Group();
    crown.position.set(curX, curY + 0.1, 0);
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2;
      const pivot = new THREE.Group();
      pivot.rotation.y = a;
      pivot.rotation.x = 0.18 + (i % 3) * 0.18;

      const mid = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 2.2), frondMat);
      mid.position.set(0, 0.12, 1.05);
      pivot.add(mid);

      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.55, 4), frondMat);
      tip.scale.set(0.75, 1, 0.14);
      tip.rotation.x = Math.PI * 0.66;
      tip.position.set(0, -0.25, 2.38);
      pivot.add(tip);

      crown.add(pivot);
    }

    // Hanging golden/brown date clusters
    for (let b = 0; b < 4; b++) {
      const ba = (b / 4) * Math.PI * 2 + 0.3;
      const cluster = new THREE.Mesh(new THREE.SphereGeometry(0.28, 7, 6), dateMat);
      cluster.scale.set(0.7, 1.3, 0.7);
      cluster.position.set(Math.cos(ba) * 0.48, -0.45, Math.sin(ba) * 0.48);
      crown.add(cluster);
    }

    g.add(crown);
    g.scale.setScalar(scale);
    this.enableShadow(g, true, true);
    return g;
  }

  // --- 2. OLIVE TREE (شجرة الزيتون) ---
  public createOliveTree(scale = 1): THREE.Group {
    const g = new THREE.Group();
    const bark = this.std('olive_bark', { color: 0x675b4e, roughness: 0.96 });
    const leaf = this.std('olive_leaf', { color: 0x6c805e, roughness: 0.8 });

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.38, 1.85, 7), bark);
    trunk.position.y = 0.92;
    trunk.rotation.z = 0.14;
    g.add(trunk);

    const branchPositions: Array<[number, number, number, number]> = [
      [0.45, 2.2, 0.2, 1.05],
      [-0.55, 2.05, -0.35, 0.95],
      [0.05, 2.65, -0.1, 1.15],
      [-0.25, 2.1, 0.65, 0.88],
    ];
    for (const [x, y, z, r] of branchPositions) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), leaf);
      puff.scale.set(1.2, 0.68, 1.12);
      puff.position.set(x, y, z);
      g.add(puff);
    }
    g.scale.setScalar(scale);
    this.enableShadow(g, true, true);
    return g;
  }

  // --- 3. LIMESTONE ARCH GATE & AMPHORAE (بوابة المزرعة العربية) ---
  public createArchGate(): { group: THREE.Group; light: THREE.PointLight } {
    const g = new THREE.Group();
    const stone = this.mats.stone;
    const plaster = this.std('gate_plaster', { color: 0xe6d9be, roughness: 0.86 });
    const terra = this.makeTerracottaMat();

    for (const sx of [-2.4, 2.4]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.85, 4.1, 0.85), plaster);
      pillar.position.set(sx, 2.05, 0);
      g.add(pillar);
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.65, 1.05), stone);
      base.position.set(sx, 0.325, 0);
      g.add(base);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.26, 1.08), terra);
      cap.position.set(sx, 4.22, 0);
      g.add(cap);
    }

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.68, 0.92), plaster);
    lintel.position.set(0, 4.15, 0);
    g.add(lintel);

    // Decorative stepped heritage crenellations along top of gate lintel
    const merlonGeo = new THREE.BoxGeometry(0.36, 0.28, 0.42);
    for (let i = -3; i <= 3; i++) {
      const m = new THREE.Mesh(merlonGeo, plaster);
      m.position.set(i * 0.78, 4.62, 0);
      g.add(m);
    }

    const arch = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.28, 8, 22, Math.PI), terra);
    arch.position.set(0, 2.45, 0);
    g.add(arch);

    // Carved keystone crowning center of the arch
    const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.66), this.mats.copper);
    keystone.position.set(0, 4.5, 0);
    g.add(keystone);

    // Hanging copper lantern in center of arch
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 6), this.mats.iron);
    chain.position.set(0, 3.6, 0);
    g.add(chain);
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.28, 6), this.mats.windowGlow);
    bulb.position.set(0, 3.15, 0);
    g.add(bulb);
    const light = new THREE.PointLight(0xffb85f, 1.0, 14, 1.7);
    light.position.set(0, 3.0, 0);
    g.add(light);

    // Flanking terracotta amphora jars with subtle brass rim
    const potGeo = new THREE.LatheGeometry([
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.24, 0.02),
      new THREE.Vector2(0.36, 0.42),
      new THREE.Vector2(0.2, 0.8),
      new THREE.Vector2(0.26, 0.95),
      new THREE.Vector2(0.19, 0.95),
    ], 12);
    const rimGeo = new THREE.TorusGeometry(0.23, 0.032, 6, 12);
    for (const sx of [-3.3, 3.3]) {
      const pot = new THREE.Mesh(potGeo, terra);
      pot.position.set(sx, 0, 0.25);
      g.add(pot);
      const rim = new THREE.Mesh(rimGeo, this.mats.copper);
      rim.rotation.x = Math.PI * 0.5;
      rim.position.set(sx, 0.95, 0.25);
      g.add(rim);
    }

    this.enableShadow(g, true, true);
    return { group: g, light };
  }

  // --- 4. ARABIAN MUDBRICK PIGEON TOWER (برج الحمام التقليدي) ---
  public createPigeonTower(): HabitatHandle {
    const g = new THREE.Group();
    const mud = this.makeMudbrickMat();
    const terra = this.makeTerracottaMat();
    const white = this.std('lime_white', { color: 0xf4f0e7, roughness: 0.75 });
    const entities: AnimatedEntity[] = [];

    // Stone base plinth
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.55, 0.75, 12), this.mats.stone);
    plinth.position.y = 0.375;
    g.add(plinth);

    // Tapered earthen tower body
    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 2.15, 5.2, 12), mud);
    body.position.y = 3.3;
    g.add(body);

    // Terracotta cornice collar band separating mudbrick body from white dome
    const cornice = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.14, 6, 16), terra);
    cornice.rotation.x = Math.PI * 0.5;
    cornice.position.y = 5.82;
    g.add(cornice);

    // White limewashed upper crown + dome
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.44, 1.15, 12), white);
    crown.position.y = 6.35;
    g.add(crown);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1.28, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      white,
    );
    dome.position.y = 6.9;
    g.add(dome);
    const finialOrb = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 6), this.mats.copper);
    finialOrb.position.y = 8.22;
    g.add(finialOrb);
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.55, 6), this.mats.copper);
    finial.position.y = 8.6;
    g.add(finial);

    // Projecting clay nesting pots & wooden perches studded around the tower
    const potGeo = new THREE.CylinderGeometry(0.11, 0.14, 0.28, 7);
    const perchGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.65, 5);
    for (let ring = 0; ring < 3; ring++) {
      const y = 2.6 + ring * 1.18;
      const rad = 1.98 - ring * 0.2;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + ring * 0.35;
        const pot = new THREE.Mesh(potGeo, terra);
        pot.rotation.z = Math.PI * 0.5;
        pot.rotation.y = -a;
        pot.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad);
        g.add(pot);
        if (i % 2 === 0) {
          const perch = new THREE.Mesh(perchGeo, this.mats.woodDark);
          perch.rotation.z = Math.PI * 0.5;
          perch.rotation.y = -a;
          perch.position.set(Math.cos(a) * (rad + 0.32), y - 0.12, Math.sin(a) * (rad + 0.32));
          g.add(perch);
        }
      }
    }

    // Orbiting white pigeons
    for (let p = 0; p < 5; p++) {
      const pigeon = this.buildBird(0xf4f0e8, 0xc9b9a6, 0.72, false);
      const radius = 2.7 + (p % 2) * 1.15;
      const y = 6.8 + (p % 3) * 0.95;
      pigeon.position.set(radius, y, 0);
      g.add(pigeon);
      entities.push({
        obj: pigeon,
        kind: 'pigeon',
        phase: (p / 5) * Math.PI * 2,
        basePos: new THREE.Vector3(0, y, 0),
        orbitRadius: radius,
        orbitSpeed: 0.75 + p * 0.12,
      });
    }

    const indicatorMesh = this.makeReadyBeacon(0, 9.4, 0);
    g.add(indicatorMesh);

    const hitMeshes: THREE.Object3D[] = [];
    g.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.userData.livestockId = 'pigeons';
        hitMeshes.push(o);
      }
    });

    this.enableShadow(g, true, true);
    return { group: g, entities, hitMeshes, indicatorMesh };
  }

  // --- 5. OASIS FISH POND (بركة الأسماك + بط + وز) ---
  public createFishPond(): HabitatHandle & {
    ducksHitMeshes: THREE.Object3D[];
    geeseHitMeshes: THREE.Object3D[];
    waterMesh: THREE.Mesh;
  } {
    const g = new THREE.Group();
    const entities: AnimatedEntity[] = [];

    // Stone border ring
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(4.4, 0.48, 8, 28),
      this.mats.stone,
    );
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 0.24;
    rim.scale.set(1.22, 0.92, 1);
    g.add(rim);

    // Sandy pond bed
    const bed = new THREE.Mesh(
      new THREE.CircleGeometry(4.35, 28),
      new THREE.MeshStandardMaterial({ color: 0x3b4d3f, roughness: 0.98 }),
    );
    bed.rotation.x = -Math.PI * 0.5;
    bed.position.y = 0.04;
    bed.scale.set(1.22, 0.92, 1);
    g.add(bed);

    // Shimmering turquoise water surface
    const waterMesh = new THREE.Mesh(
      new THREE.CircleGeometry(4.3, 28),
      new THREE.MeshPhysicalMaterial({
        color: 0x2c8596,
        roughness: 0.09,
        metalness: 0.06,
        transparent: true,
        opacity: 0.78,
        clearcoat: 1.0,
      }),
    );
    waterMesh.rotation.x = -Math.PI * 0.5;
    waterMesh.position.y = 0.26;
    waterMesh.scale.set(1.22, 0.92, 1);
    g.add(waterMesh);

    // Wooden jetty dock extending onto pond
    const dock = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 1.4), this.mats.wood);
    dock.position.set(-4.35, 0.46, 0);
    g.add(dock);
    for (const dx of [-3.4, -5.2]) {
      for (const dz of [-0.55, 0.55]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.72, 6), this.mats.woodDark);
        post.position.set(dx, 0.28, dz);
        g.add(post);
      }
    }

    // Floating lily pads & cattail reeds
    const padMat = new THREE.MeshStandardMaterial({ color: 0x457d3b, roughness: 0.7 });
    const padCoords = [
      [1.8, 1.4],
      [-1.1, 2.2],
      [2.6, -1.2],
      [-0.8, -2.4],
      [0.4, 2.6],
    ];
    for (const [px, pz] of padCoords) {
      const pad = new THREE.Mesh(new THREE.CircleGeometry(0.42, 10, 0.2, Math.PI * 1.85), padMat);
      pad.rotation.x = -Math.PI * 0.5;
      pad.position.set(px, 0.28, pz);
      g.add(pad);
    }
    const reedMat = new THREE.MeshStandardMaterial({ color: 0x527a34, roughness: 0.85 });
    for (let r = 0; r < 14; r++) {
      const a = 0.4 + r * 0.24;
      const rx = Math.cos(a) * 5.2;
      const rz = Math.sin(a) * 3.85;
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.2 + (r % 3) * 0.25, 5), reedMat);
      stalk.position.set(rx, 0.55, rz);
      g.add(stalk);
    }

    // 5 Animated swimming fish visible through the clear water
    const fishColors = [0xe8903c, 0xd8a846, 0x5cb3c4, 0xe07040, 0xb8cdd4];
    for (let f = 0; f < 5; f++) {
      const fish = new THREE.Group();
      const fMat = new THREE.MeshStandardMaterial({ color: fishColors[f], roughness: 0.35, metalness: 0.2 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), fMat);
      body.scale.set(0.55, 0.52, 1.45);
      fish.add(body);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 4), fMat);
      tail.rotation.x = Math.PI * 0.5;
      tail.position.z = -0.38;
      fish.add(tail);
      fish.position.set(0, 0.17, 0);
      g.add(fish);
      entities.push({
        obj: fish,
        kind: 'fish',
        phase: (f / 5) * Math.PI * 2,
        basePos: new THREE.Vector3(0, 0.18, 0),
        orbitRadius: 1.5 + (f % 3) * 0.85,
        orbitSpeed: 0.55 + (f % 2) * 0.22,
      });
    }

    // 3 Swimming Ducks (بط)
    const ducksHitMeshes: THREE.Object3D[] = [];
    for (let d = 0; d < 3; d++) {
      const duck = this.buildBird(d === 0 ? 0x3b6e4c : 0x7b5c3c, 0xd6962c, 0.92, true);
      duck.position.set(0, 0.3, 0);
      g.add(duck);
      duck.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          o.userData.livestockId = 'ducks';
          ducksHitMeshes.push(o);
        }
      });
      entities.push({
        obj: duck,
        kind: 'duck',
        phase: d * 2.1,
        basePos: new THREE.Vector3(0, 0.3, 0),
        orbitRadius: 2.3 + d * 0.55,
        orbitSpeed: 0.32 + d * 0.08,
      });
    }

    // 2 White Geese (وز) along the sunny south bank
    const geeseHitMeshes: THREE.Object3D[] = [];
    for (let gs = 0; gs < 2; gs++) {
      const goose = this.buildBird(0xf2efe6, 0xe08a2d, 1.38, false);
      goose.position.set(-1.5 + gs * 3.1, 0, 4.45);
      goose.rotation.y = gs === 0 ? 0.5 : -0.6;
      g.add(goose);
      goose.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          o.userData.livestockId = 'geese';
          geeseHitMeshes.push(o);
        }
      });
      entities.push({
        obj: goose,
        kind: 'goose',
        phase: gs * 2.4,
        basePos: goose.position.clone(),
        orbitRadius: 0.65,
        orbitSpeed: 0.3,
      });
    }

    const indicatorMesh = this.makeReadyBeacon(0, 2.3, 0);
    g.add(indicatorMesh);

    const hitMeshes: THREE.Object3D[] = [];
    g.traverse((o) => {
      if ((o as THREE.Mesh).isMesh && !o.userData.livestockId) {
        o.userData.livestockId = 'fish_pond';
        hitMeshes.push(o);
      }
    });

    this.enableShadow(g, true, true);
    return { group: g, entities, hitMeshes, ducksHitMeshes, geeseHitMeshes, indicatorMesh, waterMesh };
  }

  private buildBird(bodyCol: number, beakCol: number, scale: number, isDuck: boolean): THREE.Group {
    const b = new THREE.Group();
    const bMat = new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.82 });
    const bkMat = new THREE.MeshStandardMaterial({ color: beakCol, roughness: 0.45 });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 9, 7), bMat);
    body.scale.set(0.85, 0.72, 1.28);
    body.position.y = isDuck ? 0.08 : 0.28;
    b.add(body);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, isDuck ? 0.2 : 0.34, 6), bMat);
    neck.position.set(0, isDuck ? 0.22 : 0.48, 0.22);
    b.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 7), bMat);
    head.position.set(0, isDuck ? 0.32 : 0.64, 0.25);
    b.add(head);

    const beak = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.14), bkMat);
    beak.position.set(0, isDuck ? 0.31 : 0.63, 0.38);
    b.add(beak);

    b.scale.setScalar(scale);
    return b;
  }

  // --- 6. BEEF CATTLE RANCH (حظيرة الأبقار للحوم والحليب) ---
  public createCattlePaddock(): HabitatHandle {
    const g = new THREE.Group();
    const entities: AnimatedEntity[] = [];

    // Fenced paddock (11m x 8.5m)
    this.makeFenceLine(g, -5.5, -4.2, 5.5, -4.2, 1.18);
    this.makeFenceLine(g, -5.5, 4.2, 5.5, 4.2, 1.18);
    this.makeFenceLine(g, -5.5, -4.2, -5.5, 4.2, 1.18);
    this.makeFenceLine(g, 5.5, -4.2, 5.5, 4.2, 1.18);

    // Timber shade pergola inside paddock
    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.18, 3.6), this.mats.roofTile);
    roof.position.set(-2.3, 3.15, -2.0);
    roof.rotation.x = 0.12;
    g.add(roof);
    for (const px of [-4.8, 0.2]) {
      for (const pz of [-3.5, -0.5]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.1, 7), this.mats.woodDark);
        post.position.set(px, 1.55, pz);
        g.add(post);
      }
    }

    // Hay manger & water trough
    const manger = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.72, 0.95), this.mats.woodDark);
    manger.position.set(2.4, 0.36, -2.8);
    g.add(manger);
    const hay = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.36, 0.8), this.mats.straw);
    hay.position.set(2.4, 0.78, -2.8);
    g.add(hay);

    const trough = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.56, 0.85), this.mats.stone);
    trough.position.set(2.8, 0.28, 2.5);
    g.add(trough);
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 0.62),
      new THREE.MeshPhysicalMaterial({ color: 0x2c788a, roughness: 0.1, clearcoat: 1 }),
    );
    water.rotation.x = -Math.PI * 0.5;
    water.position.set(2.8, 0.57, 2.5);
    g.add(water);

    // 3 Composite Articulated Beef Cattle / Cows (brown, spotted dairy, dark bull)
    const cattleDefs = [
      { x: -2.2, z: 1.2, rot: 0.5, col: 0x6e3f23, spot: false, scale: 1.08 },
      { x: 1.4, z: -0.3, rot: -1.1, col: 0xece6d8, spot: true, scale: 0.98 },
      { x: 3.1, z: 0.8, rot: -2.2, col: 0x452818, spot: false, scale: 1.15 },
    ];
    for (let i = 0; i < cattleDefs.length; i++) {
      const cd = cattleDefs[i];
      const cow = this.buildCow(cd.col, cd.spot);
      cow.position.set(cd.x, 0, cd.z);
      cow.rotation.y = cd.rot;
      cow.scale.setScalar(cd.scale);
      g.add(cow);
      entities.push({
        obj: cow,
        kind: 'cow',
        phase: i * 1.9,
        basePos: cow.position.clone(),
        orbitRadius: 0.4,
        orbitSpeed: 0.25,
      });
    }

    const indicatorMesh = this.makeReadyBeacon(0, 4.3, 0);
    g.add(indicatorMesh);

    const hitMeshes: THREE.Object3D[] = [];
    g.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.userData.livestockId = 'cattle';
        hitMeshes.push(o);
      }
    });

    this.enableShadow(g, true, true);
    return { group: g, entities, hitMeshes, indicatorMesh };
  }

  private buildCow(colorHex: number, spotted: boolean): THREE.Group {
    const c = new THREE.Group();
    const hide = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.86 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x26211e, roughness: 0.88 });
    const snoutMat = new THREE.MeshStandardMaterial({ color: 0xc99c8c, roughness: 0.72 });
    const hornMat = new THREE.MeshStandardMaterial({ color: 0xe6dac2, roughness: 0.45 });

    // Torso
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.88, 1.85), hide);
    body.position.set(0, 1.12, 0);
    c.add(body);

    if (spotted) {
      for (const [sx, sy, sz] of [[0.48, 1.2, 0.3], [-0.48, 1.08, -0.35], [0.1, 1.56, -0.2]]) {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.48), dark);
        sp.position.set(sx, sy, sz);
        c.add(sp);
      }
    }

    // 4 Sturdy Legs
    const legGeo = new THREE.CylinderGeometry(0.11, 0.085, 0.82, 7);
    for (const lx of [-0.34, 0.34]) {
      for (const lz of [-0.66, 0.66]) {
        const leg = new THREE.Mesh(legGeo, hide);
        leg.position.set(lx, 0.41, lz);
        c.add(leg);
      }
    }

    // Head, snout, ears & curved horns
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.64), hide);
    head.position.set(0, 1.48, 1.12);
    c.add(head);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.24), snoutMat);
    snout.position.set(0, 1.36, 1.48);
    c.add(snout);
    for (const ex of [-0.34, 0.34]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.14), hide);
      ear.position.set(ex, 1.62, 1.04);
      c.add(ear);
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.36, 6), hornMat);
      horn.position.set(ex * 0.72, 1.85, 1.1);
      horn.rotation.z = ex < 0 ? 0.55 : -0.55;
      c.add(horn);
    }

    // Tail
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.78, 5), dark);
    tail.position.set(0, 1.08, -0.98);
    tail.rotation.x = 0.22;
    c.add(tail);

    return c;
  }

  // --- 7. SHEEP & GOAT PASTURE (مراعي الخراف والماعز) ---
  public createSheepAndGoatPasture(): {
    group: THREE.Group;
    entities: AnimatedEntity[];
    sheepHitMeshes: THREE.Object3D[];
    goatsHitMeshes: THREE.Object3D[];
    sheepIndicator: THREE.Mesh;
    goatsIndicator: THREE.Mesh;
  } {
    const g = new THREE.Group();
    const entities: AnimatedEntity[] = [];

    this.makeFenceLine(g, -5.2, -3.8, 5.2, -3.8, 0.96);
    this.makeFenceLine(g, -5.2, 3.8, 5.2, 3.8, 0.96);
    this.makeFenceLine(g, -5.2, -3.8, -5.2, 3.8, 0.96);
    this.makeFenceLine(g, 5.2, -3.8, 5.2, 3.8, 0.96);
    // Low interior divider separating sheep (west) & goats (east)
    this.makeFenceLine(g, 0, -3.8, 0, 3.8, 0.85);

    // Hay bale stack
    const bale = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.9, 10), this.mats.straw);
    bale.rotation.z = Math.PI * 0.5;
    bale.position.set(-2.5, 0.55, -2.5);
    g.add(bale);

    // Rock step for goats
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), this.mats.stone);
    rock.scale.set(1.3, 0.65, 1.0);
    rock.position.set(2.8, 0.42, -2.2);
    g.add(rock);

    const sheepHitMeshes: THREE.Object3D[] = [];
    for (let s = 0; s < 3; s++) {
      const sh = this.buildSheep();
      sh.position.set(-3.4 + (s % 2) * 2.1, 0, -0.4 + s * 1.35);
      sh.rotation.y = s * 1.8;
      g.add(sh);
      sh.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          o.userData.livestockId = 'sheep';
          sheepHitMeshes.push(o);
        }
      });
      entities.push({
        obj: sh,
        kind: 'sheep',
        phase: s * 1.5,
        basePos: sh.position.clone(),
        orbitRadius: 0.35,
        orbitSpeed: 0.35,
      });
    }

    const goatsHitMeshes: THREE.Object3D[] = [];
    const goatCols = [0x8e7256, 0x3b3530, 0xded6c8];
    for (let gt = 0; gt < 3; gt++) {
      const goat = this.buildGoat(goatCols[gt]);
      goat.position.set(1.6 + (gt % 2) * 1.8, gt === 2 ? 0.8 : 0, gt === 2 ? -2.1 : 0.6 + gt * 1.25);
      goat.rotation.y = -gt * 1.4;
      g.add(goat);
      goat.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          o.userData.livestockId = 'goats';
          goatsHitMeshes.push(o);
        }
      });
      entities.push({
        obj: goat,
        kind: 'goat',
        phase: gt * 2.2,
        basePos: goat.position.clone(),
        orbitRadius: gt === 2 ? 0.08 : 0.42,
        orbitSpeed: 0.45,
      });
    }

    const sheepIndicator = this.makeReadyBeacon(-2.5, 2.5, 0);
    const goatsIndicator = this.makeReadyBeacon(2.5, 2.5, 0);
    g.add(sheepIndicator, goatsIndicator);

    this.enableShadow(g, true, true);
    return { group: g, entities, sheepHitMeshes, goatsHitMeshes, sheepIndicator, goatsIndicator };
  }

  private buildSheep(): THREE.Group {
    const s = new THREE.Group();
    const wool = new THREE.MeshStandardMaterial({ color: 0xf2ece0, roughness: 0.96 });
    const face = new THREE.MeshStandardMaterial({ color: 0x45352b, roughness: 0.88 });

    const body = new THREE.Mesh(new THREE.DodecahedronGeometry(0.56, 1), wool);
    body.scale.set(0.88, 0.78, 1.28);
    body.position.y = 0.78;
    s.add(body);
    // Authentic fat-tailed Awassi sheep tail!
    const fatTail = new THREE.Mesh(new THREE.SphereGeometry(0.28, 7, 6), wool);
    fatTail.position.set(0, 0.68, -0.72);
    s.add(fatTail);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 7), face);
    head.scale.set(0.85, 0.82, 1.15);
    head.position.set(0, 0.98, 0.72);
    s.add(head);

    for (const lx of [-0.24, 0.24]) {
      for (const lz of [-0.36, 0.36]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.56, 6), face);
        leg.position.set(lx, 0.28, lz);
        s.add(leg);
      }
    }
    return s;
  }

  private buildGoat(col: number): THREE.Group {
    const gt = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.88 });
    const hornMat = new THREE.MeshStandardMaterial({ color: 0x5c5347, roughness: 0.6 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.92), mat);
    body.position.y = 0.72;
    gt.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.38), mat);
    head.position.set(0, 1.05, 0.52);
    gt.add(head);
    for (const hx of [-0.08, 0.08]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.28, 5), hornMat);
      horn.position.set(hx, 1.26, 0.46);
      horn.rotation.x = -0.45;
      gt.add(horn);
    }
    // Goatee beard
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 4), mat);
    beard.rotation.x = Math.PI;
    beard.position.set(0, 0.88, 0.62);
    gt.add(beard);

    for (const lx of [-0.16, 0.16]) {
      for (const lz of [-0.32, 0.32]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.56, 5), mat);
        leg.position.set(lx, 0.28, lz);
        gt.add(leg);
      }
    }
    return gt;
  }

  // --- 8. SMALL ANIMAL YARD (أرانب + سمان + ديوك رومية) ---
  public createSmallAnimalYard(): {
    group: THREE.Group;
    entities: AnimatedEntity[];
    rabbitsHit: THREE.Object3D[];
    quailsHit: THREE.Object3D[];
    turkeysHit: THREE.Object3D[];
    rabbitsIndicator: THREE.Mesh;
    quailsIndicator: THREE.Mesh;
    turkeysIndicator: THREE.Mesh;
  } {
    const g = new THREE.Group();
    const entities: AnimatedEntity[] = [];

    // A) Rabbit Hutch & hopping bunnies
    const hutch = new THREE.Group();
    hutch.position.set(-2.6, 0, 0);
    const hBox = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.15, 1.3), this.mats.wood);
    hBox.position.y = 1.05;
    hutch.add(hBox);
    const hRoof = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.14, 1.65), this.mats.roofTile);
    hRoof.position.y = 1.72;
    hRoof.rotation.x = 0.2;
    hutch.add(hRoof);
    for (const lx of [-0.95, 0.95]) {
      for (const lz of [-0.55, 0.55]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.55, 0.1), this.mats.woodDark);
        leg.position.set(lx, 0.275, lz);
        hutch.add(leg);
      }
    }
    this.makeFenceLine(hutch, -1.6, 0.65, 1.6, 0.65, 0.52);
    this.makeFenceLine(hutch, -1.6, 2.8, 1.6, 2.8, 0.52);
    this.makeFenceLine(hutch, -1.6, 0.65, -1.6, 2.8, 0.52);
    this.makeFenceLine(hutch, 1.6, 0.65, 1.6, 2.8, 0.52);
    g.add(hutch);

    const rabbitsHit: THREE.Object3D[] = [];
    const rCols = [0xf2ece0, 0xb8a18b, 0x827262];
    for (let r = 0; r < 3; r++) {
      const bunny = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({ color: rCols[r], roughness: 0.9 });
      const bBody = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 7), mat);
      bBody.scale.set(0.9, 0.85, 1.25);
      bBody.position.y = 0.18;
      bunny.add(bBody);
      const bHead = new THREE.Mesh(new THREE.SphereGeometry(0.12, 7, 7), mat);
      bHead.position.set(0, 0.28, 0.22);
      bunny.add(bHead);
      for (const ex of [-0.045, 0.045]) {
        const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.22, 5), mat);
        ear.position.set(ex, 0.44, 0.18);
        bunny.add(ear);
      }
      bunny.position.set(-3.2 + r * 0.62, 0, 1.7 + (r % 2) * 0.4);
      g.add(bunny);
      bunny.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          o.userData.livestockId = 'rabbits';
          rabbitsHit.push(o);
        }
      });
      entities.push({
        obj: bunny,
        kind: 'rabbit',
        phase: r * 1.9,
        basePos: bunny.position.clone(),
        orbitRadius: 0.25,
        orbitSpeed: 1.0,
      });
    }
    hutch.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.userData.livestockId = 'rabbits';
        rabbitsHit.push(o);
      }
    });

    // B) Quail Pen (قفص السمان)
    const quailPen = new THREE.Group();
    quailPen.position.set(0.6, 0, 0.2);
    const qBase = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.22, 1.8), this.mats.woodDark);
    qBase.position.y = 0.11;
    quailPen.add(qBase);
    const qShade = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 1.1), this.mats.straw);
    qShade.position.set(0, 1.05, -0.35);
    quailPen.add(qShade);
    for (const px of [-1.05, 1.05]) {
      for (const pz of [-0.85, 0.85]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.0, 0.09), this.mats.wood);
        post.position.set(px, 0.5, pz);
        quailPen.add(post);
      }
    }
    g.add(quailPen);

    const quailsHit: THREE.Object3D[] = [];
    for (let q = 0; q < 4; q++) {
      const quail = this.buildBird(q % 2 === 0 ? 0x8b6c4a : 0x6f573d, 0x3b3026, 0.52, false);
      quail.position.set(0.1 + (q % 2) * 0.9, 0.2, -0.25 + Math.floor(q / 2) * 0.85);
      quail.rotation.y = q * 1.6;
      g.add(quail);
      quail.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          o.userData.livestockId = 'quails';
          quailsHit.push(o);
        }
      });
      entities.push({
        obj: quail,
        kind: 'quail',
        phase: q * 1.3,
        basePos: quail.position.clone(),
        orbitRadius: 0.15,
        orbitSpeed: 1.4,
      });
    }
    qBase.userData.livestockId = 'quails';
    quailsHit.push(qBase);

    // C) Turkey Run with fanned-tail Bronze Turkeys (ديوك رومية)
    const turkeyRun = new THREE.Group();
    turkeyRun.position.set(3.5, 0, 1.2);
    this.makeFenceLine(turkeyRun, -1.8, -1.6, 1.8, -1.6, 0.92);
    this.makeFenceLine(turkeyRun, -1.8, 1.6, 1.8, 1.6, 0.92);
    this.makeFenceLine(turkeyRun, -1.8, -1.6, -1.8, 1.6, 0.92);
    this.makeFenceLine(turkeyRun, 1.8, -1.6, 1.8, 1.6, 0.92);
    g.add(turkeyRun);

    const turkeysHit: THREE.Object3D[] = [];
    for (let t = 0; t < 2; t++) {
      const turkey = this.buildTurkey();
      turkey.position.set(2.85 + t * 1.35, 0, 1.2 + (t === 0 ? -0.4 : 0.45));
      turkey.rotation.y = t === 0 ? 0.6 : -1.2;
      g.add(turkey);
      turkey.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          o.userData.livestockId = 'turkeys';
          turkeysHit.push(o);
        }
      });
      entities.push({
        obj: turkey,
        kind: 'turkey',
        phase: t * 2.5,
        basePos: turkey.position.clone(),
        orbitRadius: 0.28,
        orbitSpeed: 0.4,
      });
    }

    const rabbitsIndicator = this.makeReadyBeacon(-2.6, 2.55, 0.2);
    const quailsIndicator = this.makeReadyBeacon(0.6, 2.0, 0.2);
    const turkeysIndicator = this.makeReadyBeacon(3.5, 2.25, 1.2);
    g.add(rabbitsIndicator, quailsIndicator, turkeysIndicator);

    this.enableShadow(g, true, true);
    return {
      group: g,
      entities,
      rabbitsHit,
      quailsHit,
      turkeysHit,
      rabbitsIndicator,
      quailsIndicator,
      turkeysIndicator,
    };
  }

  private buildTurkey(): THREE.Group {
    const tk = new THREE.Group();
    const dark = new THREE.MeshStandardMaterial({ color: 0x3b2c26, roughness: 0.8 });
    const bronze = new THREE.MeshStandardMaterial({ color: 0x8b4c28, roughness: 0.62 });
    const wattle = new THREE.MeshStandardMaterial({ color: 0xc22c26, roughness: 0.5 });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), dark);
    body.scale.set(0.95, 0.88, 1.18);
    body.position.y = 0.56;
    tk.add(body);

    // Iconic fanned tail feathers!
    const fan = new THREE.Mesh(new THREE.CircleGeometry(0.55, 12, 0, Math.PI), bronze);
    fan.position.set(0, 0.66, -0.45);
    fan.rotation.x = -0.18;
    fan.material.side = THREE.DoubleSide;
    tk.add(fan);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 7), wattle);
    head.position.set(0, 0.96, 0.42);
    tk.add(head);
    const snood = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 5), wattle);
    snood.rotation.x = Math.PI;
    snood.position.set(0, 0.84, 0.52);
    tk.add(snood);

    for (const lx of [-0.14, 0.14]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.4, 5), bronze);
      leg.position.set(lx, 0.2, 0);
      tk.add(leg);
    }
    return tk;
  }

  // --- 9. SIDR BEEHIVES (مناحل السدر) ---
  public createBeehives(): HabitatHandle {
    const g = new THREE.Group();
    const entities: AnimatedEntity[] = [];
    const hiveCols = [0xd6b064, 0xc99648, 0xe0c47a];
    for (let i = 0; i < 3; i++) {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.85, 0.82),
        new THREE.MeshStandardMaterial({ color: hiveCols[i], roughness: 0.82 }),
      );
      box.position.set((i - 1) * 1.35, 0.62, 0);
      g.add(box);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.14, 0.96), this.mats.woodDark);
      cap.position.set((i - 1) * 1.35, 1.1, 0);
      g.add(cap);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.22, 0.66), this.mats.woodDark);
      leg.position.set((i - 1) * 1.35, 0.11, 0);
      g.add(leg);
    }
    const indicatorMesh = this.makeReadyBeacon(0, 2.0, 0);
    g.add(indicatorMesh);

    const hitMeshes: THREE.Object3D[] = [];
    g.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.userData.livestockId = 'bees';
        hitMeshes.push(o);
      }
    });
    this.enableShadow(g, true, true);
    return { group: g, entities, hitMeshes, indicatorMesh };
  }

  // --- 10. ARABIAN CAMEL OASIS (إبل الواحة) ---
  public createCamelOasis(): HabitatHandle {
    const g = new THREE.Group();
    const entities: AnimatedEntity[] = [];
    const tan = new THREE.MeshStandardMaterial({ color: 0xc59a5d, roughness: 0.9 });
    const saddleMat = new THREE.MeshStandardMaterial({ color: 0x9e2f28, roughness: 0.78 });

    // Woven shade canopy + date palm
    g.add(this.createDatePalm(0.95));
    const palm = g.children[g.children.length - 1];
    palm.position.set(-2.2, 0, -1.6);

    const camelDefs = [
      { x: 0.6, z: 0.4, rot: -0.7, scale: 1.05 },
      { x: -0.9, z: 1.9, rot: 0.4, scale: 0.85 },
    ];
    for (let i = 0; i < camelDefs.length; i++) {
      const cd = camelDefs[i];
      const cm = new THREE.Group();
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.82, 1.85), tan);
      torso.position.y = 1.48;
      cm.add(torso);
      // Iconic single hump (دروما داري عربي)
      const hump = new THREE.Mesh(new THREE.SphereGeometry(0.46, 9, 7), tan);
      hump.scale.set(0.85, 1.05, 1.0);
      hump.position.set(0, 2.02, -0.05);
      cm.add(hump);
      if (i === 0) {
        const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.24, 0.86), saddleMat);
        blanket.position.set(0, 1.9, -0.05);
        cm.add(blanket);
      }
      // Curved neck & head
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.25, 7), tan);
      neck.position.set(0, 2.05, 1.08);
      neck.rotation.x = 0.52;
      cm.add(neck);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.62), tan);
      head.position.set(0, 2.52, 1.56);
      cm.add(head);
      // 4 Long slender desert legs
      for (const lx of [-0.32, 0.32]) {
        for (const lz of [-0.66, 0.66]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.068, 1.18, 6), tan);
          leg.position.set(lx, 0.59, lz);
          cm.add(leg);
        }
      }
      cm.position.set(cd.x, 0, cd.z);
      cm.rotation.y = cd.rot;
      cm.scale.setScalar(cd.scale);
      g.add(cm);
      entities.push({
        obj: cm,
        kind: 'camel',
        phase: i * 1.7,
        basePos: cm.position.clone(),
        orbitRadius: 0.2,
        orbitSpeed: 0.2,
      });
    }

    const indicatorMesh = this.makeReadyBeacon(0.4, 3.6, 0.6);
    g.add(indicatorMesh);

    const hitMeshes: THREE.Object3D[] = [];
    g.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.userData.livestockId = 'camels';
        hitMeshes.push(o);
      }
    });
    this.enableShadow(g, true, true);
    return { group: g, entities, hitMeshes, indicatorMesh };
  }

  private finalizeHabitat(g: THREE.Group, id: string, entities: AnimatedEntity[], indicatorMesh: THREE.Mesh): HabitatHandle {
    const hitMeshes: THREE.Object3D[] = [];
    g.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.userData.livestockId = id;
        hitMeshes.push(o);
      }
    });
    this.enableShadow(g, true, true);
    return { group: g, entities, hitMeshes, indicatorMesh };
  }

  // --- 11. WATER BUFFALO PADDOCK (جاموس مائي) ---
  public createBuffaloPaddock(): HabitatHandle {
    const g = new THREE.Group();
    const entities: AnimatedEntity[] = [];
    const hide = this.std('buffaloHide', { color: 0x3f4148, roughness: 0.86, metalness: 0.04 });
    const muzzleMat = this.std('buffaloMuzzle', { color: 0x26272c, roughness: 0.55 });
    const hornMat = this.std('buffaloHorn', { color: 0x2c2926, roughness: 0.42, metalness: 0.08 });
    const hoofMat = this.std('hoofDark', { color: 0x201d1a, roughness: 0.58 });
    const wallowMat = this.std('buffaloWallow', { color: 0x4c686e, roughness: 0.16, metalness: 0.12 });
    const mudMat = this.std('buffaloMud', { color: 0x6b5642, roughness: 0.94 });

    // Ground patch & shallow mud wallow pool
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.3, 0.08, 18), mudMat);
    floor.position.y = 0.04;
    g.add(floor);
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.5, 0.09, 16), wallowMat);
    pool.position.set(1.15, 0.055, 0.65);
    g.add(pool);

    // Timber fence enclosure
    this.makeFenceLine(g, -2.9, -2.6, 2.9, -2.6, 1.0);
    this.makeFenceLine(g, -2.9, -2.6, -2.9, 2.6, 1.0);
    this.makeFenceLine(g, 2.9, -2.6, 2.9, 2.6, 1.0);
    this.makeFenceLine(g, -2.9, 2.6, -0.8, 2.6, 1.0);
    this.makeFenceLine(g, 0.8, 2.6, 2.9, 2.6, 1.0);

    // Shade lean-to shelter at back
    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 1.9), this.mats.woodDark);
    roof.position.set(-1.0, 2.25, -1.65);
    roof.rotation.x = 0.14;
    g.add(roof);
    for (const px of [-2.45, 0.45]) {
      for (const pz of [-2.35, -0.95]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.25, 6), this.mats.woodDark);
        post.position.set(px, 1.12, pz);
        g.add(post);
      }
    }

    // Water trough
    const trough = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.48, 0.62), this.makeMudbrickMat());
    trough.position.set(-1.9, 0.24, 1.25);
    g.add(trough);
    const troughWater = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.44), wallowMat);
    troughWater.position.set(-1.9, 0.47, 1.25);
    g.add(troughWater);

    const defs = [
      { x: -0.9, z: -0.35, rot: 0.55, sc: 1.02 },
      { x: 0.85, z: 0.85, rot: -1.15, sc: 0.9 },
    ];
    for (let i = 0; i < defs.length; i++) {
      const d = defs[i];
      const bf = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.96, 1.95), hide);
      body.position.y = 1.12;
      bf.add(body);
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.56, 10, 8), hide);
      shoulder.scale.set(0.95, 0.92, 1.05);
      shoulder.position.set(0, 1.24, 0.65);
      bf.add(shoulder);
      const rump = new THREE.Mesh(new THREE.SphereGeometry(0.52, 9, 7), hide);
      rump.scale.set(0.95, 0.86, 0.9);
      rump.position.set(0, 1.12, -0.78);
      bf.add(rump);
      // Heavy neck & head
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.62, 8), hide);
      neck.position.set(0, 1.24, 1.12);
      neck.rotation.x = 0.82;
      bf.add(neck);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.64), hide);
      head.position.set(0, 1.26, 1.48);
      bf.add(head);
      const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.22), muzzleMat);
      muzzle.position.set(0, 1.18, 1.84);
      bf.add(muzzle);
      // Sweeping curved crescent water-buffalo horns
      for (const s of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.055, 7, 14, Math.PI * 0.95), hornMat);
        horn.position.set(s * 0.24, 1.46, 1.28);
        horn.rotation.set(1.18, s * 0.42, s * -0.35);
        bf.add(horn);
        const ear = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 0.14), hide);
        ear.position.set(s * 0.31, 1.32, 1.34);
        ear.rotation.z = s * -0.25;
        bf.add(ear);
      }
      // Tail
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.022, 0.72, 5), hide);
      tail.position.set(0, 0.92, -1.04);
      tail.rotation.x = -0.18;
      bf.add(tail);
      // Legs & hooves
      for (const lx of [-0.36, 0.36]) {
        for (const lz of [-0.68, 0.68]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.72, 6), hide);
          leg.position.set(lx, 0.42, lz);
          bf.add(leg);
          const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, 0.1, 6), hoofMat);
          hoof.position.set(lx, 0.05, lz);
          bf.add(hoof);
        }
      }
      bf.position.set(d.x, 0, d.z);
      bf.rotation.y = d.rot;
      bf.scale.setScalar(d.sc);
      g.add(bf);
      entities.push({ obj: bf, kind: 'buffalo', phase: i * 2.2, basePos: bf.position.clone(), orbitRadius: 0.15, orbitSpeed: 0.18 });
    }

    const indicatorMesh = this.makeReadyBeacon(0, 2.9, 0);
    g.add(indicatorMesh);
    return this.finalizeHabitat(g, 'buffalo', entities, indicatorMesh);
  }

  // --- 12. PEACOCK GARDEN (طاووس الزينة) ---
  public createPeacockGarden(): HabitatHandle {
    const g = new THREE.Group();
    const entities: AnimatedEntity[] = [];
    const sapphire = this.std('peacockBlue', { color: 0x165a96, roughness: 0.28, metalness: 0.38 });
    const emerald = this.std('peacockEmerald', { color: 0x1e8b76, roughness: 0.34, metalness: 0.32 });
    const goldEye = this.std('peacockGold', { color: 0xe6b84c, roughness: 0.24, metalness: 0.55 });
    const beakMat = this.std('peacockBeak', { color: 0xd9a74a, roughness: 0.45 });
    const stoneMat = this.makeMudbrickMat();

    // Decorative limestone plinth ring
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.16, 18), stoneMat);
    base.position.y = 0.08;
    g.add(base);
    const lawn = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.18, 18), this.std('peacockGrass', { color: 0x4f8a46, roughness: 0.88 }));
    lawn.position.y = 0.09;
    g.add(lawn);

    // Ornate stone birdbath fountain
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.72, 10), stoneMat);
    ped.position.set(0, 0.44, -0.45);
    g.add(ped);
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.24, 0.22, 12), stoneMat);
    basin.position.set(0, 0.84, -0.45);
    g.add(basin);
    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.56, 0.05, 12),
      this.std('peacockWater', { color: 0x3ea6ba, roughness: 0.1, metalness: 0.18 }),
    );
    water.position.set(0, 0.94, -0.45);
    g.add(water);

    // Decorative arched wooden perch
    const arch = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.075, 7, 18, Math.PI), this.mats.woodDark);
    arch.position.set(0, 0.16, -1.35);
    g.add(arch);

    const spots = [
      { x: -0.78, z: 0.58, rot: 0.35 },
      { x: 0.92, z: 0.42, rot: -0.5 },
    ];
    for (let i = 0; i < spots.length; i++) {
      const sp = spots[i];
      const pk = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), sapphire);
      body.scale.set(0.86, 0.78, 1.38);
      body.position.y = 0.54;
      pk.add(body);
      const wingL = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), emerald);
      wingL.scale.set(0.32, 0.65, 1.15);
      wingL.position.set(0.22, 0.54, -0.02);
      pk.add(wingL);
      const wingR = wingL.clone();
      wingR.position.x = -0.22;
      pk.add(wingR);
      // Graceful neck & crested crown
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.095, 0.62, 7), sapphire);
      neck.position.set(0, 0.88, 0.28);
      neck.rotation.x = 0.18;
      pk.add(neck);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 7), sapphire);
      head.position.set(0, 1.2, 0.36);
      pk.add(head);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.14, 5), beakMat);
      beak.rotation.x = Math.PI * 0.5;
      beak.position.set(0, 1.19, 0.48);
      pk.add(beak);
      for (let c = -1; c <= 1; c++) {
        const plume = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.18, 4), goldEye);
        plume.position.set(c * 0.028, 1.33, 0.33);
        plume.rotation.z = c * -0.22;
        pk.add(plume);
      }
      // Iconic grand fanned tail with golden eye spots!
      const fanGeo = new THREE.CircleGeometry(0.86, 18, 0, Math.PI);
      const fanMat = emerald.clone();
      fanMat.side = THREE.DoubleSide;
      const fan = new THREE.Mesh(fanGeo, fanMat);
      fan.position.set(0, 0.62, -0.34);
      fan.rotation.x = -0.18;
      pk.add(fan);
      for (let e = 0; e < 7; e++) {
        const ea = 0.22 + (e / 6) * (Math.PI - 0.44);
        const eye = new THREE.Mesh(new THREE.CircleGeometry(0.075, 8), goldEye);
        eye.position.set(Math.cos(ea) * 0.68, 0.62 + Math.sin(ea) * 0.68, -0.31);
        eye.rotation.x = -0.18;
        pk.add(eye);
        const center = new THREE.Mesh(new THREE.CircleGeometry(0.036, 7), sapphire);
        center.position.set(Math.cos(ea) * 0.68, 0.62 + Math.sin(ea) * 0.68, -0.3);
        center.rotation.x = -0.18;
        pk.add(center);
      }
      // Legs
      for (const lx of [-0.09, 0.09]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.42, 5), beakMat);
        leg.position.set(lx, 0.21, 0);
        pk.add(leg);
      }
      pk.position.set(sp.x, 0.16, sp.z);
      pk.rotation.y = sp.rot;
      g.add(pk);
      entities.push({ obj: pk, kind: 'peacock', phase: i * 1.9, basePos: pk.position.clone(), orbitRadius: 0.18, orbitSpeed: 0.32 });
    }

    const indicatorMesh = this.makeReadyBeacon(0, 2.5, 0);
    g.add(indicatorMesh);
    return this.finalizeHabitat(g, 'peacock', entities, indicatorMesh);
  }

  // --- 13. ARABIAN GAZELLE RESERVE (محمية الغزال العربي) ---
  public createGazelleReserve(): HabitatHandle {
    const g = new THREE.Group();
    const entities: AnimatedEntity[] = [];
    const coat = this.std('gazelleCoat', { color: 0xc99f6c, roughness: 0.86 });
    const belly = this.std('gazelleBelly', { color: 0xf2e9d8, roughness: 0.9 });
    const stripe = this.std('gazelleDark', { color: 0x3b2c22, roughness: 0.72 });
    const sand = this.std('gazelleSand', { color: 0xd9be8a, roughness: 0.95 });

    const pad = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.35, 0.08, 18), sand);
    pad.position.y = 0.04;
    g.add(pad);
    this.makeFenceLine(g, -2.9, -2.4, 2.9, -2.4, 1.05);
    this.makeFenceLine(g, -2.9, -2.4, -2.9, 2.4, 1.05);
    this.makeFenceLine(g, 2.9, -2.4, 2.9, 2.4, 1.05);
    this.makeFenceLine(g, -2.9, 2.4, -0.75, 2.4, 1.05);
    this.makeFenceLine(g, 0.75, 2.4, 2.9, 2.4, 1.05);

    // Desert boulders & oasis acacia bush
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), this.std('desertRock', { color: 0x9b8365, roughness: 0.94 }));
    rock.scale.set(1.3, 0.75, 0.95);
    rock.position.set(-1.65, 0.32, -1.2);
    g.add(rock);
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 1), this.std('acaciaLeaf', { color: 0x5c7d3c, roughness: 0.84 }));
    bush.scale.set(1.35, 0.65, 1.2);
    bush.position.set(1.55, 0.55, -1.35);
    g.add(bush);
    const bushTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.55, 6), this.mats.woodDark);
    bushTrunk.position.set(1.55, 0.25, -1.35);
    g.add(bushTrunk);

    const defs = [
      { x: -0.65, z: 0.55, rot: 0.7, sc: 1.0 },
      { x: 1.15, z: 0.2, rot: -0.95, sc: 0.84 },
    ];
    for (let i = 0; i < defs.length; i++) {
      const d = defs[i];
      const gz = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.82, 5, 8), coat);
      body.rotation.x = Math.PI * 0.5;
      body.position.y = 0.98;
      gz.add(body);
      const under = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.76), belly);
      under.position.y = 0.8;
      gz.add(under);
      // Signature dark flank stripes
      for (const s of [-1, 1]) {
        const st = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.68), stripe);
        st.position.set(s * 0.23, 0.92, 0);
        gz.add(st);
      }
      // Slender upright neck & alert head
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.13, 0.62, 7), coat);
      neck.position.set(0, 1.32, 0.48);
      neck.rotation.x = 0.22;
      gz.add(neck);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.36), coat);
      head.position.set(0, 1.62, 0.64);
      gz.add(head);
      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.1), stripe);
      nose.position.set(0, 1.58, 0.83);
      gz.add(nose);
      // Lyre-curved ridged black horns + pointed ears
      for (const s of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.028, 0.48, 5), stripe);
        horn.position.set(s * 0.065, 1.88, 0.54);
        horn.rotation.set(-0.42, 0, s * -0.18);
        gz.add(horn);
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.18, 4), coat);
        ear.position.set(s * 0.12, 1.72, 0.52);
        ear.rotation.z = s * -0.55;
        gz.add(ear);
      }
      // Slender agile legs
      for (const lx of [-0.14, 0.14]) {
        for (const lz of [-0.36, 0.36]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.03, 0.86, 6), coat);
          leg.position.set(lx, 0.43, lz);
          gz.add(leg);
        }
      }
      gz.position.set(d.x, 0.08, d.z);
      gz.rotation.y = d.rot;
      gz.scale.setScalar(d.sc);
      g.add(gz);
      entities.push({ obj: gz, kind: 'gazelle', phase: i * 1.5, basePos: gz.position.clone(), orbitRadius: 0.28, orbitSpeed: 0.36 });
    }

    const indicatorMesh = this.makeReadyBeacon(0, 2.7, 0);
    g.add(indicatorMesh);
    return this.finalizeHabitat(g, 'gazelle', entities, indicatorMesh);
  }

  // --- 14. SHRIMP AQUACULTURE BASIN (مزرعة الجمبري) ---
  public createShrimpBasin(): HabitatHandle {
    const g = new THREE.Group();
    const entities: AnimatedEntity[] = [];
    const stone = this.makeMudbrickMat();
    const waterMat = this.std('shrimpWater', { color: 0x2f8da3, roughness: 0.1, metalness: 0.22 });
    const shrimpMat = this.std('shrimpBody', { color: 0xe0704e, roughness: 0.32, metalness: 0.08 });
    const deckMat = this.mats.woodDark;

    // Raised stone rectangular aquaculture tank
    const wall = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.52, 3.6), stone);
    wall.position.y = 0.26;
    g.add(wall);
    const pool = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 3.0), waterMat);
    pool.position.y = 0.5;
    g.add(pool);

    // Timber walkway bridge across the center
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 3.85), deckMat);
    bridge.position.y = 0.62;
    g.add(bridge);
    for (const bx of [-0.42, 0.42]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 3.6), deckMat);
      rail.position.set(bx, 0.85, 0);
      g.add(rail);
    }

    // Small spinning bamboo/brass aerator post
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.15, 6), deckMat);
    post.position.set(-2.05, 0.72, -1.35);
    g.add(post);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.22, 6), this.makeTerracottaMat());
    cap.position.set(-2.05, 1.38, -1.35);
    g.add(cap);

    // 6 coral-orange shrimp gently orbiting inside both basin halves
    for (let i = 0; i < 6; i++) {
      const sh = new THREE.Group();
      const body = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.055, 6, 10, Math.PI * 1.15), shrimpMat);
      body.rotation.x = Math.PI * 0.5;
      sh.add(body);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.14, 4), shrimpMat);
      tail.position.set(-0.15, 0, 0.06);
      tail.rotation.z = 1.2;
      sh.add(tail);
      const side = i < 3 ? -1.32 : 1.32;
      sh.position.set(side, 0.58, ((i % 3) - 1) * 0.65);
      g.add(sh);
      entities.push({
        obj: sh,
        kind: 'shrimp',
        phase: i * 1.1,
        basePos: sh.position.clone(),
        orbitRadius: 0.48,
        orbitSpeed: 0.75 + (i % 2) * 0.2,
      });
    }

    const indicatorMesh = this.makeReadyBeacon(0, 2.1, 0);
    g.add(indicatorMesh);
    return this.finalizeHabitat(g, 'shrimp', entities, indicatorMesh);
  }

  // --- 15. OSTRICH PADDOCK (حظيرة النعام) ---
  public createOstrichPaddock(): HabitatHandle {
    const g = new THREE.Group();
    const entities: AnimatedEntity[] = [];
    const blackPlume = this.std('ostrichBlack', { color: 0x26252b, roughness: 0.88 });
    const whitePlume = this.std('ostrichWhite', { color: 0xf0ebe0, roughness: 0.9 });
    const skin = this.std('ostrichSkin', { color: 0xd9a899, roughness: 0.72 });
    const beakMat = this.std('ostrichBeak', { color: 0xd49c48, roughness: 0.48 });
    const sand = this.std('ostrichSand', { color: 0xd4b67f, roughness: 0.96 });
    const eggMat = this.std('ostrichEggMat', { color: 0xf2ead9, roughness: 0.36 });

    const floor = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.3, 0.08, 18), sand);
    floor.position.y = 0.04;
    g.add(floor);
    this.makeFenceLine(g, -2.9, -2.5, 2.9, -2.5, 1.15);
    this.makeFenceLine(g, -2.9, -2.5, -2.9, 2.5, 1.15);
    this.makeFenceLine(g, 2.9, -2.5, 2.9, 2.5, 1.15);
    this.makeFenceLine(g, -2.9, 2.5, -0.8, 2.5, 1.15);
    this.makeFenceLine(g, 0.8, 2.5, 2.9, 2.5, 1.15);

    // Straw nest with two large ivory ostrich eggs
    const nest = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.14, 7, 14),
      this.std('strawMat', { color: 0xc9a85a, roughness: 0.96 }),
    );
    nest.rotation.x = Math.PI * 0.5;
    nest.position.set(-1.35, 0.14, 1.15);
    g.add(nest);
    for (const [ex, ez] of [[-1.48, 1.12], [-1.2, 1.24]]) {
      const egg = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), eggMat);
      egg.scale.set(0.88, 1.16, 0.88);
      egg.position.set(ex, 0.24, ez);
      g.add(egg);
    }

    const defs = [
      { x: 0.55, z: -0.35, rot: -0.5, sc: 1.04 },
      { x: -0.95, z: -0.65, rot: 0.65, sc: 0.92 },
    ];
    for (let i = 0; i < defs.length; i++) {
      const d = defs[i];
      const os = new THREE.Group();
      // Broad oval body with white wing/tail tufts
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.56, 12, 9), blackPlume);
      body.scale.set(0.95, 0.84, 1.24);
      body.position.y = 1.48;
      os.add(body);
      for (const s of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), whitePlume);
        wing.scale.set(0.32, 0.65, 1.05);
        wing.position.set(s * 0.48, 1.48, -0.05);
        os.add(wing);
      }
      const tail = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), whitePlume);
      tail.position.set(0, 1.42, -0.66);
      os.add(tail);
      // Tall bare neck + small flat head + golden beak
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.095, 1.28, 7), skin);
      neck.position.set(0, 2.28, 0.46);
      neck.rotation.x = 0.14;
      os.add(neck);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 9, 7), skin);
      head.scale.set(0.95, 0.82, 1.25);
      head.position.set(0, 2.94, 0.56);
      os.add(head);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.22, 5), beakMat);
      beak.rotation.x = Math.PI * 0.5;
      beak.position.set(0, 2.92, 0.78);
      os.add(beak);
      // Long powerful legs
      for (const lx of [-0.22, 0.22]) {
        const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.075, 0.56, 6), skin);
        thigh.position.set(lx, 0.96, 0.02);
        os.add(thigh);
        const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.72, 6), skin);
        shin.position.set(lx, 0.36, 0);
        os.add(shin);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.24), beakMat);
        foot.position.set(lx, 0.03, 0.08);
        os.add(foot);
      }
      os.position.set(d.x, 0.08, d.z);
      os.rotation.y = d.rot;
      os.scale.setScalar(d.sc);
      g.add(os);
      entities.push({ obj: os, kind: 'ostrich', phase: i * 2.0, basePos: os.position.clone(), orbitRadius: 0.22, orbitSpeed: 0.28 });
    }

    const indicatorMesh = this.makeReadyBeacon(0, 3.6, 0);
    g.add(indicatorMesh);
    return this.finalizeHabitat(g, 'ostrich', entities, indicatorMesh);
  }

  // --- 16. ARABIAN HORSE STABLE (إسطبل الخيل العربية) ---
  public createArabianHorseStable(): HabitatHandle {
    const g = new THREE.Group();
    const entities: AnimatedEntity[] = [];
    const limestone = this.makeMudbrickMat();
    const terracotta = this.makeTerracottaMat();
    const wood = this.mats.woodDark;
    const saddleMat = this.std('horseSaddle', { color: 0x8f2422, roughness: 0.72 });
    const brass = this.std('horseBrass', { color: 0xd9a845, roughness: 0.28, metalness: 0.8 });
    const hoofMat = this.std('hoofDark', { color: 0x201d1a, roughness: 0.58 });

    // Heritage stone stable building at the rear
    const barn = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.75, 2.35), limestone);
    barn.position.set(0, 1.38, -2.0);
    g.add(barn);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.3, 2.95), terracotta);
    roof.position.set(0, 2.92, -1.95);
    roof.rotation.x = 0.09;
    g.add(roof);
    // Double arched timber stall doors
    for (const dx of [-1.4, 1.4]) {
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.95, 0.14), wood);
      door.position.set(dx, 0.98, -0.78);
      g.add(door);
      const archRing = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.08, 7, 14, Math.PI), brass);
      archRing.position.set(dx, 1.92, -0.72);
      g.add(archRing);
    }

    // Fenced paddock arena in front
    const arena = new THREE.Mesh(
      new THREE.CylinderGeometry(3.45, 3.55, 0.08, 20),
      this.std('horseSand', { color: 0xcfb27c, roughness: 0.95 }),
    );
    arena.position.set(0, 0.04, 0.85);
    g.add(arena);
    this.makeFenceLine(g, -3.1, -0.6, -3.1, 3.1, 1.15);
    this.makeFenceLine(g, 3.1, -0.6, 3.1, 3.1, 1.15);
    this.makeFenceLine(g, -3.1, 3.1, -0.9, 3.1, 1.15);
    this.makeFenceLine(g, 0.9, 3.1, 3.1, 3.1, 1.15);

    const horses = [
      { x: -1.15, z: 1.05, rot: 0.6, coat: 0x7d4524, mane: 0x261812, sc: 1.04 },
      { x: 1.1, z: 1.35, rot: -0.72, coat: 0xede6d6, mane: 0xd6ccb6, sc: 0.96 },
    ];
    for (let i = 0; i < horses.length; i++) {
      const h = horses[i];
      const coatMat = this.std(`horseCoat:${i}`, { color: h.coat, roughness: 0.62 });
      const maneMat = this.std(`horseMane:${i}`, { color: h.mane, roughness: 0.82 });
      const eq = new THREE.Group();

      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 1.12, 6, 10), coatMat);
      body.rotation.x = Math.PI * 0.5;
      body.position.y = 1.48;
      eq.add(body);
      // Royal crimson & gold saddle blanket
      const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.28, 0.86), saddleMat);
      blanket.position.set(0, 1.82, -0.05);
      eq.add(blanket);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 0.9), brass);
      trim.position.set(0, 1.69, -0.05);
      eq.add(trim);
      // Proud arched Arabian neck & noble head
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.95, 8), coatMat);
      neck.position.set(0, 2.02, 0.72);
      neck.rotation.x = 0.55;
      eq.add(neck);
      const mane = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.75, 0.16), maneMat);
      mane.position.set(0, 2.08, 0.56);
      mane.rotation.x = 0.55;
      eq.add(mane);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.62), coatMat);
      head.position.set(0, 2.38, 1.14);
      head.rotation.x = 0.25;
      eq.add(head);
      for (const s of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.18, 4), coatMat);
        ear.position.set(s * 0.085, 2.58, 0.96);
        eq.add(ear);
      }
      // Iconic high-carried flowing Arabian tail
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.72, 4, 7), maneMat);
      tail.position.set(0, 1.38, -1.04);
      tail.rotation.x = -0.35;
      eq.add(tail);
      // Slender athletic legs & dark hooves
      for (const lx of [-0.28, 0.28]) {
        for (const lz of [-0.58, 0.58]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.056, 1.18, 6), coatMat);
          leg.position.set(lx, 0.64, lz);
          eq.add(leg);
          const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.11, 6), hoofMat);
          hoof.position.set(lx, 0.055, lz);
          eq.add(hoof);
        }
      }
      eq.position.set(h.x, 0.08, h.z);
      eq.rotation.y = h.rot;
      eq.scale.setScalar(h.sc);
      g.add(eq);
      entities.push({ obj: eq, kind: 'horse', phase: i * 1.6, basePos: eq.position.clone(), orbitRadius: 0.2, orbitSpeed: 0.24 });
    }

    const indicatorMesh = this.makeReadyBeacon(0, 3.85, 0);
    g.add(indicatorMesh);
    return this.finalizeHabitat(g, 'arabian_horse', entities, indicatorMesh);
  }
}
