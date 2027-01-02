import { ArrowUpCircle, Heart, Lock, Sparkles, Wheat, X } from 'lucide-react';
import { getHerdUpgradeCost, ITEMS, LIVESTOCK } from '../game/data';
import { HudSnapshot, LivestockId } from '../game/types';
import { ItemIcon } from './ItemIcon';

interface HabitatCardProps {
  snap: HudSnapshot;
  onClose: () => void;
  onFeed: (id: LivestockId) => void;
  onCare: (id: LivestockId) => void;
  onCollect: (id: LivestockId) => void;
  onUpgradeHerd: (id: LivestockId) => void;
  onBuy: (id: LivestockId) => void;
}

export function HabitatCard({
  snap,
  onClose,
  onFeed,
  onCare,
  onCollect,
  onUpgradeHerd,
  onBuy,
}: HabitatCardProps) {
  const id = snap.selectedHabitat;
  if (!id) return null;

  const def = LIVESTOCK[id];
  const st = snap.livestock.find((s) => s.id === id);
  const unlocked = st?.unlocked ?? (def.stageRequired <= snap.stage && def.purchaseCost === 0);
  const canBuy = !unlocked && def.stageRequired <= snap.stage && def.purchaseCost > 0;
  const herdLv = st?.herdLevel ?? 1;
  const maxCap = def.maxStored * herdLv;
  const readyCount = st?.readyCount ?? 0;
  const progress = st?.progress ?? 0;
  const fed = st?.fed ?? false;
  const care = Math.round(st?.care ?? 100);
  const isFull = readyCount >= maxCap;
  const needsCare = care < 60;
  const hasCropFeed = (snap.inventory[def.feedItem] ?? 0) >= def.feedQty;
  const upgradeCost = getHerdUpgradeCost(id, herdLv);

  return (
    <div
      dir="rtl"
      className="pointer-events-auto fixed bottom-[210px] left-1/2 z-20 w-[min(320px,92vw)] -translate-x-1/2 rounded-lg border border-[#e2a735]/45 bg-[#151913]/96 p-3 shadow-2xl sm:bottom-[228px]"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-[#10130e]">
            <ItemIcon itemId={def.yields[0].itemId} size={28} />
          </div>
          <div>
            <div className="flex items-center gap-1.5 text-sm font-bold text-[#f4f1e8]">
              <span>{def.name}</span>
              {unlocked && (
                <span className="rounded bg-[#262317] px-1.5 py-0.5 font-mono-num text-[9.5px] text-[#f3ce74]">
                  قطيع {herdLv}/3
                </span>
              )}
            </div>
            <div className="text-[10px] text-[#a9a495]">
              {unlocked
                ? def.yields.map((y) => ITEMS[y.itemId].name).join(' · ')
                : `تُفتح في المرحلة ${def.stageRequired}`}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق بطاقة الحظيرة"
          className="cursor-pointer rounded p-1 text-[#9e9888] hover:bg-[#f4f1e8]/10 hover:text-[#f4f1e8]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {!unlocked ? (
        canBuy ? (
          <button
            type="button"
            onClick={() => onBuy(id)}
            className={`mt-3 w-full cursor-pointer rounded py-2 font-mono-num text-xs font-bold transition-colors ${
              snap.coins >= def.purchaseCost
                ? 'bg-[#e2a735] text-[#171812] hover:bg-[#eab64d]'
                : 'border border-[#e2a735]/40 bg-[#232016] text-[#d6b76c] hover:bg-[#2d291c]'
            }`}
          >
            شراء حظيرة {def.name} ({def.purchaseCost.toLocaleString()} عملة)
          </button>
        ) : (
          <div className="mt-3 flex items-center justify-center gap-1.5 rounded bg-[#10130e] py-2 text-xs text-[#9c9686]">
            <Lock className="h-3.5 w-3.5" />
            <span>تُفتح هذه الحظيرة عند المرحلة {def.stageRequired}</span>
          </div>
        )
      ) : (
        <div className="mt-2.5 space-y-2 text-[11px]">
          <div className="space-y-1">
            <div className="flex items-center justify-between font-mono-num text-[10px] text-[#c2bcaa]">
              <span>جاهز: {readyCount}/{maxCap}</span>
              <span className={!fed && !isFull ? 'text-[#eab64d]' : ''}>
                {isFull ? 'ممتلئ' : fed ? `${Math.round(progress * 100)}%` : 'جائع'}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0f120d]">
              <div
                className="h-full transition-all duration-200"
                style={{
                  width: `${Math.min(100, (isFull ? 1 : progress) * 100)}%`,
                  backgroundColor: readyCount > 0 ? '#e2a735' : fed ? '#6f9b5a' : '#8a6b3e',
                }}
              />
            </div>
            <div className="flex items-center justify-between font-mono-num text-[10px]">
              <span className={needsCare ? 'text-[#e8986b]' : 'text-[#89b9d6]'}>
                العناية: {care}%
              </span>
              <span className="text-[#999383]">
                السرعة: ×{(1 + (herdLv - 1) * 0.25).toFixed(2)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {readyCount > 0 && (
              <button
                type="button"
                onClick={() => onCollect(id)}
                className="flex flex-1 cursor-pointer items-center justify-center gap-1 rounded bg-[#e2a735] px-2.5 py-1.5 font-bold text-[#171812] hover:bg-[#eab64d]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>جمع ({readyCount})</span>
              </button>
            )}
            <button
              type="button"
              disabled={fed || isFull}
              onClick={() => onFeed(id)}
              className={`flex flex-1 cursor-pointer items-center justify-center gap-1 rounded px-2.5 py-1.5 font-semibold ${
                fed || isFull
                  ? 'cursor-default bg-[#f4f1e8]/6 text-[#7f7a6c]'
                  : hasCropFeed
                    ? 'bg-[#6fa457] text-[#11160e] hover:bg-[#82b869]'
                    : 'border border-[#e2a735]/40 bg-[#2b2517] text-[#f0cb72] hover:bg-[#38301e]'
              }`}
            >
              <Wheat className="h-3.5 w-3.5" />
              <span>
                {fed ? 'شبعان' : isFull ? 'ممتلئ' : hasCropFeed ? 'إطعام' : `علف ${def.feedCoinCost}`}
              </span>
            </button>
            <button
              type="button"
              disabled={care >= 95}
              onClick={() => onCare(id)}
              className={`flex cursor-pointer items-center justify-center gap-1 rounded px-2.5 py-1.5 font-semibold ${
                care >= 95
                  ? 'cursor-default bg-[#f4f1e8]/6 text-[#7f7a6c]'
                  : 'bg-[#5fa4cf] text-[#0e151a] hover:bg-[#77b6dc]'
              }`}
            >
              <Heart className="h-3.5 w-3.5" />
              <span>عناية</span>
            </button>
          </div>

          {herdLv < 3 && (
            <button
              type="button"
              onClick={() => onUpgradeHerd(id)}
              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded border border-[#e2a735]/35 bg-[#232016] py-1.5 font-mono-num text-[10.5px] font-bold text-[#f3ce74] hover:bg-[#2f2b1d]"
            >
              <ArrowUpCircle className="h-3.5 w-3.5" />
              <span>ترقية القطيع للمستوى {herdLv + 1} ({upgradeCost.toLocaleString()} عملة)</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
