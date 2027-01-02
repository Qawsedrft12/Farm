import { useCallback, useEffect, useState } from 'react';
import {
  Cloud,
  CloudDownload,
  CloudUpload,
  Copy,
  Eye,
  EyeOff,
  Gift,
  LogOut,
  Plus,
  Shield,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  adminCreateCode,
  adminDeleteCode,
  adminListCodes,
  adminToggleCode,
  claimFriendGift,
  CloudUser,
  fetchIncomingGifts,
  FriendGiftRecord,
  mapAuthErrorArabic,
  redeemGiftCode,
  RedeemCodeRecord,
  signInWithGoogleAccount,
  signInWithUsername,
  signOutAccount,
  signUpWithUsername,
} from '../game/cloud';

interface AccountModalProps {
  open: boolean;
  cloudUser: CloudUser | null;
  hideName: boolean;
  syncStatus: 'idle' | 'saving' | 'saved' | 'error';
  onClose: () => void;
  onToggleHideName: () => void;
  onManualSaveCloud: () => Promise<void>;
  onManualLoadCloud: () => Promise<void>;
  onApplyGiftReward: (reward: {
    code: string;
    coins: number;
    gems: number;
    xp: number;
    seeds: number;
  }) => void;
  onApplyFriendGift: (itemKind: 'wheat' | 'egg' | 'coins', qty: number, fromName: string) => void;
}

function makeRandomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'HR-';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function AccountModal({
  open,
  cloudUser,
  hideName,
  syncStatus,
  onClose,
  onToggleHideName,
  onManualSaveCloud,
  onManualLoadCloud,
  onApplyGiftReward,
  onApplyFriendGift,
}: AccountModalProps) {
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('signup');
  const [username, setUsername] = useState('');
  const [nickname, setNickname] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Gift code redemption & incoming friend gifts
  const [giftInput, setGiftInput] = useState('');
  const [incomingGifts, setIncomingGifts] = useState<FriendGiftRecord[]>([]);

  // Admin panel
  const [adminCodes, setAdminCodes] = useState<RedeemCodeRecord[]>([]);
  const [newCode, setNewCode] = useState(makeRandomCode);
  const [newCoins, setNewCoins] = useState(250);
  const [newGems, setNewGems] = useState(15);
  const [newXp, setNewXp] = useState(100);
  const [newSeeds, setNewSeeds] = useState(5);
  const [newMaxUses, setNewMaxUses] = useState(1);
  const [newNote, setNewNote] = useState('');

  const loadAdminCodes = useCallback(async () => {
    if (!cloudUser?.isAdmin) return;
    try {
      const list = await adminListCodes();
      setAdminCodes(list);
    } catch {
      setFeedback({ kind: 'err', text: 'تعذر تحميل قائمة الأكواد.' });
    }
  }, [cloudUser]);

  const loadGifts = useCallback(async () => {
    if (!cloudUser) return;
    try {
      const list = await fetchIncomingGifts(cloudUser);
      setIncomingGifts(list);
    } catch {
      // non-fatal
    }
  }, [cloudUser]);

  useEffect(() => {
    if (open && cloudUser) {
      void loadGifts();
      if (cloudUser.isAdmin) {
        void loadAdminCodes();
      }
    }
  }, [open, cloudUser, loadAdminCodes, loadGifts]);

  if (!open) return null;

  const handleUsernameAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      if (authMode === 'signup') {
        await signUpWithUsername(username, password, nickname || username);
        setFeedback({ kind: 'ok', text: 'تم إنشاء حسابك وحفظ مزرعتك جاهز الآن!' });
      } else {
        await signInWithUsername(username, password);
        setFeedback({ kind: 'ok', text: 'تم تسجيل الدخول بنجاح!' });
      }
      setPassword('');
    } catch (err) {
      setFeedback({ kind: 'err', text: mapAuthErrorArabic(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleAuth = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      await signInWithGoogleAccount();
      setFeedback({ kind: 'ok', text: 'تم تسجيل الدخول بحساب Google!' });
    } catch (err) {
      setFeedback({ kind: 'err', text: mapAuthErrorArabic(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cloudUser) return;
    setBusy(true);
    setFeedback(null);
    try {
      const reward = await redeemGiftCode(cloudUser, giftInput);
      onApplyGiftReward(reward);
      setGiftInput('');
      setFeedback({
        kind: 'ok',
        text: `تم تفعيل الكود ${reward.code} بنجاح!`,
      });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'تعذر تفعيل الكود.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cloudUser?.isAdmin) return;
    setBusy(true);
    setFeedback(null);
    try {
      const created = await adminCreateCode(cloudUser, {
        code: newCode,
        rewardCoins: newCoins,
        rewardGems: newGems,
        rewardXp: newXp,
        rewardSeeds: newSeeds,
        maxUses: newMaxUses,
        note: newNote,
      });
      setFeedback({ kind: 'ok', text: `تم إنشاء الكود: ${created}` });
      setNewCode(makeRandomCode());
      setNewNote('');
      await loadAdminCodes();
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'تعذر إنشاء الكود.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setFeedback({ kind: 'ok', text: `تم نسخ الكود ${code}` });
    } catch {
      setFeedback({ kind: 'ok', text: code });
    }
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#0d100c]/78 p-3 sm:p-5"
    >
      <div className="flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-lg border border-[#f4f1e8]/15 bg-[#151913] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#f4f1e8]/10 px-4 py-3">
          <div className="flex items-center gap-2">
            <Cloud className="h-4 w-4 text-[#e2a735]" />
            <h2 className="font-display text-xl font-bold text-[#f4f1e8]">
              الحساب السحابي والأكواد
            </h2>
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

        {/* Body */}
        <div className="hr-scroll flex-1 space-y-4 overflow-y-auto p-4 text-xs">
          {feedback && (
            <div
              className={`rounded-md border px-3 py-2 ${
                feedback.kind === 'ok'
                  ? 'border-[#7ab362]/50 bg-[#1d271a] text-[#a7df8e]'
                  : 'border-[#d26c49]/55 bg-[#281b16] text-[#f3a88e]'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {!cloudUser ? (
            <div className="space-y-4">
              <div className="flex rounded-md bg-[#10130e] p-1">
                <button
                  type="button"
                  onClick={() => setAuthMode('signup')}
                  className={`flex-1 cursor-pointer rounded py-1.5 font-bold transition-colors ${
                    authMode === 'signup'
                      ? 'bg-[#e2a735] text-[#171812]'
                      : 'text-[#bfb9a8] hover:text-[#f4f1e8]'
                  }`}
                >
                  حساب جديد (بدون إيميل)
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className={`flex-1 cursor-pointer rounded py-1.5 font-bold transition-colors ${
                    authMode === 'login'
                      ? 'bg-[#e2a735] text-[#171812]'
                      : 'text-[#bfb9a8] hover:text-[#f4f1e8]'
                  }`}
                >
                  تسجيل دخول
                </button>
              </div>

              <form onSubmit={handleUsernameAuth} className="space-y-2.5">
                <div>
                  <label className="mb-1 block text-[11px] text-[#b8b2a2]">
                    اسم المستخدم (بالإنجليزية أو أرقام، بدون إيميل)
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="مثال: ahmad2027"
                    className="w-full rounded border border-[#f4f1e8]/15 bg-[#10130e] px-3 py-2 text-[#f4f1e8] outline-none focus:border-[#e2a735]"
                  />
                </div>
                {authMode === 'signup' && (
                  <div>
                    <label className="mb-1 block text-[11px] text-[#b8b2a2]">
                      الاسم الظاهر في الترتيب (اختياري)
                    </label>
                    <input
                      type="text"
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      placeholder="مثال: مزرعة أحمد"
                      className="w-full rounded border border-[#f4f1e8]/15 bg-[#10130e] px-3 py-2 text-[#f4f1e8] outline-none focus:border-[#e2a735]"
                    />
                  </div>
                )}
                <div>
                  <label className="mb-1 block text-[11px] text-[#b8b2a2]">
                    كلمة السر (6 أحرف أو أرقام على الأقل)
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full rounded border border-[#f4f1e8]/15 bg-[#10130e] px-3 py-2 text-[#f4f1e8] outline-none focus:border-[#e2a735]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full cursor-pointer rounded-md bg-[#7ab362] py-2.5 text-sm font-bold text-[#10160d] hover:bg-[#8bc273] disabled:opacity-50"
                >
                  {authMode === 'signup' ? 'إنشاء حساب بدون بيانات خاصة' : 'دخول للمزرعة'}
                </button>
              </form>

              <div className="flex items-center gap-2 text-[10.5px] text-[#8d8878]">
                <span className="h-px flex-1 bg-[#f4f1e8]/10" />
                <span>أو الدخول السريع (ومخصص للأدمن)</span>
                <span className="h-px flex-1 bg-[#f4f1e8]/10" />
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={handleGoogleAuth}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-[#f4f1e8]/20 bg-[#1e231b] py-2.5 text-sm font-bold text-[#f4f1e8] hover:border-[#e2a735]/55 hover:bg-[#272e23]"
              >
                <User className="h-4 w-4 text-[#e2a735]" />
                <span>الدخول بحساب Google</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Signed-in info & Cloud Sync */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#f4f1e8]/12 bg-[#1a1f18] p-3">
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-bold text-[#f4f1e8]">
                    <span>{cloudUser.displayName}</span>
                    {cloudUser.isAdmin && (
                      <span className="flex items-center gap-0.5 rounded bg-[#4a3a18] px-1.5 py-0.5 text-[10px] text-[#ffd873]">
                        <Shield className="h-3 w-3" /> أدمن
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-[10.5px] text-[#a9a495]">
                    حالة المزامنة:{' '}
                    {syncStatus === 'saving'
                      ? 'جارٍ الحفظ...'
                      : syncStatus === 'saved'
                        ? 'محفوظ سحابياً'
                        : syncStatus === 'error'
                          ? 'تعذر الحفظ الآن'
                          : 'جاهز للمزامنة'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void signOutAccount()}
                  className="flex cursor-pointer items-center gap-1 rounded border border-[#f4f1e8]/15 bg-[#131711] px-2.5 py-1.5 text-[11px] text-[#d6d0c0] hover:bg-[#21271e]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>خروج</span>
                </button>
              </div>

              {/* Privacy: Hide Name Toggle */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#f4f1e8]/12 bg-[#171c16] px-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 font-bold text-[#f4f1e8]">
                    {hideName ? (
                      <EyeOff className="h-3.5 w-3.5 text-[#e2a735]" />
                    ) : (
                      <Eye className="h-3.5 w-3.5 text-[#7ab362]" />
                    )}
                    <span>{hideName ? 'اسمك مخفي عن اللاعبين' : 'اسمك ظاهر في الترتيب'}</span>
                  </div>
                  <div className="mt-0.5 text-[10.5px] text-[#a9a495]">
                    عند الإخفاء يظهر «مزارع مخفي» للجميع حتى في الصدارة، والأدمن فقط يرى اسمك الحقيقي.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onToggleHideName}
                  className={`shrink-0 cursor-pointer rounded px-3 py-1.5 text-[11px] font-bold transition-colors ${
                    hideName
                      ? 'bg-[#e2a735] text-[#171812] hover:bg-[#eab64d]'
                      : 'border border-[#f4f1e8]/20 bg-[#232920] text-[#e5dfd0] hover:border-[#e2a735]/55'
                  }`}
                >
                  {hideName ? 'إظهار اسمي' : 'إخفاء اسمي'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    setFeedback(null);
                    try {
                      await onManualSaveCloud();
                      setFeedback({ kind: 'ok', text: 'تم رفع مزرعتك إلى السحابة!' });
                    } catch {
                      setFeedback({ kind: 'err', text: 'تعذر الحفظ السحابي حالياً.' });
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#283324] py-2 font-bold text-[#a9e08d] hover:bg-[#32402d]"
                >
                  <CloudUpload className="h-4 w-4" />
                  <span>حفظ سحابي الآن</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    setFeedback(null);
                    try {
                      await onManualLoadCloud();
                      setFeedback({ kind: 'ok', text: 'تم تحديث المزرعة من السحابة!' });
                    } catch {
                      setFeedback({ kind: 'err', text: 'لا يوجد حفظ سحابي أو تعذر التحميل.' });
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#f4f1e8]/15 bg-[#1c211a] py-2 font-bold text-[#e5dfd0] hover:bg-[#252c22]"
                >
                  <CloudDownload className="h-4 w-4" />
                  <span>تحميل من السحابة</span>
                </button>
              </div>

              {/* Redeem Code Box */}
              <form
                onSubmit={handleRedeem}
                className="space-y-2 rounded-md border border-[#e2a735]/35 bg-[#211f15] p-3"
              >
                <div className="flex items-center gap-1.5 font-bold text-[#f6e3a8]">
                  <Gift className="h-4 w-4 text-[#e2a735]" />
                  <span>تفعيل كود هدية / شحن جواهر</span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={giftInput}
                    onChange={(e) => setGiftInput(e.target.value.toUpperCase())}
                    placeholder="مثال: HR-ABC123"
                    dir="ltr"
                    className="flex-1 rounded border border-[#f4f1e8]/15 bg-[#10130e] px-3 py-2 font-mono-num text-[#f4f1e8] outline-none focus:border-[#e2a735]"
                  />
                  <button
                    type="submit"
                    disabled={busy || giftInput.trim().length < 4}
                    className="cursor-pointer rounded bg-[#e2a735] px-4 py-2 font-bold text-[#171812] hover:bg-[#eab64d] disabled:opacity-50"
                  >
                    تفعيل
                  </button>
                </div>
              </form>

              {/* Incoming Friend Gifts Inbox */}
              <div className="space-y-2 rounded-md border border-[#7ab362]/35 bg-[#1b2418] p-3">
                <div className="flex items-center justify-between font-bold text-[#b8e6a3]">
                  <span className="flex items-center gap-1.5">
                    <Gift className="h-4 w-4" />
                    <span>صندوق الهدايا الواردة ({incomingGifts.length})</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => void loadGifts()}
                    className="cursor-pointer text-[10px] text-[#9ec894] hover:underline"
                  >
                    تحديث
                  </button>
                </div>
                {incomingGifts.length === 0 ? (
                  <div className="text-[11px] text-[#97a88e]">لا توجد هدايا جديدة حالياً.</div>
                ) : (
                  <div className="space-y-1.5">
                    {incomingGifts.map((g) => {
                      const label =
                        g.itemKind === 'wheat'
                          ? `${g.qty} قمح`
                          : g.itemKind === 'egg'
                            ? `${g.qty} بيض`
                            : `${g.qty} عملة`;
                      return (
                        <div
                          key={g.id}
                          className="flex items-center justify-between rounded border border-[#f4f1e8]/10 bg-[#121610] px-2.5 py-2"
                        >
                          <div>
                            <div className="font-bold text-[#f4f1e8]">{label}</div>
                            <div className="text-[10px] text-[#a9a495]">من: {g.fromName}</div>
                          </div>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={async () => {
                              setBusy(true);
                              try {
                                const claimed = await claimFriendGift(cloudUser, g.id);
                                onApplyFriendGift(claimed.itemKind, claimed.qty, claimed.fromName);
                                setIncomingGifts((prev) => prev.filter((x) => x.id !== g.id));
                                setFeedback({ kind: 'ok', text: `تم استلام هدية من ${claimed.fromName}!` });
                              } catch (err) {
                                setFeedback({
                                  kind: 'err',
                                  text: err instanceof Error ? err.message : 'تعذر استلام الهدية.',
                                });
                              } finally {
                                setBusy(false);
                              }
                            }}
                            className="cursor-pointer rounded bg-[#7ab362] px-3 py-1 text-[11px] font-bold text-[#10160d] hover:bg-[#8bc273]"
                          >
                            استلام
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Admin Code Generator */}
              {cloudUser.isAdmin && (
                <div className="space-y-3 rounded-md border border-[#e2a735]/45 bg-[#1b1912] p-3.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-sm font-bold text-[#ffd873]">
                      <Shield className="h-4 w-4" />
                      <span>لوحة الأدمن · إنشاء أكواد تُستخدم مرة واحدة</span>
                    </div>
                  </div>

                  <form onSubmit={handleCreateCode} className="grid grid-cols-2 gap-2">
                    <div className="col-span-2 flex gap-1.5">
                      <input
                        type="text"
                        value={newCode}
                        onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                        dir="ltr"
                        className="flex-1 rounded border border-[#f4f1e8]/15 bg-[#10130e] px-2.5 py-1.5 font-mono-num text-[#f4f1e8]"
                      />
                      <button
                        type="button"
                        onClick={() => setNewCode(makeRandomCode())}
                        className="cursor-pointer rounded border border-[#f4f1e8]/15 bg-[#252820] px-2.5 py-1.5 text-[#ded7c4] hover:bg-[#2f3329]"
                      >
                        كود عشوائي
                      </button>
                    </div>
                    <label className="space-y-0.5 text-[10px] text-[#b8b2a2]">
                      <span>عملات</span>
                      <input
                        type="number"
                        min={0}
                        value={newCoins}
                        onChange={(e) => setNewCoins(Number(e.target.value))}
                        className="w-full rounded border border-[#f4f1e8]/15 bg-[#10130e] px-2 py-1 font-mono-num text-[#f4f1e8]"
                      />
                    </label>
                    <label className="space-y-0.5 text-[10px] text-[#b8b2a2]">
                      <span>جواهر</span>
                      <input
                        type="number"
                        min={0}
                        value={newGems}
                        onChange={(e) => setNewGems(Number(e.target.value))}
                        className="w-full rounded border border-[#f4f1e8]/15 bg-[#10130e] px-2 py-1 font-mono-num text-[#f4f1e8]"
                      />
                    </label>
                    <label className="space-y-0.5 text-[10px] text-[#b8b2a2]">
                      <span>خبرة (XP)</span>
                      <input
                        type="number"
                        min={0}
                        value={newXp}
                        onChange={(e) => setNewXp(Number(e.target.value))}
                        className="w-full rounded border border-[#f4f1e8]/15 bg-[#10130e] px-2 py-1 font-mono-num text-[#f4f1e8]"
                      />
                    </label>
                    <label className="space-y-0.5 text-[10px] text-[#b8b2a2]">
                      <span>بذور هدية</span>
                      <input
                        type="number"
                        min={0}
                        value={newSeeds}
                        onChange={(e) => setNewSeeds(Number(e.target.value))}
                        className="w-full rounded border border-[#f4f1e8]/15 bg-[#10130e] px-2 py-1 font-mono-num text-[#f4f1e8]"
                      />
                    </label>
                    <label className="space-y-0.5 text-[10px] text-[#b8b2a2]">
                      <span>أقصى عدد مستخدمين</span>
                      <input
                        type="number"
                        min={1}
                        max={1000}
                        value={newMaxUses}
                        onChange={(e) => setNewMaxUses(Number(e.target.value))}
                        className="w-full rounded border border-[#f4f1e8]/15 bg-[#10130e] px-2 py-1 font-mono-num text-[#f4f1e8]"
                      />
                    </label>
                    <label className="space-y-0.5 text-[10px] text-[#b8b2a2]">
                      <span>ملاحظة (لمن الكود)</span>
                      <input
                        type="text"
                        maxLength={80}
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                        placeholder="هدية لأحمد"
                        className="w-full rounded border border-[#f4f1e8]/15 bg-[#10130e] px-2 py-1 text-[#f4f1e8]"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={busy}
                      className="col-span-2 flex cursor-pointer items-center justify-center gap-1 rounded bg-[#e2a735] py-2 font-bold text-[#171812] hover:bg-[#eab64d]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>إنشاء الكود وحفظه في السحابة</span>
                    </button>
                  </form>

                  {/* Codes list */}
                  <div className="max-h-48 space-y-1.5 overflow-y-auto pt-1">
                    {adminCodes.length === 0 ? (
                      <div className="py-2 text-center text-[11px] text-[#9b9585]">
                        لم يتم إنشاء أكواد بعد.
                      </div>
                    ) : (
                      adminCodes.map((c) => (
                        <div
                          key={c.code}
                          className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#f4f1e8]/10 bg-[#12140f] px-2.5 py-2"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 font-mono-num font-bold text-[#f6e3a8]">
                              <span dir="ltr">{c.code}</span>
                              <span className="text-[10px] text-[#9ec894]">
                                ({c.usesCount}/{c.maxUses})
                              </span>
                            </div>
                            <div className="text-[10px] text-[#a9a495]">
                              {c.rewardCoins > 0 ? `${c.rewardCoins} عملة · ` : ''}
                              {c.rewardGems > 0 ? `${c.rewardGems} جوهرة · ` : ''}
                              {c.rewardXp > 0 ? `${c.rewardXp} خبرة` : ''}
                              {c.note ? ` · ${c.note}` : ''}
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void handleCopy(c.code)}
                              title="نسخ الكود"
                              className="cursor-pointer rounded bg-[#23271e] p-1.5 text-[#ded8c8] hover:bg-[#2f3529]"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await adminToggleCode(c.code, !c.active);
                                await loadAdminCodes();
                              }}
                              className={`cursor-pointer rounded px-2 py-1 text-[10px] font-bold ${
                                c.active
                                  ? 'bg-[#26351f] text-[#9bd882]'
                                  : 'bg-[#36241f] text-[#f0a58b]'
                              }`}
                            >
                              {c.active ? 'مفعّل' : 'موقوف'}
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await adminDeleteCode(c.code);
                                await loadAdminCodes();
                              }}
                              title="حذف الكود"
                              className="cursor-pointer rounded bg-[#2c1e1a] p-1.5 text-[#e8987b] hover:bg-[#3d2924]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
