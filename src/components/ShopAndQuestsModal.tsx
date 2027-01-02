import { useEffect, useState } from 'react';
import {
  Award,
  Check,
  Coins,
  Eye,
  EyeOff,
  Gem,
  Gift,
  Hammer,
  Home,
  Package,
  Palette,
  Send,
  ShoppingBag,
  Sparkles,
  Trophy,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  adminFetchRealNames,
  CloudUser,
  fetchLeaderboard,
  fetchWeeklyChallenge,
  GiftItemKind,
  LeaderboardRow,
  sendFriendGift,
  WeeklyChallengeRecord,
} from '../game/cloud';
import {
  ACHIEVEMENTS,
  DECORATIONS,
  getStationUpgradeCost,
  ITEMS,
  STATIONS,
} from '../game/data';
import {
  AchievementId,
  DecorationId,
  HudSnapshot,
  PermanentUpgradeId,
  StationId,
} from '../game/types';

export type HubTab = 'shop' | 'decor' | 'quests' | 'achievements' | 'leaderboard';

interface ShopAndQuestsModalProps {
  open: boolean;
  initialTab?: HubTab;
  snap: HudSnapshot;
  cloudUser: CloudUser | null;
  onClose: () => void;
  onOpenAccount: () => void;
  onToggleHideName: () => void;
  onSpeedUpCrops: () => void;
  onSpeedUpAll: () => void;
  onBuyCoins: (pack: 'small' | 'large') => void;
  onBuySeeds: () => void;
  onBuyUpgrade: (id: PermanentUpgradeId) => void;
  onBuyDecoration: (id: DecorationId) => void;
  onUpgradeStation: (id: StationId) => void;
  onUpgradeBarnCoins: () => void;
  onUpgradeBarnGems: () => void;
  onClaimDailyLogin: () => void;
  onClaimQuest: (id: string) => void;
  onClaimAchievement: (id: AchievementId) => void;
}

