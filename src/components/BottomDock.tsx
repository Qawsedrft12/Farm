import {
  ArrowUpCircle,
  Camera,
  ChevronDown,
  ChevronUp,
  CloudRain,
  Droplets,
  Eye,
  Hammer,
  Heart,
  Lock,
  Music,
  Package,
  Scissors,
  Shovel,
  Sparkles,
  Sprout,
  Sun,
  Wheat,
} from 'lucide-react';
import {
  CROP_ORDER,
  CROPS,
  formatShortDuration,
  getHerdUpgradeCost,
  ITEM_ORDER,
  ITEMS,
  LIVESTOCK,
  LIVESTOCK_ORDER,
  MAX_WORKSHOP_SLOTS,
  RECIPE_STATION,
  RECIPES,
  STAGES,
} from '../game/data';
import {
  CameraPreset,
  CropId,
  HudSnapshot,
  ItemId,
  LivestockId,
  ProductId,
  TimePreset,
  ToolId,
} from '../game/types';
import { ItemIcon } from './ItemIcon';

export type DockTab = 'seeds' | 'livestock' | 'craft' | 'storage' | 'view';

interface BottomDockProps {
  snap: HudSnapshot;
  open: boolean;
  tab: DockTab;
  onToggleOpen: () => void;
  onTabChange: (tab: DockTab) => void;
  onSelectTool: (tool: ToolId) => void;
  onSelectSeed: (cropId: CropId) => void;
  onHarvestAll: () => void;
  onWaterAll: () => void;
  onCollectLivestock: (id: LivestockId) => void;
  onCollectAllLivestock: () => void;
  onFeedLivestock: (id: LivestockId) => void;
  onFeedAllLivestock: () => void;
  onCareLivestock: (id: LivestockId) => void;
  onUpgradeHerd: (id: LivestockId) => void;
  onBuyLivestock: (id: LivestockId) => void;
  onStartCraft: (recipeId: ProductId) => void;
  onCollectCraft: (slotIndex: number) => void;
  onSellItem: (itemId: ItemId, qty: number, golden?: boolean) => void;
  onUpgradeBarnCoins: () => void;
  onCameraPreset: (preset: CameraPreset) => void;
  onTimePreset: (preset: TimePreset) => void;
  onToggleWeather: () => void;
  onToggleAmbient: () => void;
  onSpeed: (mult: 1 | 2 | 4) => void;
}

