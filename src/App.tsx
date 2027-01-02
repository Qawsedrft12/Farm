import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUpCircle,
  Cloud,
  Coins,
  Eye,
  EyeOff,
  Gem,
  Music,
  Pause,
  Play,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { AccountModal } from './components/AccountModal';
import { BottomDock, DockTab } from './components/BottomDock';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HabitatCard } from './components/HabitatCard';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OrdersPanel } from './components/OrdersPanel';
import { PWAInstallButton } from './components/PWAInstallButton';
import { HubTab, ShopAndQuestsModal } from './components/ShopAndQuestsModal';
import { TitleScreen } from './components/TitleScreen';
import {
  CloudFarmDoc,
  CloudUser,
  contributeWeeklyChallenge,
  loadFarmFromCloud,
  saveFarmToCloud,
  subscribeAuth,
} from './game/cloud';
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
  const [hubOpen, setHubOpen] = useState(false);
  const [hubTab, setHubTab] = useState<HubTab>('shop');
  const [accountOpen, setAccountOpen] = useState(false);
  const [cloudUser, setCloudUser] = useState<CloudUser | null>(null);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [cloudConflict, setCloudConflict] = useState<CloudFarmDoc | null>(null);
  const cloudUserRef = useRef<CloudUser | null>(null);
  const syncTimerRef = useRef<number | null>(null);
  const lastCoopRef = useRef<{ harvests: number; orders: number } | null>(null);
  const checkedConflictUidRef = useRef<string | null>(null);

  useEffect(() => {
    cloudUserRef.current = cloudUser;
  }, [cloudUser]);

  const pushCloudSave = useCallback(async (userOverride?: CloudUser | null) => {
    const u = userOverride ?? cloudUserRef.current;
    const eng = engineRef.current;
    if (!u || !eng || (typeof navigator !== 'undefined' && !navigator.onLine)) return;
    setSyncStatus('saving');
    try {
      const saveData = eng.exportSaveData();
      const unlockedAnimalsCount = Object.values(saveData.livestock ?? {}).filter(
        (l) => l && l.unlocked,
      ).length;
      await saveFarmToCloud(u, {
        stage: saveData.stage,
        coins: saveData.coins,
        gems: saveData.gems ?? 0,
        xp: saveData.xp ?? 0,
        totalEarned: saveData.totalEarned,
        totalHarvests: saveData.totalHarvests,
        totalOrdersFulfilled: saveData.totalOrdersFulfilled,
        barnCapacity: saveData.barnCapacity ?? 30,
        ownedDecorations: saveData.ownedDecorations ?? [],
        unlockedAnimalsCount,
        hideName: Boolean(saveData.hideName),
        saveData: saveData as unknown as Record<string, unknown>,
      });
      if (lastCoopRef.current) {
        const hDelta = Math.max(0, saveData.totalHarvests - lastCoopRef.current.harvests);
        const oDelta = Math.max(0, saveData.totalOrdersFulfilled - lastCoopRef.current.orders);
        if (hDelta > 0 || oDelta > 0) {
          void contributeWeeklyChallenge(hDelta, oDelta);
        }
      }
      lastCoopRef.current = {
        harvests: saveData.totalHarvests,
        orders: saveData.totalOrdersFulfilled,
      };
      setSyncStatus('saved');
    } catch {
      setSyncStatus('error');
    }
  }, []);

  const pullCloudSave = useCallback(async (userOverride?: CloudUser | null) => {
    const u = userOverride ?? cloudUserRef.current;
    const eng = engineRef.current;
    if (!u || !eng) return;
    const doc = await loadFarmFromCloud(u);
    if (!doc?.saveData) {
      throw new Error('NO_CLOUD_SAVE');
    }
    eng.importCloudSave(doc.saveData);
    lastCoopRef.current = {
      harvests: doc.totalHarvests ?? 0,
      orders: doc.totalOrdersFulfilled ?? 0,
    };
    setSyncStatus('saved');
  }, []);

  const handleToggleHideName = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.toggleHideName();
    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }
    if (cloudUserRef.current) {
      void pushCloudSave();
    }
  }, [pushCloudSave]);

  useEffect(() => {
    const unsub = subscribeAuth((u) => {
      setCloudUser(u);
      cloudUserRef.current = u;
      if (!u) {
        setSyncStatus('idle');
        checkedConflictUidRef.current = null;
        return;
      }
      if (checkedConflictUidRef.current === u.uid) return;
      checkedConflictUidRef.current = u.uid;
      void loadFarmFromCloud(u)
        .then((remote) => {
          const eng = engineRef.current;
          if (!remote?.saveData || !eng) return;
          const local = eng.exportSaveData();
          lastCoopRef.current = {
            harvests: local.totalHarvests,
            orders: local.totalOrdersFulfilled,
          };
          const stageDiff = remote.stage !== local.stage;
          const earnedDiff = Math.abs((remote.totalEarned ?? 0) - local.totalEarned) > 80;
          if (stageDiff || earnedDiff) {
            setCloudConflict(remote);
          }
        })
        .catch(() => {
          // ignore silent check errors
        });
    });
    return unsub;
  }, []);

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
      onLocalSave: () => {
        if (!cloudUserRef.current) return;
        if (syncTimerRef.current !== null) {
          window.clearTimeout(syncTimerRef.current);
        }
        syncTimerRef.current = window.setTimeout(() => {
          syncTimerRef.current = null;
          void pushCloudSave();
        }, 12000);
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
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
      }
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      engine.dispose();
      engineRef.current = null;
    };
  }, [pushCloudSave]);

  const engine = engineRef.current;

  return (
    <ErrorBoundary>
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
          onReset={() => setConfirmResetOpen(true)}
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
                  onClick={() => {
                    setHubTab(
                      snap.claimableAchievementsCount > 0
                        ? 'achievements'
                        : snap.canClaimDailyLogin || snap.claimableQuestsCount > 0
                          ? 'quests'
                          : 'shop',
                    );
                    setHubOpen(true);
                  }}
                  title="المتجر والديكور والمهام والإنجازات"
                  aria-label="المتجر والديكور والمهام والإنجازات"
                  className="relative flex h-9 cursor-pointer items-center justify-center gap-1 rounded-lg border border-[#f4f1e8]/12 bg-[#141712]/92 px-2.5 text-xs font-semibold text-[#f3ce74] transition-colors hover:border-[#e2a735]/50 hover:bg-[#20241c]"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span className="hidden sm:inline">السوق</span>
                  {(snap.canClaimDailyLogin ||
                    snap.claimableQuestsCount > 0 ||
                    snap.claimableAchievementsCount > 0) && (
                    <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#e2a735]" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setAccountOpen(true)}
                  title="الحساب السحابي والأكواد والهدايا"
                  aria-label="الحساب السحابي والأكواد والهدايا"
                  className="flex h-9 cursor-pointer items-center justify-center gap-1 rounded-lg border border-[#f4f1e8]/12 bg-[#141712]/92 px-2.5 text-xs font-semibold text-[#7fe0d0] transition-colors hover:border-[#49c5b1]/55 hover:bg-[#20241c]"
                >
                  <Cloud className="h-4 w-4" />
                  <span className="hidden sm:inline">
                    {cloudUser?.isAdmin ? 'الأدمن' : 'الأكواد'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => engine?.toggleAmbient()}
                  title={snap.ambientMuted ? 'تشغيل أصوات الطبيعة' : 'كتم أصوات الطبيعة'}
                  aria-label={snap.ambientMuted ? 'تشغيل أصوات الطبيعة' : 'كتم أصوات الطبيعة'}
                  className="hidden h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#f4f1e8]/12 bg-[#141712]/92 text-[#e4ded0] transition-colors hover:border-[#e2a735]/50 hover:bg-[#20241c] sm:flex"
                >
                  <Music className={`h-4 w-4 ${snap.ambientMuted ? 'text-[#7f7a6c]' : 'text-[#87c36c]'}`} />
                </button>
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
              {/* Top-Right Compact Status Bar (RTL primary corner, responsive for mobile) */}
              <div className="pointer-events-auto fixed right-3 top-3 flex max-w-[calc(100vw-205px)] flex-wrap items-center gap-1.5 rounded-lg border border-[#f4f1e8]/12 bg-[#141712]/92 px-2.5 py-1.5 shadow-lg sm:right-4 sm:max-w-[calc(100vw-330px)] sm:gap-3 sm:px-3.5 sm:py-2">
                {/* Coins & Gems */}
                <div className="flex items-center gap-2.5 border-l border-[#f4f1e8]/12 pl-3">
                  <div className="flex items-center gap-1">
                    <Coins className="h-4 w-4 text-[#e2a735]" />
                    <span className="font-mono-num text-sm font-semibold text-[#f6e3a8]">
                      {snap.coins.toLocaleString()}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setHubTab('shop');
                      setHubOpen(true);
                    }}
                    title="جواهر الواحة · اضغط لفتح المتجر"
                    className="flex cursor-pointer items-center gap-1 hover:opacity-85"
                  >
                    <Gem className="h-3.5 w-3.5 text-[#49c5b1]" />
                    <span className="font-mono-num text-sm font-semibold text-[#7fe0d0]">
                      {snap.gems.toLocaleString()}
                    </span>
                  </button>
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
                      title={`المرحلة التالية: ${snap.nextStageDef.name} (يُخصم ${snap.nextStageDef.xpRequired.toLocaleString()} خبرة و${snap.nextStageDef.coinsRequired.toLocaleString()} عملة)`}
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

              {/* Floating World Popups (+coins / +xp / +crop) */}
              {snap.floatingPopups.length > 0 && (
                <div className="pointer-events-none fixed inset-0 overflow-hidden">
                  {snap.floatingPopups.map((p) => (
                    <div
                      key={p.id}
                      style={{
                        left: `${p.x}px`,
                        top: `${p.y}px`,
                        color: p.color,
                        opacity: Math.max(0, 1 - p.progress * p.progress),
                        transform: 'translate(-50%, -50%)',
                      }}
                      className="fixed font-mono-num text-xs font-bold drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]"
                    >
                      {p.text}
                    </div>
                  ))}
                </div>
              )}

              {/* Compact 4-step First-Minute Onboarding Banner */}
              {snap.tutorialStep < 4 && (
                <div className="pointer-events-auto fixed left-1/2 top-[68px] z-20 flex max-w-[92vw] -translate-x-1/2 items-center gap-2.5 rounded-lg border border-[#e2a735]/55 bg-[#1b1a13]/95 px-3.5 py-2 text-xs text-[#f6e3a8] shadow-xl sm:top-[76px]">
                  <span className="font-mono-num rounded bg-[#e2a735] px-1.5 py-0.5 text-[10px] font-bold text-[#171812]">
                    {snap.tutorialStep + 1}/4
                  </span>
                  <span>
                    {snap.tutorialStep === 0
                      ? 'اختر بذرة القمح من الأسفل وانقر مربعاً محروثاً للزراعة!'
                      : snap.tutorialStep === 1
                        ? 'اضغط على حظيرة الدجاج لإطعامها أو جمع البيض.'
                        : snap.tutorialStep === 2
                          ? 'افتح لوحة الطلبات على اليسار وسلّم أول طلبية.'
                          : 'احصد محصولك الأول عند نضجه!'}
                  </span>
                  <button
                    type="button"
                    onClick={() => engine?.dismissTutorial()}
                    aria-label="إخفاء الدليل"
                    className="cursor-pointer rounded p-0.5 text-[#c8b98b] hover:bg-[#f4f1e8]/10 hover:text-[#f4f1e8]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {/* Floating Livestock Habitat Action Card */}
              <HabitatCard
                snap={snap}
                onClose={() => engine?.selectHabitat(null)}
                onFeed={(id) => engine?.feedLivestock(id)}
                onCare={(id) => engine?.careLivestock(id)}
                onCollect={(id) => engine?.collectLivestock(id)}
                onUpgradeHerd={(id) => engine?.upgradeLivestockHerd(id)}
                onBuy={(id) => engine?.buyLivestock(id)}
              />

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
                onUpgradeHerd={(id) => engine?.upgradeLivestockHerd(id)}
                onBuyLivestock={(id) => engine?.buyLivestock(id)}
                onStartCraft={(r) => engine?.startCraft(r)}
                onCollectCraft={(s) => engine?.collectCraftSlot(s)}
                onSellItem={(id, qty, golden) => engine?.sellItem(id, qty, golden)}
                onUpgradeBarnCoins={() => engine?.upgradeBarnWithCoins()}
                onCameraPreset={(p) => engine?.setCameraPreset(p)}
                onTimePreset={(p) => engine?.setTimePreset(p)}
                onToggleWeather={() => engine?.toggleWeather()}
                onToggleAmbient={() => engine?.toggleAmbient()}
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
                onClick={() => setConfirmResetOpen(true)}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-[#f4f1e8]/15 bg-[#1e231b] px-4 py-2.5 text-sm font-medium text-[#e4ded0] transition-colors hover:bg-[#282e24]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>إعادة بدء المزرعة</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Final Stage Victory Modal */}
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
                onClick={() => setConfirmResetOpen(true)}
                className="cursor-pointer rounded-md border border-[#f4f1e8]/15 bg-[#1e231b] px-5 py-2.5 text-sm font-medium text-[#e4ded0] hover:bg-[#282e24]"
              >
                مزرعة جديدة
              </button>
            </div>
          </div>
        </div>
      )}
      {snap && (
        <ShopAndQuestsModal
          open={hubOpen}
          initialTab={hubTab}
          snap={snap}
          cloudUser={cloudUser}
          onClose={() => setHubOpen(false)}
          onOpenAccount={() => {
            setHubOpen(false);
            setAccountOpen(true);
          }}
          onToggleHideName={handleToggleHideName}
          onSpeedUpCrops={() => engine?.speedUpCrops()}
          onSpeedUpAll={() => engine?.speedUpAllTimers()}
          onBuyCoins={(pack) => engine?.buyCoinsPack(pack)}
          onBuySeeds={() => engine?.buySeedPack()}
          onBuyUpgrade={(id) => engine?.buyPermanentUpgrade(id)}
          onBuyDecoration={(id) => engine?.buyDecoration(id)}
          onUpgradeStation={(id) => engine?.upgradeStation(id)}
          onUpgradeBarnCoins={() => engine?.upgradeBarnWithCoins()}
          onUpgradeBarnGems={() => engine?.upgradeBarnWithGems()}
          onClaimDailyLogin={() => engine?.claimDailyLogin()}
          onClaimQuest={(id) => engine?.claimDailyQuest(id)}
          onClaimAchievement={(id) => engine?.claimAchievement(id)}
        />
      )}
      <AccountModal
        open={accountOpen}
        cloudUser={cloudUser}
        hideName={snap?.hideName ?? false}
        syncStatus={syncStatus}
        onClose={() => setAccountOpen(false)}
        onToggleHideName={handleToggleHideName}
        onManualSaveCloud={() => pushCloudSave()}
        onManualLoadCloud={() => pullCloudSave()}
        onApplyGiftReward={(r) => engine?.applyGiftCodeReward(r)}
        onApplyFriendGift={(kind, qty, fromName) => engine?.applyFriendGift(kind, qty, fromName)}
      />

      {/* Confirm New Farm Reset Dialog */}
      {confirmResetOpen && (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a0c09]/80 p-4"
        >
          <div className="w-full max-w-sm rounded-lg border border-[#d26c49]/50 bg-[#181a15] p-5 text-center shadow-2xl">
            <h3 className="font-display text-xl font-bold text-[#f4f1e8]">بدء مزرعة جديدة؟</h3>
            <p className="mt-2 text-xs text-[#c4beae]">
              سيؤدي هذا لمسح التقدم المحلي الحالي والبدء من المرحلة 1. لا يمكن التراجع عن هذه الخطوة.
            </p>
            <div className="mt-5 flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setConfirmResetOpen(false);
                  engine?.resetFarm();
                }}
                className="cursor-pointer rounded-md bg-[#c95b3c] px-4 py-2 text-xs font-bold text-[#fff5ef] hover:bg-[#dc6949]"
              >
                نعم، ابدأ من جديد
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="cursor-pointer rounded-md border border-[#f4f1e8]/15 bg-[#20241c] px-4 py-2 text-xs font-medium text-[#e4ded0] hover:bg-[#2a3025]"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cloud Save Conflict Prompt */}
      {cloudConflict && (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a0c09]/80 p-4"
        >
          <div className="w-full max-w-sm rounded-lg border border-[#e2a735]/50 bg-[#171a14] p-5 text-center shadow-2xl">
            <h3 className="font-display text-xl font-bold text-[#f4f1e8]">
              وجدنا مزرعة محفوظة على السحابة
            </h3>
            <p className="mt-2 text-xs text-[#c4beae]">
              السحابة: مرحلة <span className="font-mono-num text-[#f3ce74]">{cloudConflict.stage}</span> ·{' '}
              أرباح <span className="font-mono-num text-[#f3ce74]">{cloudConflict.totalEarned.toLocaleString()}</span>.
              هل تريد تحميلها أم الاحتفاظ بالمزرعة المفتوحة حالياً؟
            </p>
            <div className="mt-5 flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  engine?.importCloudSave(cloudConflict.saveData);
                  setCloudConflict(null);
                  setSyncStatus('saved');
                }}
                className="cursor-pointer rounded-md bg-[#e2a735] px-4 py-2 text-xs font-bold text-[#171812] hover:bg-[#eab64d]"
              >
                تحميل من السحابة
              </button>
              <button
                type="button"
                onClick={() => {
                  setCloudConflict(null);
                  void pushCloudSave();
                }}
                className="cursor-pointer rounded-md border border-[#f4f1e8]/15 bg-[#20241c] px-4 py-2 text-xs font-medium text-[#e4ded0] hover:bg-[#2a3025]"
              >
                الاحتفاظ بالحالية
              </button>
            </div>
          </div>
        </div>
      )}

      <OfflineIndicator />
    </div>
    </ErrorBoundary>
  );
}
