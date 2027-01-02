/**
 * Harvest Realms — Core Type Definitions (Expanded 8-Stage Arab/Islamic Heritage Farm)
 */

export type GamePhase = 'title' | 'playing' | 'paused' | 'victory';

export type CropId =
  | 'wheat'
  | 'clover'
  | 'tomato'
  | 'carrot'
  | 'potato'
  | 'onion'
  | 'corn'
  | 'rice'
  | 'mint'
  | 'sesame'
  | 'strawberry'
  | 'grape'
  | 'pumpkin'
  | 'fig'
  | 'pomegranate'
  | 'melon'
  | 'dates'
  | 'olives'
  | 'saffron';

export type AnimalProductId =
  | 'egg'
  | 'duck_egg'
  | 'quail_egg'
  | 'rabbit_meat'
  | 'goat_milk'
  | 'goat_meat'
  | 'pigeon'
  | 'goose_meat'
  | 'peacock_feather'
  | 'fish'
  | 'buffalo_milk'
  | 'shrimp_catch'
  | 'lamb_meat'
  | 'wool'
  | 'honey'
  | 'musk_essence'
  | 'turkey_meat'
  | 'ostrich_egg'
  | 'beef'
  | 'cow_milk'
  | 'camel_milk'
  | 'royal_token';

export type ProductId =
  | 'flour'
  | 'tomato_sauce'
  | 'cornmeal'
  | 'potato_stew'
  | 'tahini'
  | 'berry_jam'
  | 'grape_molasses'
  | 'ghee'
  | 'dried_figs'
  | 'pomegranate_molasses'
  | 'shrimp_kabsa'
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
  | 'date_platter'
  | 'arabic_coffee';

export type ItemId = CropId | AnimalProductId | ProductId;

export type LivestockId =
  | 'chickens'
  | 'ducks'
  | 'quails'
  | 'rabbits'
  | 'goats'
  | 'pigeons'
  | 'geese'
  | 'peacock'
  | 'fish_pond'
  | 'buffalo'
  | 'shrimp'
  | 'sheep'
  | 'bees'
  | 'gazelle'
  | 'turkeys'
  | 'ostrich'
  | 'cattle'
  | 'camels'
  | 'arabian_horse';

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
  purchaseCost: number;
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
  readyCount: number; // number of batches ready (0..maxStored * herdLevel)
  elapsed: number;
  progress: number; // 0..1 toward next batch
  fed: boolean; // needs food before producing next batch
  care: number; // 0..100 cleanliness/happiness/care meter
  herdLevel?: number; // 1..3 animal expansion inside habitat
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

export type PermanentUpgradeId = 'feed_mill' | 'lucky_pond' | 'merchant_cart';

export type DailyQuestKind = 'harvest' | 'order' | 'collect_animal' | 'craft' | 'feed_care';

export interface DailyQuestState {
  id: string;
  kind: DailyQuestKind;
  title: string;
  target: number;
  progress: number;
  rewardCoins: number;
  rewardXp: number;
  rewardGems: number;
  claimed: boolean;
}

export type DecorationId =
  | 'fountain'
  | 'lanterns'
  | 'olive_trees'
  | 'flower_beds'
  | 'arch_banner'
  | 'gazebo';

export interface DecorationDefinition {
  id: DecorationId;
  name: string;
  description: string;
  coinCost: number;
  gemCost: number;
  xpReward: number;
}

export type StationId = 'mill' | 'bakery' | 'press' | 'kitchen';

export interface StationDefinition {
  id: StationId;
  name: string;
  description: string;
  baseCoinCost: number;
}

export type AchievementId =
  | 'first_harvest'
  | 'harvest_100'
  | 'golden_5'
  | 'orders_20'
  | 'craft_15'
  | 'care_25'
  | 'barn_lv3'
  | 'decor_3'
  | 'stage_8'
  | 'stage_16';

export interface AchievementDefinition {
  id: AchievementId;
  title: string;
  description: string;
  target: number;
  rewardCoins: number;
  rewardGems: number;
}

export type WeatherKind = 'clear' | 'rain';

export interface FloatingPopup {
  id: number;
  text: string;
  color: string;
  x: number; // px screen X
  y: number; // px screen Y
  progress: number; // 0..1
}

export interface ToastMessage {
  id: number;
  text: string;
  kind: 'info' | 'harvest' | 'golden' | 'order' | 'craft' | 'stage' | 'warn';
}

export interface HudSnapshot {
  phase: GamePhase;
  coins: number;
  gems: number;
  xp: number;
  stageXpStart: number;
  stageXpTarget: number;
  totalEarned: number;
  totalHarvests: number;
  totalOrdersFulfilled: number;
  totalCrafted: number;
  goldenHarvests: number;
  totalCareActions: number;
  day: number;
  timeOfDay: number;
  timePreset: TimePreset;
  weather: WeatherKind;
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
  ambientMuted: boolean;
  hideName: boolean;
  dailyFreeSeedsUsed: Record<CropId, number>;
  barnLevel: number;
  barnCapacity: number;
  barnUsed: number;
  barnUpgradeCost: number;
  barnGemCost: number;
  upgrades: Record<PermanentUpgradeId, boolean>;
  ownedDecorations: DecorationId[];
  stationLevels: Record<StationId, number>;
  claimedAchievements: AchievementId[];
  achievementProgress: Record<AchievementId, number>;
  claimableAchievementsCount: number;
  tutorialStep: number; // 0..3 active, 4 completed
  selectedHabitat: LivestockId | null;
  floatingPopups: FloatingPopup[];
  loginStreak: number;
  canClaimDailyLogin: boolean;
  dailyLoginRewardCoins: number;
  dailyLoginRewardGems: number;
  dailyQuests: DailyQuestState[];
  claimableQuestsCount: number;
  featuredItemId: ItemId;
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
