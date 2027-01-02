import { ChevronLeft, ChevronRight, Clock, Coins, Sparkles } from 'lucide-react';
import { CROPS, ITEMS } from '../game/data';
import { HudSnapshot } from '../game/types';
import { ItemIcon } from './ItemIcon';

interface OrdersPanelProps {
  snap: HudSnapshot;
  open: boolean;
  onToggle: () => void;
  onFulfill: (orderId: string) => void;
}

function formatTimer(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

export function OrdersPanel({ snap, open, onToggle, onFulfill }: OrdersPanelProps) {
  const readyCount = snap.orders.filter(
    (o) => (snap.inventory[o.itemId] ?? 0) >= o.quantity,
  ).length;

  if (!open) {
    return (
      <button
        type="button"
        onClick={onToggle}
        className="pointer-events-auto fixed left-4 top-20 z-10 flex cursor-pointer items-center gap-2 rounded-md border border-[#f4f1e8]/15 bg-[#141712]/92 px-3 py-2 text-xs font-medium text-[#f4f1e8] transition-colors hover:border-[#e2a735]/50 hover:bg-[#1e221a]"
      >
        <ChevronRight className="h-3.5 w-3.5 text-[#b3ae9e]" />
        <span>الطلبات</span>
        <span className="font-mono-num text-[#e2a735]">
          {readyCount > 0 ? `${readyCount}/${snap.orders.length}` : snap.orders.length}
        </span>
      </button>
    );
  }

  return (
    <aside
      dir="rtl"
      className="pointer-events-auto fixed left-3 top-[68px] z-10 flex w-[240px] flex-col rounded-lg border border-[#f4f1e8]/12 bg-[#141712]/94 shadow-lg sm:left-4 sm:w-[262px]"
      style={{ maxHeight: 'calc(100vh - 236px)' }}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#f4f1e8]/10 px-3.5 py-2.5">
        <div className="flex items-baseline gap-2">
          <h2 className="text-xs font-bold text-[#f4f1e8]">الطلبات</h2>
          <span className="text-[11px] text-[#a7a190] tabular-nums">
            {snap.orders.length} نشط
          </span>
        </div>
        <button
          type="button"
          onClick={onToggle}
          aria-label="طي لوحة الطلبات"
          className="cursor-pointer rounded p-1 text-[#b3ae9e] transition-colors hover:bg-[#f4f1e8]/10 hover:text-[#f4f1e8]"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>

      {/* Order Cards */}
      <div className="hr-scroll flex flex-col gap-2 overflow-y-auto p-2.5">
        {snap.orders.length === 0 ? (
          <div className="py-6 text-center text-xs text-[#9c9686]">
            وصول طلبات جديدة قريباً...
          </div>
        ) : (
          snap.orders.map((ord) => {
            const have = snap.inventory[ord.itemId] ?? 0;
            const canFulfill = have >= ord.quantity;
            const timeRatio = Math.max(0, Math.min(1, ord.timeLeft / ord.timeLimit));
            const lowTime = timeRatio < 0.25;

            return (
              <div
                key={ord.id}
                className={`flex flex-col gap-2 rounded-md border p-2.5 transition-colors ${
                  canFulfill
                    ? 'border-[#e2a735]/45 bg-[#222419]'
                    : 'border-[#f4f1e8]/10 bg-[#1a1e17]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-[#f4f1e8]">
                      {ord.customerName}
                    </div>
                    <div className="truncate text-[11px] text-[#9e9888]">{ord.customerRole}</div>
                  </div>
                  <div
                    className={`flex items-center gap-1 font-mono-num text-[11px] ${
                      lowTime ? 'text-[#e07254]' : 'text-[#a7a190]'
                    }`}
                  >
                    <Clock className="h-3 w-3" />
                    <span>{formatTimer(ord.timeLeft)}</span>
                  </div>
                </div>

                {/* Item & Quantity */}
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-[#11140f]">
                    <ItemIcon itemId={ord.itemId} size={32} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-medium text-[#ede8db]">
                      {ITEMS[ord.itemId].name}
                    </div>
                    <div className="font-mono-num text-[11px] text-[#b5b0a0]">
                      <span className={canFulfill ? 'text-[#87c36c]' : 'text-[#d8c5a0]'}>
                        {have}
                      </span>{' '}
                      / {ord.quantity} في المخزن
                    </div>
                  </div>
                </div>

                {/* Rewards & Action */}
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <div className="flex flex-col">
                    {ord.bonusSeed && ord.rewardCoins === 0 ? (
                      <>
                        <div className="flex items-center gap-1 text-[11px] font-bold text-[#9ed686]">
                          <Sparkles className="h-3 w-3 shrink-0" />
                          <span>
                            +{ord.bonusSeed.qty} بذرة {CROPS[ord.bonusSeed.cropId].name}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 font-mono-num text-[10px] text-[#a7a190]">
                          <span>محدود يومياً</span>
                          <span>·</span>
                          <span className="text-[#87c36c]">+{ord.rewardXp} خبرة</span>
                        </div>
                      </>
                    ) : (
                      <div className="flex items-center gap-2 font-mono-num text-xs font-semibold">
                        <span className="flex items-center gap-1 text-[#e8b449]">
                          <Coins className="h-3 w-3" />
                          +{ord.rewardCoins}
                        </span>
                        <span className="text-[10px] font-medium text-[#87c36c]">
                          +{ord.rewardXp} خبرة
                        </span>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={!canFulfill}
                    onClick={() => onFulfill(ord.id)}
                    className={`cursor-pointer rounded px-3.5 py-2 text-xs font-bold transition-colors ${
                      canFulfill
                        ? 'bg-[#e2a735] text-[#171812] hover:bg-[#eab64d]'
                        : 'cursor-not-allowed bg-[#f4f1e8]/8 text-[#817d70]'
                    }`}
                  >
                    تسليم
                  </button>
                </div>

                {/* Countdown line */}
                <div className="h-[2px] w-full overflow-hidden rounded-full bg-[#f4f1e8]/10">
                  <div
                    className="h-full transition-all duration-150"
                    style={{
                      width: `${timeRatio * 100}%`,
                      backgroundColor: lowTime ? '#d86545' : canFulfill ? '#e2a735' : '#6f8f5d',
                    }}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