export function BottomDock({
  snap,
  open,
  tab,
  onToggleOpen,
  onTabChange,
  onSelectTool,
  onSelectSeed,
  onHarvestAll,
  onWaterAll,
  onCollectLivestock,
  onCollectAllLivestock,
  onFeedLivestock,
  onFeedAllLivestock,
  onCareLivestock,
  onUpgradeHerd,
  onBuyLivestock,
  onStartCraft,
  onCollectCraft,
  onSellItem,
  onUpgradeBarnCoins,
  onCameraPreset,
  onTimePreset,
  onToggleWeather,
  onToggleAmbient,
  onSpeed,
}: BottomDockProps) {
  const readyCraftCount = snap.craftingSlots.filter((s) => s.recipeId && s.ready).length;
  const maxSlots = STAGES[snap.stage - 1].workshopSlots;

  const tools: Array<{ id: ToolId; label: string; icon: typeof Sprout }> = [
    { id: 'smart', label: 'زراعة', icon: Sprout },
    { id: 'till', label: 'حرث', icon: Shovel },
    { id: 'water', label: 'ري', icon: Droplets },
    { id: 'harvest', label: 'حصاد', icon: Scissors },
  ];

  const cameraButtons: Array<[CameraPreset, string]> = [
    ['overview', 'نظرة شاملة'],
    ['fields', 'الحقول'],
    ['workshop', 'الورشة'],
    ['coop', 'الدواجن'],
    ['pond', 'البركة والسمك'],
    ['cattle', 'الأبقار'],
    ['sheep', 'الغنم والماعز'],
    ['pigeons', 'برج الحمام'],
    ['oasis', 'واحة الإبل'],
  ];

  return (
    <div
      dir="rtl"
      className="pointer-events-none fixed bottom-3 left-1/2 z-10 flex w-[min(980px,96vw)] -translate-x-1/2 flex-col items-center"
    >
      {/* Collapsible toggle tab */}
      <button
        type="button"
        onClick={onToggleOpen}
        className="pointer-events-auto flex cursor-pointer items-center gap-1.5 rounded-t-md border border-b-0 border-[#f4f1e8]/14 bg-[#141712]/94 px-3.5 py-1 text-[11px] font-medium text-[#cbc5b6] transition-colors hover:text-[#f4f1e8]"
      >
        {open ? (
          <>
            <ChevronDown className="h-3.5 w-3.5" />
            <span>إخفاء اللوحة</span>
          </>
        ) : (
          <>
            <ChevronUp className="h-3.5 w-3.5" />
            <span>إظهار اللوحة</span>
            {(readyCraftCount > 0 || snap.totalLivestockReady > 0) && (
              <span className="mr-1 font-mono-num text-[#e2a735]">
                ({readyCraftCount + snap.totalLivestockReady} جاهز)
              </span>
            )}
          </>
        )}
      </button>

      {/* Main Dock */}
      {open && (
        <div className="pointer-events-auto w-full rounded-lg border border-[#f4f1e8]/14 bg-[#141712]/96 shadow-xl">
          {/* Top Tab Bar & Quick Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f4f1e8]/10 px-3 py-1.5">
            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  { id: 'seeds', label: 'البذور', icon: Sprout },
                  {
                    id: 'livestock',
                    label:
                      snap.totalLivestockReady > 0
                        ? `الثروة الحيوانية (${snap.totalLivestockReady})`
                        : 'الثروة الحيوانية',
                    icon: Sparkles,
                  },
                  {
                    id: 'craft',
                    label: readyCraftCount > 0 ? `الورشة (${readyCraftCount})` : 'الورشة',
                    icon: Hammer,
                  },
                  {
                    id: 'storage',
                    label: `المخزن (${snap.barnUsed}/${snap.barnCapacity})`,
                    icon: Package,
                  },
                  { id: 'view', label: 'الكاميرا والشمس', icon: Camera },
                ] as const
              ).map(({ id, label, icon: Icon }) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onTabChange(id)}
                    className={`flex cursor-pointer items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-[#e2a735] font-bold text-[#171812]'
                        : 'text-[#bfb9a8] hover:bg-[#f4f1e8]/8 hover:text-[#f4f1e8]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Quick Field & Livestock Actions */}
            <div className="flex items-center gap-1.5">
              {snap.hungryLivestockCount > 0 && (
                <button
                  type="button"
                  onClick={onFeedAllLivestock}
                  className="flex cursor-pointer items-center gap-1 rounded border border-[#7ab362]/45 bg-[#1b2418] px-2.5 py-1 text-[11px] font-semibold text-[#9ed686] whitespace-nowrap transition-colors hover:bg-[#243120]"
                >
                  <Wheat className="h-3 w-3" />
                  <span className="tabular-nums">إطعام الكل ({snap.hungryLivestockCount})</span>
                </button>
              )}
              {snap.totalLivestockReady > 0 && (
                <button
                  type="button"
                  onClick={onCollectAllLivestock}
                  className="flex cursor-pointer items-center gap-1.5 rounded border border-[#e2a735]/45 bg-[#2a2518] px-2.5 py-1 text-[11px] font-semibold text-[#f3cd72] whitespace-nowrap transition-colors hover:bg-[#36301f]"
                >
                  <Sparkles className="h-3 w-3" />
                  <span className="tabular-nums">جمع الحيوانات ({snap.totalLivestockReady})</span>
                </button>
              )}
              <button
                type="button"
                onClick={onWaterAll}
                className="flex cursor-pointer items-center gap-1 rounded border border-[#f4f1e8]/12 bg-[#1c2119] px-2.5 py-1 text-[11px] font-medium text-[#9ec8e2] whitespace-nowrap transition-colors hover:bg-[#232b24]"
              >
                <Droplets className="h-3 w-3" />
                <span>ري الكل</span>
              </button>
              <button
                type="button"
                onClick={onHarvestAll}
                disabled={snap.readyCropCount === 0}
                className={`flex cursor-pointer items-center gap-1 rounded px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-colors ${
                  snap.readyCropCount > 0
                    ? 'bg-[#7ab362] text-[#12170f] hover:bg-[#8bc273]'
                    : 'cursor-not-allowed bg-[#f4f1e8]/6 text-[#777367]'
                }`}
              >
                <Scissors className="h-3 w-3" />
                <span className="tabular-nums">حصاد الكل ({snap.readyCropCount})</span>
              </button>
            </div>
          </div>

          {/* Tab Body */}
          <div className="px-3 py-2.5">
            {tab === 'seeds' && (
              <div className="flex flex-col gap-2 md:flex-row md:items-center">
                {/* Tool Selector */}
                <div className="flex shrink-0 items-center gap-1 border-b border-[#f4f1e8]/10 pb-2 md:border-b-0 md:border-l md:pb-0 md:pl-2.5">
                  {tools.map(({ id, label, icon: Icon }) => {
                    const active = snap.activeTool === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onSelectTool(id)}
                        title={label}
                        className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded px-2.5 py-1.5 text-[10px] font-medium transition-colors ${
                          active
                            ? 'bg-[#f4f1e8]/14 text-[#f4f1e8] ring-1 ring-[#e2a735]/60'
                            : 'text-[#a39d8d] hover:bg-[#f4f1e8]/6 hover:text-[#ede7d9]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Seed Cards */}
                <div className="hr-scroll flex flex-1 items-center gap-1.5 overflow-x-auto pb-0.5">
                  {CROP_ORDER.map((cid) => {
                    const def = CROPS[cid];
                    const unlocked = def.stageRequired <= snap.stage;
                    const active = snap.selectedSeed === cid && snap.activeTool === 'smart';
                    const free = snap.seedPouches[cid] ?? 0;

                    return (
                      <button
                        key={cid}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onSelectSeed(cid)}
                        className={`relative flex shrink-0 cursor-pointer items-center gap-2 rounded-md border px-2.5 py-1.5 text-right transition-colors ${
                          !unlocked
                            ? 'cursor-not-allowed border-[#f4f1e8]/6 bg-[#181b15]/60 opacity-50'
                            : active
                              ? 'border-[#e2a735] bg-[#28251a]'
                              : 'border-[#f4f1e8]/10 bg-[#1b1f18] hover:border-[#f4f1e8]/25'
                        }`}
                      >
                        <div className="flex h-8 w-8 items-center justify-center rounded bg-[#11140f]">
                          {unlocked ? (
                            <ItemIcon itemId={cid} size={28} />
                          ) : (
                            <Lock className="h-3.5 w-3.5 text-[#8a8576]" />
                          )}
                        </div>
                        <div className="min-w-[74px]">
                          <div className="truncate text-[11px] font-bold text-[#f4f1e8]">
                            {def.name}
                          </div>
                          {unlocked ? (
                            <div className="font-mono-num text-[10px] text-[#b4af9f]">
                              {free > 0 ? (
                                <span className="text-[#88c46d]">{free} مجاني</span>
                              ) : (
                                <span className="text-[#e8b449]">{def.seedCost} د.ز</span>
                              )}
                              <span className="mx-1 text-[#686457]">·</span>
                              <span>{formatShortDuration(def.growSeconds)}</span>
                            </div>
                          ) : (
                            <div className="text-[10px] text-[#8d8878]">
                              مرحلة {def.stageRequired}
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === 'livestock' && (
              <div className="hr-scroll flex items-stretch gap-2 overflow-x-auto pb-1">
                {LIVESTOCK_ORDER.map((id) => {
                  const def = LIVESTOCK[id];
                  const st = snap.livestock.find((s) => s.id === id);
                  const unlocked = st?.unlocked ?? (def.stageRequired <= snap.stage && def.purchaseCost === 0);
                  const canBuy = !unlocked && def.stageRequired <= snap.stage && def.purchaseCost > 0;
                  const readyCount = st?.readyCount ?? 0;
                  const progress = st?.progress ?? 0;
                  const fed = st?.fed ?? false;
                  const care = Math.round(st?.care ?? 100);
                  const herdLv = st?.herdLevel ?? 1;
                  const maxCap = def.maxStored * herdLv;
                  const herdCost = getHerdUpgradeCost(id, herdLv);
                  const isFull = readyCount >= maxCap;
                  const hasCropFeed = (snap.inventory[def.feedItem] ?? 0) >= def.feedQty;
                  const needsCare = care < 60;

                  return (
                    <div
                      key={id}
                      className={`flex shrink-0 flex-col justify-between gap-1.5 rounded-md border p-2 transition-colors ${
                        !unlocked
                          ? 'border-[#f4f1e8]/8 bg-[#171a14]/75 opacity-65'
                          : readyCount > 0
                            ? 'border-[#e2a735]/60 bg-[#252217]'
                            : !fed
                              ? 'border-[#d29a49]/45 bg-[#221d15]'
                              : 'border-[#f4f1e8]/12 bg-[#1b1f18]'
                      }`}
                      style={{ width: 176 }}
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-[#11140f]">
                            <ItemIcon itemId={def.yields[0].itemId} size={26} />
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-[11px] font-bold text-[#f4f1e8]">
                              {def.name}
                            </div>
                            <div className="truncate text-[9px] text-[#a7a190]">
                              {unlocked
                                ? def.yields.map((y) => ITEMS[y.itemId].name).join(' · ')
                                : `مرحلة ${def.stageRequired}`}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onCameraPreset(def.cameraPreset)}
                          title="عرض في المزرعة"
                          className="cursor-pointer rounded p-1 text-[#b4af9f] transition-colors hover:bg-[#f4f1e8]/10 hover:text-[#e2a735]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {unlocked ? (
                        <>
                          {/* Production & Care Bars */}
                          <div className="space-y-1">
                            <div className="flex items-center justify-between font-mono-num text-[9.5px] text-[#b8b2a2]">
                              <span>جاهز: {readyCount}/{maxCap} · م{herdLv}</span>
                              <span className={!fed && !isFull ? 'text-[#eab64d]' : ''}>
                                {isFull ? 'ممتلئ' : fed ? `${Math.round(progress * 100)}%` : 'جائع'}
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#10130e]">
                              <div
                                className="h-full transition-all duration-200"
                                style={{
                                  width: `${Math.min(100, (isFull ? 1 : progress) * 100)}%`,
                                  backgroundColor: readyCount > 0 ? '#e2a735' : fed ? '#6f9b5a' : '#8a6b3e',
                                }}
                              />
                            </div>
                            <div className="flex items-center justify-between font-mono-num text-[9.5px]">
                              <span className={needsCare ? 'text-[#e8986b]' : 'text-[#89b9d6]'}>
                                العناية: {care}%
                              </span>
                              <span className="text-[#999383]">
                                {needsCare ? 'بطيء' : 'سعيد'}
                              </span>
                            </div>
                            <div className="h-1 w-full overflow-hidden rounded-full bg-[#10130e]">
                              <div
                                className="h-full transition-all duration-200"
                                style={{
                                  width: `${care}%`,
                                  backgroundColor: needsCare ? '#d97a4f' : '#6db3dc',
                                }}
                              />
                            </div>
                          </div>

                          {/* Collect / Feed + Care Actions */}
                          <div className="flex flex-col gap-1">
                            {readyCount > 0 && (
                              <button
                                type="button"
                                onClick={() => onCollectLivestock(id)}
                                className="w-full cursor-pointer rounded bg-[#e2a735] py-1 text-[11px] font-bold text-[#171812] transition-colors hover:bg-[#eab64d]"
                              >
                                جمع ({readyCount}) · +{def.xpReward * readyCount} خبرة
                              </button>
                            )}
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={fed || isFull}
                                onClick={() => onFeedLivestock(id)}
                                title={
                                  hasCropFeed
                                    ? `إطعام بـ ${def.feedQty} ${ITEMS[def.feedItem].name}`
                                    : `شراء علف بـ ${def.feedCoinCost} عملة`
                                }
                                className={`flex flex-1 cursor-pointer items-center justify-center gap-1 rounded py-1 text-[10px] font-semibold transition-colors ${
                                  fed || isFull
                                    ? 'cursor-default bg-[#f4f1e8]/6 text-[#7f7a6c]'
                                    : hasCropFeed
                                      ? 'bg-[#6fa457] text-[#11160e] hover:bg-[#82b869]'
                                      : 'border border-[#e2a735]/40 bg-[#2b2517] text-[#f0cb72] hover:bg-[#38301e]'
                                }`}
                              >
                                <Wheat className="h-3 w-3 shrink-0" />
                                <span className="truncate">
                                  {fed
                                    ? 'شبعان'
                                    : isFull
                                      ? 'ممتلئ'
                                      : hasCropFeed
                                        ? `إطعام (${def.feedQty} ${ITEMS[def.feedItem].name})`
                                        : `علف ${def.feedCoinCost}`}
                                </span>
                              </button>
                              <button
                                type="button"
                                disabled={care >= 95}
                                onClick={() => onCareLivestock(id)}
                                title="تنظيف واعتناء (+خبرة)"
                                className={`flex shrink-0 cursor-pointer items-center justify-center gap-0.5 rounded px-2 py-1 text-[10px] font-semibold transition-colors ${
                                  care >= 95
                                    ? 'cursor-default bg-[#f4f1e8]/6 text-[#7f7a6c]'
                                    : needsCare
                                      ? 'bg-[#5fa4cf] text-[#0e151a] hover:bg-[#77b6dc]'
                                      : 'border border-[#f4f1e8]/15 bg-[#1c2226] text-[#9ecae6] hover:bg-[#242e35]'
                                }`}
                              >
                                <Heart className="h-3 w-3" />
                                <span>عناية</span>
                              </button>
                            </div>
                            {herdLv < 3 && (
                              <button
                                type="button"
                                onClick={() => onUpgradeHerd(id)}
                                className="flex w-full cursor-pointer items-center justify-center gap-1 rounded border border-[#e2a735]/30 bg-[#211e14] py-0.5 font-mono-num text-[9.5px] font-semibold text-[#f3ce74] hover:bg-[#2c281b]"
                              >
                                <ArrowUpCircle className="h-2.5 w-2.5" />
                                <span>قطيع {herdLv + 1} ({herdCost.toLocaleString()})</span>
                              </button>
                            )}
                          </div>
                        </>
                      ) : canBuy ? (
                        <button
                          type="button"
                          onClick={() => onBuyLivestock(id)}
                          className={`flex w-full cursor-pointer items-center justify-center gap-1 rounded py-1.5 font-mono-num text-[10.5px] font-bold transition-colors ${
                            snap.coins >= def.purchaseCost
                              ? 'bg-[#e2a735] text-[#171812] hover:bg-[#eab64d]'
                              : 'border border-[#e2a735]/35 bg-[#232016] text-[#d6b76c] hover:bg-[#2c281b]'
                          }`}
                        >
                          <span>شراء ({def.purchaseCost.toLocaleString()} عملة)</span>
                        </button>
                      ) : (
                        <div className="flex items-center justify-center gap-1 rounded bg-[#121510] py-1.5 text-[10px] text-[#8d8878]">
                          <Lock className="h-3 w-3" />
                          <span>تُفتح في المرحلة {def.stageRequired}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {tab === 'craft' && (
              <div className="flex flex-col gap-2.5">
                {/* Active Workshop Slots */}
                <div className="flex items-center gap-2 overflow-x-auto">
                  <span className="shrink-0 text-[11px] font-medium text-[#a8a292] tabular-nums">
                    خانات الورشة ({maxSlots}/{MAX_WORKSHOP_SLOTS}):
                  </span>
                  {snap.craftingSlots.map((slot) => {
                    const locked = slot.slotIndex >= maxSlots;
                    if (locked) {
                      return (
                        <div
                          key={slot.slotIndex}
                          className="flex h-9 w-[112px] shrink-0 items-center justify-center gap-1 rounded border border-dashed border-[#f4f1e8]/12 bg-[#161914] text-[10px] text-[#7a7668]"
                        >
                          <Lock className="h-3 w-3" />
                          <span>مقفلة</span>
                        </div>
                      );
                    }
                    if (!slot.recipeId) {
                      return (
                        <div
                          key={slot.slotIndex}
                          className="flex h-9 w-[112px] shrink-0 items-center justify-center rounded border border-[#f4f1e8]/10 bg-[#1a1d17] text-[10px] text-[#8a8576]"
                        >
                          متاحة
                        </div>
                      );
                    }
                    return (
                      <button
                        key={slot.slotIndex}
                        type="button"
                        disabled={!slot.ready}
                        onClick={() => onCollectCraft(slot.slotIndex)}
                        className={`relative flex h-9 w-[142px] shrink-0 items-center gap-2 overflow-hidden rounded border px-2 text-right transition-colors ${
                          slot.ready
                            ? 'cursor-pointer border-[#e2a735] bg-[#2a2518] hover:bg-[#352f1e]'
                            : 'cursor-default border-[#f4f1e8]/14 bg-[#1c2019]'
                        }`}
                      >
                        <ItemIcon itemId={slot.recipeId} size={22} />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[10px] font-bold text-[#f4f1e8]">
                            {ITEMS[slot.recipeId].name}
                          </div>
                          <div className="font-mono-num text-[9px] text-[#c7bfa8]">
                            {slot.ready
                              ? 'انقر للاستلام'
                              : `${formatShortDuration(Math.ceil(slot.duration - slot.elapsed))} متبقية`}
                          </div>
                        </div>
                        {!slot.ready && (
                          <div
                            className="absolute bottom-0 right-0 h-[2px] bg-[#7ab362]"
                            style={{ width: `${slot.progress * 100}%` }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Recipe List */}
                <div className="hr-scroll flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {RECIPES.map((recipe) => {
                    const unlocked = recipe.stageRequired <= snap.stage;
                    const hasInputs = recipe.ingredients.every(
                      (ing) => (snap.inventory[ing.itemId] ?? 0) >= ing.qty,
                    );
                    const hasSlot = snap.craftingSlots.some(
                      (s) => s.slotIndex < maxSlots && !s.recipeId,
                    );
                    const canCraft = unlocked && hasInputs && hasSlot;

                    return (
                      <button
                        key={recipe.id}
                        type="button"
                        disabled={!canCraft}
                        onClick={() => onStartCraft(recipe.id)}
                        className={`flex shrink-0 items-center gap-2 rounded-md border px-2.5 py-1.5 text-right transition-colors ${
                          !unlocked
                            ? 'cursor-not-allowed border-[#f4f1e8]/6 bg-[#171a14] opacity-45'
                            : canCraft
                              ? 'cursor-pointer border-[#7ab362]/55 bg-[#1f261b] hover:bg-[#273121]'
                              : 'cursor-not-allowed border-[#f4f1e8]/10 bg-[#1a1d17] opacity-80'
                        }`}
                      >
                        <div className="flex h-8 w-8 items-center justify-center rounded bg-[#11140f]">
                          <ItemIcon itemId={recipe.id} size={28} />
                        </div>
                        <div className="min-w-[126px]">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="truncate text-[11px] font-bold text-[#f4f1e8]">
                              {recipe.name}
                            </span>
                            <span className="font-mono-num text-[10px] text-[#e8b449]">
                              {ITEMS[recipe.id].sellPrice}
                              {(snap.stationLevels[RECIPE_STATION[recipe.id]] ?? 1) > 1
                                ? ` · م${snap.stationLevels[RECIPE_STATION[recipe.id]]}`
                                : ''}
                            </span>
                          </div>
                          {unlocked ? (
                            <div className="truncate text-[10px] text-[#a7a293]">
                              {recipe.ingredients
                                .map((ing) => `${ing.qty} ${ITEMS[ing.itemId].name}`)
                                .join(' + ')}{' '}
                              · <span className="font-mono-num">{formatShortDuration(recipe.craftSeconds)}</span>
                            </div>
                          ) : (
                            <div className="text-[10px] text-[#8d8878]">
                              تُفتح مرحلة {recipe.stageRequired}
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === 'storage' && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-mono-num font-bold ${
                        snap.barnUsed >= snap.barnCapacity
                          ? 'text-[#f08b6f]'
                          : snap.barnUsed >= snap.barnCapacity * 0.85
                            ? 'text-[#f3ce74]'
                            : 'text-[#a9c894]'
                      }`}
                    >
                      السعة: {snap.barnUsed} / {snap.barnCapacity}
                    </span>
                    <span className="text-[#9e9888]">
                      · عرض اليوم:{' '}
                      <span className="font-bold text-[#f3ce74]">
                        {ITEMS[snap.featuredItemId].name} (×1.4)
                      </span>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onUpgradeBarnCoins}
                    className="cursor-pointer rounded border border-[#e2a735]/40 bg-[#252116] px-2.5 py-0.5 font-mono-num text-[10.5px] font-bold text-[#f6d67a] hover:bg-[#312c1d]"
                  >
                    +15 سعة ({snap.barnUpgradeCost.toLocaleString()} عملة)
                  </button>
                </div>
                <div className="hr-scroll flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {ITEM_ORDER.filter(
                    (id) => (snap.inventory[id] ?? 0) > 0 || ITEMS[id].stageRequired <= snap.stage,
                  ).map((id) => {
                    const def = ITEMS[id];
                    const qty = snap.inventory[id] ?? 0;
                    const goldenQty = snap.goldenInventory[id] ?? 0;
                    const isFeatured = id === snap.featuredItemId;

                    return (
                      <div
                        key={id}
                        className={`flex shrink-0 flex-col gap-1.5 rounded-md border p-2 ${
                          isFeatured
                            ? 'border-[#e2a735]/60 bg-[#252116]'
                            : 'border-[#f4f1e8]/10 bg-[#1b1f18]'
                        }`}
                        style={{ minWidth: 118 }}
                      >
                        <div className="flex items-center gap-2">
                          <div className="flex h-8 w-8 items-center justify-center rounded bg-[#11140f]">
                            <ItemIcon itemId={id} golden={goldenQty > 0} size={28} />
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-[11px] font-bold text-[#f4f1e8]">
                              {def.name}
                            </div>
                            <div className="flex items-center gap-1 font-mono-num text-[10px] text-[#b4af9f]">
                              <span>×{qty}</span>
                              {isFeatured && (
                                <span className="text-[9px] font-bold text-[#f3ce74]">×1.4</span>
                              )}
                              {goldenQty > 0 && (
                                <span className="flex items-center gap-0.5 text-[#f2c855]">
                                  <Sparkles className="h-2.5 w-2.5" />
                                  {goldenQty}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={qty <= 0}
                            onClick={() => onSellItem(id, 1, false)}
                            className={`flex-1 cursor-pointer rounded px-2 py-0.5 font-mono-num text-[10px] font-medium transition-colors ${
                              qty > 0
                                ? 'bg-[#2a2e24] text-[#e8b449] hover:bg-[#363b2f]'
                                : 'cursor-not-allowed bg-[#f4f1e8]/5 text-[#6e6a5f]'
                            }`}
                          >
                            بيع {Math.round(def.sellPrice * (isFeatured ? 1.4 : 1))}
                          </button>
                          {goldenQty > 0 && (
                            <button
                              type="button"
                              onClick={() => onSellItem(id, 1, true)}
                              title="بيع النسخة الذهبية (×2.5 القيمة)"
                              className="cursor-pointer rounded bg-[#4a3a18] px-1.5 py-0.5 font-mono-num text-[10px] font-semibold text-[#ffd873] hover:bg-[#5c481e]"
                            >
                              ★{Math.round(def.sellPrice * 2.5 * (isFeatured ? 1.4 : 1))}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === 'view' && (
              <div className="flex flex-col gap-2">
                {/* Camera Focus Presets */}
                <div className="hr-scroll flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  <span className="shrink-0 text-[11px] text-[#a7a293]">الكاميرا:</span>
                  {cameraButtons.map(([preset, label]) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => onCameraPreset(preset)}
                      className="shrink-0 cursor-pointer rounded border border-[#f4f1e8]/12 bg-[#1c2019] px-2.5 py-1 text-xs text-[#e5dfd0] transition-colors hover:border-[#e2a735]/50 hover:bg-[#262b21]"
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Day / Night Lighting Presets & Speed */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Sun className="h-3.5 w-3.5 text-[#e2a735]" />
                    {(
                      [
                        ['auto', 'دورة تلقائية'],
                        ['morning', 'صباح'],
                        ['golden', 'غروب ذهبي'],
                        ['night', 'ليل'],
                      ] as Array<[TimePreset, string]>
                    ).map(([preset, label]) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => onTimePreset(preset)}
                        className={`cursor-pointer rounded px-2.5 py-1 text-xs transition-colors ${
                          snap.timePreset === preset
                            ? 'bg-[#e2a735] font-bold text-[#171812]'
                            : 'border border-[#f4f1e8]/12 bg-[#1c2019] text-[#d9d3c4] hover:bg-[#262b21]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onToggleWeather}
                      className={`flex cursor-pointer items-center gap-1 rounded px-2.5 py-1 text-xs transition-colors ${
                        snap.weather === 'rain'
                          ? 'bg-[#5fa4cf] font-bold text-[#0e151a]'
                          : 'border border-[#f4f1e8]/12 bg-[#1c2019] text-[#d9d3c4] hover:bg-[#262b21]'
                      }`}
                    >
                      <CloudRain className="h-3.5 w-3.5" />
                      <span>{snap.weather === 'rain' ? 'مطر خير' : 'شمس صافية'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onToggleAmbient}
                      className={`flex cursor-pointer items-center gap-1 rounded px-2.5 py-1 text-xs transition-colors ${
                        !snap.ambientMuted
                          ? 'bg-[#6fa457] font-bold text-[#10160d]'
                          : 'border border-[#f4f1e8]/12 bg-[#1c2019] text-[#d9d3c4] hover:bg-[#262b21]'
                      }`}
                    >
                      <Music className="h-3.5 w-3.5" />
                      <span>{snap.ambientMuted ? 'الطبيعة مكتومة' : 'أصوات الطبيعة'}</span>
                    </button>
                    <div className="flex items-center gap-1">
                      <span className="ml-1 text-[11px] text-[#a7a293]">السرعة:</span>
                      {([1, 2, 4] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => onSpeed(m)}
                          className={`cursor-pointer rounded px-2 py-1 font-mono-num text-xs transition-colors ${
                            snap.speedMultiplier === m
                              ? 'bg-[#7ab362] font-bold text-[#12170f]'
                              : 'border border-[#f4f1e8]/12 bg-[#1c2019] text-[#d9d3c4] hover:bg-[#262b21]'
                          }`}
                        >
                          {m}×
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
