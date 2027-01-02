import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpCircle,
  Coins,
  Eye,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { BottomDock, DockTab } from './components/BottomDock';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OrdersPanel } from './components/OrdersPanel';
import { PWAInstallButton } from './components/PWAInstallButton';
import { TitleScreen } from './components/TitleScreen';
import { CROPS } from './game/data';
import { HarvestRealmsEngine } from './game/engine';
import { HudSnapshot } from './game/types';

function formatClock(timeOfDay: number): string {
  const totalMinutes = Math.floor(timeOfDay * 24 * 60);
  const h24 = Math.floor(totalMinutes / 60) % 24;
  const m = totalMinutes % 60;
  const period = h24 >= 12 ? 'م' : 'ص';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${m.toString().padStart(2, '0')} ${period}`;
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<HarvestRealmsEngine | null>(null);
  const [snap, setSnap] = useState<HudSnapshot | null>(null);
  const [ordersOpen, setOrdersOpen] = useState(
    () => typeof window === 'undefined' || window.innerWidth >= 960,
  );
  const [dockOpen, setDockOpen] = useState(true);
  const [dockTab, setDockTab] = useState<DockTab>('seeds');
  const [cleanView, setCleanView] = useState(false);
  const [hasSave, setHasSave] = useState(false);

  useEffect(() => {
    try {
      setHasSave(Boolean(localStorage.getItem('harvest_realms_save_v2')));
    } catch {
      setHasSave(false);
    }

    const container = mountRef.current;
    if (!container) return;

    const engine = new HarvestRealmsEngine(container, {
      onSnapshot: (next) => setSnap(next),
      onOpenCraft: () => {
        setCleanView(false);
        setDockOpen(true);
        setDockTab('craft');
      },
    });
    engineRef.current = engine;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'h' || e.key === 'H') {
        setCleanView((prev) => !prev);
      }
    };
    const onResize = () => {
      if (window.innerWidth < 960) {
        setOrdersOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const engine = engineRef.current;

  return (
    <div dir="rtl" className="relative h-[100dvh] w-screen overflow-hidden bg-[#141712]">
      {/* Isolated WebGL Canvas Container */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Title Screen over live orbiting 3D farm */}
      {snap?.phase === 'title' && (
        <TitleScreen
          hasSave={hasSave}
          graphicsQuality={snap.graphicsQuality}
          onToggleQuality={() => engine?.toggleGraphicsQuality()}
          onStart={() => engine?.startGame()}
          onReset={() => engine?.resetFarm()}
        />
      )}

      {/* Active Gameplay HUD */}
      {snap && snap.phase !== 'title' && (
        <div className="pointer-events-none fixed inset-0 z-10">
          {/* Top-Left Utility Controls (Always accessible; includes one-tap clean view toggle) */}
          <div className="pointer-events-auto fixed left-3 top-3 flex items-center gap-1.5 sm:left-4">
            <button
              type="button"
              onClick={() => setCleanView((v) => !v)}
              title={cleanView ? 'إظهار الواجهة' : 'تنظيف الشاشة'}
              aria-label={cleanView ? 'إظهار الواجهة' : 'تنظيف الشاشة'}
              className={`flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                cleanView
                  ? 'border-[#e2a735]/65 bg-[#e2a735] text-[#171812] hover:bg-[#eab64d]'
                  : 'w-9 border-[#f4f1e8]/12 bg-[#141712]/92 px-0 text-[#e4ded0] hover:border-[#e2a735]/50 hover:bg-[#20241c]'
              }`}
            >
              {cleanView ? (
                <>
                  <Eye className="h-4 w-4" />
                  <span>إظهار الواجهة</span>
                </>
              ) : (
                <EyeOff className="h-4 w-4" />
              )}
            </button>
            {!cleanView && (
              <>
                <button
                  type="button"
                  onClick={() => engine?.toggleMute()}
                  aria-label={snap.muted ? 'تشغيل الصوت' : 'كتم الصوت'}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#f4f1e8]/12 bg-[#141712]/92 text-[#e4ded0] transition-colors hover:border-[#e2a735]/50 hover:bg-[#20241c]"
                >
                  {snap.muted ? <VolumeX className="h-4 w-4 text-[#a8a292]" /> : <Volume2 className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => engine?.togglePause()}
                  aria-label="إيقاف مؤقت"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#f4f1e8]/12 bg-[#141712]/92 text-[#e4ded0] transition-colors hover:border-[#e2a735]/50 hover:bg-[#20241c]"
                >
                  <Pause className="h-4 w-4" />
                </button>
              </>
            )}
          </div>

          {!cleanView && (
            <>
              {/* Top-Right Compact Status Bar (RTL primary corner) */}
              <div className="pointer-events-auto fixed right-3 top-3 flex max-w-[calc(100vw-156px)] flex-wrap items-center gap-2 rounded-lg border border-[#f4f1e8]/12 bg-[#141712]/92 px-3 py-2 shadow-lg sm:right-4 sm:gap-3 sm:px-3.5">
                {/* Coins */}
                <div className="flex items-center gap-1.5 pl-3 border-l border-[#f4f1e8]/12">
                  <Coins className="h-4 w-4 text-[#e2a735]" />
                  <span className="font-mono-num text-sm font-semibold text-[#f6e3a8]">
                    {snap.coins.toLocaleString()}
                  </span>
                </div>

                {/* Stage & XP Progress Indicator */}
                <div className="flex items-center gap-2 border-l border-[#f4f1e8]/12 pl-3">
                  <div className="min-w-[140px] leading-tight">
                    <div className="text-xs font-bold text-[#f4f1e8]">
                      مرحلة {snap.stage} من {snap.totalStages} · {snap.stageDef.name}
                    </div>
                    {snap.nextStageDef ? (
                      <div className="mt-1 space-y-0.5">
                        <div className="flex items-center justify-between font-mono-num text-[9.5px] text-[#a9c894]">
                          <span>
                            خبرة {snap.xp.toLocaleString()} / {snap.nextStageDef.xpRequired.toLocaleString()}
                          </span>
                          <span>
                            {Math.min(
                              100,
                              Math.round(
                                ((snap.xp - snap.stageXpStart) /
                                  Math.max(1, snap.stageXpTarget - snap.stageXpStart)) *
                                  100,
                              ),
                            )}
                            %
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0f120d]">
                          <div
                            className="h-full bg-[#7ab362] transition-all duration-300"
                            style={{
                              width: `${Math.max(
                                0,
                                Math.min(
                                  100,
                                  ((snap.xp - snap.stageXpStart) /
                                    Math.max(1, snap.stageXpTarget - snap.stageXpStart)) *
                                    100,
                                ),
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="font-mono-num text-[10px] text-[#f2c855]">
                        خبرة {snap.xp.toLocaleString()} · أعلى مرحلة
                      </div>
                    )}
                  </div>
                  {snap.nextStageDef && (
                    <button
                      type="button"
                      disabled={!snap.canUpgradeStage}
                      onClick={() => engine?.upgradeStage()}
                      title={`المرحلة التالية: ${snap.nextStageDef.name} (${snap.nextStageDef.xpRequired} خبرة، ${snap.nextStageDef.coinsRequired} عملة)`}
                      className={`flex cursor-pointer items-center gap-1 rounded px-2.5 py-1 text-[11px] font-bold transition-colors ${
                        snap.canUpgradeStage
                          ? 'bg-[#e2a735] text-[#171812] hover:bg-[#eab64d]'
                          : 'cursor-default border border-[#f4f1e8]/12 bg-[#1d2119] text-[#a9a495]'
                      }`}
                    >
                      <ArrowUpCircle className="h-3.5 w-3.5" />
                      <span className="font-mono-num">
                        {snap.canUpgradeStage
                          ? `ترقية للمرحلة ${snap.nextStageDef.stage}`
                          : `${snap.nextStageDef.coinsRequired.toLocaleString()} عملة`}
                      </span>
                    </button>
                  )}
                </div>

                {/* Day & Clock */}
                <div className="flex items-center gap-1.5 text-xs text-[#d6d0c0]">
                  <Sun className="h-3.5 w-3.5 text-[#e2a735]" />
                  <span className="font-mono-num">
                    اليوم {snap.day} · {formatClock(snap.timeOfDay)}
                  </span>
                </div>
              </div>

              {/* Subtle Plot Hover Readout (Top-Center below header, non-intrusive) */}
              {snap.hoveredCell && snap.hoveredCell.status !== 'locked' && (
                <div className="pointer-events-none fixed left-1/2 top-16 -translate-x-1/2 rounded border border-[#f4f1e8]/12 bg-[#141712]/90 px-3 py-1 text-[11px] text-[#e7e2d5]">
                  {snap.hoveredCell.cropId ? (
                    <span className="font-mono-num">
                      {snap.hoveredCell.isGolden ? '★ ذهبي ' : ''}
                      {CROPS[snap.hoveredCell.cropId].name} ·{' '}
                      {snap.hoveredCell.status === 'ready'
                        ? 'جاهز للحصاد'
                        : `${Math.round(snap.hoveredCell.progress * 100)}% نمو`}
                      {snap.hoveredCell.watered ? ' · مروي' : ''}
                    </span>
                  ) : (
                    <span>
                      {snap.hoveredCell.status === 'empty'
                        ? 'أرض غير محروثة · انقر للحرث'
                        : `مربع جاهز · انقر لزراعة ${CROPS[snap.selectedSeed].name}`}
                    </span>
                  )}
                </div>
              )}

              {/* Ephemeral Toast Stack */}
              {snap.toasts.length > 0 && (
                <div className="pointer-events-none fixed left-1/2 top-[96px] flex -translate-x-1/2 flex-col items-center gap-1.5">
                  {snap.toasts.map((t) => (
                    <div
                      key={t.id}
                      className={`rounded border px-3 py-1.5 text-xs font-medium shadow-md ${
                        t.kind === 'golden'
                          ? 'border-[#e2a735]/70 bg-[#2a2314]/96 text-[#ffdc7c]'
                          : t.kind === 'stage'
                            ? 'border-[#e2a735] bg-[#242117]/96 text-[#f7e7ba]'
                            : t.kind === 'warn'
                              ? 'border-[#d26c49]/60 bg-[#271b16]/96 text-[#f0a58b]'
                              : 'border-[#f4f1e8]/15 bg-[#161a14]/95 text-[#ece7d9]'
                      }`}
                    >
                      {t.text}
                    </div>
                  ))}
                </div>
              )}

              {/* Left Orders Side Panel (RTL) */}
              <OrdersPanel
                snap={snap}
                open={ordersOpen}
                onToggle={() => setOrdersOpen((v) => !v)}
                onFulfill={(id) => engine?.fulfillOrder(id)}
              />

              {/* Bottom Unified Control Dock */}
              <BottomDock
                snap={snap}
                open={dockOpen}
                tab={dockTab}
                onToggleOpen={() => setDockOpen((v) => !v)}
                onTabChange={setDockTab}
                onSelectTool={(t) => engine?.setTool(t)}
                onSelectSeed={(c) => engine?.setSelectedSeed(c)}
                onHarvestAll={() => engine?.harvestAllReady()}
                onWaterAll={() => engine?.waterAllPlanted()}
                onCollectLivestock={(id) => engine?.collectLivestock(id)}
                onCollectAllLivestock={() => engine?.collectAllLivestock()}
                onFeedLivestock={(id) => engine?.feedLivestock(id)}
                onFeedAllLivestock={() => engine?.feedAllLivestock()}
                onCareLivestock={(id) => engine?.careLivestock(id)}
                onStartCraft={(r) => engine?.startCraft(r)}
                onCollectCraft={(s) => engine?.collectCraftSlot(s)}
                onSellItem={(id, qty, golden) => engine?.sellItem(id, qty, golden)}
                onCameraPreset={(p) => engine?.setCameraPreset(p)}
                onTimePreset={(p) => engine?.setTimePreset(p)}
                onSpeed={(m) => engine?.setSpeedMultiplier(m)}
              />
            </>
          )}
        </div>
      )}

      {/* Pause Modal */}
      {snap?.phase === 'paused' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0d100c]/72 p-4">
          <div className="w-full max-w-sm rounded-lg border border-[#f4f1e8]/15 bg-[#161a14] p-6 shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-[#f4f1e8]">إيقاف مؤقت</h2>
            <p className="mt-1 text-xs text-[#a9a495]">
              المرحلة {snap.stage} من {snap.totalStages} · {snap.stageDef.name} · اليوم {snap.day}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-2.5 border-y border-[#f4f1e8]/10 py-4 text-xs">
              <div>
                <div className="text-[#989385]">نقاط الخبرة</div>
                <div className="font-mono-num text-base font-semibold text-[#87c36c]">
                  {snap.xp.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-[#989385]">إجمالي الحصاد</div>
                <div className="font-mono-num text-base font-semibold text-[#f4f1e8]">
                  {snap.totalHarvests}
                </div>
              </div>
              <div>
                <div className="text-[#989385]">النسخ الذهبية</div>
                <div className="font-mono-num text-base font-semibold text-[#f2c855]">
                  {snap.goldenHarvests}
                </div>
              </div>
              <div>
                <div className="text-[#989385]">الطلبات والمنتجات</div>
                <div className="font-mono-num text-base font-semibold text-[#f4f1e8]">
                  {snap.totalOrdersFulfilled} · {snap.totalCrafted}
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => engine?.togglePause()}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-md bg-[#e2a735] px-4 py-2.5 text-sm font-bold text-[#171812] transition-colors hover:bg-[#eab64d]"
              >
                <Play className="h-4 w-4" />
                <span>استئناف اللعب</span>
              </button>
              <PWAInstallButton compact />
              <button
                type="button"
                onClick={() => engine?.toggleGraphicsQuality()}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-[#f4f1e8]/15 bg-[#1e231b] px-4 py-2.5 text-sm font-medium text-[#e4ded0] transition-colors hover:border-[#e2a735]/45 hover:bg-[#282e24]"
              >
                {snap.graphicsQuality === 'fast' ? (
                  <>
                    <Zap className="h-4 w-4 text-[#e2a735]" />
                    <span>الأداء: سريع (للتابلت) — اضغط للجودة العالية</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 text-[#87c36c]" />
                    <span>الأداء: جودة عالية — اضغط للوضع السريع</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => engine?.resetFarm()}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-[#f4f1e8]/15 bg-[#1e231b] px-4 py-2.5 text-sm font-medium text-[#e4ded0] transition-colors hover:bg-[#282e24]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>إعادة بدء المزرعة</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stage 8 Victory Modal */}
      {snap?.phase === 'victory' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0d100c]/75 p-4">
          <div className="w-full max-w-md rounded-lg border border-[#e2a735]/50 bg-[#171b14] p-7 text-center shadow-2xl">
            <div className="text-xs font-medium tracking-wide text-[#e2a735]">
              تم الوصول إلى المرحلة {snap.totalStages}
            </div>
            <h2 className="font-display mt-2 text-3xl font-bold text-[#f4f1e8]">
              واحة العز الكبرى
            </h2>
            <p className="mt-2 text-sm text-[#c4beae]">
              فتحتَ جميع الـ 64 مربعاً زراعياً، و6 خانات للورشة، وكافة الحظائر التراثية من أبقار وأغنام وماعز وأرانب ودواجن وبرج الحمام وبركة الأسماك وإبل الواحة.
            </p>
            <div className="mt-5 grid grid-cols-3 gap-2 border-y border-[#f4f1e8]/10 py-4 text-xs">
              <div>
                <div className="text-[#999384]">الأرباح</div>
                <div className="font-mono-num text-sm font-semibold text-[#f2c855]">
                  {snap.totalEarned.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-[#999384]">الحصاد</div>
                <div className="font-mono-num text-sm font-semibold text-[#f4f1e8]">
                  {snap.totalHarvests}
                </div>
              </div>
              <div>
                <div className="text-[#999384]">الطلبات</div>
                <div className="font-mono-num text-sm font-semibold text-[#87c36c]">
                  {snap.totalOrdersFulfilled}
                </div>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => engine?.dismissVictory()}
                className="cursor-pointer rounded-md bg-[#e2a735] px-5 py-2.5 text-sm font-bold text-[#171812] hover:bg-[#eab64d]"
              >
                متابعة الزراعة
              </button>
              <button
                type="button"
                onClick={() => engine?.resetFarm()}
                className="cursor-pointer rounded-md border border-[#f4f1e8]/15 bg-[#1e231b] px-5 py-2.5 text-sm font-medium text-[#e4ded0] hover:bg-[#282e24]"
              >
                مزرعة جديدة
              </button>
            </div>
          </div>
        </div>
      )}
      <OfflineIndicator />
    </div>
  );
}
