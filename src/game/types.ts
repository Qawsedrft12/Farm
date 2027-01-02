/**
 * Harvest Realms — Core Type Definitions (Expanded 8-Stage Arab/Islamic Heritage Farm)
 */

export type GamePhase = 'title' | 'playing' | 'paused' | 'victory';

export type CropId =
  | 'wheat'
  | 'tomato'
  | 'carrot'
  | 'corn'
  | 'strawberry'
  | 'pumpkin'
  | 'melon'
  | 'dates'
  | 'olives'
  | 'mint';

export type AnimalProductId =
  | 'egg'
  | 'duck_egg'
  | 'quail_egg'
  | 'rabbit_meat'
  | 'goat_milk'
  | 'goat_meat'
  | 'pigeon'
  | 'goose_meat'
  | 'fish'
  | 'lamb_meat'
  | 'wool'
  | 'honey'
  | 'turkey_meat'
  | 'beef'
  | 'cow_milk'
  | 'camel_milk';

export type ProductId =
  | 'flour'
  | 'tomato_sauce'
  | 'cornmeal'
  | 'berry_jam'
  | 'bread'
  | 'harvest_stew'
  | 'golden_preserve'
  | 'goat_cheese'
  | 'olive_oil'
  | 'sidr_honey'
  | 'grilled_fish'
  | 'stuffed_pigeon'
  | 'lamb_kabsa'
  | 'beef_roast'
  | 'date_platter';

export type ItemId = CropId | AnimalProductId | ProductId;

export type LivestockId =
  | 'chickens'
  | 'ducks'
  | 'quails'
  | 'rabbits'
  | 'goats'
  | 'pigeons'
  | 'geese'
  | 'fish_pond'
  | 'sheep'
  | 'bees'
  | 'turkeys'
  | 'cattle'
  | 'camels';

export type ToolId = 'smart' | 'till' | 'water' | 'harvest';

export type CellStatus = 'locked' | 'empty' | 'tilled' | 'planted' | 'growing' | 'ready';

export type VisualGrowthStage = 'sprout' | 'mature' | 'fruiting' | 'golden';

export type TimePreset = 'auto' | 'morning' | 'golden' | 'night';

export type GraphicsQuality = 'fast' | 'high';

export type CameraPreset =
  | 'overview'
  | 'fields'
  | 'workshop'
  | 'coop'
  | 'pond'
  | 'cattle'
  | 'sheep'
  | 'pigeons'
  | 'oasis';

export interface CropDefinition {
  id: CropId;
  name: string;
  stageRequired: number;
  seedCost: number;
  sellPrice: number;
  growSeconds: number;
  yieldMin: number;
  yieldMax: number;
  goldenChance: number;
  xpReward: number;
  palette: {
    primary: string;
    secondary: string;
    foliage: string;
    accent: string;
  };
  description: string;
}

export interface ProductDefinition {
  id: ItemId;
  name: string;
  category: 'crop' | 'animal' | 'crafted';
  sellPrice: number;
  stageRequired: number;
  palette: {
    primary: string;
    secondary: string;
    accent: string;
  };
}

export interface LivestockDefinition {
  id: LivestockId;
  name: string;
  stageRequired: number;
  intervalSeconds: number;
  maxStored: number;
  feedItem: CropId;
  feedQty: number;
  feedCoinCost: number;
  xpReward: number;
  feedXp: number;
  careXp: number;
  yields: Array<{ itemId: AnimalProductId; qty: number }>;
  cameraPreset: CameraPreset;
  description: string;
  accentColor: string;
}

export interface LivestockState {
  id: LivestockId;
  unlocked: boolean;
  readyCount: number; // number of batches ready (0..maxStored)
  elapsed: number;
  progress: number; // 0..1 toward next batch
  fed: boolean; // needs food before producing next batch
  care: number; // 0..100 cleanliness/happiness/care meter
}

export interface RecipeDefinition {
  id: ProductId;
  name: string;
  stageRequired: number;
  craftSeconds: number;
  xpReward: number;
  ingredients: Array<{ itemId: ItemId; qty: number }>;
  outputQty: number;
  description: string;
}

export interface StageDefinition {
  stage: number;
  name: string;
  subtitle: string;
  unlockedPlots: number;
  workshopSlots: number;
  xpRequired: number;
  coinsRequired: number;
  ordersRequired: number;
  harvestsRequired: number;
  unlocksSummary: string[];
}

export interface FarmCellState {
  row: number;
  col: number;
  status: CellStatus;
  cropId: CropId | null;
  watered: boolean;
  waterTimer: number;
  growthProgress: number;
  isGolden: boolean;
  visualForm: VisualGrowthStage;
  rotationJitter: number;
  scaleJitter: number;
}

export interface CraftingSlotState {
  slotIndex: number;
  recipeId: ProductId | null;
  progress: number;
  elapsed: number;
  duration: number;
  ready: boolean;
}

export interface OrderState {
  id: string;
  customerName: string;
  customerRole: string;
  itemId: ItemId;
  quantity: number;
  rewardCoins: number;
  rewardXp: number;
  bonusSeed?: { cropId: CropId; qty: number };
  timeLeft: number;
  timeLimit: number;
  stageTier: number;
}

export interface ToastMessage {
  id: number;
  text: string;
  kind: 'info' | 'harvest' | 'golden' | 'order' | 'craft' | 'stage' | 'warn';
}

export interface HudSnapshot {
  phase: GamePhase;
  coins: number;
  xp: number;
  stageXpStart: number;
  stageXpTarget: number;
  totalEarned: number;
  totalHarvests: number;
  totalOrdersFulfilled: number;
  totalCrafted: number;
  goldenHarvests: number;
  day: number;
  timeOfDay: number;
  timePreset: TimePreset;
  graphicsQuality: GraphicsQuality;
  speedMultiplier: 1 | 2 | 4;
  stage: number;
  totalStages: number;
  stageDef: StageDefinition;
  nextStageDef: StageDefinition | null;
  canUpgradeStage: boolean;
  victoryDismissed: boolean;
  activeTool: ToolId;
  selectedSeed: CropId;
  muted: boolean;
  inventory: Record<ItemId, number>;
  goldenInventory: Record<ItemId, number>;
  seedPouches: Record<CropId, number>;
  orders: OrderState[];
  craftingSlots: CraftingSlotState[];
  livestock: LivestockState[];
  totalLivestockReady: number;
  hungryLivestockCount: number;
  needsCareLivestockCount: number;
  coopEggsReady: number;
  coopMaxEggs: number;
  coopProgress: number;
  unlockedPlotCount: number;
  readyCropCount: number;
  emptyTilledCount: number;
  growingCount: number;
  hoveredCell: {
    row: number;
    col: number;
    status: CellStatus;
    cropId: CropId | null;
    progress: number;
    watered: boolean;
    isGolden: boolean;
  } | null;
  toasts: ToastMessage[];
}