export function ShopAndQuestsModal({
  open,
  initialTab = 'shop',
  snap,
  cloudUser,
  onClose,
  onOpenAccount,
  onToggleHideName,
  onSpeedUpCrops,
  onSpeedUpAll,
  onBuyCoins,
  onBuySeeds,
  onBuyUpgrade,
  onBuyDecoration,
  onUpgradeStation,
  onUpgradeBarnCoins,
  onUpgradeBarnGems,
  onClaimDailyLogin,
  onClaimQuest,
  onClaimAchievement,
}: ShopAndQuestsModalProps) {
  const [tab, setTab] = useState<HubTab>(initialTab);
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [realNames, setRealNames] = useState<Record<string, string>>({});
  const [loadingLb, setLoadingLb] = useState(false);
  const [lbError, setLbError] = useState('');
  const [weekly, setWeekly] = useState<WeeklyChallengeRecord | null>(null);
  const [visitRow, setVisitRow] = useState<LeaderboardRow | null>(null);
  const [giftTarget, setGiftTarget] = useState<LeaderboardRow | null>(null);
  const [giftStatus, setGiftStatus] = useState<string>('');
  const [sendingGift, setSendingGift] = useState(false);

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  useEffect(() => {
    if (!open || tab !== 'leaderboard' || !cloudUser) return;
    let alive = true;
    setLoadingLb(true);
    setLbError('');
    Promise.all([
      fetchLeaderboard(),
      fetchWeeklyChallenge().catch(() => null),
      cloudUser.isAdmin ? adminFetchRealNames(cloudUser) : Promise.resolve({}),
    ])
      .then(([list, wk, names]) => {
        if (!alive) return;
        setRows(list);
        setRealNames(names);
        if (wk) setWeekly(wk);
      })
      .catch(() => {
        if (alive) setLbError('تعذر تحميل الترتيب حالياً.');
      })
      .finally(() => {
        if (alive) setLoadingLb(false);
      });
    return () => {
      alive = false;
    };
  }, [open, tab, cloudUser, snap.hideName]);

  if (!open) return null;

  const permanentUpgrades: Array<{
    id: PermanentUpgradeId;
    title: string;
    desc: string;
    cost: number;
  }> = [
    {
      id: 'feed_mill',
      title: 'معمل العلف الذكي',
      desc: 'خصم 30% من تكلفة شراء العلف بالعملات و+3 خبرة عند كل إطعام.',
      cost: 18,
    },
    {
      id: 'lucky_pond',
      title: 'بركة الحظ الذهبي',
      desc: 'زيادة دائمة +5% لفرصة ظهور المحاصيل الذهبية النادرة.',
      cost: 25,
    },
    {
      id: 'merchant_cart',
      title: 'عربة التاجر',
      desc: 'زيادة دائمة +15% في مكافأة العملات لكل طلبية تُسلَّم.',
      cost: 30,
    },
  ];

  const featuredDef = ITEMS[snap.featuredItemId];

  const handleSendGift = async (itemKind: GiftItemKind, qty: number, label: string) => {
    if (!cloudUser || !giftTarget) return;
    setSendingGift(true);
    setGiftStatus('');
    try {
      await sendFriendGift(cloudUser, giftTarget.ownerId, itemKind, qty);
      setGiftStatus(`تم إرسال ${label} إلى ${giftTarget.displayName}!`);
      window.setTimeout(() => {
        setGiftTarget(null);
        setGiftStatus('');
      }, 1100);
    } catch (err) {
      setGiftStatus(err instanceof Error ? err.message : 'تعذر إرسال الهدية حالياً.');
    } finally {
      setSendingGift(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#0d100c]/75 p-3 sm:p-5"
    >
      <div className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-[#f4f1e8]/15 bg-[#151913] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#f4f1e8]/10 px-4 py-3">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-xl font-bold text-[#f4f1e8]">السوق والإنجازات</h2>
            <div className="flex items-center gap-2 rounded bg-[#10130e] px-2.5 py-1 font-mono-num text-xs">
              <span className="flex items-center gap-1 text-[#f6d67a]">
                <Coins className="h-3.5 w-3.5 text-[#e2a735]" />
                {snap.coins.toLocaleString()}
              </span>
              <span className="text-[#56534a]">|</span>
              <span className="flex items-center gap-1 text-[#7fe0d0]">
                <Gem className="h-3.5 w-3.5 text-[#49c5b1]" />
                {snap.gems.toLocaleString()}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="cursor-pointer rounded p-1.5 text-[#a9a495] hover:bg-[#f4f1e8]/10 hover:text-[#f4f1e8]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="hr-scroll flex items-center gap-1 overflow-x-auto border-b border-[#f4f1e8]/10 bg-[#121610] px-4 py-2">
          {(
            [
              { id: 'shop', label: 'المتجر', icon: ShoppingBag },
              { id: 'decor', label: 'الديكور والمنشآت', icon: Palette },
              {
                id: 'quests',
                label:
                  snap.canClaimDailyLogin || snap.claimableQuestsCount > 0
                    ? `المهام (${(snap.canClaimDailyLogin ? 1 : 0) + snap.claimableQuestsCount})`
                    : 'المهام',
                icon: Gift,
              },
              {
                id: 'achievements',
                label:
                  snap.claimableAchievementsCount > 0
                    ? `الإنجازات (${snap.claimableAchievementsCount})`
                    : 'الإنجازات',
                icon: Award,
              },
              { id: 'leaderboard', label: 'الترتيب والتعاون', icon: Trophy },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                tab === id
                  ? 'bg-[#e2a735] text-[#171812]'
                  : 'text-[#bfb9a8] hover:bg-[#f4f1e8]/8 hover:text-[#f4f1e8]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="hr-scroll flex-1 space-y-4 overflow-y-auto p-4 text-xs">
          {tab === 'shop' && (
            <>
              {/* Featured market bonus + Barn upgrade */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="rounded-md border border-[#e2a735]/35 bg-[#221f15] p-3">
                  <div className="flex items-center gap-1.5 font-bold text-[#f4d47c]">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>عرض السوق اليوم</span>
                  </div>
                  <p className="mt-1 text-[#d7d0be]">
                    بيع <span className="font-bold text-[#f4f1e8]">{featuredDef.name}</span> من
                    المخزن اليوم يعطي <span className="font-mono-num text-[#e8b449]">×1.4</span>{' '}
                    قيمة إضافية!
                  </p>
                </div>
                <div className="rounded-md border border-[#f4f1e8]/12 bg-[#1a1f18] p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 font-bold text-[#f4f1e8]">
                      <Package className="h-3.5 w-3.5 text-[#7ab362]" />
                      <span>سعة المخزن</span>
                    </div>
                    <span className="font-mono-num text-[#9ed686]">
                      {snap.barnUsed} / {snap.barnCapacity}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onUpgradeBarnCoins}
                      className="flex-1 cursor-pointer rounded bg-[#2a2f24] py-1.5 font-mono-num font-semibold text-[#f3ce74] hover:bg-[#363d2f]"
                    >
                      +15 خانة ({snap.barnUpgradeCost.toLocaleString()} عملة)
                    </button>
                    <button
                      type="button"
                      onClick={onUpgradeBarnGems}
                      className="cursor-pointer rounded bg-[#18332f] px-2.5 py-1.5 font-mono-num font-semibold text-[#7fe0d0] hover:bg-[#1f423d]"
                    >
                      {snap.barnGemCost} جوهرة
                    </button>
                  </div>
                </div>
              </div>

              {/* Speedups & Packs */}
              <div>
                <h3 className="mb-2 text-[11px] font-bold text-[#b8b2a2]">تسريع وحزم الجواهر</h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={onSpeedUpCrops}
                    className="flex cursor-pointer items-center justify-between rounded-md border border-[#f4f1e8]/12 bg-[#1a1f18] p-3 text-right hover:border-[#49c5b1]/55 hover:bg-[#20261e]"
                  >
                    <div>
                      <div className="flex items-center gap-1.5 font-bold text-[#f4f1e8]">
                        <Zap className="h-3.5 w-3.5 text-[#e2a735]" />
                        <span>إنضاج جميع المحاصيل</span>
                      </div>
                      <div className="mt-0.5 text-[10px] text-[#a9a495]">كل المزروعات تجهز فوراً</div>
                    </div>
                    <span className="flex items-center gap-1 rounded bg-[#18332f] px-2 py-1 font-mono-num font-bold text-[#7fe0d0]">
                      <Gem className="h-3 w-3" /> 4
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onSpeedUpAll}
                    className="flex cursor-pointer items-center justify-between rounded-md border border-[#f4f1e8]/12 bg-[#1a1f18] p-3 text-right hover:border-[#49c5b1]/55 hover:bg-[#20261e]"
                  >
                    <div>
                      <div className="flex items-center gap-1.5 font-bold text-[#f4f1e8]">
                        <Sparkles className="h-3.5 w-3.5 text-[#49c5b1]" />
                        <span>تسريع المزرعة بالكامل</span>
                      </div>
                      <div className="mt-0.5 text-[10px] text-[#a9a495]">محاصيل + ورشة + كل الحيوانات</div>
                    </div>
                    <span className="flex items-center gap-1 rounded bg-[#18332f] px-2 py-1 font-mono-num font-bold text-[#7fe0d0]">
                      <Gem className="h-3 w-3" /> 6
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onBuySeeds}
                    className="flex cursor-pointer items-center justify-between rounded-md border border-[#f4f1e8]/12 bg-[#1a1f18] p-3 text-right hover:border-[#49c5b1]/55 hover:bg-[#20261e]"
                  >
                    <div>
                      <div className="font-bold text-[#f4f1e8]">حزمة بذور نادرة</div>
                      <div className="mt-0.5 text-[10px] text-[#a9a495]">+2 لأحدث محصولين مفتوحين</div>
                    </div>
                    <span className="flex items-center gap-1 rounded bg-[#18332f] px-2 py-1 font-mono-num font-bold text-[#7fe0d0]">
                      <Gem className="h-3 w-3" /> 7
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onBuyCoins('small')}
                    className="flex cursor-pointer items-center justify-between rounded-md border border-[#f4f1e8]/12 bg-[#1a1f18] p-3 text-right hover:border-[#49c5b1]/55 hover:bg-[#20261e]"
                  >
                    <div>
                      <div className="font-bold text-[#f4f1e8]">كيس عملات (+450)</div>
                      <div className="mt-0.5 text-[10px] text-[#a9a495]">رصيد فوري لتوسعة المزرعة</div>
                    </div>
                    <span className="flex items-center gap-1 rounded bg-[#18332f] px-2 py-1 font-mono-num font-bold text-[#7fe0d0]">
                      <Gem className="h-3 w-3" /> 8
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onBuyCoins('large')}
                    className="flex cursor-pointer items-center justify-between rounded-md border border-[#e2a735]/30 bg-[#211f15] p-3 text-right hover:border-[#e2a735]/65 sm:col-span-2"
                  >
                    <div>
                      <div className="font-bold text-[#f6e3a8]">صندوق عملات كبير (+1,300)</div>
                      <div className="mt-0.5 text-[10px] text-[#bfb59a]">قيمة أفضل من الكيس الصغير</div>
                    </div>
                    <span className="flex items-center gap-1 rounded bg-[#18332f] px-2.5 py-1 font-mono-num font-bold text-[#7fe0d0]">
                      <Gem className="h-3 w-3" /> 20
                    </span>
                  </button>
                </div>
              </div>

              {/* Permanent Upgrades */}
              <div>
                <h3 className="mb-2 text-[11px] font-bold text-[#b8b2a2]">منشآت وترقيات دائمة</h3>
                <div className="space-y-2">
                  {permanentUpgrades.map((u) => {
                    const owned = snap.upgrades[u.id];
                    return (
                      <div
                        key={u.id}
                        className="flex items-center justify-between gap-3 rounded-md border border-[#f4f1e8]/12 bg-[#1a1f18] p-3"
                      >
                        <div>
                          <div className="font-bold text-[#f4f1e8]">{u.title}</div>
                          <div className="mt-0.5 text-[10.5px] text-[#a9a495]">{u.desc}</div>
                        </div>
                        {owned ? (
                          <span className="flex shrink-0 items-center gap-1 rounded bg-[#23321e] px-2.5 py-1 text-[11px] font-bold text-[#8fd072]">
                            <Check className="h-3.5 w-3.5" /> مفعّلة
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onBuyUpgrade(u.id)}
                            className="flex shrink-0 cursor-pointer items-center gap-1 rounded bg-[#49c5b1] px-3 py-1.5 font-mono-num font-bold text-[#0c1a17] hover:bg-[#62d4c2]"
                          >
                            <Gem className="h-3 w-3" /> {u.cost}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Redeem code shortcut */}
              <div className="flex items-center justify-between rounded-md border border-dashed border-[#e2a735]/40 bg-[#1a1c15] p-3">
                <div className="text-[#cfc9b9]">لديك كود هدية أو شحن جواهر؟</div>
                <button
                  type="button"
                  onClick={onOpenAccount}
                  className="cursor-pointer rounded bg-[#e2a735] px-3 py-1.5 text-xs font-bold text-[#171812] hover:bg-[#eab64d]"
                >
                  تفعيل كود
                </button>
              </div>
            </>
          )}

          {tab === 'decor' && (
            <>
              <div>
                <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-[#b8b2a2]">
                  <Palette className="h-3.5 w-3.5 text-[#e2a735]" />
                  <span>ديكورات تراثية تظهر مباشرة في المزرعة</span>
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {DECORATIONS.map((dec) => {
                    const owned = snap.ownedDecorations.includes(dec.id);
                    return (
                      <div
                        key={dec.id}
                        className={`flex flex-col justify-between gap-2 rounded-md border p-3 ${
                          owned
                            ? 'border-[#7ab362]/45 bg-[#1b2418]'
                            : 'border-[#f4f1e8]/12 bg-[#1a1f18]'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-[#f4f1e8]">{dec.name}</div>
                          <div className="mt-0.5 text-[10.5px] text-[#a9a495]">{dec.description}</div>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="font-mono-num text-[10px] text-[#9ec894]">
                            +{dec.xpReward} خبرة
                          </span>
                          {owned ? (
                            <span className="flex items-center gap-1 rounded bg-[#23321e] px-2.5 py-1 text-[10.5px] font-bold text-[#8fd072]">
                              <Check className="h-3 w-3" /> موضوعة
                            </span>
                          ) : dec.gemCost > 0 ? (
                            <button
                              type="button"
                              onClick={() => onBuyDecoration(dec.id)}
                              className="flex cursor-pointer items-center gap-1 rounded bg-[#49c5b1] px-2.5 py-1 font-mono-num font-bold text-[#0c1a17] hover:bg-[#62d4c2]"
                            >
                              <Gem className="h-3 w-3" /> {dec.gemCost}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onBuyDecoration(dec.id)}
                              className="flex cursor-pointer items-center gap-1 rounded bg-[#e2a735] px-2.5 py-1 font-mono-num font-bold text-[#171812] hover:bg-[#eab64d]"
                            >
                              <Coins className="h-3 w-3" /> {dec.coinCost.toLocaleString()}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-[#b8b2a2]">
                  <Hammer className="h-3.5 w-3.5 text-[#7ab362]" />
                  <span>ترقية محطات الورشة (سرعة تصنيع +20% لكل مستوى)</span>
                </h3>
                <div className="space-y-2">
                  {STATIONS.map((st) => {
                    const lv = snap.stationLevels[st.id] ?? 1;
                    const maxed = lv >= 3;
                    const cost = getStationUpgradeCost(st.id, lv);
                    return (
                      <div
                        key={st.id}
                        className="flex items-center justify-between gap-3 rounded-md border border-[#f4f1e8]/12 bg-[#1a1f18] p-3"
                      >
                        <div>
                          <div className="flex items-center gap-2 font-bold text-[#f4f1e8]">
                            <span>{st.name}</span>
                            <span className="rounded bg-[#262317] px-1.5 py-0.5 font-mono-num text-[10px] text-[#f3ce74]">
                              مستوى {lv}/3
                            </span>
                          </div>
                          <div className="mt-0.5 text-[10.5px] text-[#a9a495]">{st.description}</div>
                        </div>
                        {maxed ? (
                          <span className="flex shrink-0 items-center gap-1 rounded bg-[#23321e] px-2.5 py-1 text-[10.5px] font-bold text-[#8fd072]">
                            <Check className="h-3.5 w-3.5" /> الحد الأقصى
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onUpgradeStation(st.id)}
                            className="flex shrink-0 cursor-pointer items-center gap-1 rounded bg-[#e2a735] px-3 py-1.5 font-mono-num font-bold text-[#171812] hover:bg-[#eab64d]"
                          >
                            <Coins className="h-3 w-3" /> {cost.toLocaleString()}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'quests' && (() => {
            const doneCount = snap.dailyQuests.filter((q) => q.progress >= q.target).length;
            const totalCount = snap.dailyQuests.length || 3;
            const allDone = doneCount >= totalCount;
            return (
              <>
                <div className="flex items-center justify-between gap-3 rounded-md border border-[#e2a735]/40 bg-[#232016] p-3.5">
                  <div>
                    <div className="text-sm font-bold text-[#f6e3a8]">
                      المكافأة اليومية · اليوم {snap.loginStreak} من 7
                    </div>
                    <div className="mt-1 font-mono-num text-[11px] text-[#d5ccb6]">
                      +{snap.dailyLoginRewardCoins.toLocaleString()} عملة
                      {snap.dailyLoginRewardGems > 0
                        ? ` · +${snap.dailyLoginRewardGems} جوهرة`
                        : ''}
                    </div>
                    {!allDone && !snap.canClaimDailyLogin && (
                      <div className="mt-1 text-[10.5px] text-[#dfb868]">
                        تُفتح بعد إتمام جميع المهام اليومية ({doneCount}/{totalCount})
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={!snap.canClaimDailyLogin}
                    onClick={onClaimDailyLogin}
                    className={`shrink-0 rounded px-4 py-2 text-xs font-bold transition-colors ${
                      snap.canClaimDailyLogin
                        ? 'cursor-pointer bg-[#e2a735] text-[#171812] hover:bg-[#eab64d]'
                        : 'cursor-default bg-[#f4f1e8]/10 text-[#9c9686]'
                    }`}
                  >
                    {snap.canClaimDailyLogin
                      ? 'استلام المكافأة'
                      : allDone
                        ? 'تم الاستلام اليوم'
                        : `${doneCount}/${totalCount} مهام`}
                  </button>
                </div>

                <div className="space-y-2.5">
                  <h3 className="text-[11px] font-bold text-[#b8b2a2]">مهام اليوم</h3>
                  {snap.dailyQuests.map((q) => {
                    const pct = Math.min(100, Math.round((q.progress / Math.max(1, q.target)) * 100));
                    const ready = !q.claimed && q.progress >= q.target;
                    return (
                      <div
                        key={q.id}
                        className={`rounded-md border p-3 ${
                          ready
                            ? 'border-[#7ab362]/65 bg-[#1e261b]'
                            : 'border-[#f4f1e8]/12 bg-[#1a1f18]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="font-bold text-[#f4f1e8]">{q.title}</div>
                            <div className="mt-0.5 font-mono-num text-[10.5px] text-[#a9c894]">
                              +{q.rewardCoins} عملة · +{q.rewardXp} خبرة
                              {q.rewardGems > 0 ? ` · +${q.rewardGems} جوهرة` : ''}
                            </div>
                          </div>
                          {q.claimed ? (
                            <span className="flex items-center gap-1 rounded bg-[#f4f1e8]/8 px-2.5 py-1 text-[10.5px] text-[#9b9687]">
                              <Check className="h-3 w-3" /> مكتملة
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={!ready}
                              onClick={() => onClaimQuest(q.id)}
                              className={`rounded px-3 py-1.5 text-[11px] font-bold ${
                                ready
                                  ? 'cursor-pointer bg-[#7ab362] text-[#11160e] hover:bg-[#8bc273]'
                                  : 'cursor-default bg-[#f4f1e8]/8 text-[#938e7f]'
                              }`}
                            >
                              {ready ? 'استلام' : `${q.progress}/${q.target}`}
                            </button>
                          )}
                        </div>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#10130e]">
                          <div
                            className="h-full bg-[#7ab362] transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            );
          })()}

          {tab === 'achievements' && (
            <div className="space-y-2.5">
              {ACHIEVEMENTS.map((a) => {
                const prog = snap.achievementProgress[a.id] ?? 0;
                const claimed = snap.claimedAchievements.includes(a.id);
                const ready = !claimed && prog >= a.target;
                const pct = Math.min(100, Math.round((prog / Math.max(1, a.target)) * 100));
                return (
                  <div
                    key={a.id}
                    className={`rounded-md border p-3 ${
                      ready
                        ? 'border-[#e2a735]/65 bg-[#242116]'
                        : claimed
                          ? 'border-[#7ab362]/30 bg-[#182016]'
                          : 'border-[#f4f1e8]/12 bg-[#1a1f18]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 font-bold text-[#f4f1e8]">
                          <Award className={`h-3.5 w-3.5 ${ready || claimed ? 'text-[#e2a735]' : 'text-[#8a8576]'}`} />
                          <span>{a.title}</span>
                        </div>
                        <div className="mt-0.5 text-[10.5px] text-[#a9a495]">{a.description}</div>
                        <div className="mt-1 font-mono-num text-[10px] text-[#d5ccb6]">
                          المكافأة: +{a.rewardCoins} عملة · +{a.rewardGems} جوهرة
                        </div>
                      </div>
                      {claimed ? (
                        <span className="flex shrink-0 items-center gap-1 rounded bg-[#23321e] px-2.5 py-1 text-[10.5px] font-bold text-[#8fd072]">
                          <Check className="h-3 w-3" /> تم الاستلام
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!ready}
                          onClick={() => onClaimAchievement(a.id)}
                          className={`shrink-0 rounded px-3 py-1.5 text-[11px] font-bold ${
                            ready
                              ? 'cursor-pointer bg-[#e2a735] text-[#171812] hover:bg-[#eab64d]'
                              : 'cursor-default bg-[#f4f1e8]/8 text-[#938e7f]'
                          }`}
                        >
                          {ready ? 'استلام' : `${Math.min(prog, a.target)}/${a.target}`}
                        </button>
                      )}
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#10130e]">
                      <div
                        className="h-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: ready || claimed ? '#e2a735' : '#6f9b5a',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'leaderboard' && (
            <>
              {!cloudUser ? (
                <div className="rounded-md border border-[#f4f1e8]/12 bg-[#1a1f18] p-6 text-center">
                  <Trophy className="mx-auto h-7 w-7 text-[#e2a735]" />
                  <p className="mt-2 text-sm font-bold text-[#f4f1e8]">
                    سجّل دخولك لمشاهدة ترتيب المزارع والتحدي التعاوني وإرسال الهدايا
                  </p>
                  <button
                    type="button"
                    onClick={onOpenAccount}
                    className="mt-3 cursor-pointer rounded bg-[#e2a735] px-4 py-2 text-xs font-bold text-[#171812] hover:bg-[#eab64d]"
                  >
                    الدخول / إنشاء حساب
                  </button>
                </div>
              ) : (
                <>
                  {/* Hide Name Privacy Toggle */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#f4f1e8]/12 bg-[#1a1f18] px-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 font-bold text-[#f4f1e8]">
                        {snap.hideName ? (
                          <EyeOff className="h-3.5 w-3.5 text-[#e2a735]" />
                        ) : (
                          <Eye className="h-3.5 w-3.5 text-[#7ab362]" />
                        )}
                        <span>
                          {snap.hideName
                            ? 'اسمك مخفي الآن عن جميع اللاعبين'
                            : 'إخفاء اسمك في قائمة الترتيب'}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[10px] text-[#a9a495]">
                        يظهر «مزارع مخفي» حتى في المراكز الأولى — فقط الأدمن يرى اسمك الحقيقي.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onToggleHideName();
                        window.setTimeout(() => {
                          void fetchLeaderboard()
                            .then((list) => setRows(list))
                            .catch(() => {});
                        }, 1200);
                      }}
                      className={`shrink-0 cursor-pointer rounded px-3 py-1.5 text-[11px] font-bold transition-colors ${
                        snap.hideName
                          ? 'bg-[#e2a735] text-[#171812] hover:bg-[#eab64d]'
                          : 'border border-[#f4f1e8]/20 bg-[#232920] text-[#e5dfd0] hover:border-[#e2a735]/55'
                      }`}
                    >
                      {snap.hideName ? 'إظهار اسمي' : 'إخفاء اسمي'}
                    </button>
                  </div>

                  {/* Weekly Cooperative Goal */}
                  {weekly && (
                    <div className="rounded-md border border-[#7ab362]/40 bg-[#1b2418] p-3.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 font-bold text-[#b8e6a3]">
                          <Users className="h-4 w-4" />
                          <span>التحدي التعاوني الأسبوعي ({weekly.weekId})</span>
                        </div>
                      </div>
                      <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <div>
                          <div className="flex justify-between font-mono-num text-[10px] text-[#cfe0c6]">
                            <span>حصاد المجموعة</span>
                            <span>{Math.min(weekly.harvestTotal, weekly.targetHarvests)}/{weekly.targetHarvests}</span>
                          </div>
                          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#10130e]">
                            <div
                              className="h-full bg-[#7ab362]"
                              style={{
                                width: `${Math.min(100, (weekly.harvestTotal / Math.max(1, weekly.targetHarvests)) * 100)}%`,
                              }}
                            />
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between font-mono-num text-[10px] text-[#f0dca2]">
                            <span>طلبات المجموعة</span>
                            <span>{Math.min(weekly.ordersTotal, weekly.targetOrders)}/{weekly.targetOrders}</span>
                          </div>
                          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#10130e]">
                            <div
                              className="h-full bg-[#e2a735]"
                              style={{
                                width: `${Math.min(100, (weekly.ordersTotal / Math.max(1, weekly.targetOrders)) * 100)}%`,
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {loadingLb ? (
                    <div className="py-8 text-center text-[#a9a495]">جارٍ تحميل الترتيب...</div>
                  ) : lbError ? (
                    <div className="py-8 text-center text-[#e8986b]">{lbError}</div>
                  ) : rows.length === 0 ? (
                    <div className="py-8 text-center text-[#a9a495]">
                      لا توجد مزارع محفوظة سحابياً بعد. احفظ مزرعتك من نافذة الحساب!
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {rows.map((r, idx) => {
                        const isMe = r.ownerId === cloudUser.uid;
                        return (
                          <div
                            key={r.ownerId}
                            className={`flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2.5 ${
                              isMe
                                ? 'border-[#e2a735]/55 bg-[#242116]'
                                : 'border-[#f4f1e8]/10 bg-[#1a1f18]'
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#10130e] font-mono-num text-[11px] font-bold text-[#e2a735]">
                                {idx + 1}
                              </span>
                              <div>
                                <div className="flex flex-wrap items-center gap-1.5 font-bold text-[#f4f1e8]">
                                  <span>
                                    {r.displayName} {isMe ? '(أنت)' : ''}
                                  </span>
                                  {cloudUser.isAdmin && r.hideName && realNames[r.ownerId] && (
                                    <span className="rounded bg-[#4a3a18] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#ffd873]">
                                      الاسم الحقيقي: {realNames[r.ownerId]}
                                    </span>
                                  )}
                                </div>
                                <div className="font-mono-num text-[10px] text-[#a9a495]">
                                  مرحلة {r.stage} · {r.totalHarvests} حصاد · {r.totalOrdersFulfilled}{' '}
                                  طلبات
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setVisitRow(r)}
                                className="flex cursor-pointer items-center gap-1 rounded border border-[#f4f1e8]/15 bg-[#121610] px-2 py-1 text-[10px] text-[#d6d0c0] hover:border-[#e2a735]/45"
                              >
                                <Home className="h-3 w-3" />
                                <span>زيارة</span>
                              </button>
                              {!isMe && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setGiftTarget(r);
                                    setGiftStatus('');
                                  }}
                                  className="flex cursor-pointer items-center gap-1 rounded border border-[#7ab362]/45 bg-[#1b2418] px-2 py-1 text-[10px] font-semibold text-[#9ed686] hover:bg-[#243120]"
                                >
                                  <Send className="h-3 w-3" />
                                  <span>هدية</span>
                                </button>
                              )}
                              <div className="mr-1 flex items-center gap-1 font-mono-num font-bold text-[#f3ce74]">
                                <Coins className="h-3.5 w-3.5 text-[#e2a735]" />
                                {r.totalEarned.toLocaleString()}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </div>

      {/* Friend Farm Postcard Modal */}
      {visitRow && (
        <div
          dir="rtl"
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#090b08]/75 p-4"
        >
          <div className="w-full max-w-sm rounded-lg border border-[#e2a735]/50 bg-[#171b14] p-5 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-[10.5px] text-[#e2a735]">بطاقة زيارة مزرعة</div>
                <h3 className="font-display text-2xl font-bold text-[#f4f1e8]">
                  {visitRow.displayName}
                </h3>
                {cloudUser?.isAdmin && visitRow.hideName && realNames[visitRow.ownerId] && (
                  <div className="mt-0.5 text-[11px] font-semibold text-[#ffd873]">
                    الاسم الحقيقي (للأدمن فقط): {realNames[visitRow.ownerId]}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setVisitRow(null)}
                className="cursor-pointer rounded p-1 text-[#a9a495] hover:bg-[#f4f1e8]/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2.5 border-y border-[#f4f1e8]/10 py-3.5 text-xs">
              <div>
                <div className="text-[#999384]">المرحلة</div>
                <div className="font-mono-num text-base font-bold text-[#f3ce74]">{visitRow.stage} / 16</div>
              </div>
              <div>
                <div className="text-[#999384]">إجمالي الأرباح</div>
                <div className="font-mono-num text-base font-bold text-[#f6e3a8]">{visitRow.totalEarned.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-[#999384]">الحصاد والطلبات</div>
                <div className="font-mono-num text-sm font-semibold text-[#f4f1e8]">
                  {visitRow.totalHarvests} · {visitRow.totalOrdersFulfilled}
                </div>
              </div>
              <div>
                <div className="text-[#999384]">الحظائر / المخزن</div>
                <div className="font-mono-num text-sm font-semibold text-[#9ed686]">
                  {visitRow.unlockedAnimalsCount ?? '—'} · {visitRow.barnCapacity ?? '—'}
                </div>
              </div>
            </div>
            <div className="mt-3 text-xs">
              <div className="mb-1.5 text-[#a9a495]">الديكورات التراثية الموضوعة:</div>
              {visitRow.ownedDecorations && visitRow.ownedDecorations.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {visitRow.ownedDecorations.map((decId) => {
                    const dec = DECORATIONS.find((d) => d.id === decId);
                    return (
                      <span
                        key={decId}
                        className="rounded bg-[#262317] px-2 py-0.5 text-[10.5px] text-[#f3ce74]"
                      >
                        {dec?.name ?? decId}
                      </span>
                    );
                  })}
                </div>
              ) : (
                <div className="text-[11px] text-[#8d8878]">لم تُضَف ديكورات بعد.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Send Gift Picker Modal */}
      {giftTarget && (
        <div
          dir="rtl"
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#090b08]/75 p-4"
        >
          <div className="w-full max-w-xs rounded-lg border border-[#7ab362]/50 bg-[#171b14] p-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-[#f4f1e8]">إرسال هدية إلى {giftTarget.displayName}</h3>
              <button
                type="button"
                onClick={() => setGiftTarget(null)}
                className="cursor-pointer rounded p-1 text-[#a9a495] hover:bg-[#f4f1e8]/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-[11px] text-[#a9a495]">اختر هدية لطيفة تصل إلى صندوقه:</p>
            {giftStatus && (
              <div className="mt-2 rounded bg-[#23321e] px-2.5 py-1.5 text-[11px] text-[#a7df8e]">
                {giftStatus}
              </div>
            )}
            <div className="mt-3 space-y-2 text-xs">
              <button
                type="button"
                disabled={sendingGift}
                onClick={() => void handleSendGift('wheat', 5, '5 قمح')}
                className="w-full cursor-pointer rounded border border-[#f4f1e8]/12 bg-[#1f261b] py-2 font-bold text-[#e5e0cf] hover:border-[#7ab362]"
              >
                5 حزم قمح
              </button>
              <button
                type="button"
                disabled={sendingGift}
                onClick={() => void handleSendGift('egg', 3, '3 بيض')}
                className="w-full cursor-pointer rounded border border-[#f4f1e8]/12 bg-[#1f261b] py-2 font-bold text-[#e5e0cf] hover:border-[#7ab362]"
              >
                3 بيض بلدي
              </button>
              <button
                type="button"
                disabled={sendingGift}
                onClick={() => void handleSendGift('coins', 50, '50 عملة')}
                className="w-full cursor-pointer rounded border border-[#e2a735]/40 bg-[#252116] py-2 font-bold text-[#f6d67a] hover:bg-[#312c1d]"
              >
                50 عملة ذهبية
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
