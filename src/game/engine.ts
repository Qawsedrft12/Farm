/**
 * Harvest Realms — Three.js Simulation & Rendering Engine
 * Completely isolated from React state updates to maintain smooth 60 FPS gameplay.
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { AssetFactory, createMaterialPalette, MaterialPalette } from './assetFactory';
import { sound } from './audio';
import {
  ACHIEVEMENTS,
  CELL_SIZE,
  CROP_ORDER,
  CROPS,
  CUSTOMERS,
  DECORATIONS,
  GRID_SIZE,
  ITEM_ORDER,
  ITEMS,
  LIVESTOCK,
  LIVESTOCK_ORDER,
  MAX_ACTIVE_ORDERS,
  MAX_WORKSHOP_SLOTS,
  RECIPE_BY_ID,
  RECIPE_STATION,
  RECIPES,
  STAGES,
  createEmptyInventory,
  createEmptySeeds,
  getDailyFreeSeedLimit,
  getHerdUpgradeCost,
  getMasteryBonuses,
  getStationUpgradeCost,
  isCellUnlockedForStage,
} from './data';
import {
  buildDecorationMeshes,
  createHabitatBadgeTexture,
  HabitatBadgeKind,
} from './decorations';
import { AnimatedEntity, HeritageAssetFactory } from './heritageAssets';
import { createProceduralTextures, TextureBundle } from './textures';
import {
  AchievementId,
  CameraPreset,
  CraftingSlotState,
  CropId,
  DailyQuestKind,
  DailyQuestState,
  DecorationId,
  FarmCellState,
  FloatingPopup,
  GamePhase,
  GraphicsQuality,
  HudSnapshot,
  ItemId,
  LivestockId,
  LivestockState,
  OrderState,
  PermanentUpgradeId,
  ProductId,
  StationId,
  TimePreset,
  ToastMessage,
  ToolId,
  VisualGrowthStage,
  WeatherKind,
} from './types';

const SAVE_KEY = 'harvest_realms_save_v2';
const QUALITY_KEY = 'harvest_realms_quality_v1';
const DAILY_STREAK_COINS = [35, 50, 70, 95, 125, 160, 220];
const DAILY_STREAK_GEMS = [0, 0, 1, 0, 1, 1, 2];
const DEFAULT_UPGRADES: Record<PermanentUpgradeId, boolean> = {
  feed_mill: false,
  lucky_pond: false,
  merchant_cart: false,
};

function todayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function yesterdayKey(): string {
  const now = new Date();
  now.setDate(now.getDate() - 1);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Module-scope reusable math helpers (Zero GC in render loop)
const _vec3 = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _color = new THREE.Color();
const _colorB = new THREE.Color();
const _sunPos = new THREE.Vector3();

// Sky color keyframes for cinematic day/night progression
const SKY_MORNING_ZENITH = new THREE.Color(0x3a6ea5);
const SKY_MORNING_HORIZON = new THREE.Color(0xf2d1a7);
const SKY_NOON_ZENITH = new THREE.Color(0x2e73b8);
const SKY_NOON_HORIZON = new THREE.Color(0xcde2f0);
const SKY_GOLDEN_ZENITH = new THREE.Color(0x385082);
const SKY_GOLDEN_HORIZON = new THREE.Color(0xf29f5e);
const SKY_NIGHT_ZENITH = new THREE.Color(0x0b1224);
const SKY_NIGHT_HORIZON = new THREE.Color(0x1e2c45);

interface CellVisual {
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  soilMesh: THREE.Mesh;
  soilMat: THREE.MeshStandardMaterial;
  frameMesh: THREE.Mesh;
  cropHolder: THREE.Group;
  cropFormKey: string;
  progressBarBg: THREE.Mesh;
  progressBarFill: THREE.Mesh;
  readyRing: THREE.Mesh;
  popScale: number;
}

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
  active: boolean;
  isSmoke: boolean;
}

interface SaveData {
  coins: number;
  gems?: number;
  xp?: number;
  totalEarned: number;
  totalHarvests: number;
  totalOrdersFulfilled: number;
  totalCrafted: number;
  goldenHarvests: number;
  day: number;
  timeOfDay: number;
  stage: number;
  victoryDismissed: boolean;
  barnLevel?: number;
  barnCapacity?: number;
  upgrades?: Partial<Record<PermanentUpgradeId, boolean>>;
  ownedDecorations?: DecorationId[];
  stationLevels?: Partial<Record<StationId, number>>;
  claimedAchievements?: AchievementId[];
  totalCareActions?: number;
  tutorialStep?: number;
  loginStreak?: number;
  lastLoginDate?: string;
  dailyQuestDate?: string;
  dailyQuests?: DailyQuestState[];
  featuredItemId?: ItemId;
  dailyFreeSeedsDate?: string;
  dailyFreeSeedsUsed?: Record<CropId, number>;
  hideName?: boolean;
  inventory: Record<ItemId, number>;
  goldenInventory: Record<ItemId, number>;
  seedPouches: Record<CropId, number>;
  cells: FarmCellState[];
  craftingSlots: CraftingSlotState[];
  orders: OrderState[];
  coopEggsReady: number;
  coopTimer: number;
  livestock?: Record<LivestockId, LivestockState>;
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function terrainHeightAt(x: number, z: number): number {
  const dist = Math.sqrt(x * x + z * z);
  // Keep expanded farmyard plateau completely flat up to 31m radius for outer heritage habitats
  const blend = THREE.MathUtils.smoothstep(dist, 31, 64);
  const hills =
    Math.sin(x * 0.045) * Math.cos(z * 0.04) * 5.2 +
    Math.sin(x * 0.09 + 1.4) * Math.sin(z * 0.08 + 0.7) * 2.1 +
    Math.max(0, (dist - 48) * 0.14);
  return Math.max(0, hills * blend);
}

export interface EngineCallbacks {
  onSnapshot: (snap: HudSnapshot) => void;
  onOpenCraft: () => void;
  onLocalSave?: () => void;
}

export class HarvestRealmsEngine {
  private readonly container: HTMLElement;
  private readonly callbacks: EngineCallbacks;
  private readonly isSoftwareGl: boolean;
  private readonly isTouchDevice: boolean;

  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly controls: OrbitControls;
  private readonly textures: TextureBundle;
  private readonly mats: MaterialPalette;
  private readonly factory: AssetFactory;
  private readonly heritage: HeritageAssetFactory;

  // Lighting & Atmosphere
  private readonly sunLight: THREE.DirectionalLight;
  private readonly moonLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly skyMat: THREE.ShaderMaterial;
  private readonly stars: THREE.Points;
  private readonly fog: THREE.FogExp2;
  private readonly warmLights: THREE.PointLight[] = [];

  // Dynamic Scene Props
  private windmillRotor!: THREE.Group;
  private workshopGear!: THREE.Object3D;
  private workshopChimneyWorld = new THREE.Vector3();
  private workshopHitMeshes: THREE.Object3D[] = [];
  private coopHitMeshes: THREE.Object3D[] = [];
  private coopChickens: THREE.Group[] = [];
  private coopEggMeshes: THREE.Mesh[] = [];
  private livestockHitMeshes: THREE.Object3D[] = [];
  private livestockIndicators: Partial<Record<LivestockId, THREE.Mesh>> = {};
  private origMaterials = new WeakMap<THREE.Mesh, THREE.Material | THREE.Material[]>();
  private grayscaleMatCache = new Map<THREE.Material, THREE.Material>();
  private envMapTex: THREE.Texture | null = null;
  private habitatBadges: Partial<Record<LivestockId, { sprite: THREE.Sprite; kind: HabitatBadgeKind }>> = {};
  private badgeTextures: Partial<Record<HabitatBadgeKind, THREE.CanvasTexture>> = {};
  private decorationGroups: Partial<Record<DecorationId, THREE.Group>> = {};
  private rainLines?: THREE.LineSegments;
  private rainPositions?: Float32Array;
  private animatedEntities: AnimatedEntity[] = [];
  private pondWaterMesh?: THREE.Mesh;
  private grassMesh?: THREE.InstancedMesh;
  private baseGrassCount = 0;
  private flowerMesh?: THREE.InstancedMesh;
  private baseFlowerCount = 0;
  private grassUniformTime = { value: 0 };
  private fireflies!: THREE.Points;
  private hoverIndicator!: THREE.Mesh;
  private graphicsQuality: GraphicsQuality = 'high';

  // Raycasting & Input
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2(-10, -10);
  private readonly cellHitMeshes: THREE.Mesh[] = [];
  private readonly heldKeys = new Set<string>();
  private pointerDownPos = { x: 0, y: 0 };
  private readonly activePointers = new Set<number>();
  private multiTouchGesture = false;
  private lastRaycastMs = 0;

  // Camera transition damping
  private cameraTargetGoal: THREE.Vector3 | null = null;
  private cameraPosGoal: THREE.Vector3 | null = null;
  private titleOrbitAngle = 0.6;

  // Particles
  private readonly particles: Particle[] = [];
  private readonly particleGroup = new THREE.Group();
  private smokeSpawnTimer = 0;

  // Game State
  private phase: GamePhase = 'title';
  private coins = 150;
  private gems = 10;
  private xp = 0;
  private totalEarned = 150;
  private totalHarvests = 0;
  private totalOrdersFulfilled = 0;
  private totalCrafted = 0;
  private goldenHarvests = 0;
  private day = 1;
  private timeOfDay = 0.36; // warm sunlit mid-morning on launch
  private timePreset: TimePreset = 'auto';
  private speedMultiplier: 1 | 2 | 4 = 1;
  private stage = 1;
  private victoryDismissed = false;
  private barnLevel = 1;
  private barnCapacity = 30;
  private upgrades: Record<PermanentUpgradeId, boolean> = { ...DEFAULT_UPGRADES };
  private ownedDecorations: DecorationId[] = [];
  private stationLevels: Record<StationId, number> = { mill: 1, bakery: 1, press: 1, kitchen: 1 };
  private claimedAchievements: AchievementId[] = [];
  private totalCareActions = 0;
  private tutorialStep = 0;
  private weather: WeatherKind = 'clear';
  private weatherTimer = 95;
  private selectedHabitat: LivestockId | null = null;
  private rawPopups: Array<{ id: number; text: string; color: string; worldPos: THREE.Vector3; age: number; maxAge: number }> = [];
  private nextPopupId = 1;
  private loginStreak = 0;
  private lastLoginDate = '';
  private dailyQuestDate = '';
  private dailyQuests: DailyQuestState[] = [];
  private featuredItemId: ItemId = 'wheat';
  private dailyFreeSeedsDate = '';
  private dailyFreeSeedsUsed: Record<CropId, number> = createEmptySeeds();
  private hideName = false;
  private activeTool: ToolId = 'smart';
  private selectedSeed: CropId = 'wheat';
  private inventory: Record<ItemId, number> = createEmptyInventory();
  private goldenInventory: Record<ItemId, number> = createEmptyInventory();
  private seedPouches: Record<CropId, number> = createEmptySeeds();
  private cells: FarmCellState[] = [];
  private cellVisuals: CellVisual[] = [];
  private craftingSlots: CraftingSlotState[] = [];
  private orders: OrderState[] = [];
  private livestock: Record<LivestockId, LivestockState> = {} as Record<LivestockId, LivestockState>;
  private hoveredCellIndex: number | null = null;
  private toasts: ToastMessage[] = [];
  private nextToastId = 1;
  private nextOrderId = 1;
  private orderRespawnTimer = 0;

  // Loop & Throttling
  private frameId = 0;
  private lastTimeMs = 0;
  private elapsedSec = 0;
  private hudAccum = 0;
  private saveAccum = 0;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();
    this.isTouchDevice =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches || navigator.maxTouchPoints > 0);
    this.graphicsQuality = this.loadInitialQuality();

    // Scene
    this.scene = new THREE.Scene();
    this.fog = new THREE.FogExp2(0xcde2f0, 0.0085);
    this.scene.fog = this.fog;

    // Camera
    const w = Math.max(container.clientWidth, 1);
    const h = Math.max(container.clientHeight, 1);
    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.5, 260);
    this.camera.position.set(22, 16, 24);

    // Renderer with ACES filmic tone mapping & software-WebGL / tablet guards
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && !this.isTouchDevice,
      powerPreference: this.isTouchDevice ? 'default' : 'high-performance',
    });
    this.renderer.setSize(w, h);
    const maxPixelRatio = this.getMaxPixelRatio();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPixelRatio));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    const shadowsEnabled = !this.isSoftwareGl && this.graphicsQuality === 'high';
    this.renderer.shadowMap.enabled = shadowsEnabled;
    this.renderer.shadowMap.type = this.isTouchDevice
      ? THREE.PCFShadowMap
      : THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    // Mandatory procedural IBL environment map via RoomEnvironment (properly disposed!)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envScene = new RoomEnvironment();
    this.envMapTex = pmrem.fromScene(envScene, 0.04).texture;
    this.scene.environment = this.envMapTex;
    envScene.dispose();
    pmrem.dispose();

    // OrbitControls tuned for kids' tablet touch gestures
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.rotateSpeed = this.isTouchDevice ? 0.72 : 1.0;
    this.controls.zoomSpeed = this.isTouchDevice ? 0.85 : 1.0;
    this.controls.panSpeed = this.isTouchDevice ? 0.75 : 1.0;
    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    this.controls.target.set(0, 0.5, 0);
    this.controls.minDistance = 8;
    this.controls.maxDistance = 64;
    this.controls.minPolarAngle = 0.32;
    this.controls.maxPolarAngle = Math.PI * 0.44;
    this.controls.addEventListener('start', () => {
      this.cameraPosGoal = null;
      this.cameraTargetGoal = null;
    });

    // Procedural Textures, Materials, and Asset Factories
    this.textures = createProceduralTextures(
      this.renderer.capabilities.getMaxAnisotropy(),
      this.isTouchDevice || this.isSoftwareGl || this.graphicsQuality === 'fast',
    );
    this.mats = createMaterialPalette(this.textures, this.isSoftwareGl);
    this.factory = new AssetFactory(this.mats, this.textures);
    this.heritage = new HeritageAssetFactory(this.mats, this.textures);

    // Sky Dome Shader
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uZenith: { value: SKY_MORNING_ZENITH.clone() },
        uHorizon: { value: SKY_MORNING_HORIZON.clone() },
        uSunDir: { value: new THREE.Vector3(0.5, 0.6, 0.4).normalize() },
        uSunColor: { value: new THREE.Color(0xfff1cf) },
        uSunStrength: { value: 1.0 },
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uSunStrength;
        varying vec3 vWorldDir;
        void main() {
          float h = clamp(vWorldDir.y, 0.0, 1.0);
          vec3 col = mix(uHorizon, uZenith, pow(h, 0.55));
          float sunDot = max(dot(normalize(vWorldDir), normalize(uSunDir)), 0.0);
          float halo = pow(sunDot, 12.0) * 0.38 * uSunStrength;
          float disc = smoothstep(0.996, 0.9992, sunDot) * 1.15 * uSunStrength;
          col += uSunColor * (halo + disc);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(190, 24, 16), this.skyMat);
    this.scene.add(sky);

    // Starfield (visible at dusk/night)
    this.stars = this.buildStarfield();
    this.scene.add(this.stars);

    // Balanced Outdoor Lighting Rig (Warm Sun Key, Cool Sky/Ground Hemi, Moon Rim)
    this.hemiLight = new THREE.HemisphereLight(0xaad1f0, 0x5c4f36, 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff0d0, 2.5);
    this.sunLight.position.set(28, 32, 18);
    this.sunLight.castShadow = !this.isSoftwareGl && this.graphicsQuality === 'high';
    const shadowSize = this.isTouchDevice ? 1024 : 2048;
    this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 115;
    const sd = 34;
    this.sunLight.shadow.camera.left = -sd;
    this.sunLight.shadow.camera.right = sd;
    this.sunLight.shadow.camera.top = sd;
    this.sunLight.shadow.camera.bottom = -sd;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);

    this.moonLight = new THREE.DirectionalLight(0x8aa8e8, 0.0);
    this.moonLight.position.set(-22, 24, -18);
    this.scene.add(this.moonLight);

    // Initialize World Environment
    this.buildTerrain();
    this.buildInstancedGrassAndFlowers();
    this.buildFarmStructures();
    this.buildPerimeterForest();
    this.buildFireflies();
    this.buildParticlePool();
    this.scene.add(this.particleGroup);

    // Load saved progress or create lush starter farm
    this.initState();
    this.buildDecorations();
    this.buildHabitatBadges();
    this.buildRainSystem();
    this.buildFarmGridVisuals();
    this.syncAllCellVisuals();
    this.syncDecorationVisuals();
    this.syncHabitatVisualStates();
    this.applyGraphicsQuality(false);
    this.updateLighting(0);

    // Pre-compile shaders on hardware GPUs to prevent first-frame stutter
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind listeners
    this.bindEvents();

    // Emit initial snapshot
    this.emitSnapshot();

    // Start simulation loop
    this.lastTimeMs = performance.now();
    this.scheduleNextFrame();
  }

  private buildStarfield(): THREE.Points {
    const count = 320;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.44 + 0.05;
      const r = 165;
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi);
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xf4f0dd,
      size: 1.4,
      transparent: true,
      opacity: 0,
      sizeAttenuation: false,
      depthWrite: false,
    });
    return new THREE.Points(geo, mat);
  }

  private buildTerrain(): void {
    const geo = new THREE.PlaneGeometry(190, 190, 64, 64);
    geo.rotateX(-Math.PI * 0.5);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, terrainHeightAt(x, z));
    }
    geo.computeVertexNormals();

    const groundMat = new THREE.MeshStandardMaterial({
      map: this.textures.grassMap,
      normalMap: this.textures.grassNormal,
      roughnessMap: this.textures.grassRoughness,
      roughness: 0.96,
      metalness: 0.0,
    });
    const ground = new THREE.Mesh(geo, groundMat);
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Gravel courtyard paths linking farm grid to Workshop, Barn & Chicken Coop
    const gravelMat = new THREE.MeshStandardMaterial({
      map: this.textures.gravelMap,
      normalMap: this.textures.gravelNormal,
      roughness: 0.94,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    const addPath = (x: number, z: number, w: number, d: number, rotY = 0) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), gravelMat);
      p.position.set(x, 0.02, z);
      p.rotation.y = rotY;
      p.receiveShadow = true;
      this.scene.add(p);
    };
    // Path around plot apron
    addPath(0, 9.2, 18.2, 2.2);
    addPath(0, -9.2, 18.2, 2.2);
    addPath(-9.2, 0, 2.2, 19.6);
    addPath(9.2, 0, 2.2, 19.6);
    // Walkway to Artisan Workshop (west)
    addPath(-12.2, -1.5, 5.2, 3.0);
    // Walkway to Barn (north)
    addPath(0, -12.6, 3.6, 5.5);
    // Walkway to Chicken Coop (east)
    addPath(12.2, 2.0, 5.0, 2.6);
    // Grand entrance walkway through the limestone arch gate (south)
    addPath(0, 12.2, 3.6, 5.0);
    // Connecting estate paths to Oasis Pond, Cattle Ranch, Sheep Pasture & Pigeon Tower
    addPath(10.5, 11.8, 5.5, 2.4, -0.35);
    addPath(-10.8, 12.0, 5.5, 2.4, 0.35);
    addPath(-11.2, -12.0, 6.2, 2.4, -0.45);
    addPath(8.8, -11.8, 6.0, 2.4, 0.45);
    addPath(20.5, 2.2, 6.4, 2.2, -0.1);
  }

  private buildInstancedGrassAndFlowers(): void {
    // Grass blade geometry (tapered ribbon triangle pair)
    const bladeGeo = new THREE.PlaneGeometry(0.11, 0.42, 1, 2);
    bladeGeo.translate(0, 0.21, 0);
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    // Wind vertex sway via onBeforeCompile (keeps full PBR lighting & fog!)
    bladeMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.grassUniformTime;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <common>',
        `#include <common>
         uniform float uTime;`,
      );
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float hFactor = clamp(position.y / 0.42, 0.0, 1.0);
         #ifdef USE_INSTANCING
           vec3 instPos = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
           float sway = sin(uTime * 1.9 + instPos.x * 0.45 + instPos.z * 0.35) * 0.09 * hFactor * hFactor;
           transformed.x += sway;
           transformed.z += sway * 0.45;
         #endif`,
      );
    };

    const grassCount = this.isTouchDevice ? 900 : 1600;
    const grassMesh = new THREE.InstancedMesh(bladeGeo, bladeMat, grassCount);
    grassMesh.receiveShadow = true;

    let placed = 0;
    let attempt = 0;
    while (placed < grassCount && attempt < grassCount * 6) {
      attempt++;
      const x = (Math.random() - 0.5) * 84;
      const z = (Math.random() - 0.5) * 84;
      // Keep out of farm plots, main buildings & heritage habitats
      if (Math.abs(x) < 10.6 && Math.abs(z) < 10.6) continue;
      if (x < -10.5 && x > -20.5 && Math.abs(z + 1.5) < 6) continue; // workshop
      if (Math.abs(x + 1.5) < 9.5 && z < -10 && z > -22) continue; // barn
      if (x > 10.5 && x < 19.5 && z > -2 && z < 5.5) continue; // coop
      if (x > 9.5 && x < 22.0 && z > 8.0 && z < 17.6) continue; // fish pond
      if (x < -10.2 && x > -23.0 && z > 8.6 && z < 18.4) continue; // cattle paddock
      if (x < -12.0 && x > -23.8 && z < -9.8 && z > -18.8) continue; // sheep/goat pasture
      if (x > 9.0 && x < 16.0 && z < -11.5 && z > -18.2) continue; // pigeon tower
      if (x > 13.8 && x < 24.4 && z < -1.8 && z > -7.2) continue; // small animal yard
      if (x > 21.8 && x < 28.5 && z > 0.0 && z < 6.8) continue; // camel oasis
      if (Math.abs(x) < 4.5 && z > 9.5 && z < 14.5) continue; // arch gate

      const y = terrainHeightAt(x, z);
      const sc = 0.72 + Math.random() * 0.72;
      _euler.set((Math.random() - 0.5) * 0.14, Math.random() * Math.PI, (Math.random() - 0.5) * 0.14);
      _quat.setFromEuler(_euler);
      _vec3.set(x, y, z);
      _vec3B.set(sc, sc * (0.8 + Math.random() * 0.55), sc);
      _mat4.compose(_vec3, _quat, _vec3B);
      grassMesh.setMatrixAt(placed, _mat4);

      const hslHue = 0.24 + (Math.random() - 0.5) * 0.05;
      _color.setHSL(hslHue, 0.36 + Math.random() * 0.12, 0.28 + Math.random() * 0.12);
      grassMesh.setColorAt(placed, _color);
      placed++;
    }
    this.baseGrassCount = placed;
    grassMesh.count = placed;
    grassMesh.instanceMatrix.needsUpdate = true;
    if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
    grassMesh.computeBoundingSphere();
    this.grassMesh = grassMesh;
    this.scene.add(grassMesh);

    // Meadow Wildflowers (instanced with per-instance botanical color variation)
    const flowerGeo = new THREE.DodecahedronGeometry(0.11, 0);
    const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
    const flowerCount = 140;
    const flowerMesh = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
    const flowerPalette = [0xf6e6b4, 0xead465, 0xd8a8cb, 0xebe6dd, 0xe89970];
    let fPlaced = 0;
    for (let i = 0; i < 600 && fPlaced < flowerCount; i++) {
      const x = (Math.random() - 0.5) * 82;
      const z = (Math.random() - 0.5) * 82;
      if (Math.abs(x) < 11.2 && Math.abs(z) < 11.2) continue;
      if (x < -10.5 && x > -20.5 && Math.abs(z + 1.5) < 6) continue;
      if (Math.abs(x + 1.5) < 9.5 && z < -10 && z > -22) continue;
      if (x > 10.5 && x < 19.5 && z > -2 && z < 5.5) continue;
      if (x > 9.5 && x < 22.0 && z > 8.0 && z < 17.6) continue;
      if (x < -10.2 && x > -23.0 && z > 8.6 && z < 18.4) continue;
      if (x < -12.0 && x > -23.8 && z < -9.8 && z > -18.8) continue;
      if (x > 9.0 && x < 16.0 && z < -11.5 && z > -18.2) continue;
      if (x > 13.8 && x < 24.4 && z < -1.8 && z > -7.2) continue;
      if (x > 21.8 && x < 28.5 && z > 0.0 && z < 6.8) continue;
      if (Math.abs(x) < 4.5 && z > 9.5 && z < 14.5) continue;

      const y = terrainHeightAt(x, z) + 0.18;
      _vec3.set(x, y, z);
      _quat.identity();
      const s = 0.65 + Math.random() * 0.75;
      _vec3B.set(s, s * 0.7, s);
      _mat4.compose(_vec3, _quat, _vec3B);
      flowerMesh.setMatrixAt(fPlaced, _mat4);
      flowerMesh.setColorAt(fPlaced, _color.setHex(flowerPalette[fPlaced % flowerPalette.length]));
      fPlaced++;
    }
    this.baseFlowerCount = fPlaced;
    flowerMesh.count = fPlaced;
    flowerMesh.instanceMatrix.needsUpdate = true;
    if (flowerMesh.instanceColor) flowerMesh.instanceColor.needsUpdate = true;
    flowerMesh.computeBoundingSphere();
    this.flowerMesh = flowerMesh;
    this.scene.add(flowerMesh);
  }

  private buildFarmStructures(): void {
    // 1. Artisan Workshop (West of plots, facing East/Southeast)
    const ws = this.factory.createWorkshopBuilding();
    ws.group.position.set(-15.5, 0, -1.6);
    ws.group.rotation.y = Math.PI * 0.5;
    this.scene.add(ws.group);
    this.workshopGear = ws.gearMesh;
    this.warmLights.push(ws.lanternLight);
    ws.group.updateMatrixWorld(true);
    this.workshopChimneyWorld.copy(ws.chimneyTop).applyMatrix4(ws.group.matrixWorld);
    ws.group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.userData.interact = 'workshop';
        this.workshopHitMeshes.push(obj);
      }
    });

    // 2. Classic Timber Barn & Silo (North of plots)
    const barn = this.factory.createBarnAndSilo();
    barn.group.position.set(-1.5, 0, -16.8);
    this.scene.add(barn.group);
    this.warmLights.push(barn.lanternLight);

    // 3. Rotating Windmill (Northeast scenic crest behind Pigeon Tower)
    const wm = this.factory.createWindmill();
    wm.group.position.set(20.5, terrainHeightAt(20.5, -18.5), -18.5);
    wm.group.rotation.y = -0.45;
    this.scene.add(wm.group);
    this.windmillRotor = wm.rotor;

    // 4. Chicken Coop (East of plots, clickable to collect eggs)
    const coop = this.factory.createChickenCoop();
    coop.group.position.set(15.2, 0, 1.4);
    coop.group.rotation.y = -Math.PI * 0.5;
    this.scene.add(coop.group);
    this.coopChickens = coop.chickens;
    this.coopEggMeshes = coop.eggMeshes;
    coop.group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.userData.interact = 'coop';
        obj.userData.livestockId = 'chickens';
        this.coopHitMeshes.push(obj);
        this.livestockHitMeshes.push(obj);
      }
    });

    // 5. Limestone Arch Gate with Copper Lantern & Amphorae (South entrance)
    const gate = this.heritage.createArchGate();
    gate.group.position.set(0, 0, 12.2);
    this.scene.add(gate.group);
    this.warmLights.push(gate.light);

    // 6. Traditional Mudbrick Pigeon Tower (برج الحمام التقليدي)
    const pigeonTower = this.heritage.createPigeonTower();
    pigeonTower.group.position.set(12.5, 0, -14.8);
    this.scene.add(pigeonTower.group);
    this.animatedEntities.push(...pigeonTower.entities);
    this.livestockHitMeshes.push(...pigeonTower.hitMeshes);
    this.livestockIndicators.pigeons = pigeonTower.indicatorMesh;

    // 7. Oasis Fish Pond with Swimming Fish, Ducks & Geese (بركة الأسماك + بط + وز)
    const pond = this.heritage.createFishPond();
    pond.group.position.set(15.8, 0, 12.6);
    this.scene.add(pond.group);
    this.pondWaterMesh = pond.waterMesh;
    this.animatedEntities.push(...pond.entities);
    this.livestockHitMeshes.push(...pond.hitMeshes, ...pond.ducksHitMeshes, ...pond.geeseHitMeshes);
    this.livestockIndicators.fish_pond = pond.indicatorMesh;

    // 8. Beef Cattle Ranch (حظيرة الأبقار للحوم والحليب)
    const cattle = this.heritage.createCattlePaddock();
    cattle.group.position.set(-16.5, 0, 13.5);
    this.scene.add(cattle.group);
    this.animatedEntities.push(...cattle.entities);
    this.livestockHitMeshes.push(...cattle.hitMeshes);
    this.livestockIndicators.cattle = cattle.indicatorMesh;

    // 9. Sheep & Goat Pasture (مراعي الخراف العواسي والماعز)
    const pasture = this.heritage.createSheepAndGoatPasture();
    pasture.group.position.set(-17.8, 0, -14.2);
    this.scene.add(pasture.group);
    this.animatedEntities.push(...pasture.entities);
    this.livestockHitMeshes.push(...pasture.sheepHitMeshes, ...pasture.goatsHitMeshes);
    this.livestockIndicators.sheep = pasture.sheepIndicator;
    this.livestockIndicators.goats = pasture.goatsIndicator;

    // 10. Small Animal Yard (أرانب + سمان + ديوك رومية)
    const smallYard = this.heritage.createSmallAnimalYard();
    smallYard.group.position.set(18.5, 0, -5.0);
    this.scene.add(smallYard.group);
    this.animatedEntities.push(...smallYard.entities);
    this.livestockHitMeshes.push(...smallYard.rabbitsHit, ...smallYard.quailsHit, ...smallYard.turkeysHit);
    this.livestockIndicators.rabbits = smallYard.rabbitsIndicator;
    this.livestockIndicators.quails = smallYard.quailsIndicator;
    this.livestockIndicators.turkeys = smallYard.turkeysIndicator;

    // 11. Sidr Beehives (مناحل السدر)
    const bees = this.heritage.createBeehives();
    bees.group.position.set(-15.5, 0, 5.5);
    bees.group.rotation.y = Math.PI * 0.5;
    this.scene.add(bees.group);
    this.livestockHitMeshes.push(...bees.hitMeshes);
    this.livestockIndicators.bees = bees.indicatorMesh;

    // 12. Arabian Camel Oasis (إبل الواحة)
    const camels = this.heritage.createCamelOasis();
    camels.group.position.set(25.2, 0, 3.2);
    camels.group.rotation.y = -0.35;
    this.scene.add(camels.group);
    this.animatedEntities.push(...camels.entities);
    this.livestockHitMeshes.push(...camels.hitMeshes);
    this.livestockIndicators.camels = camels.indicatorMesh;

    // 12b. Expanded Heritage Habitats (جاموس، طاووس، غزال، جمبري، نعام، خيل عربية)
    const extraHabitats: Array<{
      id: LivestockId;
      handle: ReturnType<HeritageAssetFactory['createBuffaloPaddock']>;
      pos: [number, number, number];
      rotY: number;
    }> = [
      { id: 'buffalo', handle: this.heritage.createBuffaloPaddock(), pos: [-24.5, 0, 16.5], rotY: 0.55 },
      { id: 'peacock', handle: this.heritage.createPeacockGarden(), pos: [7.5, 0, 19.5], rotY: -0.18 },
      { id: 'gazelle', handle: this.heritage.createGazelleReserve(), pos: [-25.8, 0, -4.5], rotY: 0.48 },
      { id: 'shrimp', handle: this.heritage.createShrimpBasin(), pos: [23.8, 0, 15.8], rotY: -0.4 },
      { id: 'ostrich', handle: this.heritage.createOstrichPaddock(), pos: [27.5, 0, -10.8], rotY: -0.55 },
      { id: 'arabian_horse', handle: this.heritage.createArabianHorseStable(), pos: [-11.0, 0, -24.5], rotY: 0.15 },
    ];
    for (const eh of extraHabitats) {
      eh.handle.group.position.set(...eh.pos);
      eh.handle.group.rotation.y = eh.rotY;
      this.scene.add(eh.handle.group);
      this.animatedEntities.push(...eh.handle.entities);
      this.livestockHitMeshes.push(...eh.handle.hitMeshes);
      this.livestockIndicators[eh.id] = eh.handle.indicatorMesh;
    }

    // 13. Authentic Date Palms & Olive Trees framing the Oasis
    const palmSpots: Array<[number, number, number, number]> = [
      [-6.5, 13.8, 1.05, 0.4],
      [6.8, 13.8, 1.12, 1.9],
      [22.8, 12.6, 1.0, 2.5],
      [11.4, 18.2, 0.92, 0.9],
      [-23.5, 11.2, 1.15, 3.1],
      [10.2, -19.2, 1.08, 1.4],
      [-10.4, -19.8, 0.98, 2.2],
      [28.5, -3.5, 1.1, 0.6],
    ];
    for (const [px, pz, sc, rot] of palmSpots) {
      const palm = this.heritage.createDatePalm(sc);
      palm.position.set(px, terrainHeightAt(px, pz), pz);
      palm.rotation.y = rot;
      this.scene.add(palm);
    }

    const oliveSpots: Array<[number, number, number, number]> = [
      [-11.8, -11.4, 1.05, 0.5],
      [11.2, -9.2, 0.96, 2.1],
      [-24.2, -9.5, 1.12, 1.1],
      [21.5, 17.5, 1.0, 2.9],
      [-9.5, 16.5, 0.94, 0.2],
    ];
    for (const [ox, oz, sc, rot] of oliveSpots) {
      const olive = this.heritage.createOliveTree(sc);
      olive.position.set(ox, terrainHeightAt(ox, oz), oz);
      olive.rotation.y = rot;
      this.scene.add(olive);
    }

    // 14. Stone Wishing Well & Props
    const well = this.factory.createWell();
    well.position.set(-7.6, 0, 12.2);
    this.scene.add(well);

    const wb = this.factory.createWheelbarrow();
    wb.position.set(9.8, 0, 8.2);
    wb.rotation.y = -0.7;
    this.scene.add(wb);

    const crates = this.factory.createSupplyCluster();
    crates.position.set(-11.8, 0, -7.8);
    crates.rotation.y = 0.25;
    this.scene.add(crates);

    // Wooden farmyard perimeter fences (leaving opening for the limestone Arch Gate)
    const fenceCoords: Array<[number, number, number]> = [
      [-5.5, 10.7, 0],
      [5.5, 10.7, 0],
      [-8.7, 10.7, 0],
      [8.7, 10.7, 0],
      [-10.7, 7.2, Math.PI * 0.5],
      [-10.7, -7.2, Math.PI * 0.5],
      [10.7, -7.2, Math.PI * 0.5],
    ];
    for (const [fx, fz, rot] of fenceCoords) {
      const f = this.factory.createFenceSegment(3.15);
      f.position.set(fx, 0, fz);
      f.rotation.y = rot;
      this.scene.add(f);
    }

    // Warm brass lantern posts at key corners
    const lanternSpots: Array<[number, number, number]> = [
      [-10.2, 10.2, -Math.PI * 0.25],
      [10.2, 10.2, Math.PI * 1.25],
      [-10.2, -10.2, Math.PI * 0.25],
      [10.2, -10.2, Math.PI * 0.75],
    ];
    for (const [lx, lz, rot] of lanternSpots) {
      const lp = this.factory.createLanternPost();
      lp.group.position.set(lx, 0, lz);
      lp.group.rotation.y = rot;
      this.scene.add(lp.group);
      this.warmLights.push(lp.light);
    }
  }

  private buildPerimeterForest(): void {
    const count = 46;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.sin(i * 4.3) * 0.08;
      const radius = 40 + (i % 3) * 8 + Math.sin(i * 7.1) * 3;
      const x = Math.cos(ang) * radius;
      const z = Math.sin(ang) * radius;
      let tree: THREE.Object3D;
      if (i % 4 === 0) {
        tree = this.heritage.createDatePalm(0.95 + (i % 3) * 0.14);
      } else if (i % 4 === 1) {
        tree = this.heritage.createOliveTree(0.95 + (i % 3) * 0.16);
      } else {
        tree = this.factory.createTree(i + 1, i % 3 !== 0);
      }
      tree.position.set(x, terrainHeightAt(x, z) - 0.15, z);
      tree.rotation.y = i * 1.7;
      this.scene.add(tree);
    }
  }

  private buildFireflies(): void {
    const count = 48;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 38;
      pos[i * 3 + 1] = 0.8 + Math.random() * 2.8;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 38;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffdf7a,
      size: 0.24,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.fireflies = new THREE.Points(geo, mat);
    this.scene.add(this.fireflies);
  }

  private buildParticlePool(): void {
    const pGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    const sGeo = new THREE.PlaneGeometry(0.95, 0.95);
    for (let i = 0; i < 64; i++) {
      const isSmoke = i >= 44;
      const mat = isSmoke
        ? new THREE.MeshBasicMaterial({
            map: this.textures.smokePuff,
            transparent: true,
            depthWrite: false,
            opacity: 0,
          })
        : new THREE.MeshStandardMaterial({
            color: 0xe6b94c,
            roughness: 0.5,
            transparent: true,
            opacity: 0,
          });
      const mesh = new THREE.Mesh(isSmoke ? sGeo : pGeo, mat);
      mesh.visible = false;
      this.particleGroup.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
        gravity: isSmoke ? -0.2 : 9.5,
        active: false,
        isSmoke,
      });
    }
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: number, count = 8): void {
    let spawned = 0;
    for (const p of this.particles) {
      if (p.isSmoke || p.active) continue;
      p.active = true;
      p.life = 0;
      p.maxLife = 0.55 + Math.random() * 0.35;
      p.gravity = 9.8;
      p.mesh.position.set(
        x + (Math.random() - 0.5) * 0.5,
        y + Math.random() * 0.3,
        z + (Math.random() - 0.5) * 0.5,
      );
      p.mesh.scale.setScalar(0.8 + Math.random() * 0.65);
      p.vel.set(
        (Math.random() - 0.5) * 3.4,
        2.6 + Math.random() * 2.8,
        (Math.random() - 0.5) * 3.4,
      );
      const m = p.mesh.material as THREE.MeshStandardMaterial;
      m.color.setHex(colorHex);
      m.opacity = 1;
      p.mesh.visible = true;
      spawned++;
      if (spawned >= count) break;
    }
  }

  private spawnChimneySmoke(): void {
    for (const p of this.particles) {
      if (!p.isSmoke || p.active) continue;
      p.active = true;
      p.life = 0;
      p.maxLife = 3.2;
      p.gravity = -0.35;
      p.mesh.position.copy(this.workshopChimneyWorld);
      p.mesh.scale.setScalar(0.55);
      p.vel.set(0.35 + Math.random() * 0.25, 0.85 + Math.random() * 0.3, -0.15 + Math.random() * 0.3);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = 0.48;
      p.mesh.visible = true;
      return;
    }
  }

  // --- STATE INITIALIZATION & PERSISTENCE ---

  private initState(): void {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SaveData;
        if (parsed && Array.isArray(parsed.cells) && parsed.cells.length === GRID_SIZE * GRID_SIZE) {
          this.applySaveData(parsed);
          return;
        }
      }
    } catch {
      // Ignore corrupt save and start fresh
    }
    this.setupFreshFarm();
  }

  private makeDefaultLivestock(): Record<LivestockId, LivestockState> {
    const map = {} as Record<LivestockId, LivestockState>;
    for (const id of LIVESTOCK_ORDER) {
      const def = LIVESTOCK[id];
      const unlocked = def.stageRequired <= this.stage && def.purchaseCost === 0;
      map[id] = {
        id,
        unlocked,
        readyCount: id === 'chickens' ? 1 : 0,
        elapsed: 0,
        progress: 0,
        fed: id === 'chickens' || id === 'ducks',
        care: 100,
      };
    }
    return map;
  }

  private addXp(amount: number): void {
    if (amount <= 0) return;
    const next = STAGES[this.stage];
    if (!next) {
      this.xp = Math.min(this.xp + amount, 99999);
      return;
    }
    if (this.xp >= next.xpRequired) return;
    this.xp = Math.min(next.xpRequired, this.xp + amount);
  }

  private getBarnUsed(): number {
    let total = 0;
    for (const id of ITEM_ORDER) {
      total += Math.max(0, this.inventory[id] ?? 0);
    }
    return total;
  }

  private getBarnUpgradeCost(): number {
    return Math.round((250 * Math.pow(1.65, this.barnLevel - 1)) / 50) * 50;
  }

  private getBarnGemCost(): number {
    return 12;
  }

  private pickFeaturedItem(dateStr: string): ItemId {
    const unlocked = ITEM_ORDER.filter((id) => ITEMS[id].stageRequired <= this.stage);
    if (unlocked.length === 0) return 'wheat';
    let hash = 0;
    for (let i = 0; i < dateStr.length; i++) {
      hash = (hash * 31 + dateStr.charCodeAt(i)) >>> 0;
    }
    return unlocked[hash % unlocked.length];
  }

  private generateDailyQuests(dateStr: string): DailyQuestState[] {
    const s = this.stage;
    const harvestTarget = 12 + Math.min(24, s * 3);
    const orderTarget = 3 + Math.min(6, Math.floor(s / 3));
    const thirdKind: DailyQuestKind = s >= 2 && s % 2 === 0 ? 'craft' : 'collect_animal';
    const thirdTarget = thirdKind === 'craft' ? 3 : 5 + Math.floor(s / 3);
    return [
      {
        id: `${dateStr}_harvest`,
        kind: 'harvest',
        title: `احصد ${harvestTarget} محاصيل`,
        target: harvestTarget,
        progress: 0,
        rewardCoins: 25 + s * 8,
        rewardXp: 12 + s * 3,
        rewardGems: 0,
        claimed: false,
      },
      {
        id: `${dateStr}_order`,
        kind: 'order',
        title: `سلّم ${orderTarget} طلبات`,
        target: orderTarget,
        progress: 0,
        rewardCoins: 40 + s * 12,
        rewardXp: 18 + s * 4,
        rewardGems: 0,
        claimed: false,
      },
      {
        id: `${dateStr}_third`,
        kind: thirdKind,
        title:
          thirdKind === 'craft'
            ? `جهّز ${thirdTarget} منتجات في الورشة`
            : `اجمع ${thirdTarget} دفعات من الحيوانات`,
        target: thirdTarget,
        progress: 0,
        rewardCoins: 30 + s * 10,
        rewardXp: 15 + s * 3,
        rewardGems: 0,
        claimed: false,
      },
    ];
  }

  private ensureDailyState(): void {
    const today = todayKey();
    if (this.dailyFreeSeedsDate !== today) {
      this.dailyFreeSeedsDate = today;
      this.dailyFreeSeedsUsed = createEmptySeeds();
    }
    if (this.dailyQuestDate !== today || this.dailyQuests.length === 0) {
      this.dailyQuestDate = today;
      this.dailyQuests = this.generateDailyQuests(today);
      this.featuredItemId = this.pickFeaturedItem(today);
    } else if (this.dailyQuests.some((q) => !q.claimed && q.rewardGems > 0)) {
      // One-time rebalance for existing saves holding old high daily quest rewards
      const fresh = this.generateDailyQuests(today);
      this.dailyQuests = fresh.map((fq) => {
        const old = this.dailyQuests.find((o) => o.kind === fq.kind);
        if (!old) return fq;
        return {
          ...fq,
          progress: old.claimed ? fq.target : Math.min(fq.target, old.progress),
          claimed: old.claimed,
        };
      });
    }
  }

  private areAllDailyQuestsDone(): boolean {
    this.ensureDailyState();
    return this.dailyQuests.length > 0 && this.dailyQuests.every((q) => q.progress >= q.target);
  }

  private recordQuestProgress(kind: DailyQuestKind, amount = 1): void {
    if (amount <= 0) return;
    this.ensureDailyState();
    for (const q of this.dailyQuests) {
      if (q.kind === kind && !q.claimed && q.progress < q.target) {
        q.progress = Math.min(q.target, q.progress + amount);
      }
    }
  }

  private getNextLoginRewardPreview(): { streak: number; coins: number; gems: number; canClaim: boolean } {
    const today = todayKey();
    const notClaimedToday = this.lastLoginDate !== today;
    const questsCompleted = this.areAllDailyQuestsDone();
    const canClaim = notClaimedToday && questsCompleted;
    const isConsecutive = this.lastLoginDate === yesterdayKey();
    const nextStreak = notClaimedToday
      ? (isConsecutive ? (this.loginStreak % 7) + 1 : 1)
      : Math.max(1, this.loginStreak);
    const idx = Math.max(0, Math.min(6, nextStreak - 1));
    return {
      streak: nextStreak,
      coins: DAILY_STREAK_COINS[idx],
      gems: DAILY_STREAK_GEMS[idx],
      canClaim,
    };
  }

  private applySaveData(d: SaveData): void {
    this.coins = Math.max(0, d.coins ?? 150);
    this.gems = typeof d.gems === 'number' ? Math.max(0, d.gems) : 10;
    this.totalEarned = d.totalEarned ?? this.coins;
    this.totalHarvests = d.totalHarvests ?? 0;
    this.totalOrdersFulfilled = d.totalOrdersFulfilled ?? 0;
    this.totalCrafted = d.totalCrafted ?? 0;
    this.goldenHarvests = d.goldenHarvests ?? 0;
    this.day = d.day ?? 1;
    this.timeOfDay = d.timeOfDay ?? 0.36;
    this.stage = THREE.MathUtils.clamp(d.stage ?? 1, 1, STAGES.length);
    const nextCap = STAGES[this.stage]?.xpRequired;
    const rawXp = typeof d.xp === 'number' ? Math.max(0, d.xp) : 0;
    this.xp = nextCap !== undefined ? Math.min(rawXp, nextCap) : Math.min(rawXp, 99999);
    this.victoryDismissed = Boolean(d.victoryDismissed);
    this.barnLevel = typeof d.barnLevel === 'number' ? Math.max(1, Math.min(20, d.barnLevel)) : 1;
    this.barnCapacity =
      typeof d.barnCapacity === 'number'
        ? Math.max(20, Math.min(500, d.barnCapacity))
        : 30 + (this.barnLevel - 1) * 15;
    this.upgrades = {
      feed_mill: Boolean(d.upgrades?.feed_mill),
      lucky_pond: Boolean(d.upgrades?.lucky_pond),
      merchant_cart: Boolean(d.upgrades?.merchant_cart),
    };
    this.ownedDecorations = Array.isArray(d.ownedDecorations)
      ? d.ownedDecorations.filter((id) => DECORATIONS.some((dec) => dec.id === id))
      : [];
    this.stationLevels = {
      mill: Math.max(1, Math.min(3, d.stationLevels?.mill ?? 1)),
      bakery: Math.max(1, Math.min(3, d.stationLevels?.bakery ?? 1)),
      press: Math.max(1, Math.min(3, d.stationLevels?.press ?? 1)),
      kitchen: Math.max(1, Math.min(3, d.stationLevels?.kitchen ?? 1)),
    };
    this.claimedAchievements = Array.isArray(d.claimedAchievements)
      ? d.claimedAchievements.slice(0, 20)
      : [];
    this.totalCareActions = typeof d.totalCareActions === 'number' ? Math.max(0, d.totalCareActions) : 0;
    this.tutorialStep = typeof d.tutorialStep === 'number' ? THREE.MathUtils.clamp(d.tutorialStep, 0, 4) : 4;
    this.loginStreak = typeof d.loginStreak === 'number' ? Math.max(0, d.loginStreak) : 0;
    this.lastLoginDate = typeof d.lastLoginDate === 'string' ? d.lastLoginDate : '';
    this.dailyQuestDate = typeof d.dailyQuestDate === 'string' ? d.dailyQuestDate : '';
    this.dailyQuests = Array.isArray(d.dailyQuests) ? d.dailyQuests.slice(0, 5) : [];
    this.featuredItemId =
      d.featuredItemId && ITEMS[d.featuredItemId]
        ? d.featuredItemId
        : this.pickFeaturedItem(todayKey());
    this.dailyFreeSeedsDate = typeof d.dailyFreeSeedsDate === 'string' ? d.dailyFreeSeedsDate : '';
    this.dailyFreeSeedsUsed = { ...createEmptySeeds(), ...(d.dailyFreeSeedsUsed ?? {}) };
    this.hideName = Boolean(d.hideName);
    this.ensureDailyState();
    this.inventory = { ...createEmptyInventory(), ...d.inventory };
    this.goldenInventory = { ...createEmptyInventory(), ...d.goldenInventory };
    this.seedPouches = { ...createEmptySeeds(), ...d.seedPouches };
    this.cells = d.cells;
    this.craftingSlots = d.craftingSlots?.length === MAX_WORKSHOP_SLOTS ? d.craftingSlots : this.makeDefaultCraftingSlots();
    this.orders = Array.isArray(d.orders)
      ? d.orders.map((o) => ({
          ...o,
          rewardCoins: o.bonusSeed ? 0 : o.rewardCoins,
          rewardXp:
            typeof o.rewardXp === 'number'
              ? o.rewardXp
              : 14 + (ITEMS[o.itemId]?.stageRequired ?? 1) * 4,
        }))
      : [];
    const baseLivestock = this.makeDefaultLivestock();
    if (d.livestock) {
      for (const id of LIVESTOCK_ORDER) {
        const saved = d.livestock[id];
        if (saved) {
          baseLivestock[id] = {
            ...saved,
            id,
            unlocked:
              Boolean(saved.unlocked) ||
              (LIVESTOCK[id].purchaseCost === 0 && LIVESTOCK[id].stageRequired <= this.stage),
            fed: typeof saved.fed === 'boolean' ? saved.fed : true,
            care: typeof saved.care === 'number' ? THREE.MathUtils.clamp(saved.care, 0, 100) : 100,
          };
        }
      }
    } else if (typeof d.coopEggsReady === 'number') {
      baseLivestock.chickens.readyCount = d.coopEggsReady;
      baseLivestock.chickens.elapsed = d.coopTimer ?? 0;
    }
    this.livestock = baseLivestock;
    this.nextOrderId = this.orders.length + 10;
    while (this.orders.length < 3) {
      this.orders.push(this.generateOrder());
    }
  }

  private makeDefaultCraftingSlots(): CraftingSlotState[] {
    return Array.from({ length: MAX_WORKSHOP_SLOTS }, (_, slotIndex) => ({
      slotIndex,
      recipeId: null,
      progress: 0,
      elapsed: 0,
      duration: 10,
      ready: false,
    }));
  }

  private setupFreshFarm(): void {
    this.coins = 150;
    this.gems = 10;
    this.xp = 0;
    this.totalEarned = 150;
    this.totalHarvests = 0;
    this.totalOrdersFulfilled = 0;
    this.totalCrafted = 0;
    this.goldenHarvests = 0;
    this.day = 1;
    this.timeOfDay = 0.36;
    this.stage = 1;
    this.victoryDismissed = false;
    this.barnLevel = 1;
    this.barnCapacity = 30;
    this.upgrades = { ...DEFAULT_UPGRADES };
    this.ownedDecorations = [];
    this.stationLevels = { mill: 1, bakery: 1, press: 1, kitchen: 1 };
    this.claimedAchievements = [];
    this.totalCareActions = 0;
    this.tutorialStep = 0;
    this.weather = 'clear';
    this.weatherTimer = 95;
    this.selectedHabitat = null;
    this.loginStreak = 0;
    this.lastLoginDate = '';
    this.dailyQuestDate = todayKey();
    this.dailyQuests = this.generateDailyQuests(this.dailyQuestDate);
    this.dailyFreeSeedsDate = todayKey();
    this.dailyFreeSeedsUsed = createEmptySeeds();
    this.featuredItemId = this.pickFeaturedItem(this.dailyQuestDate);
    this.selectedSeed = 'wheat';
    this.activeTool = 'smart';
    this.inventory = createEmptyInventory();
    this.inventory.wheat = 4;
    this.inventory.egg = 1;
    this.goldenInventory = createEmptyInventory();
    this.seedPouches = createEmptySeeds();
    this.seedPouches.wheat = 3;
    this.livestock = this.makeDefaultLivestock();

    this.cells = [];
    for (let row = 0; row < GRID_SIZE; row++) {
      for (let col = 0; col < GRID_SIZE; col++) {
        const unlocked = isCellUnlockedForStage(row, col, 1);
        const cell: FarmCellState = {
          row,
          col,
          status: unlocked ? 'tilled' : 'locked',
          cropId: null,
          watered: false,
          waterTimer: 0,
          growthProgress: 0,
          isGolden: false,
          visualForm: 'sprout',
          rotationJitter: Math.random() * Math.PI * 2,
          scaleJitter: 0.92 + Math.random() * 0.16,
        };
        // Start fresh with bare tilled plots so the player plants their 3 free wheat seeds!
        this.cells.push(cell);
      }
    }

    this.craftingSlots = this.makeDefaultCraftingSlots();
    this.orders = [
      this.generateOrder('wheat', 4),
      this.generateOrder('egg', 2),
      this.generateOrder('duck_egg', 2),
    ];
  }

  public exportSaveData(): SaveData {
    return {
      coins: this.coins,
      gems: this.gems,
      xp: this.xp,
      totalEarned: this.totalEarned,
      totalHarvests: this.totalHarvests,
      totalOrdersFulfilled: this.totalOrdersFulfilled,
      totalCrafted: this.totalCrafted,
      goldenHarvests: this.goldenHarvests,
      day: this.day,
      timeOfDay: this.timeOfDay,
      stage: this.stage,
      victoryDismissed: this.victoryDismissed,
      barnLevel: this.barnLevel,
      barnCapacity: this.barnCapacity,
      upgrades: { ...this.upgrades },
      ownedDecorations: [...this.ownedDecorations],
      stationLevels: { ...this.stationLevels },
      claimedAchievements: [...this.claimedAchievements],
      totalCareActions: this.totalCareActions,
      tutorialStep: this.tutorialStep,
      loginStreak: this.loginStreak,
      lastLoginDate: this.lastLoginDate,
      dailyQuestDate: this.dailyQuestDate,
      dailyQuests: this.dailyQuests.map((q) => ({ ...q })),
      featuredItemId: this.featuredItemId,
      dailyFreeSeedsDate: this.dailyFreeSeedsDate,
      dailyFreeSeedsUsed: { ...this.dailyFreeSeedsUsed },
      hideName: this.hideName,
      inventory: { ...this.inventory },
      goldenInventory: { ...this.goldenInventory },
      seedPouches: { ...this.seedPouches },
      cells: this.cells.map((c) => ({ ...c })),
      craftingSlots: this.craftingSlots.map((s) => ({ ...s })),
      orders: this.orders.map((o) => ({ ...o })),
      coopEggsReady: this.livestock.chickens?.readyCount ?? 0,
      coopTimer: this.livestock.chickens?.elapsed ?? 0,
      livestock: { ...this.livestock },
    };
  }

  public toggleHideName(): boolean {
    this.hideName = !this.hideName;
    this.saveProgress(true);
    this.pushToast(
      this.hideName
        ? 'تم إخفاء اسمك عن باقي اللاعبين (يظهر للأدمن فقط).'
        : 'تم إظهار اسمك في ترتيب المزارع.',
      'info',
    );
    this.emitSnapshot();
    return this.hideName;
  }

  public importCloudSave(raw: Record<string, unknown>): boolean {
    const candidate = raw as unknown as SaveData;
    if (!candidate || !Array.isArray(candidate.cells) || candidate.cells.length !== GRID_SIZE * GRID_SIZE) {
      return false;
    }
    this.applySaveData(candidate);
    this.syncAllCellVisuals();
    this.syncDecorationVisuals();
    this.syncHabitatVisualStates();
    this.saveProgress(false);
    this.pushToast('تم تحميل مزرعتك السحابية بنجاح!', 'stage');
    this.emitSnapshot();
    return true;
  }

  public applyGiftCodeReward(reward: {
    code: string;
    coins: number;
    gems: number;
    xp: number;
    seeds: number;
  }): void {
    if (reward.coins > 0) {
      this.coins += reward.coins;
      this.totalEarned += reward.coins;
    }
    if (reward.gems > 0) this.gems += reward.gems;
    if (reward.xp > 0) this.addXp(reward.xp);
    if (reward.seeds > 0) {
      const unlocked = CROP_ORDER.filter((c) => CROPS[c].stageRequired <= this.stage);
      const top = unlocked[unlocked.length - 1] ?? 'wheat';
      this.seedPouches[top] += reward.seeds;
    }
    sound.playStageUpgrade();
    const parts: string[] = [];
    if (reward.coins > 0) parts.push(`+${reward.coins} عملة`);
    if (reward.gems > 0) parts.push(`+${reward.gems} جوهرة`);
    if (reward.xp > 0) parts.push(`+${reward.xp} خبرة`);
    if (reward.seeds > 0) parts.push(`+${reward.seeds} بذور`);
    this.pushToast(`تم تفعيل الكود ${reward.code}: ${parts.join(' · ')}`, 'golden');
    this.saveProgress(true);
    this.emitSnapshot();
  }

  private saveProgress(notifyCloud = true): void {
    try {
      const payload = this.exportSaveData();
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
      if (notifyCloud) {
        this.callbacks.onLocalSave?.();
      }
    } catch {
      // Storage full or unavailable
    }
  }

  // --- FARM GRID VISUALS ---

  private cellWorldPos(row: number, col: number): { x: number; z: number } {
    const offset = ((GRID_SIZE - 1) * CELL_SIZE) * 0.5;
    return {
      x: col * CELL_SIZE - offset,
      z: row * CELL_SIZE - offset,
    };
  }

  private buildFarmGridVisuals(): void {
    // Timber outer border edging around full 8x8 bed area
    const total = GRID_SIZE * CELL_SIZE + 0.45;
    const beamH = 0.24;
    const beamT = 0.26;
    const edges: Array<[number, number, number, number]> = [
      [0, -total * 0.5, total + beamT, beamT],
      [0, total * 0.5, total + beamT, beamT],
      [-total * 0.5, 0, beamT, total],
      [total * 0.5, 0, beamT, total],
    ];
    for (const [bx, bz, bw, bd] of edges) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(bw, beamH, bd), this.mats.woodDark);
      b.position.set(bx, beamH * 0.5, bz);
      b.receiveShadow = true;
      b.castShadow = true;
      this.scene.add(b);
    }

    const soilGeo = new THREE.BoxGeometry(CELL_SIZE - 0.16, 0.16, CELL_SIZE - 0.16);
    const frameGeo = new THREE.BoxGeometry(CELL_SIZE - 0.04, 0.1, CELL_SIZE - 0.04);
    const hitGeo = new THREE.BoxGeometry(CELL_SIZE, 0.65, CELL_SIZE);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const barBgGeo = new THREE.PlaneGeometry(1.12, 0.11);
    const barFillGeo = new THREE.PlaneGeometry(1.06, 0.075);
    const readyRingGeo = new THREE.RingGeometry(0.68, 0.78, 24);
    const readyRingMat = new THREE.MeshBasicMaterial({
      color: 0xe6b94c,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    for (let i = 0; i < this.cells.length; i++) {
      const cell = this.cells[i];
      const { x, z } = this.cellWorldPos(cell.row, cell.col);
      const group = new THREE.Group();
      group.position.set(x, 0, z);

      const soilMat = new THREE.MeshStandardMaterial({
        map: this.textures.soilDryMap,
        normalMap: this.textures.soilNormal,
        roughnessMap: this.textures.soilRoughness,
        roughness: 0.94,
        metalness: 0.0,
      });
      const soilMesh = new THREE.Mesh(soilGeo, soilMat);
      soilMesh.position.y = 0.08;
      soilMesh.receiveShadow = true;
      group.add(soilMesh);

      const frameMesh = new THREE.Mesh(frameGeo, this.mats.wood);
      frameMesh.position.y = 0.04;
      frameMesh.receiveShadow = true;
      group.add(frameMesh);

      const cropHolder = new THREE.Group();
      cropHolder.position.y = 0.15;
      group.add(cropHolder);

      // Subtle growth progress strip hovering at plot front edge
      const progressBarBg = new THREE.Mesh(
        barBgGeo,
        new THREE.MeshBasicMaterial({ color: 0x161914, transparent: true, opacity: 0.72, depthWrite: false }),
      );
      progressBarBg.rotation.x = -Math.PI * 0.35;
      progressBarBg.position.set(0, 0.25, 0.76);
      progressBarBg.visible = false;
      group.add(progressBarBg);

      const progressBarFill = new THREE.Mesh(
        barFillGeo,
        new THREE.MeshBasicMaterial({ color: 0x7ab362, depthWrite: false }),
      );
      progressBarFill.rotation.x = -Math.PI * 0.35;
      progressBarFill.position.set(0, 0.258, 0.762);
      progressBarFill.visible = false;
      group.add(progressBarFill);

      // Soft pulsing-free golden indicator ring when harvest-ready
      const readyRing = new THREE.Mesh(readyRingGeo, readyRingMat);
      readyRing.rotation.x = -Math.PI * 0.5;
      readyRing.position.y = 0.18;
      readyRing.visible = false;
      group.add(readyRing);

      // Dedicated invisible raycast proxy box
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.y = 0.3;
      hitMesh.userData.cellIndex = i;
      group.add(hitMesh);
      this.cellHitMeshes.push(hitMesh);

      this.scene.add(group);
      this.cellVisuals.push({
        group,
        hitMesh,
        soilMesh,
        soilMat,
        frameMesh,
        cropHolder,
        cropFormKey: '',
        progressBarBg,
        progressBarFill,
        readyRing,
        popScale: 1,
      });
    }

    // Crisp selection hover outline frame
    const hoverGeo = new THREE.RingGeometry(CELL_SIZE * 0.44, CELL_SIZE * 0.5, 4);
    hoverGeo.rotateZ(Math.PI * 0.25);
    this.hoverIndicator = new THREE.Mesh(
      hoverGeo,
      new THREE.MeshBasicMaterial({
        color: 0xf4c855,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      }),
    );
    this.hoverIndicator.rotation.x = -Math.PI * 0.5;
    this.hoverIndicator.position.y = 0.22;
    this.hoverIndicator.visible = false;
    this.scene.add(this.hoverIndicator);
  }

  private syncCellVisual(i: number): void {
    const cell = this.cells[i];
    const vis = this.cellVisuals[i];
    if (!vis) return;

    const prevMap = vis.soilMat.map;
    const prevNormal = vis.soilMat.normalMap;

    if (cell.status === 'locked') {
      vis.soilMat.map = this.textures.grassMap;
      vis.soilMat.normalMap = this.textures.grassNormal;
      vis.soilMat.color.setHex(0x889977);
      vis.soilMat.roughness = 0.96;
      vis.soilMesh.scale.y = 0.45;
      vis.frameMesh.visible = false;
    } else if (cell.status === 'empty') {
      vis.soilMat.map = this.textures.grassMap;
      vis.soilMat.normalMap = this.textures.grassNormal;
      vis.soilMat.color.setHex(0x9fb085);
      vis.soilMat.roughness = 0.94;
      vis.soilMesh.scale.y = 0.65;
      vis.frameMesh.visible = true;
    } else {
      vis.soilMat.map = cell.watered ? this.textures.soilWetMap : this.textures.soilDryMap;
      vis.soilMat.normalMap = this.textures.soilNormal;
      vis.soilMat.color.setHex(0xffffff);
      vis.soilMat.roughness = cell.watered ? 0.52 : 0.94;
      vis.soilMesh.scale.y = 1.0;
      vis.frameMesh.visible = true;
    }
    if (vis.soilMat.map !== prevMap || vis.soilMat.normalMap !== prevNormal) {
      vis.soilMat.needsUpdate = true;
    }

    // Update 3D crop model ONLY when growth form or crop changes
    const targetKey = cell.cropId ? `${cell.cropId}:${cell.visualForm}` : '';
    if (vis.cropFormKey !== targetKey) {
      while (vis.cropHolder.children.length > 0) {
        vis.cropHolder.remove(vis.cropHolder.children[0]);
      }
      vis.cropFormKey = targetKey;
      if (cell.cropId) {
        const mesh = this.factory.createCropMesh(cell.cropId, cell.visualForm);
        mesh.rotation.y = cell.rotationJitter;
        mesh.scale.setScalar(cell.scaleJitter);
        vis.cropHolder.add(mesh);
        vis.popScale = 0.6;
      }
    }

    const isGrowing = cell.status === 'planted' || cell.status === 'growing';
    vis.progressBarBg.visible = isGrowing;
    vis.progressBarFill.visible = isGrowing;
    if (isGrowing) {
      const p = THREE.MathUtils.clamp(cell.growthProgress, 0.05, 1);
      vis.progressBarFill.scale.x = p;
      vis.progressBarFill.position.x = -0.53 * (1 - p);
      (vis.progressBarFill.material as THREE.MeshBasicMaterial).color.setHex(
        cell.watered ? 0x5ca9d6 : 0x7ab362,
      );
    }

    vis.readyRing.visible = cell.status === 'ready';
  }

  private syncAllCellVisuals(): void {
    for (let i = 0; i < this.cells.length; i++) {
      this.syncCellVisual(i);
    }
    this.syncCoopVisuals();
  }

  private syncCoopVisuals(): void {
    const chickenReady = this.livestock.chickens?.readyCount ?? 0;
    for (let i = 0; i < this.coopEggMeshes.length; i++) {
      this.coopEggMeshes[i].visible = i < chickenReady;
    }
    this.syncLivestockBeacons();
  }

  private buildDecorations(): void {
    const groups = buildDecorationMeshes(this.mats);
    this.decorationGroups = groups;
    for (const g of Object.values(groups)) {
      this.scene.add(g);
    }
  }

  private syncDecorationVisuals(): void {
    for (const id of Object.keys(this.decorationGroups) as DecorationId[]) {
      const g = this.decorationGroups[id];
      if (g) g.visible = this.ownedDecorations.includes(id);
    }
  }

  private buildHabitatBadges(): void {
    const kinds: HabitatBadgeKind[] = ['ready', 'hungry', 'care'];
    for (const k of kinds) {
      const tex = createHabitatBadgeTexture(k);
      if (tex) this.badgeTextures[k] = tex;
    }
    const representativeCenters: Array<[LivestockId, [number, number, number]]> = [
      ['chickens', [15.2, 3.6, 1.4]],
      ['ducks', [15.8, 3.2, 12.6]],
      ['rabbits', [18.5, 3.2, -5.0]],
      ['sheep', [-17.8, 3.4, -14.2]],
      ['pigeons', [12.5, 8.2, -14.8]],
      ['bees', [-15.5, 3.4, 5.5]],
      ['cattle', [-16.5, 3.9, 13.5]],
      ['camels', [25.2, 4.4, 3.2]],
      ['buffalo', [-24.5, 3.6, 16.5]],
      ['peacock', [7.5, 3.2, 19.5]],
      ['gazelle', [-25.8, 3.4, -4.5]],
      ['shrimp', [23.8, 2.8, 15.8]],
      ['ostrich', [27.5, 4.3, -10.8]],
      ['arabian_horse', [-11.0, 4.6, -24.5]],
    ];
    for (const [id, [bx, by, bz]] of representativeCenters) {
      const mat = new THREE.SpriteMaterial({
        map: this.badgeTextures.ready,
        transparent: true,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(bx, by, bz);
      sprite.scale.set(1.25, 1.25, 1);
      sprite.visible = false;
      this.scene.add(sprite);
      this.habitatBadges[id] = { sprite, kind: 'none' };
    }
  }

  private syncHabitatBadges(): void {
    const groups: Partial<Record<LivestockId, LivestockId[]>> = {
      chickens: ['chickens'],
      ducks: ['ducks', 'geese', 'fish_pond'],
      rabbits: ['rabbits', 'quails', 'turkeys'],
      sheep: ['sheep', 'goats'],
      pigeons: ['pigeons'],
      bees: ['bees'],
      cattle: ['cattle'],
      camels: ['camels'],
      buffalo: ['buffalo'],
      peacock: ['peacock'],
      gazelle: ['gazelle'],
      shrimp: ['shrimp'],
      ostrich: ['ostrich'],
      arabian_horse: ['arabian_horse'],
    };
    for (const repId of Object.keys(this.habitatBadges) as LivestockId[]) {
      const entry = this.habitatBadges[repId];
      if (!entry) continue;
      const members = groups[repId] ?? [repId];
      let badge: HabitatBadgeKind = 'none';
      for (const m of members) {
        const st = this.livestock[m];
        if (!st || !st.unlocked) continue;
        if (st.readyCount > 0) {
          badge = 'ready';
          break;
        }
        if (!st.fed && badge === 'none') badge = 'hungry';
        else if (st.care < 60 && badge === 'none') badge = 'care';
      }
      entry.sprite.visible = badge !== 'none';
      if (badge !== 'none' && entry.kind !== badge && this.badgeTextures[badge]) {
        entry.kind = badge;
        entry.sprite.material.map = this.badgeTextures[badge] ?? null;
        entry.sprite.material.needsUpdate = true;
      }
    }
  }

  private buildRainSystem(): void {
    const drops = 260;
    const pos = new Float32Array(drops * 6);
    for (let i = 0; i < drops; i++) {
      const x = (Math.random() - 0.5) * 44;
      const y = Math.random() * 24 + 2;
      const z = (Math.random() - 0.5) * 44;
      pos[i * 6] = x;
      pos[i * 6 + 1] = y;
      pos[i * 6 + 2] = z;
      pos[i * 6 + 3] = x - 0.08;
      pos[i * 6 + 4] = y - 0.85;
      pos[i * 6 + 5] = z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.LineBasicMaterial({
      color: 0xaad4f5,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const lines = new THREE.LineSegments(geo, mat);
    lines.visible = false;
    this.rainPositions = pos;
    this.rainLines = lines;
    this.scene.add(lines);
  }

  private spawnPopup(x: number, y: number, z: number, text: string, color = '#f6e3a8'): void {
    const id = this.nextPopupId++;
    this.rawPopups.push({
      id,
      text,
      color,
      worldPos: new THREE.Vector3(x, y, z),
      age: 0,
      maxAge: 1.15,
    });
    if (this.rawPopups.length > 14) {
      this.rawPopups.shift();
    }
  }

  private projectPopups(): FloatingPopup[] {
    if (this.rawPopups.length === 0) return [];
    const w = this.container.clientWidth || 1;
    const h = this.container.clientHeight || 1;
    const out: FloatingPopup[] = [];
    for (const p of this.rawPopups) {
      _vec3.copy(p.worldPos);
      _vec3.y += p.age * 1.6;
      _vec3.project(this.camera);
      if (_vec3.z > 1) continue;
      out.push({
        id: p.id,
        text: p.text,
        color: p.color,
        x: (_vec3.x * 0.5 + 0.5) * w,
        y: (-_vec3.y * 0.5 + 0.5) * h,
        progress: Math.min(1, p.age / p.maxAge),
      });
    }
    return out;
  }

  private getAchievementProgressMap(): Record<AchievementId, number> {
    return {
      first_harvest: this.totalHarvests,
      harvest_100: this.totalHarvests,
      golden_5: this.goldenHarvests,
      orders_20: this.totalOrdersFulfilled,
      craft_15: this.totalCrafted,
      care_25: this.totalCareActions,
      barn_lv3: this.barnLevel,
      decor_3: this.ownedDecorations.length,
      stage_8: this.stage,
      stage_16: this.stage,
    };
  }

  private getAnimalCallKind(id: LivestockId): 'bird' | 'mammal' | 'water' | 'bee' {
    if (id === 'fish_pond' || id === 'shrimp') return 'water';
    if (id === 'bees') return 'bee';
    if (
      id === 'chickens' ||
      id === 'ducks' ||
      id === 'quails' ||
      id === 'pigeons' ||
      id === 'geese' ||
      id === 'turkeys' ||
      id === 'peacock' ||
      id === 'ostrich'
    ) {
      return 'bird';
    }
    return 'mammal';
  }

  private syncLivestockBeacons(): void {
    for (const id of Object.keys(this.livestockIndicators) as LivestockId[]) {
      const beacon = this.livestockIndicators[id];
      if (!beacon) continue;
      if (id === 'fish_pond') {
        const pondAnyReady =
          (this.livestock.fish_pond?.unlocked && this.livestock.fish_pond.readyCount > 0) ||
          (this.livestock.ducks?.unlocked && this.livestock.ducks.readyCount > 0) ||
          (this.livestock.geese?.unlocked && this.livestock.geese.readyCount > 0);
        beacon.visible = Boolean(pondAnyReady);
      } else {
        const st = this.livestock[id];
        beacon.visible = Boolean(st && st.unlocked && st.readyCount > 0);
      }
    }
    this.syncHabitatBadges();
    this.syncHabitatVisualStates();
  }

  private getGrayscaleMaterial(orig: THREE.Material): THREE.Material {
    const cached = this.grayscaleMatCache.get(orig);
    if (cached) return cached;
    const cloned = orig.clone();
    const std = cloned as THREE.MeshStandardMaterial;
    if (std.color) {
      const lum = std.color.r * 0.299 + std.color.g * 0.587 + std.color.b * 0.114;
      const tone = 0.16 + lum * 0.55;
      std.color.setRGB(tone, tone, tone);
    }
    if ('emissive' in std && std.emissive) {
      std.emissive.setHex(0x000000);
    }
    if (typeof std.roughness === 'number') {
      std.roughness = 0.96;
    }
    if (typeof std.metalness === 'number') {
      std.metalness = 0.0;
    }
    if (std.map) {
      // Remove bright color map on locked stone silhouette so it reads purely monochrome
      std.map = null;
    }
    cloned.needsUpdate = true;
    this.grayscaleMatCache.set(orig, cloned);
    return cloned;
  }

  private syncHabitatVisualStates(): void {
    const indicatorSet = new Set<THREE.Object3D>(
      Object.values(this.livestockIndicators).filter(Boolean) as THREE.Object3D[],
    );
    for (const obj of this.livestockHitMeshes) {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh || indicatorSet.has(mesh)) continue;
      const lid = mesh.userData.livestockId as LivestockId | undefined;
      if (!lid || !this.livestock[lid]) continue;
      // Preserve pond shared water surface when ducks (stage 1) are unlocked
      if (mesh === this.pondWaterMesh) continue;

      if (!this.origMaterials.has(mesh)) {
        this.origMaterials.set(mesh, mesh.material);
      }
      const orig = this.origMaterials.get(mesh)!;
      if (this.livestock[lid].unlocked) {
        if (mesh.material !== orig) mesh.material = orig;
      } else {
        const gray = Array.isArray(orig)
          ? orig.map((m) => this.getGrayscaleMaterial(m))
          : this.getGrayscaleMaterial(orig);
        if (mesh.material !== gray) mesh.material = gray;
      }
    }
  }

  // --- ORDER GENERATION ---

  private generateOrder(forceItem?: ItemId, forceQty?: number): OrderState {
    const eligibleCustomers = CUSTOMERS.filter((c) => c.minStage <= this.stage);
    const customer = eligibleCustomers[Math.floor(Math.random() * eligibleCustomers.length)];

    let itemId: ItemId;
    if (forceItem) {
      itemId = forceItem;
    } else {
      const ownedAnimalItems = new Set<ItemId>();
      for (const lid of LIVESTOCK_ORDER) {
        if (this.livestock[lid]?.unlocked) {
          for (const y of LIVESTOCK[lid].yields) {
            ownedAnimalItems.add(y.itemId);
          }
        }
      }
      const unlockedItems = ITEM_ORDER.filter((id) => {
        const def = ITEMS[id];
        if (def.stageRequired > this.stage) return false;
        if (def.category === 'animal') return ownedAnimalItems.has(id);
        if (def.category === 'crafted') {
          const rec = RECIPE_BY_ID[id as ProductId];
          if (rec) {
            for (const ing of rec.ingredients) {
              if (ITEMS[ing.itemId]?.category === 'animal' && !ownedAnimalItems.has(ing.itemId)) {
                return false;
              }
            }
          }
        }
        return true;
      });
      // Slight bias toward crafted products at higher stages
      const crafted = unlockedItems.filter((id) => ITEMS[id].category === 'crafted');
      if (crafted.length > 0 && Math.random() < 0.42) {
        itemId = crafted[Math.floor(Math.random() * crafted.length)];
      } else {
        itemId = unlockedItems[Math.floor(Math.random() * unlockedItems.length)];
      }
    }

    const def = ITEMS[itemId];
    const mastery = getMasteryBonuses(this.stage);
    const quantity =
      forceQty ??
      (def.category === 'crafted'
        ? 1 + (this.stage >= 6 && Math.random() < 0.45 ? 1 : 0) + (this.stage >= 12 && Math.random() < 0.35 ? 1 : 0)
        : 3 + Math.floor(Math.random() * (this.stage >= 8 ? 4 : this.stage >= 4 ? 3 : 2)));

    const cartMult = this.upgrades.merchant_cart ? 1.15 : 1.0;
    let rewardCoins = Math.round(
      def.sellPrice * quantity * 1.18 * mastery.sellMult * cartMult + 8 * this.stage,
    );
    let rewardXp =
      (def.category === 'crafted' ? 16 : def.category === 'animal' ? 11 : 8) +
      Math.floor(this.stage * 2.2) +
      quantity * 2;
    const timeLimit = def.category === 'crafted' ? 260 : 200;

    // Order rewards are STRICTLY exclusive: either coins OR a limited daily free seed (never both).
    this.ensureDailyState();
    let bonusSeed: { cropId: CropId; qty: number } | undefined;
    if (!forceItem && Math.random() < 0.22) {
      const eligibleCrops = CROP_ORDER.filter(
        (c) =>
          CROPS[c].stageRequired <= this.stage &&
          (this.dailyFreeSeedsUsed[c] ?? 0) < getDailyFreeSeedLimit(c),
      );
      if (eligibleCrops.length > 0) {
        const cropId = eligibleCrops[Math.floor(Math.random() * eligibleCrops.length)];
        bonusSeed = { cropId, qty: 1 };
        rewardCoins = 0;
        rewardXp = Math.max(6, Math.round(rewardXp * 0.75));
      }
    }

    return {
      id: `ord_${this.nextOrderId++}`,
      customerName: customer.name,
      customerRole: customer.role,
      itemId,
      quantity,
      rewardCoins,
      rewardXp,
      bonusSeed,
      timeLeft: timeLimit,
      timeLimit,
      stageTier: this.stage,
    };
  }

  // --- PLAYER ACTIONS ---

  public startGame(): void {
    this.phase = 'playing';
    this.setCameraPreset('overview');
    sound.playCoin();
    sound.startAmbient();
    this.emitSnapshot();
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
    }
    this.emitSnapshot();
  }

  public dismissVictory(): void {
    this.victoryDismissed = true;
    this.phase = 'playing';
    this.emitSnapshot();
  }

  public resetFarm(): void {
    localStorage.removeItem(SAVE_KEY);
    this.setupFreshFarm();
    this.syncAllCellVisuals();
    this.syncDecorationVisuals();
    this.syncHabitatVisualStates();
    this.phase = 'playing';
    this.setCameraPreset('overview');
    this.pushToast('تم بدء مزرعة جديدة بنجاح.', 'info');
    this.emitSnapshot();
  }

  public setTool(tool: ToolId): void {
    this.activeTool = tool;
    this.emitSnapshot();
  }

  public setSelectedSeed(cropId: CropId): void {
    if (CROPS[cropId].stageRequired > this.stage) return;
    this.selectedSeed = cropId;
    if (this.activeTool !== 'smart') {
      this.activeTool = 'smart';
    }
    this.emitSnapshot();
  }

  public setTimePreset(preset: TimePreset): void {
    this.timePreset = preset;
    if (preset === 'morning') this.timeOfDay = 0.34;
    if (preset === 'golden') this.timeOfDay = 0.72;
    if (preset === 'night') this.timeOfDay = 0.04;
    this.updateLighting(0);
    this.emitSnapshot();
  }

  private loadInitialQuality(): GraphicsQuality {
    try {
      const saved = localStorage.getItem(QUALITY_KEY);
      if (saved === 'fast' || saved === 'high') return saved;
    } catch {
      // Ignore storage access errors
    }
    return this.isTouchDevice || this.isSoftwareGl ? 'fast' : 'high';
  }

  private getMaxPixelRatio(): number {
    if (this.isSoftwareGl || this.graphicsQuality === 'fast') return 1;
    return this.isTouchDevice ? 1.35 : 2;
  }

  private applyGraphicsQuality(resize = true): void {
    const isFast = this.graphicsQuality === 'fast';
    const maxPixelRatio = this.getMaxPixelRatio();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPixelRatio));
    if (resize) {
      const w = Math.max(this.container.clientWidth, 1);
      const h = Math.max(this.container.clientHeight, 1);
      this.renderer.setSize(w, h);
    }

    const shadowsOn = !this.isSoftwareGl && !isFast;
    this.renderer.shadowMap.enabled = shadowsOn;
    this.sunLight.castShadow = shadowsOn;
    this.renderer.shadowMap.needsUpdate = true;

    if (this.grassMesh) {
      this.grassMesh.count = isFast
        ? Math.min(240, this.baseGrassCount)
        : this.baseGrassCount;
      this.grassMesh.receiveShadow = shadowsOn;
    }
    if (this.flowerMesh) {
      this.flowerMesh.count = isFast
        ? Math.min(48, this.baseFlowerCount)
        : this.baseFlowerCount;
    }
    if (this.fireflies) {
      this.fireflies.visible = !isFast;
    }
    this.updateLighting(0);
  }

  public setGraphicsQuality(quality: GraphicsQuality): void {
    if (this.graphicsQuality === quality) return;
    this.graphicsQuality = quality;
    try {
      localStorage.setItem(QUALITY_KEY, quality);
    } catch {
      // Ignore storage access errors
    }
    this.applyGraphicsQuality(true);
    this.pushToast(
      quality === 'fast'
        ? 'تم تفعيل الوضع السريع للتابلت والأجهزة الخفيفة'
        : 'تم تفعيل وضع الجودة العالية',
      'info',
    );
    this.emitSnapshot();
  }

  public toggleGraphicsQuality(): void {
    this.setGraphicsQuality(this.graphicsQuality === 'fast' ? 'high' : 'fast');
  }

  public setSpeedMultiplier(mult: 1 | 2 | 4): void {
    this.speedMultiplier = mult;
    this.emitSnapshot();
  }

  public toggleMute(): void {
    sound.toggleMute();
    this.emitSnapshot();
  }

  public toggleAmbient(): void {
    sound.toggleAmbient();
    this.emitSnapshot();
  }

  public toggleWeather(): void {
    this.weather = this.weather === 'rain' ? 'clear' : 'rain';
    this.weatherTimer = this.weather === 'rain' ? 50 : 110;
    if (this.weather === 'rain') {
      this.pushToast('هطول مطر خفيف! الحقول تُروى تلقائياً.', 'info');
      this.waterAllPlanted();
    } else {
      this.pushToast('انقشع المطر وعادت الشمس الدافئة.', 'info');
    }
    this.emitSnapshot();
  }

  public selectHabitat(id: LivestockId | null): void {
    this.selectedHabitat = id;
    this.emitSnapshot();
  }

  public dismissTutorial(): void {
    this.tutorialStep = 4;
    this.saveProgress();
    this.emitSnapshot();
  }

  public buyDecoration(id: DecorationId): void {
    if (this.ownedDecorations.includes(id)) return;
    const def = DECORATIONS.find((d) => d.id === id);
    if (!def) return;
    if (def.coinCost > 0 && this.coins < def.coinCost) {
      sound.playError();
      this.pushToast(`تحتاج إلى ${def.coinCost.toLocaleString()} عملة لشراء ${def.name}.`, 'warn');
      return;
    }
    if (def.gemCost > 0 && this.gems < def.gemCost) {
      sound.playError();
      this.pushToast(`تحتاج إلى ${def.gemCost} جوهرة لشراء ${def.name}.`, 'warn');
      return;
    }
    this.coins -= def.coinCost;
    this.gems -= def.gemCost;
    this.ownedDecorations.push(id);
    this.addXp(def.xpReward);
    this.syncDecorationVisuals();
    sound.playStageUpgrade();
    this.pushToast(`تم وضع ${def.name} في مزرعتك! +${def.xpReward} خبرة`, 'golden');
    this.saveProgress();
    this.emitSnapshot();
  }

  public upgradeStation(stationId: StationId): void {
    const cur = this.stationLevels[stationId] ?? 1;
    if (cur >= 3) return;
    const cost = getStationUpgradeCost(stationId, cur);
    if (this.coins < cost) {
      sound.playError();
      this.pushToast(`تحتاج إلى ${cost.toLocaleString()} عملة لترقية هذه المنشأة.`, 'warn');
      return;
    }
    this.coins -= cost;
    this.stationLevels[stationId] = cur + 1;
    this.addXp(35 * cur);
    sound.playStageUpgrade();
    this.pushToast(`تمت ترقية المنشأة إلى المستوى ${cur + 1}! (+20% سرعة)`, 'stage');
    this.saveProgress();
    this.emitSnapshot();
  }

  public upgradeLivestockHerd(id: LivestockId): void {
    const st = this.livestock[id];
    const def = LIVESTOCK[id];
    if (!st || !st.unlocked || !def) return;
    const cur = st.herdLevel ?? 1;
    if (cur >= 3) return;
    const cost = getHerdUpgradeCost(id, cur);
    if (this.coins < cost) {
      sound.playError();
      this.pushToast(`تحتاج إلى ${cost.toLocaleString()} عملة لتوسعة قطيع ${def.name}.`, 'warn');
      return;
    }
    this.coins -= cost;
    st.herdLevel = cur + 1;
    this.addXp(30 * cur);
    const [bx, by, bz] = this.getHabitatCenter(id);
    this.spawnBurst(bx, by, bz, 0xf2c855, 12);
    this.spawnPopup(bx, by + 1.1, bz, `قطيع مستوى ${cur + 1}`, '#f6d67a');
    sound.playStageUpgrade();
    this.pushToast(`تمت توسعة ${def.name} للمستوى ${cur + 1}! (سعة وإنتاج أكبر)`, 'stage');
    this.saveProgress();
    this.emitSnapshot();
  }

  public claimAchievement(id: AchievementId): void {
    if (this.claimedAchievements.includes(id)) return;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return;
    const prog = this.getAchievementProgressMap()[id] ?? 0;
    if (prog < def.target) return;
    this.claimedAchievements.push(id);
    this.coins += def.rewardCoins;
    this.totalEarned += def.rewardCoins;
    this.gems += def.rewardGems;
    sound.playStageUpgrade();
    this.pushToast(
      `وسام "${def.title}": +${def.rewardCoins} عملة و+${def.rewardGems} جوهرة!`,
      'golden',
    );
    this.saveProgress();
    this.emitSnapshot();
  }

  public applyFriendGift(itemKind: 'wheat' | 'egg' | 'coins', qty: number, fromName: string): void {
    if (itemKind === 'coins') {
      this.coins += qty;
      this.totalEarned += qty;
    } else {
      this.inventory[itemKind] = (this.inventory[itemKind] ?? 0) + qty;
    }
    sound.playOrderComplete();
    this.pushToast(`استلمت هدية من ${fromName}! (+${qty} ${itemKind === 'coins' ? 'عملة' : ITEMS[itemKind].name})`, 'golden');
    this.saveProgress();
    this.emitSnapshot();
  }

  public setCameraPreset(preset: CameraPreset): void {
    if (preset === 'overview') {
      this.cameraPosGoal = new THREE.Vector3(24.5, 20.5, 30.0);
      this.cameraTargetGoal = new THREE.Vector3(0.8, 0.8, -0.5);
    } else if (preset === 'fields') {
      this.cameraPosGoal = new THREE.Vector3(0, 15.5, 16.5);
      this.cameraTargetGoal = new THREE.Vector3(0, 0.3, 0);
    } else if (preset === 'workshop') {
      this.cameraPosGoal = new THREE.Vector3(-4.5, 8.2, 8.8);
      this.cameraTargetGoal = new THREE.Vector3(-15.0, 2.1, -1.6);
    } else if (preset === 'coop') {
      this.cameraPosGoal = new THREE.Vector3(9.2, 7.6, 8.4);
      this.cameraTargetGoal = new THREE.Vector3(17.2, 1.0, -2.0);
    } else if (preset === 'pond') {
      this.cameraPosGoal = new THREE.Vector3(8.0, 8.5, 22.8);
      this.cameraTargetGoal = new THREE.Vector3(15.8, 0.6, 12.6);
    } else if (preset === 'cattle') {
      this.cameraPosGoal = new THREE.Vector3(-8.2, 8.2, 23.6);
      this.cameraTargetGoal = new THREE.Vector3(-16.5, 1.2, 13.5);
    } else if (preset === 'sheep') {
      this.cameraPosGoal = new THREE.Vector3(-9.0, 8.2, -5.2);
      this.cameraTargetGoal = new THREE.Vector3(-17.8, 1.0, -14.2);
    } else if (preset === 'pigeons') {
      this.cameraPosGoal = new THREE.Vector3(21.2, 10.6, -6.2);
      this.cameraTargetGoal = new THREE.Vector3(12.5, 4.5, -14.8);
    } else if (preset === 'oasis') {
      this.cameraPosGoal = new THREE.Vector3(18.5, 8.2, 13.5);
      this.cameraTargetGoal = new THREE.Vector3(25.2, 1.5, 3.2);
    }
  }

  public harvestAllReady(): void {
    let count = 0;
    let goldenFound = 0;
    let hitFull = false;
    for (let i = 0; i < this.cells.length; i++) {
      if (this.cells[i].status === 'ready') {
        if (this.getBarnUsed() >= this.barnCapacity) {
          hitFull = true;
          break;
        }
        if (this.cells[i].isGolden) goldenFound++;
        this.harvestCell(i, true);
        count++;
      }
    }
    if (count > 0) {
      sound.playHarvest(goldenFound > 0);
      this.pushToast(
        hitFull
          ? `تم حصاد ${count} مربعات ثم امتلأ المخزن! بِع أو وسّع المخزن.`
          : goldenFound > 0
            ? `تم حصاد ${count} مربعات (${goldenFound} ذهبية نادرة!).`
            : `تم حصاد ${count} مربعات.`,
        hitFull ? 'warn' : goldenFound > 0 ? 'golden' : 'harvest',
      );
      this.saveProgress();
      this.emitSnapshot();
    } else if (hitFull) {
      sound.playError();
      this.pushToast('المخزن ممتلئ! بِع بعض المنتجات أو وسّع المخزن.', 'warn');
    } else {
      this.pushToast('لا توجد محاصيل ناضجة للحصاد حالياً.', 'info');
    }
  }

  public waterAllPlanted(): void {
    let watered = 0;
    for (let i = 0; i < this.cells.length; i++) {
      const c = this.cells[i];
      if ((c.status === 'planted' || c.status === 'growing') && !c.watered) {
        c.watered = true;
        c.waterTimer = 75;
        this.syncCellVisual(i);
        watered++;
      }
    }
    if (watered > 0) {
      sound.playWater();
      this.pushToast(`تم ري ${watered} مربعات (نمو أسرع 1.55×).`, 'info');
      this.emitSnapshot();
    }
  }

  public upgradeBarnWithCoins(): void {
    if (this.barnCapacity >= 500) return;
    const cost = this.getBarnUpgradeCost();
    if (this.coins < cost) {
      sound.playError();
      this.pushToast(`تحتاج إلى ${cost.toLocaleString()} عملة لتوسعة المخزن.`, 'warn');
      return;
    }
    this.coins -= cost;
    this.barnLevel += 1;
    this.barnCapacity = Math.min(500, this.barnCapacity + 15);
    sound.playStageUpgrade();
    this.pushToast(`تمت توسعة المخزن إلى ${this.barnCapacity} خانة!`, 'stage');
    this.saveProgress();
    this.emitSnapshot();
  }

  public upgradeBarnWithGems(): void {
    if (this.barnCapacity >= 500) return;
    const cost = this.getBarnGemCost();
    if (this.gems < cost) {
      sound.playError();
      this.pushToast(`تحتاج إلى ${cost} جوهرة لتوسعة المخزن فوراً.`, 'warn');
      return;
    }
    this.gems -= cost;
    this.barnLevel += 1;
    this.barnCapacity = Math.min(500, this.barnCapacity + 15);
    sound.playStageUpgrade();
    this.pushToast(`تمت توسعة المخزن إلى ${this.barnCapacity} خانة!`, 'golden');
    this.saveProgress();
    this.emitSnapshot();
  }

  public speedUpCrops(): void {
    const cost = 4;
    const hasGrowing = this.cells.some((c) => c.cropId && c.status !== 'ready');
    if (!hasGrowing) {
      this.pushToast('لا توجد محاصيل قيد النمو لتسريعها.', 'info');
      return;
    }
    if (this.gems < cost) {
      sound.playError();
      this.pushToast(`تحتاج إلى ${cost} جواهر لتسريع المحاصيل.`, 'warn');
      return;
    }
    this.gems -= cost;
    for (let i = 0; i < this.cells.length; i++) {
      const c = this.cells[i];
      if (c.cropId && c.status !== 'ready') {
        c.growthProgress = 1;
        c.status = 'ready';
        c.visualForm = c.isGolden ? 'golden' : 'fruiting';
        this.syncCellVisual(i);
      }
    }
    sound.playStageUpgrade();
    this.pushToast('نضجت جميع المحاصيل فوراً!', 'golden');
    this.saveProgress();
    this.emitSnapshot();
  }

  public speedUpAllTimers(): void {
    const cost = 6;
    if (this.gems < cost) {
      sound.playError();
      this.pushToast(`تحتاج إلى ${cost} جواهر لتسريع المزرعة بالكامل.`, 'warn');
      return;
    }
    this.gems -= cost;
    for (let i = 0; i < this.cells.length; i++) {
      const c = this.cells[i];
      if (c.cropId && c.status !== 'ready') {
        c.growthProgress = 1;
        c.status = 'ready';
        c.visualForm = c.isGolden ? 'golden' : 'fruiting';
        this.syncCellVisual(i);
      }
    }
    for (const s of this.craftingSlots) {
      if (s.recipeId && !s.ready) {
        s.elapsed = s.duration;
        s.progress = 1;
        s.ready = true;
      }
    }
    for (const id of LIVESTOCK_ORDER) {
      const st = this.livestock[id];
      const def = LIVESTOCK[id];
      if (st && st.unlocked && st.readyCount < def.maxStored) {
        st.readyCount = def.maxStored;
        st.progress = 1;
        st.elapsed = 0;
      }
    }
    this.syncCoopVisuals();
    sound.playStageUpgrade();
    this.pushToast('جهزت جميع المحاصيل والورشة والحيوانات فوراً!', 'golden');
    this.saveProgress();
    this.emitSnapshot();
  }

  public buyCoinsPack(pack: 'small' | 'large'): void {
    const cost = pack === 'small' ? 8 : 20;
    const gain = pack === 'small' ? 450 : 1300;
    if (this.gems < cost) {
      sound.playError();
      this.pushToast(`تحتاج إلى ${cost} جوهرة لشراء هذه الحزمة.`, 'warn');
      return;
    }
    this.gems -= cost;
    this.coins += gain;
    this.totalEarned += gain;
    sound.playCoin();
    this.pushToast(`تم شراء +${gain.toLocaleString()} عملة!`, 'golden');
    this.saveProgress();
    this.emitSnapshot();
  }

  public buySeedPack(): void {
    const cost = 7;
    if (this.gems < cost) {
      sound.playError();
      this.pushToast(`تحتاج إلى ${cost} جواهر لشراء حزمة البذور.`, 'warn');
      return;
    }
    this.gems -= cost;
    const unlocked = CROP_ORDER.filter((c) => CROPS[c].stageRequired <= this.stage);
    const chosen = unlocked.slice(-2);
    for (const cid of chosen) {
      this.seedPouches[cid] += 2;
    }
    sound.playHarvest(true);
    this.pushToast('تم إضافة +2 بذور لأحدث محصولين مفتوحين!', 'golden');
    this.saveProgress();
    this.emitSnapshot();
  }

  public buyPermanentUpgrade(id: PermanentUpgradeId): void {
    if (this.upgrades[id]) {
      this.pushToast('هذه الترقية مفعّلة لديك بالفعل!', 'info');
      return;
    }
    const prices: Record<PermanentUpgradeId, number> = {
      feed_mill: 18,
      lucky_pond: 25,
      merchant_cart: 30,
    };
    const names: Record<PermanentUpgradeId, string> = {
      feed_mill: 'معمل العلف الذكي (-30% تكلفة العلف)',
      lucky_pond: 'بركة الحظ الذهبي (+5% فرصة ذهبية)',
      merchant_cart: 'عربة التاجر (+15% أرباح الطلبات)',
    };
    const cost = prices[id];
    if (this.gems < cost) {
      sound.playError();
      this.pushToast(`تحتاج إلى ${cost} جوهرة لشراء هذه الترقية.`, 'warn');
      return;
    }
    this.gems -= cost;
    this.upgrades[id] = true;
    sound.playStageUpgrade();
    this.pushToast(`تم تفعيل ${names[id]} دائماً!`, 'golden');
    this.saveProgress();
    this.emitSnapshot();
  }

  public claimDailyLogin(): void {
    const today = todayKey();
    if (this.lastLoginDate === today) {
      this.pushToast('استلمت مكافأة اليوم بالفعل، عُد غداً!', 'info');
      return;
    }
    if (!this.areAllDailyQuestsDone()) {
      sound.playError();
      this.pushToast('أكمل جميع المهام اليومية الثلاث أولاً لاستلام المكافأة اليومية.', 'warn');
      return;
    }
    const preview = this.getNextLoginRewardPreview();
    this.lastLoginDate = today;
    this.loginStreak = preview.streak;
    this.coins += preview.coins;
    this.totalEarned += preview.coins;
    if (preview.gems > 0) this.gems += preview.gems;
    sound.playStageUpgrade();
    this.pushToast(
      preview.gems > 0
        ? `مكافأة اليوم ${preview.streak}: +${preview.coins} عملة و+${preview.gems} جوهرة!`
        : `مكافأة اليوم ${preview.streak}: +${preview.coins} عملة!`,
      'golden',
    );
    this.saveProgress();
    this.emitSnapshot();
  }

  public claimDailyQuest(questId: string): void {
    const q = this.dailyQuests.find((item) => item.id === questId);
    if (!q || q.claimed || q.progress < q.target) return;
    q.claimed = true;
    this.coins += q.rewardCoins;
    this.totalEarned += q.rewardCoins;
    if (q.rewardGems > 0) this.gems += q.rewardGems;
    this.addXp(q.rewardXp);
    sound.playOrderComplete();
    this.pushToast(
      q.rewardGems > 0
        ? `مكافأة المهمة: +${q.rewardCoins} عملة · +${q.rewardXp} خبرة · +${q.rewardGems} جوهرة`
        : `مكافأة المهمة: +${q.rewardCoins} عملة · +${q.rewardXp} خبرة`,
      'harvest',
    );
    this.saveProgress();
    this.emitSnapshot();
  }

  private getHabitatCenter(id: LivestockId): [number, number, number] {
    switch (id) {
      case 'chickens': return [15.2, 1.8, 1.4];
      case 'ducks':
      case 'geese':
      case 'fish_pond': return [15.8, 1.8, 12.6];
      case 'rabbits':
      case 'quails':
      case 'turkeys': return [18.5, 1.8, -5.0];
      case 'goats':
      case 'sheep': return [-17.8, 1.8, -14.2];
      case 'pigeons': return [12.5, 6.2, -14.8];
      case 'bees': return [-15.5, 1.8, 5.5];
      case 'cattle': return [-16.5, 2.2, 13.5];
      case 'camels': return [25.2, 2.6, 3.2];
      case 'buffalo': return [-24.5, 2.2, 16.5];
      case 'peacock': return [7.5, 1.8, 19.5];
      case 'gazelle': return [-25.8, 2.0, -4.5];
      case 'shrimp': return [23.8, 1.4, 15.8];
      case 'ostrich': return [27.5, 2.5, -10.8];
      case 'arabian_horse': return [-11.0, 2.8, -24.5];
    }
  }

  public feedLivestock(id: LivestockId, silent = false): boolean {
    const def = LIVESTOCK[id];
    const st = this.livestock[id];
    if (!def || !st || !st.unlocked) return false;
    if (st.fed) {
      if (!silent) this.pushToast(`${def.name}: شبعان وينتج الآن.`, 'info');
      return false;
    }

    const haveCrop = this.inventory[def.feedItem] ?? 0;
    const coinCost = this.upgrades.feed_mill
      ? Math.max(5, Math.round(def.feedCoinCost * 0.7))
      : def.feedCoinCost;
    let usedCrop = false;
    if (haveCrop >= def.feedQty) {
      this.inventory[def.feedItem] -= def.feedQty;
      usedCrop = true;
    } else if (this.coins >= coinCost) {
      this.coins -= coinCost;
    } else {
      if (!silent) {
        sound.playError();
        this.pushToast(
          `تحتاج ${def.feedQty} ${ITEMS[def.feedItem].name} أو ${coinCost} عملة لإطعام ${def.name}.`,
          'warn',
        );
      }
      return false;
    }

    st.fed = true;
    this.totalCareActions += 1;
    const feedXp = this.upgrades.feed_mill ? def.feedXp + 3 : def.feedXp;
    this.addXp(feedXp);
    this.recordQuestProgress('feed_care', 1);
    const [bx, by, bz] = this.getHabitatCenter(id);
    this.spawnBurst(bx, by, bz, 0x8cc268, 7);
    this.spawnPopup(bx, by + 0.9, bz, `+${feedXp} خبرة`, '#a6e38f');
    if (this.tutorialStep === 1) this.tutorialStep = 2;
    this.syncHabitatBadges();
    if (!silent) {
      sound.playPlant();
      sound.playAnimalCall(this.getAnimalCallKind(id));
      this.pushToast(
        usedCrop
          ? `تم إطعام ${def.name} (${def.feedQty} ${ITEMS[def.feedItem].name}) · +${feedXp} خبرة`
          : `تم شراء علف وإطعام ${def.name} (-${coinCost} عملة) · +${feedXp} خبرة`,
        'info',
      );
      this.saveProgress();
      this.emitSnapshot();
    }
    return true;
  }

  public feedAllLivestock(): void {
    let fedCount = 0;
    for (const id of LIVESTOCK_ORDER) {
      const st = this.livestock[id];
      const maxCap = LIVESTOCK[id].maxStored * (st?.herdLevel ?? 1);
      if (!st || !st.unlocked || st.fed || st.readyCount >= maxCap) continue;
      if (this.feedLivestock(id, true)) {
        fedCount += 1;
      }
    }
    if (fedCount > 0) {
      sound.playPlant();
      this.pushToast(`تم إطعام ${fedCount} حظيرة وإعطاؤها طعامها.`, 'harvest');
      this.saveProgress();
      this.emitSnapshot();
    } else {
      this.pushToast('لا توجد حظائر جائعة أو لا يتوفر طعام/عملات كافية.', 'info');
    }
  }

  public careLivestock(id: LivestockId): void {
    const def = LIVESTOCK[id];
    const st = this.livestock[id];
    if (!def || !st || !st.unlocked) return;
    if (st.care >= 95) {
      this.pushToast(`${def.name}: نظيف وسعيد تماماً!`, 'info');
      return;
    }
    const bonusXp = st.care < 75 ? def.careXp : Math.max(2, Math.floor(def.careXp * 0.5));
    st.care = 100;
    this.totalCareActions += 1;
    this.addXp(bonusXp);
    const [bx, by, bz] = this.getHabitatCenter(id);
    this.spawnBurst(bx, by, bz, 0x7bc8f6, 9);
    this.spawnPopup(bx, by + 0.9, bz, `♥ +${bonusXp} خبرة`, '#8fd3ff');
    if (this.tutorialStep === 1) this.tutorialStep = 2;
    this.syncHabitatBadges();
    sound.playWater();
    sound.playAnimalCall(this.getAnimalCallKind(id));
    this.pushToast(`تم الاعتناء وتنظيف ${def.name}! +${bonusXp} خبرة`, 'harvest');
    this.saveProgress();
    this.emitSnapshot();
  }

  public buyLivestock(id: LivestockId): void {
    const def = LIVESTOCK[id];
    const st = this.livestock[id];
    if (!def || !st || st.unlocked) return;
    if (def.stageRequired > this.stage) {
      sound.playError();
      this.pushToast(`تُفتح إمكانية شراء "${def.name}" في المرحلة ${def.stageRequired}.`, 'info');
      return;
    }
    if (this.coins < def.purchaseCost) {
      sound.playError();
      this.pushToast(`تحتاج إلى ${def.purchaseCost.toLocaleString()} عملة لشراء ${def.name}.`, 'warn');
      return;
    }
    this.coins -= def.purchaseCost;
    st.unlocked = true;
    st.readyCount = 0;
    st.fed = false;
    st.care = 100;
    st.elapsed = 0;
    st.progress = 0;
    const [bx, by, bz] = this.getHabitatCenter(id);
    this.spawnBurst(bx, by, bz, new THREE.Color(def.accentColor).getHex(), 14);
    this.spawnPopup(bx, by + 1.0, bz, `تم شراء ${def.name}`, '#f6e3a8');
    this.syncLivestockBeacons();
    this.syncHabitatBadges();
    sound.playStageUpgrade();
    sound.playAnimalCall(this.getAnimalCallKind(id));
    this.pushToast(`تم شراء حظيرة ${def.name} بنجاح! أطعمها لتبدأ الإنتاج.`, 'stage');
    this.saveProgress();
    this.emitSnapshot();
  }

  public collectLivestock(id: LivestockId): void {
    const def = LIVESTOCK[id];
    const st = this.livestock[id];
    if (!def || !st) return;
    if (!st.unlocked) {
      if (def.stageRequired <= this.stage && def.purchaseCost > 0) {
        this.pushToast(
          `حظيرة "${def.name}" متاحة للشراء مقابل ${def.purchaseCost.toLocaleString()} عملة.`,
          'info',
        );
      } else {
        this.pushToast(`تُفتح حظيرة "${def.name}" في المرحلة ${def.stageRequired}.`, 'info');
      }
      return;
    }
    if (st.readyCount <= 0) {
      if (!st.fed) {
        this.feedLivestock(id);
        return;
      }
      if (st.care < 60) {
        this.careLivestock(id);
        return;
      }
      this.pushToast(`${def.name}: الإنتاج قيد التحضير...`, 'info');
      return;
    }
    const batches = st.readyCount;
    const totalIncoming = def.yields.reduce((s, y) => s + y.qty * batches, 0);
    if (this.getBarnUsed() + totalIncoming > this.barnCapacity) {
      sound.playError();
      this.pushToast('المخزن ممتلئ! بِع بعض المنتجات أو وسّع المخزن.', 'warn');
      return;
    }
    const summary: string[] = [];
    for (const y of def.yields) {
      const gained = y.qty * batches;
      this.inventory[y.itemId] = (this.inventory[y.itemId] ?? 0) + gained;
      summary.push(`+${gained} ${ITEMS[y.itemId].name}`);
    }
    const gainedXp = def.xpReward * batches;
    this.addXp(gainedXp);
    this.recordQuestProgress('collect_animal', batches);
    st.readyCount = 0;
    const [bx, by, bz] = this.getHabitatCenter(id);
    this.spawnBurst(bx, by, bz, new THREE.Color(def.accentColor).getHex(), 10);
    this.spawnPopup(bx, by + 1.0, bz, `${summary[0] ?? ''} · +${gainedXp}★`, '#f6e3a8');
    if (this.tutorialStep === 1) this.tutorialStep = 2;
    this.syncCoopVisuals();
    sound.playHarvest(false);
    sound.playAnimalCall(this.getAnimalCallKind(id));
    this.pushToast(`تم الجمع من ${def.name}: ${summary.join('، ')} · +${gainedXp} خبرة`, 'harvest');
    this.saveProgress();
    this.emitSnapshot();
  }

  public collectAllLivestock(): void {
    let totalBatches = 0;
    let totalXp = 0;
    let hitFull = false;
    for (const id of LIVESTOCK_ORDER) {
      const def = LIVESTOCK[id];
      const st = this.livestock[id];
      if (!st || !st.unlocked || st.readyCount <= 0) continue;
      const incoming = def.yields.reduce((s, y) => s + y.qty * st.readyCount, 0);
      if (this.getBarnUsed() + incoming > this.barnCapacity) {
        hitFull = true;
        break;
      }
      for (const y of def.yields) {
        this.inventory[y.itemId] = (this.inventory[y.itemId] ?? 0) + y.qty * st.readyCount;
      }
      totalBatches += st.readyCount;
      totalXp += def.xpReward * st.readyCount;
      st.readyCount = 0;
      const [bx, by, bz] = this.getHabitatCenter(id);
      this.spawnBurst(bx, by, bz, new THREE.Color(def.accentColor).getHex(), 6);
    }
    if (totalBatches > 0) {
      this.addXp(totalXp);
      this.recordQuestProgress('collect_animal', totalBatches);
      this.syncCoopVisuals();
      sound.playHarvest(false);
      this.pushToast(
        hitFull
          ? `تم جمع ${totalBatches} دفعات ثم امتلأ المخزن!`
          : `تم جمع منتجات الثروة الحيوانية (${totalBatches} دفعات) · +${totalXp} خبرة`,
        hitFull ? 'warn' : 'harvest',
      );
      this.saveProgress();
      this.emitSnapshot();
    } else if (hitFull) {
      sound.playError();
      this.pushToast('المخزن ممتلئ! بِع بعض المنتجات أو وسّع المخزن.', 'warn');
    } else {
      this.pushToast('لا توجد منتجات حيوانية جاهزة حالياً.', 'info');
    }
  }

  public collectCoopEggs(): void {
    this.collectLivestock('chickens');
  }

  private interactCell(i: number): void {
    const cell = this.cells[i];
    if (!cell) return;
    if (cell.status === 'locked') {
      this.pushToast(`تقدّم للمرحلة ${this.stage + 1} لفتح مربعات جديدة.`, 'info');
      return;
    }

    const { x, z } = this.cellWorldPos(cell.row, cell.col);

    // Always allow instant harvest of ready crops regardless of tool
    if (cell.status === 'ready') {
      this.harvestCell(i, false);
      this.saveProgress();
      this.emitSnapshot();
      return;
    }

    if (this.activeTool === 'harvest') {
      this.pushToast('المحصول لم ينضج بعد.', 'info');
      return;
    }

    if (this.activeTool === 'till') {
      if (cell.status === 'empty') {
        cell.status = 'tilled';
        this.addXp(2);
        sound.playTill();
        this.spawnBurst(x, 0.25, z, 0x6e4a2c, 6);
        this.syncCellVisual(i);
        this.emitSnapshot();
      }
      return;
    }

    if (this.activeTool === 'water') {
      if (cell.status !== 'empty') {
        if (!cell.watered) this.addXp(3);
        cell.watered = true;
        cell.waterTimer = 75;
        sound.playWater();
        this.spawnBurst(x, 0.4, z, 0x6bbbe8, 7);
        this.syncCellVisual(i);
        this.emitSnapshot();
      }
      return;
    }

    // Smart tool
    if (cell.status === 'empty') {
      cell.status = 'tilled';
      this.addXp(2);
      sound.playTill();
      this.spawnBurst(x, 0.25, z, 0x6e4a2c, 6);
      this.syncCellVisual(i);
      this.emitSnapshot();
      return;
    }

    if (cell.status === 'tilled') {
      this.plantCrop(i, this.selectedSeed);
      return;
    }

    if ((cell.status === 'planted' || cell.status === 'growing') && !cell.watered) {
      cell.watered = true;
      cell.waterTimer = 75;
      this.addXp(3);
      sound.playWater();
      this.spawnBurst(x, 0.4, z, 0x6bbbe8, 7);
      this.syncCellVisual(i);
      this.emitSnapshot();
    }
  }

  private plantCrop(i: number, cropId: CropId): void {
    const cell = this.cells[i];
    const def = CROPS[cropId];
    if (def.stageRequired > this.stage) return;

    const freeSeed = this.seedPouches[cropId] > 0;
    if (!freeSeed && this.coins < def.seedCost) {
      sound.playError();
      this.pushToast(`تحتاج إلى ${def.seedCost} عملة لشراء بذور ${def.name}.`, 'warn');
      return;
    }

    if (freeSeed) {
      this.seedPouches[cropId] -= 1;
    } else {
      this.coins -= def.seedCost;
    }

    cell.status = 'planted';
    cell.cropId = cropId;
    cell.growthProgress = 0.04;
    cell.visualForm = 'sprout';
    const mastery = getMasteryBonuses(this.stage);
    const luckyBonus = this.upgrades.lucky_pond ? 0.05 : 0;
    cell.isGolden = Math.random() < def.goldenChance + mastery.goldenBonus + luckyBonus;
    cell.rotationJitter = Math.random() * Math.PI * 2;
    cell.scaleJitter = 0.92 + Math.random() * 0.16;

    const { x, z } = this.cellWorldPos(cell.row, cell.col);
    this.addXp(2);
    if (this.tutorialStep === 0) this.tutorialStep = 1;
    sound.playPlant();
    this.spawnBurst(x, 0.25, z, 0x6a9a44, 6);
    this.spawnPopup(x, 0.75, z, `+2 خبرة`, '#a6e38f');
    this.syncCellVisual(i);
    this.saveProgress();
    this.emitSnapshot();
  }

  private harvestCell(i: number, silent: boolean): void {
    const cell = this.cells[i];
    if (cell.status !== 'ready' || !cell.cropId) return;
    if (this.getBarnUsed() >= this.barnCapacity) {
      if (!silent) {
        sound.playError();
        this.pushToast('المخزن ممتلئ! بِع بعض المنتجات أو وسّع المخزن.', 'warn');
      }
      return;
    }
    const def = CROPS[cell.cropId];
    const spaceLeft = Math.max(1, this.barnCapacity - this.getBarnUsed());
    const rawQty = def.yieldMin + Math.floor(Math.random() * (def.yieldMax - def.yieldMin + 1));
    const qty = Math.min(rawQty, spaceLeft);

    this.inventory[cell.cropId] += qty;
    if (cell.isGolden) {
      this.goldenInventory[cell.cropId] += 1;
      this.goldenHarvests += 1;
    }
    const gainedXp = cell.isGolden ? Math.round(def.xpReward * 1.5) : def.xpReward;
    this.addXp(gainedXp);
    this.totalHarvests += 1;
    this.recordQuestProgress('harvest', 1);

    const { x, z } = this.cellWorldPos(cell.row, cell.col);
    this.spawnBurst(
      x,
      0.7,
      z,
      cell.isGolden ? 0xf5c84a : new THREE.Color(def.palette.primary).getHex(),
      cell.isGolden ? 14 : 9,
    );

    if (!silent) {
      sound.playHarvest(cell.isGolden);
      if (cell.isGolden) {
        this.spawnPopup(x, 1.15, z, `★ +${qty} ${def.name}`, '#ffd866');
        this.pushToast(`تم حصاد ${def.name} ذهبي نادر! (+${qty}) · +${gainedXp} خبرة`, 'golden');
      } else {
        this.spawnPopup(x, 1.0, z, `+${qty} · +${gainedXp} خبرة`, '#f6e3a8');
        this.pushToast(`+${qty} ${def.name} · +${gainedXp} خبرة`, 'harvest');
      }
    }
    if (this.tutorialStep === 3) this.tutorialStep = 4;

    cell.status = 'tilled';
    cell.cropId = null;
    cell.growthProgress = 0;
    cell.isGolden = false;
    cell.visualForm = 'sprout';
    cell.watered = false;
    cell.waterTimer = 0;
    this.syncCellVisual(i);
  }

  public fulfillOrder(orderId: string): void {
    const idx = this.orders.findIndex((o) => o.id === orderId);
    if (idx === -1) return;
    const ord = this.orders[idx];
    if ((this.inventory[ord.itemId] ?? 0) < ord.quantity) {
      sound.playError();
      this.pushToast(`لا يوجد ما يكفي من ${ITEMS[ord.itemId].name} في المخزن.`, 'warn');
      return;
    }

    this.ensureDailyState();
    this.inventory[ord.itemId] -= ord.quantity;
    this.addXp(ord.rewardXp);
    this.totalOrdersFulfilled += 1;
    this.recordQuestProgress('order', 1);

    if (this.tutorialStep === 2) this.tutorialStep = 3;
    sound.playOrderComplete();

    if (ord.bonusSeed) {
      const cid = ord.bonusSeed.cropId;
      const limit = getDailyFreeSeedLimit(cid);
      const used = this.dailyFreeSeedsUsed[cid] ?? 0;
      const rem = Math.max(0, limit - used);
      if (rem > 0) {
        const grant = Math.min(ord.bonusSeed.qty, rem);
        this.seedPouches[cid] += grant;
        this.dailyFreeSeedsUsed[cid] = used + grant;
        this.spawnPopup(0, 2.2, 0, `+${grant} بذرة ${CROPS[cid].name}`, '#9ed686');
        this.pushToast(
          `تم تسليم الطلب! +${grant} بذور ${CROPS[cid].name} (متبقي اليوم ${limit - this.dailyFreeSeedsUsed[cid]}/${limit}) · +${ord.rewardXp} خبرة`,
          'order',
        );
      } else {
        const fallbackCoins = Math.max(10, Math.round(CROPS[cid].seedCost * 0.9));
        this.coins += fallbackCoins;
        this.totalEarned += fallbackCoins;
        this.spawnPopup(0, 2.2, 0, `+${fallbackCoins} عملة`, '#ffd866');
        this.pushToast(
          `اكتمل الحد اليومي لبذور ${CROPS[cid].name} — تم صرف +${fallbackCoins} عملة بدلاً منها`,
          'info',
        );
      }
    } else {
      this.coins += ord.rewardCoins;
      this.totalEarned += ord.rewardCoins;
      this.spawnPopup(0, 2.2, 0, `+${ord.rewardCoins} عملة`, '#ffd866');
      this.pushToast(
        `تم تسليم الطلب! +${ord.rewardCoins} عملة · +${ord.rewardXp} خبرة`,
        'order',
      );
    }

    this.orders.splice(idx, 1);
    this.orderRespawnTimer = 10;
    this.saveProgress();
    this.emitSnapshot();
  }

  public sellItem(itemId: ItemId, qty = 1, sellGolden = false): void {
    const mastery = getMasteryBonuses(this.stage);
    const featuredMult = itemId === this.featuredItemId ? 1.4 : 1.0;
    if (sellGolden) {
      const avail = this.goldenInventory[itemId] ?? 0;
      if (avail < 1 || (this.inventory[itemId] ?? 0) < 1) return;
      this.goldenInventory[itemId] -= 1;
      this.inventory[itemId] -= 1;
      const gain = Math.round(ITEMS[itemId].sellPrice * 2.5 * mastery.sellMult * featuredMult);
      this.coins += gain;
      this.totalEarned += gain;
      sound.playCoin();
      this.pushToast(`تم بيع ${ITEMS[itemId].name} ذهبي مقابل ${gain} عملة`, 'golden');
      this.saveProgress();
      this.emitSnapshot();
      return;
    }

    const have = this.inventory[itemId] ?? 0;
    const sellCount = Math.min(have, qty);
    if (sellCount <= 0) return;
    this.inventory[itemId] -= sellCount;
    const gain = Math.round(ITEMS[itemId].sellPrice * sellCount * mastery.sellMult * featuredMult);
    this.coins += gain;
    this.totalEarned += gain;
    sound.playCoin();
    this.pushToast(
      featuredMult > 1
        ? `عرض اليوم (×1.4)! بيع ${sellCount} ${ITEMS[itemId].name} مقابل ${gain} عملة`
        : `تم بيع ${sellCount} ${ITEMS[itemId].name} مقابل ${gain} عملة`,
      featuredMult > 1 ? 'golden' : 'info',
    );
    this.saveProgress();
    this.emitSnapshot();
  }

  public startCraft(recipeId: ProductId): void {
    const recipe = RECIPE_BY_ID[recipeId];
    if (!recipe || recipe.stageRequired > this.stage) return;

    const maxSlots = STAGES[this.stage - 1].workshopSlots;
    const freeSlot = this.craftingSlots.find((s) => s.slotIndex < maxSlots && !s.recipeId);
    if (!freeSlot) {
      sound.playError();
      this.pushToast('جميع خانات الورشة مشغولة حالياً.', 'warn');
      return;
    }

    for (const ing of recipe.ingredients) {
      if ((this.inventory[ing.itemId] ?? 0) < ing.qty) {
        sound.playError();
        this.pushToast(`تحتاج إلى ${ing.qty} ${ITEMS[ing.itemId].name}.`, 'warn');
        return;
      }
    }

    for (const ing of recipe.ingredients) {
      this.inventory[ing.itemId] -= ing.qty;
    }

    const stationId = RECIPE_STATION[recipeId];
    const stationLv = this.stationLevels[stationId] ?? 1;
    const stationMult = 1 + (stationLv - 1) * 0.2;
    freeSlot.recipeId = recipeId;
    freeSlot.elapsed = 0;
    freeSlot.duration = Math.max(8, Math.round(recipe.craftSeconds / stationMult));
    freeSlot.progress = 0;
    freeSlot.ready = false;

    sound.playCraftStart();
    this.pushToast(`جارٍ تجهيز ${recipe.name}...`, 'craft');
    this.saveProgress();
    this.emitSnapshot();
  }

  public collectCraftSlot(slotIndex: number): void {
    const slot = this.craftingSlots[slotIndex];
    if (!slot || !slot.recipeId || !slot.ready) return;
    const recipe = RECIPE_BY_ID[slot.recipeId];
    if (this.getBarnUsed() + recipe.outputQty > this.barnCapacity) {
      sound.playError();
      this.pushToast('المخزن ممتلئ! بِع بعض المنتجات أو وسّع المخزن.', 'warn');
      return;
    }
    this.inventory[slot.recipeId] += recipe.outputQty;
    this.totalCrafted += recipe.outputQty;
    this.addXp(recipe.xpReward);
    this.recordQuestProgress('craft', recipe.outputQty);
    slot.recipeId = null;
    slot.elapsed = 0;
    slot.progress = 0;
    slot.ready = false;
    sound.playHarvest(false);
    this.pushToast(`تم استلام ${recipe.name} · +${recipe.xpReward} خبرة`, 'craft');
    this.saveProgress();
    this.emitSnapshot();
  }

  public upgradeStage(): void {
    const next = STAGES[this.stage];
    if (!next) return;
    if (this.xp < next.xpRequired || this.coins < next.coinsRequired) {
      sound.playError();
      return;
    }

    this.xp = 0;
    this.coins -= next.coinsRequired;
    this.stage = next.stage;
    const stageGems = Math.min(10, 1 + Math.floor(this.stage / 2));
    this.gems += stageGems;

    // Unlock new ring of farm plots!
    for (let i = 0; i < this.cells.length; i++) {
      const c = this.cells[i];
      if (c.status === 'locked' && isCellUnlockedForStage(c.row, c.col, this.stage)) {
        c.status = 'tilled';
        const { x, z } = this.cellWorldPos(c.row, c.col);
        this.spawnBurst(x, 0.35, z, 0xe8b94d, 5);
        this.syncCellVisual(i);
      }
    }

    // Unlock newly eligible free starter livestock (stages <= 4 only). Stage 5+ must be bought with coins!
    const unlockedAnimals: string[] = [];
    const availableToBuyAnimals: string[] = [];
    for (const id of LIVESTOCK_ORDER) {
      const def = LIVESTOCK[id];
      const st = this.livestock[id];
      if (!st || st.unlocked || def.stageRequired > this.stage) continue;
      if (def.purchaseCost === 0) {
        st.unlocked = true;
        st.readyCount = 0;
        st.fed = false;
        st.care = 100;
        st.elapsed = 0;
        st.progress = 0;
        unlockedAnimals.push(def.name);
        const [bx, by, bz] = this.getHabitatCenter(id);
        this.spawnBurst(bx, by, bz, new THREE.Color(def.accentColor).getHex(), 12);
      } else if (def.stageRequired === this.stage) {
        availableToBuyAnimals.push(`${def.name} (${def.purchaseCost.toLocaleString()})`);
      }
    }
    this.syncLivestockBeacons();

    // Grant exactly 1 welcome seed ONLY for the first 3 new stages (stages 2, 3, and 4).
    const giftCrops: string[] = [];
    if (this.stage <= 4) {
      for (const cid of CROP_ORDER) {
        if (CROPS[cid].stageRequired === this.stage) {
          this.seedPouches[cid] += 1;
          giftCrops.push(CROPS[cid].name);
        }
      }
    }

    const extras: string[] = [];
    if (giftCrops.length > 0) extras.push(`+1 بذرة ${giftCrops.join('، ')}`);
    if (unlockedAnimals.length > 0) extras.push(`فُتح: ${unlockedAnimals.join('، ')}`);
    if (availableToBuyAnimals.length > 0) extras.push(`متاح للشراء: ${availableToBuyAnimals.join('، ')}`);

    sound.playStageUpgrade();
    this.pushToast(
      extras.length > 0
        ? `مبروك! المرحلة ${this.stage}: ${next.name} (+${stageGems} جواهر) — ${extras.join(' · ')}`
        : `مبروك! الترقية للمرحلة ${this.stage}: ${next.name} (+${stageGems} جواهر)!`,
      'stage',
    );

    if (this.stage === STAGES.length && !this.victoryDismissed) {
      this.phase = 'victory';
    }

    this.saveProgress();
    this.emitSnapshot();
  }

  private pushToast(text: string, kind: ToastMessage['kind']): void {
    const id = this.nextToastId++;
    this.toasts.push({ id, text, kind });
    if (this.toasts.length > 4) this.toasts.shift();
    window.setTimeout(() => {
      this.toasts = this.toasts.filter((t) => t.id !== id);
      if (!this.disposed) this.emitSnapshot();
    }, 3400);
  }

  // --- SIMULATION TICK ---

  private stepSimulation(dt: number): void {
    this.elapsedSec += dt;
    if (this.graphicsQuality === 'high') {
      this.grassUniformTime.value = this.elapsedSec;
    }

    // Windmill & workshop continuous mechanical animation
    if (this.windmillRotor) {
      this.windmillRotor.rotation.z -= dt * 0.65;
    }
    const isCrafting = this.craftingSlots.some((s) => s.recipeId && !s.ready);
    if (this.workshopGear) {
      this.workshopGear.rotation.x += dt * (isCrafting ? 1.85 : 0.28);
    }

    // Animated pecking hens
    for (let i = 0; i < this.coopChickens.length; i++) {
      const hen = this.coopChickens[i];
      const bob = Math.sin(this.elapsedSec * (3.2 + i * 0.6) + i * 1.9);
      hen.rotation.x = Math.max(0, bob) * 0.36;
      hen.rotation.y += Math.sin(this.elapsedSec * 0.4 + i) * dt * 0.25;
    }

    // Animate all unlocked Arab/Islamic heritage livestock, birds, fish & beacons
    for (const ent of this.animatedEntities) {
      let lid = ent.obj.userData.livestockId as LivestockId | undefined;
      if (!lid) {
        ent.obj.traverse((c) => {
          if (!lid && c.userData.livestockId) lid = c.userData.livestockId as LivestockId;
        });
        if (lid) ent.obj.userData.livestockId = lid;
      }
      if (lid && this.livestock[lid] && !this.livestock[lid].unlocked) continue;
      const t = this.elapsedSec * ent.orbitSpeed + ent.phase;
      if (ent.kind === 'fish') {
        ent.obj.position.x = Math.cos(t) * ent.orbitRadius * 1.15;
        ent.obj.position.z = Math.sin(t) * ent.orbitRadius * 0.84;
        ent.obj.rotation.y = Math.atan2(-Math.sin(t) * 1.15, Math.cos(t) * 0.84);
      } else if (ent.kind === 'duck') {
        ent.obj.position.x = Math.cos(t) * ent.orbitRadius * 1.12;
        ent.obj.position.z = Math.sin(t) * ent.orbitRadius * 0.82;
        ent.obj.position.y = ent.basePos.y + Math.sin(this.elapsedSec * 2.4 + ent.phase) * 0.03;
        ent.obj.rotation.y = Math.atan2(-Math.sin(t) * 1.12, Math.cos(t) * 0.82);
      } else if (ent.kind === 'pigeon') {
        ent.obj.position.x = Math.cos(t) * ent.orbitRadius;
        ent.obj.position.z = Math.sin(t) * ent.orbitRadius;
        ent.obj.position.y = ent.basePos.y + Math.sin(t * 2.1) * 0.38;
        ent.obj.rotation.y = Math.atan2(-Math.sin(t), Math.cos(t));
      } else if (ent.kind === 'rabbit') {
        const hop = Math.abs(Math.sin(this.elapsedSec * 3.1 + ent.phase));
        ent.obj.position.y = ent.basePos.y + hop * 0.14;
        ent.obj.position.x = ent.basePos.x + Math.sin(t) * ent.orbitRadius;
      } else if (ent.kind === 'goose') {
        ent.obj.position.x = ent.basePos.x + Math.sin(t) * ent.orbitRadius;
        ent.obj.rotation.y = Math.cos(t) >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      } else if (ent.kind === 'quail' || ent.kind === 'turkey' || ent.kind === 'peacock' || ent.kind === 'ostrich') {
        ent.obj.rotation.x = Math.max(0, Math.sin(this.elapsedSec * 2.8 + ent.phase)) * 0.16;
        ent.obj.position.x = ent.basePos.x + Math.sin(t) * ent.orbitRadius;
        if (ent.kind === 'peacock') {
          ent.obj.rotation.y += Math.sin(this.elapsedSec * 0.7 + ent.phase) * dt * 0.28;
        }
      } else if (ent.kind === 'shrimp') {
        ent.obj.position.x = ent.basePos.x + Math.cos(t) * ent.orbitRadius;
        ent.obj.position.z = ent.basePos.z + Math.sin(t) * ent.orbitRadius * 0.78;
        ent.obj.rotation.y = -t;
      } else if (
        ent.kind === 'cow' ||
        ent.kind === 'sheep' ||
        ent.kind === 'goat' ||
        ent.kind === 'camel' ||
        ent.kind === 'buffalo' ||
        ent.kind === 'gazelle' ||
        ent.kind === 'horse'
      ) {
        // Calm grazing breath & subtle head/body turn
        ent.obj.position.y = ent.basePos.y + Math.sin(this.elapsedSec * 1.4 + ent.phase) * 0.02;
        ent.obj.rotation.y += Math.sin(this.elapsedSec * 0.35 + ent.phase) * dt * 0.08;
      }
    }

    // Rotate & gently float ready amber beacons over livestock habitats
    for (const id of Object.keys(this.livestockIndicators) as LivestockId[]) {
      const b = this.livestockIndicators[id];
      if (b && b.visible) {
        b.rotation.y += dt * 1.8;
        b.scale.setScalar(0.92 + Math.sin(this.elapsedSec * 3.6) * 0.12);
      }
    }

    // Pulse habitat status sprites gently
    for (const id of Object.keys(this.habitatBadges) as LivestockId[]) {
      const entry = this.habitatBadges[id];
      if (entry && entry.sprite.visible) {
        const s = 1.18 + Math.sin(this.elapsedSec * 3.8 + id.length) * 0.09;
        entry.sprite.scale.set(s, s, 1);
      }
    }

    // Weather rain update
    if (this.rainLines && this.rainPositions) {
      const isRaining = this.weather === 'rain';
      this.rainLines.visible = isRaining;
      if (isRaining) {
        const pos = this.rainPositions;
        const drops = pos.length / 6;
        const fall = dt * 24;
        for (let i = 0; i < drops; i++) {
          let y = pos[i * 6 + 1] - fall;
          if (y < 0) {
            y = 22 + Math.random() * 6;
          }
          const x = pos[i * 6];
          const z = pos[i * 6 + 2];
          pos[i * 6 + 1] = y;
          pos[i * 6 + 3] = x - 0.08;
          pos[i * 6 + 4] = y - 0.85;
          pos[i * 6 + 5] = z;
        }
        (this.rainLines.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      }
    }

    // Advance floating popups
    if (this.rawPopups.length > 0) {
      for (let i = this.rawPopups.length - 1; i >= 0; i--) {
        this.rawPopups[i].age += dt;
        if (this.rawPopups[i].age >= this.rawPopups[i].maxAge) {
          this.rawPopups.splice(i, 1);
        }
      }
    }

    // Gentle pond water shimmer (high quality mode)
    if (this.pondWaterMesh && this.graphicsQuality === 'high') {
      const wm = this.pondWaterMesh.material as THREE.MeshPhysicalMaterial;
      wm.roughness = 0.08 + Math.sin(this.elapsedSec * 1.6) * 0.02;
    }

    // Chimney smoke puffs
    this.smokeSpawnTimer += dt;
    if (this.smokeSpawnTimer >= (isCrafting ? 0.32 : 0.85)) {
      this.smokeSpawnTimer = 0;
      this.spawnChimneySmoke();
    }

    // Update particles
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      const t = p.life / p.maxLife;
      if (p.isSmoke) {
        p.mesh.lookAt(this.camera.position);
        p.mesh.scale.setScalar(0.55 + t * 1.8);
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.45;
      } else {
        p.mesh.rotation.x += dt * 5;
        p.mesh.rotation.y += dt * 4;
        (p.mesh.material as THREE.MeshStandardMaterial).opacity = 1 - t;
      }
    }

    // Crop pop-in damping + gentle harvest-ready sway
    for (let i = 0; i < this.cellVisuals.length; i++) {
      const vis = this.cellVisuals[i];
      if (Math.abs(vis.popScale - 1) > 0.005) {
        vis.popScale = THREE.MathUtils.damp(vis.popScale, 1, 10, dt);
        vis.cropHolder.scale.setScalar(vis.popScale);
      }
      if (this.cells[i].status === 'ready') {
        vis.cropHolder.rotation.z = Math.sin(this.elapsedSec * 2.4 + i * 0.7) * 0.04;
      } else {
        vis.cropHolder.rotation.z = 0;
      }
    }

    // Dynamic day/night cycle & lighting
    if (this.phase === 'playing' && this.timePreset === 'auto') {
      this.timeOfDay += (dt * this.speedMultiplier) / 140; // ~2.3 min full day cycle
      if (this.timeOfDay >= 1) {
        this.timeOfDay -= 1;
        this.day += 1;
      }
    }
    this.updateLighting(dt);

    // Title Screen cinematic camera orbit showcasing the full heritage oasis
    if (this.phase === 'title') {
      this.titleOrbitAngle += dt * 0.08;
      this.camera.position.set(
        Math.cos(this.titleOrbitAngle) * 32,
        15.8 + Math.sin(this.titleOrbitAngle * 0.6) * 2.0,
        Math.sin(this.titleOrbitAngle) * 32,
      );
      this.controls.target.set(0.5, 1.4, -1.0);
      this.controls.update();
      return;
    }

    if (this.phase !== 'playing') {
      this.controls.update();
      return;
    }

    // Smooth camera preset glide
    if (this.cameraPosGoal && this.cameraTargetGoal) {
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.cameraPosGoal.x, 5.5, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.cameraPosGoal.y, 5.5, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.cameraPosGoal.z, 5.5, dt);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.cameraTargetGoal.x, 5.5, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.cameraTargetGoal.y, 5.5, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.cameraTargetGoal.z, 5.5, dt);
      if (this.camera.position.distanceTo(this.cameraPosGoal) < 0.08) {
        this.cameraPosGoal = null;
        this.cameraTargetGoal = null;
      }
    }

    // WASD / Arrow camera panning
    this.applyKeyboardPan(dt);
    this.controls.update();

    // Gameplay simulation scaled by speedMultiplier
    const simDt = dt * this.speedMultiplier;

    const mastery = getMasteryBonuses(this.stage);

    // Gentle automatic weather cycle
    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      if (this.weather === 'clear') {
        this.weather = 'rain';
        this.weatherTimer = 38;
        this.pushToast('أمطار خير تهطل على الواحة! المحاصيل تُسقى تلقائياً.', 'info');
      } else {
        this.weather = 'clear';
        this.weatherTimer = 110;
      }
    }

    // 1. Grow crops
    for (let i = 0; i < this.cells.length; i++) {
      const cell = this.cells[i];
      if (!cell.cropId || cell.status === 'ready') continue;
      if (this.weather === 'rain') {
        cell.watered = true;
        cell.waterTimer = Math.max(cell.waterTimer, 20);
      }
      if (cell.watered) {
        cell.waterTimer -= simDt;
        if (cell.waterTimer <= 0) {
          cell.watered = false;
          cell.waterTimer = 0;
        }
      }
      const def = CROPS[cell.cropId];
      const rate = ((cell.watered ? 1.55 : 1.0) * mastery.speedMult) / def.growSeconds;
      cell.growthProgress = Math.min(1, cell.growthProgress + simDt * rate);

      let nextForm: VisualGrowthStage = 'sprout';
      if (cell.growthProgress >= 1) {
        cell.status = 'ready';
        nextForm = cell.isGolden ? 'golden' : 'fruiting';
      } else if (cell.growthProgress >= 0.48) {
        cell.status = 'growing';
        nextForm = 'mature';
      } else {
        cell.status = 'planted';
        nextForm = 'sprout';
      }
      cell.visualForm = nextForm;
      this.syncCellVisual(i);
    }

    // 2. All 13 halal livestock & aquaculture habitats (require feeding & gentle care!)
    let livestockReadyChanged = false;
    for (const id of LIVESTOCK_ORDER) {
      const def = LIVESTOCK[id];
      const st = this.livestock[id];
      if (!st || !st.unlocked) continue;
      const herdLv = st.herdLevel ?? 1;
      const maxCap = def.maxStored * herdLv;
      const herdSpeed = 1 + (herdLv - 1) * 0.25;
      if (st.readyCount < maxCap) {
        if (st.fed) {
          // Care meter gently decays while producing; low care slows output (never stops/kills!)
          st.care = Math.max(15, st.care - simDt * 0.25);
          const careFactor = (st.care >= 60 ? 1.0 : 0.5) * mastery.speedMult * herdSpeed;
          st.elapsed += simDt * careFactor;
          st.progress = Math.min(1, st.elapsed / def.intervalSeconds);
          if (st.elapsed >= def.intervalSeconds) {
            st.elapsed = 0;
            st.readyCount += 1;
            st.progress = 0;
            st.fed = false; // needs feeding again for the next batch
            st.care = Math.max(15, st.care - 28);
            livestockReadyChanged = true;
            this.pushToast(`إنتاج جاهز في ${def.name}! قدّم له الطعام للجولة التالية.`, 'info');
          }
        } else {
          // Waiting calmly for food
          st.progress = 0;
        }
      } else {
        st.progress = 1;
      }
    }
    if (livestockReadyChanged) {
      this.syncCoopVisuals();
    }

    // 3. Crafting slots
    for (const slot of this.craftingSlots) {
      if (!slot.recipeId || slot.ready) continue;
      slot.elapsed += simDt * mastery.speedMult;
      slot.progress = Math.min(1, slot.elapsed / slot.duration);
      if (slot.progress >= 1) {
        slot.ready = true;
        sound.playCraftReady();
        this.pushToast(`${RECIPE_BY_ID[slot.recipeId].name} جاهز للاستلام!`, 'craft');
        this.emitSnapshot();
      }
    }

    // 4. Orders timer & replenishment
    for (let i = this.orders.length - 1; i >= 0; i--) {
      this.orders[i].timeLeft -= dt; // order countdown in real seconds so speed-up helps player!
      if (this.orders[i].timeLeft <= 0) {
        this.orders.splice(i, 1);
      }
    }
    if (this.orders.length < MAX_ACTIVE_ORDERS) {
      this.orderRespawnTimer -= dt;
      if (this.orderRespawnTimer <= 0) {
        this.orders.push(this.generateOrder());
        this.orderRespawnTimer = 6.5;
      }
    }

    // Autosave every 12s
    this.saveAccum += dt;
    if (this.saveAccum >= 12) {
      this.saveAccum = 0;
      this.saveProgress();
    }

    // Throttled HUD updates (~20Hz while floating popups animate, ~8Hz otherwise)
    this.hudAccum += dt;
    const hudInterval = this.rawPopups.length > 0 ? 0.05 : 0.125;
    if (this.hudAccum >= hudInterval) {
      this.hudAccum = 0;
      this.emitSnapshot();
    }
  }

  private updateLighting(dt: number): void {
    const t = this.timeOfDay; // 0 = midnight, 0.25 = dawn, 0.5 = noon, 0.75 = sunset
    const sunAngle = (t - 0.25) * Math.PI * 2;
    const elev = Math.sin(sunAngle); // -1..1
    const horiz = Math.cos(sunAngle);
    _sunPos.set(horiz * 44, elev * 40, 18 + Math.sin(sunAngle * 0.5) * 10);
    this.sunLight.position.copy(_sunPos);
    this.skyMat.uniforms.uSunDir.value.copy(_sunPos).normalize();

    const dayFactor = THREE.MathUtils.smoothstep(elev, -0.15, 0.35);
    const goldenFactor = Math.exp(-Math.pow((elev - 0.12) / 0.22, 2)) * (elev > -0.18 ? 1 : 0);
    const nightFactor = 1 - dayFactor;

    // Sky colors
    _color.copy(SKY_NIGHT_ZENITH).lerp(SKY_NOON_ZENITH, dayFactor);
    _color.lerp(SKY_GOLDEN_ZENITH, goldenFactor * 0.68);
    this.skyMat.uniforms.uZenith.value.copy(_color);

    _colorB.copy(SKY_NIGHT_HORIZON).lerp(SKY_NOON_HORIZON, dayFactor);
    _colorB.lerp(SKY_GOLDEN_HORIZON, goldenFactor * 0.85);
    this.skyMat.uniforms.uHorizon.value.copy(_colorB);

    this.fog.color.copy(_colorB);
    this.fog.density = 0.007 + nightFactor * 0.0045;

    // Sun & Moon intensities
    this.sunLight.intensity = dayFactor * 2.55 + goldenFactor * 0.6;
    this.sunLight.color.setHex(0xfff4dd).lerp(_color.setHex(0xff9c4c), goldenFactor * 0.72);
    this.skyMat.uniforms.uSunStrength.value = Math.max(0, THREE.MathUtils.clamp(elev * 3 + 0.3, 0, 1));
    this.skyMat.uniforms.uSunColor.value.copy(this.sunLight.color);

    this.moonLight.intensity = nightFactor * 0.82;
    this.hemiLight.intensity = 0.32 + dayFactor * 0.55;
    this.hemiLight.color.setHex(0x3a4d7a).lerp(_color.setHex(0xb4d8f5), dayFactor);
    this.hemiLight.groundColor.setHex(0x1f211c).lerp(_color.setHex(0x5b5036), dayFactor);

    // Stars & Night Fireflies
    (this.stars.material as THREE.PointsMaterial).opacity = Math.max(0, (nightFactor - 0.25) * 1.15);
    const ffMat = this.fireflies.material as THREE.PointsMaterial;
    ffMat.opacity = nightFactor * 0.75 * (0.65 + 0.35 * Math.sin(this.elapsedSec * 2.2));
    if (dt > 0) {
      this.fireflies.rotation.y += dt * 0.04;
    }

    // Warm brass lanterns & glowing windows turn on naturally at dusk/night!
    // Skip dynamic PointLights during daylight or in fast tablet mode to save GPU shaders.
    const lampGlow = 0.05 + nightFactor * 2.8 + goldenFactor * 1.1;
    this.mats.windowGlow.emissiveIntensity = 0.06 + nightFactor * 1.85 + goldenFactor * 0.7;
    const enableWarmLights = this.graphicsQuality === 'high' && lampGlow > 0.14;
    for (const light of this.warmLights) {
      light.visible = enableWarmLights;
      if (enableWarmLights) {
        light.intensity = lampGlow;
      }
    }
  }

  private applyKeyboardPan(dt: number): void {
    const speed = 13.5 * dt;
    let moveX = 0;
    let moveZ = 0;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) moveZ -= 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) moveZ += 1;
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) moveX -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) moveX += 1;
    if (moveX === 0 && moveZ === 0) return;

    this.cameraPosGoal = null;
    this.cameraTargetGoal = null;

    this.camera.getWorldDirection(_vec3);
    _vec3.y = 0;
    _vec3.normalize();
    _vec3B.crossVectors(_vec3, THREE.Object3D.DEFAULT_UP).normalize();

    _vec3.multiplyScalar(-moveZ * speed).addScaledVector(_vec3B, moveX * speed);
    this.camera.position.add(_vec3);
    this.controls.target.add(_vec3);
    this.controls.target.x = THREE.MathUtils.clamp(this.controls.target.x, -30, 30);
    this.controls.target.z = THREE.MathUtils.clamp(this.controls.target.z, -30, 30);
  }

  // --- EVENTS & RAYCASTING ---

  private onResize = (): void => {
    const w = Math.max(this.container.clientWidth, 1);
    const h = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onOrientationChange = (): void => {
    window.setTimeout(this.onResize, 120);
  };

  private updatePointerNdc(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onPointerMove = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    this.updatePointerNdc(e);
    if (this.phase !== 'playing') {
      this.hoverIndicator.visible = false;
      return;
    }
    const now = performance.now();
    if (now - this.lastRaycastMs < 40) return;
    this.lastRaycastMs = now;

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const cellHits = this.raycaster.intersectObjects(this.cellHitMeshes, false);
    if (cellHits.length > 0) {
      const idx = cellHits[0].object.userData.cellIndex as number;
      this.hoveredCellIndex = idx;
      const cell = this.cells[idx];
      const { x, z } = this.cellWorldPos(cell.row, cell.col);
      this.hoverIndicator.position.set(x, 0.21, z);
      this.hoverIndicator.visible = true;
      (this.hoverIndicator.material as THREE.MeshBasicMaterial).color.setHex(
        cell.status === 'ready' ? 0xf5c84a : cell.status === 'locked' ? 0x808078 : 0x7ab362,
      );
      this.renderer.domElement.style.cursor = cell.status === 'locked' ? 'default' : 'pointer';
      return;
    }

    this.hoveredCellIndex = null;
    this.hoverIndicator.visible = false;

    const structureHits = this.raycaster.intersectObjects(
      [...this.workshopHitMeshes, ...this.livestockHitMeshes],
      false,
    );
    this.renderer.domElement.style.cursor = structureHits.length > 0 ? 'pointer' : 'grab';
  };

  private onPointerDown = (e: PointerEvent): void => {
    this.activePointers.add(e.pointerId);
    if (this.activePointers.size > 1) {
      this.multiTouchGesture = true;
    }
    if (this.activePointers.size === 1) {
      this.multiTouchGesture = false;
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    }
  };

  private onPointerCancel = (e: PointerEvent): void => {
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size === 0) {
      this.multiTouchGesture = false;
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    this.activePointers.delete(e.pointerId);
    const wasMultiTouch = this.multiTouchGesture;
    if (this.activePointers.size === 0) {
      this.multiTouchGesture = false;
    }
    if (wasMultiTouch || this.phase !== 'playing') return;
    if (e.pointerType !== 'touch' && e.button !== 0) return;

    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    const tapThreshold = e.pointerType === 'touch' ? 14 : 8;
    if (Math.hypot(dx, dy) > tapThreshold) return; // Ignore orbit drags

    this.updatePointerNdc(e);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    const cellHits = this.raycaster.intersectObjects(this.cellHitMeshes, false);
    if (cellHits.length > 0) {
      this.selectedHabitat = null;
      const idx = cellHits[0].object.userData.cellIndex as number;
      this.interactCell(idx);
      return;
    }

    const livestockHits = this.raycaster.intersectObjects(this.livestockHitMeshes, false);
    if (livestockHits.length > 0) {
      const lid = livestockHits[0].object.userData.livestockId as LivestockId | undefined;
      if (lid) {
        this.selectedHabitat = lid;
        sound.playAnimalCall(this.getAnimalCallKind(lid));
        this.emitSnapshot();
        return;
      }
    }

    const wsHits = this.raycaster.intersectObjects(this.workshopHitMeshes, false);
    if (wsHits.length > 0) {
      this.selectedHabitat = null;
      this.callbacks.onOpenCraft();
      this.emitSnapshot();
      return;
    }

    if (this.selectedHabitat !== null) {
      this.selectedHabitat = null;
      this.emitSnapshot();
    }
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.code === 'Escape') {
      if (this.phase === 'playing' || this.phase === 'paused') {
        this.togglePause();
      }
      return;
    }
    if (this.phase === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
      e.preventDefault();
      this.startGame();
      return;
    }
    this.heldKeys.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.heldKeys.delete(e.code);
  };

  private onBlur = (): void => {
    this.heldKeys.clear();
    this.activePointers.clear();
    this.multiTouchGesture = false;
  };

  private onContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    window.addEventListener('resize', this.onResize);
    window.addEventListener('orientationchange', this.onOrientationChange);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('pointercancel', this.onPointerCancel);
    dom.addEventListener('webglcontextlost', this.onContextLost);
  }

  // --- SNAPSHOT ---

  public emitSnapshot(): void {
    const stageDef = STAGES[this.stage - 1];
    const nextStageDef = STAGES[this.stage] ?? null;
    const canUpgradeStage =
      nextStageDef !== null &&
      this.xp >= nextStageDef.xpRequired &&
      this.coins >= nextStageDef.coinsRequired;

    let unlockedPlotCount = 0;
    let readyCropCount = 0;
    let emptyTilledCount = 0;
    let growingCount = 0;
    for (const c of this.cells) {
      if (c.status !== 'locked') unlockedPlotCount++;
      if (c.status === 'ready') readyCropCount++;
      if (c.status === 'tilled' || c.status === 'empty') emptyTilledCount++;
      if (c.status === 'planted' || c.status === 'growing') growingCount++;
    }

    const hc = this.hoveredCellIndex !== null ? this.cells[this.hoveredCellIndex] : null;

    const livestockList: LivestockState[] = LIVESTOCK_ORDER.map((id) => ({
      ...(this.livestock[id] ?? {
        id,
        unlocked: LIVESTOCK[id].stageRequired <= this.stage,
        readyCount: 0,
        elapsed: 0,
        progress: 0,
        fed: false,
        care: 100,
        herdLevel: 1,
      }),
      herdLevel: this.livestock[id]?.herdLevel ?? 1,
    }));
    const totalLivestockReady = livestockList.reduce(
      (sum, s) => sum + (s.unlocked ? s.readyCount : 0),
      0,
    );
    const hungryLivestockCount = livestockList.reduce(
      (sum, s) =>
        sum +
        (s.unlocked && !s.fed && s.readyCount < LIVESTOCK[s.id].maxStored * (s.herdLevel ?? 1)
          ? 1
          : 0),
      0,
    );
    const needsCareLivestockCount = livestockList.reduce(
      (sum, s) => sum + (s.unlocked && s.care < 60 ? 1 : 0),
      0,
    );
    const chickens = this.livestock.chickens;

    const loginPreview = this.getNextLoginRewardPreview();
    const claimableQuestsCount = this.dailyQuests.filter(
      (q) => !q.claimed && q.progress >= q.target,
    ).length;
    const achievementProgress = this.getAchievementProgressMap();
    const claimableAchievementsCount = ACHIEVEMENTS.filter(
      (a) => !this.claimedAchievements.includes(a.id) && (achievementProgress[a.id] ?? 0) >= a.target,
    ).length;

    this.callbacks.onSnapshot({
      phase: this.phase,
      coins: this.coins,
      gems: this.gems,
      xp: this.xp,
      stageXpStart: 0,
      stageXpTarget: nextStageDef?.xpRequired ?? 0,
      totalEarned: this.totalEarned,
      totalHarvests: this.totalHarvests,
      totalOrdersFulfilled: this.totalOrdersFulfilled,
      totalCrafted: this.totalCrafted,
      totalCareActions: this.totalCareActions,
      goldenHarvests: this.goldenHarvests,
      day: this.day,
      timeOfDay: this.timeOfDay,
      timePreset: this.timePreset,
      weather: this.weather,
      graphicsQuality: this.graphicsQuality,
      speedMultiplier: this.speedMultiplier,
      stage: this.stage,
      totalStages: STAGES.length,
      stageDef,
      nextStageDef,
      canUpgradeStage,
      victoryDismissed: this.victoryDismissed,
      activeTool: this.activeTool,
      selectedSeed: this.selectedSeed,
      muted: sound.isMuted(),
      ambientMuted: sound.isAmbientMuted(),
      hideName: this.hideName,
      dailyFreeSeedsUsed: { ...this.dailyFreeSeedsUsed },
      barnLevel: this.barnLevel,
      barnCapacity: this.barnCapacity,
      barnUsed: this.getBarnUsed(),
      barnUpgradeCost: this.getBarnUpgradeCost(),
      barnGemCost: this.getBarnGemCost(),
      upgrades: { ...this.upgrades },
      ownedDecorations: [...this.ownedDecorations],
      stationLevels: { ...this.stationLevels },
      claimedAchievements: [...this.claimedAchievements],
      achievementProgress,
      claimableAchievementsCount,
      tutorialStep: this.tutorialStep,
      selectedHabitat: this.selectedHabitat,
      floatingPopups: this.projectPopups(),
      loginStreak: loginPreview.streak,
      canClaimDailyLogin: loginPreview.canClaim,
      dailyLoginRewardCoins: loginPreview.coins,
      dailyLoginRewardGems: loginPreview.gems,
      dailyQuests: this.dailyQuests.map((q) => ({ ...q })),
      claimableQuestsCount,
      featuredItemId: this.featuredItemId,
      inventory: { ...this.inventory },
      goldenInventory: { ...this.goldenInventory },
      seedPouches: { ...this.seedPouches },
      orders: this.orders.map((o) => ({ ...o })),
      craftingSlots: this.craftingSlots.map((s) => ({ ...s })),
      livestock: livestockList,
      totalLivestockReady,
      hungryLivestockCount,
      needsCareLivestockCount,
      coopEggsReady: chickens?.readyCount ?? 0,
      coopMaxEggs: LIVESTOCK.chickens.maxStored * (chickens?.herdLevel ?? 1),
      coopProgress: chickens?.progress ?? 0,
      unlockedPlotCount,
      readyCropCount,
      emptyTilledCount,
      growingCount,
      hoveredCell: hc
        ? {
            row: hc.row,
            col: hc.col,
            status: hc.status,
            cropId: hc.cropId,
            progress: hc.growthProgress,
            watered: hc.watered,
            isGolden: hc.isGolden,
          }
        : null,
      toasts: [...this.toasts],
    });
  }

  // --- LOOP (with Software WebGL pacing via fenceSync) ---

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 6);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 6);
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTimeMs) / 1000;
    this.lastTimeMs = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    this.stepSimulation(dt);
    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  };

  public dispose(): void {
    this.disposed = true;
    sound.stopAmbient();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.saveProgress();

    const dom = this.renderer.domElement;
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('orientationchange', this.onOrientationChange);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('pointercancel', this.onPointerCancel);
    dom.removeEventListener('webglcontextlost', this.onContextLost);

    this.controls.dispose();
    // Dispose cached grayscale materials, badge textures, environment map, and unique scene geometries
    for (const mat of this.grayscaleMatCache.values()) {
      mat.dispose();
    }
    this.grayscaleMatCache.clear();
    for (const tex of Object.values(this.badgeTextures)) {
      tex?.dispose();
    }
    this.badgeTextures = {};
    if (this.envMapTex) {
      this.envMapTex.dispose();
      this.envMapTex = null;
      this.scene.environment = null;
    }
    const disposedGeos = new Set<THREE.BufferGeometry>();
    this.scene.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.geometry && !disposedGeos.has(m.geometry)) {
        disposedGeos.add(m.geometry);
        m.geometry.dispose();
      }
    });
    this.heritage.dispose();
    this.factory.dispose();
    this.mats.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}

export { RECIPES };
