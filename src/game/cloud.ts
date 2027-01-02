import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { ADMIN_EMAIL, auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';

export interface CloudUser {
  uid: string;
  displayName: string;
  email: string | null;
  emailVerified: boolean;
  isAdmin: boolean;
  isGoogle: boolean;
}

export interface LeaderboardRow {
  ownerId: string;
  displayName: string;
  stage: number;
  totalEarned: number;
  totalOrdersFulfilled: number;
  totalHarvests: number;
  hideName?: boolean;
  ownedDecorations?: string[];
  unlockedAnimalsCount?: number;
  barnCapacity?: number;
}

export type GiftItemKind = 'wheat' | 'egg' | 'coins';

export interface FriendGiftRecord {
  id: string;
  fromUid: string;
  fromName: string;
  toUid: string;
  itemKind: GiftItemKind;
  qty: number;
  claimed: boolean;
  createdAt?: Timestamp | null;
}

export interface WeeklyChallengeRecord {
  weekId: string;
  harvestTotal: number;
  ordersTotal: number;
  targetHarvests: number;
  targetOrders: number;
}

export interface RedeemCodeRecord {
  code: string;
  rewardCoins: number;
  rewardGems: number;
  rewardXp: number;
  rewardSeeds: number;
  note: string;
  maxUses: number;
  usesCount: number;
  active: boolean;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CloudFarmDoc {
  ownerId: string;
  displayName: string;
  stage: number;
  coins: number;
  gems: number;
  xp: number;
  totalEarned: number;
  totalHarvests: number;
  totalOrdersFulfilled: number;
  barnCapacity: number;
  saveData: Record<string, unknown>;
}

const DISPLAY_NAME_KEY = 'harvest_realms_nickname_v1';

export function normalizeDisplayName(raw: string): string {
  const cleaned = raw.trim().slice(0, 40);
  return cleaned.length >= 2 ? cleaned : 'مزارع';
}

export function normalizeUsernameToEmail(username: string): string | null {
  const slug = username
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_.-]/g, '');
  if (slug.length < 3 || slug.length > 24) return null;
  return `${slug}@harvest.farm.local`;
}

export function formatCodeId(raw: string): string | null {
  const clean = raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '');
  if (clean.length < 4 || clean.length > 32) return null;
  return clean;
}

export function getSavedNickname(): string {
  try {
    return localStorage.getItem(DISPLAY_NAME_KEY) || '';
  } catch {
    return '';
  }
}

export function setSavedNickname(name: string): void {
  try {
    localStorage.setItem(DISPLAY_NAME_KEY, normalizeDisplayName(name));
  } catch {
    // ignore storage errors
  }
}

export function toCloudUser(user: User | null): CloudUser | null {
  if (!user) return null;
  const email = user.email ?? null;
  const emailVerified = Boolean(user.emailVerified);
  const isGoogle = user.providerData.some((p) => p.providerId === 'google.com');
  const rawName =
    user.displayName ||
    getSavedNickname() ||
    (email && !email.endsWith('@harvest.farm.local') ? email.split('@')[0] : '') ||
    (email ? email.split('@')[0] : 'مزارع');
  return {
    uid: user.uid,
    displayName: normalizeDisplayName(rawName),
    email: email && !email.endsWith('@harvest.farm.local') ? email : null,
    emailVerified,
    isAdmin: email === ADMIN_EMAIL && emailVerified,
    isGoogle,
  };
}

export function subscribeAuth(cb: (user: CloudUser | null, ready: boolean) => void): () => void {
  return onAuthStateChanged(auth, (u) => {
    cb(toCloudUser(u), true);
  });
}

export async function signInWithGoogleAccount(): Promise<CloudUser> {
  const res = await signInWithPopup(auth, googleProvider);
  const mapped = toCloudUser(res.user);
  if (!mapped) throw new Error('تعذر تسجيل الدخول.');
  setSavedNickname(mapped.displayName);
  return mapped;
}

export async function signUpWithUsername(
  username: string,
  password: string,
  displayName?: string,
): Promise<CloudUser> {
  const syntheticEmail = normalizeUsernameToEmail(username);
  if (!syntheticEmail) {
    throw new Error('اسم المستخدم يجب أن يكون من 3 إلى 24 حرفاً أو رقماً بالإنجليزية.');
  }
  if (password.length < 6) {
    throw new Error('كلمة السر يجب أن تكون 6 أحرف أو أرقام على الأقل.');
  }
  const cred = await createUserWithEmailAndPassword(auth, syntheticEmail, password);
  const nick = normalizeDisplayName(displayName || username);
  try {
    await updateProfile(cred.user, { displayName: nick });
  } catch {
    // non-fatal
  }
  setSavedNickname(nick);
  return {
    uid: cred.user.uid,
    displayName: nick,
    email: null,
    emailVerified: false,
    isAdmin: false,
    isGoogle: false,
  };
}

export async function signInWithUsername(username: string, password: string): Promise<CloudUser> {
  const syntheticEmail = normalizeUsernameToEmail(username);
  if (!syntheticEmail) {
    throw new Error('اسم المستخدم يجب أن يكون من 3 إلى 24 حرفاً أو رقماً بالإنجليزية.');
  }
  const cred = await signInWithEmailAndPassword(auth, syntheticEmail, password);
  const mapped = toCloudUser(cred.user);
  if (!mapped) throw new Error('تعذر تسجيل الدخول.');
  setSavedNickname(mapped.displayName);
  return mapped;
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

export function mapAuthErrorArabic(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('operation-not-allowed')) {
    return 'خيار (اسم المستخدم وكلمة السر) غير مفعّل بعد في Firebase. فعّله من لوحة Firebase > Authentication > Sign-in method > Email/Password، أو ادخل الآن بزر Google.';
  }
  if (msg.includes('email-already-in-use')) {
    return 'اسم المستخدم هذا محجوز بالفعل، جرّب اسماً آخر أو اختر تسجيل الدخول.';
  }
  if (msg.includes('invalid-credential') || msg.includes('wrong-password') || msg.includes('user-not-found')) {
    return 'اسم المستخدم أو كلمة السر غير صحيحة.';
  }
  if (msg.includes('weak-password')) {
    return 'كلمة السر ضعيفة، استخدم 6 أحرف أو أرقام على الأقل.';
  }
  if (msg.includes('popup-closed-by-user')) {
    return 'تم إغلاق نافذة تسجيل الدخول قبل الإكمال.';
  }
  if (msg.includes('network-request-failed')) {
    return 'لا يوجد اتصال بالإنترنت حالياً.';
  }
  return msg;
}

export async function saveFarmToCloud(user: CloudUser, payload: {
  stage: number;
  coins: number;
  gems: number;
  xp: number;
  totalEarned: number;
  totalHarvests: number;
  totalOrdersFulfilled: number;
  barnCapacity: number;
  hideName?: boolean;
  ownedDecorations?: string[];
  unlockedAnimalsCount?: number;
  saveData: Record<string, unknown>;
}): Promise<void> {
  const farmPath = `farms/${user.uid}`;
  const lbPath = `leaderboard/${user.uid}`;
  const displayName = normalizeDisplayName(user.displayName);
  const publicName = payload.hideName ? 'مزارع مخفي' : displayName;
  const sanitizedSave = stripUndefinedDeep(payload.saveData) as Record<string, unknown>;

  try {
    const farmRef = doc(db, 'farms', user.uid);
    const existingSnap = await getDoc(farmRef);
    const batch = writeBatch(db);

    if (existingSnap.exists()) {
      batch.update(farmRef, {
        displayName,
        stage: Math.max(1, Math.min(16, Math.round(payload.stage))),
        coins: Math.max(0, Math.round(payload.coins)),
        gems: Math.max(0, Math.round(payload.gems)),
        xp: Math.max(0, Math.round(payload.xp)),
        totalEarned: Math.max(0, Math.round(payload.totalEarned)),
        totalHarvests: Math.max(0, Math.round(payload.totalHarvests)),
        totalOrdersFulfilled: Math.max(0, Math.round(payload.totalOrdersFulfilled)),
        barnCapacity: Math.max(20, Math.min(500, Math.round(payload.barnCapacity))),
        saveData: sanitizedSave,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(farmRef, {
        ownerId: user.uid,
        displayName,
        stage: Math.max(1, Math.min(16, Math.round(payload.stage))),
        coins: Math.max(0, Math.round(payload.coins)),
        gems: Math.max(0, Math.round(payload.gems)),
        xp: Math.max(0, Math.round(payload.xp)),
        totalEarned: Math.max(0, Math.round(payload.totalEarned)),
        totalHarvests: Math.max(0, Math.round(payload.totalHarvests)),
        totalOrdersFulfilled: Math.max(0, Math.round(payload.totalOrdersFulfilled)),
        barnCapacity: Math.max(20, Math.min(500, Math.round(payload.barnCapacity))),
        saveData: sanitizedSave,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const lbRef = doc(db, 'leaderboard', user.uid);
    batch.set(lbRef, {
      ownerId: user.uid,
      displayName: publicName,
      stage: Math.max(1, Math.min(16, Math.round(payload.stage))),
      totalEarned: Math.max(0, Math.round(payload.totalEarned)),
      totalOrdersFulfilled: Math.max(0, Math.round(payload.totalOrdersFulfilled)),
      totalHarvests: Math.max(0, Math.round(payload.totalHarvests)),
      ownedDecorations: (payload.ownedDecorations ?? []).slice(0, 10),
      unlockedAnimalsCount: Math.max(0, Math.min(20, Math.round(payload.unlockedAnimalsCount ?? 0))),
      barnCapacity: Math.max(20, Math.min(500, Math.round(payload.barnCapacity))),
      isPublic: true,
      hideName: Boolean(payload.hideName),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${farmPath} | ${lbPath}`);
  }
}

export async function loadFarmFromCloud(user: CloudUser): Promise<CloudFarmDoc | null> {
  const path = `farms/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'farms', user.uid));
    if (!snap.exists()) return null;
    return snap.data() as CloudFarmDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchLeaderboard(): Promise<LeaderboardRow[]> {
  const path = 'leaderboard';
  try {
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      orderBy('totalEarned', 'desc'),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as LeaderboardRow);
  } catch (error) {
    // Fallback without orderBy in case composite index isn't built yet
    try {
      const qFallback = query(
        collection(db, path),
        where('isPublic', '==', true),
        limit(30),
      );
      const snap = await getDocs(qFallback);
      return snap.docs
        .map((d) => d.data() as LeaderboardRow)
        .sort((a, b) => b.stage - a.stage || b.totalEarned - a.totalEarned);
    } catch (inner) {
      handleFirestoreError(inner, OperationType.LIST, path);
    }
  }
}

/** Admin-only lookup of real player names stored privately inside /farms/{uid}. */
export async function adminFetchRealNames(user: CloudUser): Promise<Record<string, string>> {
  if (!user.isAdmin) return {};
  try {
    const q = query(collection(db, 'farms'), limit(50));
    const snap = await getDocs(q);
    const out: Record<string, string> = {};
    for (const d of snap.docs) {
      const data = d.data() as { ownerId?: string; displayName?: string };
      if (data.displayName) {
        out[data.ownerId || d.id] = data.displayName;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export async function redeemGiftCode(
  user: CloudUser,
  rawCode: string,
): Promise<{ coins: number; gems: number; xp: number; seeds: number; note: string; code: string }> {
  const codeId = formatCodeId(rawCode);
  if (!codeId) {
    throw new Error('الكود غير صالح. يجب أن يحتوي على 4 إلى 32 حرفاً أو رقماً بالإنجليزية.');
  }

  const codePath = `redeemCodes/${codeId}`;
  const redemptionPath = `redeemCodes/${codeId}/redemptions/${user.uid}`;
  try {
    const codeRef = doc(db, 'redeemCodes', codeId);
    const codeSnap = await getDoc(codeRef);
    if (!codeSnap.exists()) {
      throw new Error('هذا الكود غير موجود.');
    }
    const data = codeSnap.data() as RedeemCodeRecord;
    if (!data.active) {
      throw new Error('هذا الكود متوقف حالياً.');
    }
    if (data.usesCount >= data.maxUses) {
      throw new Error('تم استنفاذ هذا الكود بالكامل.');
    }

    const redemptionRef = doc(db, 'redeemCodes', codeId, 'redemptions', user.uid);
    const existingRedemption = await getDoc(redemptionRef);
    if (existingRedemption.exists()) {
      throw new Error('لقد استخدمت هذا الكود من قبل بالفعل.');
    }

    const batch = writeBatch(db);
    batch.set(redemptionRef, {
      codeId,
      userId: user.uid,
      displayName: normalizeDisplayName(user.displayName),
      redeemedAt: serverTimestamp(),
    });
    batch.update(codeRef, {
      usesCount: data.usesCount + 1,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    return {
      code: codeId,
      coins: data.rewardCoins,
      gems: data.rewardGems,
      xp: data.rewardXp,
      seeds: data.rewardSeeds,
      note: data.note || '',
    };
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('غير موجود') ||
        error.message.includes('متوقف') ||
        error.message.includes('استنفاذ') ||
        error.message.includes('استخدمت'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `${codePath} | ${redemptionPath}`);
  }
}

export async function adminCreateCode(
  user: CloudUser,
  input: {
    code: string;
    rewardCoins: number;
    rewardGems: number;
    rewardXp: number;
    rewardSeeds: number;
    maxUses: number;
    note: string;
  },
): Promise<string> {
  const codeId = formatCodeId(input.code);
  if (!codeId) {
    throw new Error('اكتب كوداً من 4 إلى 32 حرفاً/رقماً إنجليزياً.');
  }
  const path = `redeemCodes/${codeId}`;
  try {
    const ref = doc(db, 'redeemCodes', codeId);
    const existsSnap = await getDoc(ref);
    if (existsSnap.exists()) {
      throw new Error('هذا الكود موجود بالفعل، اختر اسماً مختلفاً.');
    }
    await setDoc(ref, {
      code: codeId,
      rewardCoins: Math.max(0, Math.min(1000000, Math.round(input.rewardCoins))),
      rewardGems: Math.max(0, Math.min(10000, Math.round(input.rewardGems))),
      rewardXp: Math.max(0, Math.min(50000, Math.round(input.rewardXp))),
      rewardSeeds: Math.max(0, Math.min(100, Math.round(input.rewardSeeds))),
      note: input.note.trim().slice(0, 80),
      maxUses: Math.max(1, Math.min(1000, Math.round(input.maxUses))),
      usesCount: 0,
      active: true,
      createdBy: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return codeId;
  } catch (error) {
    if (error instanceof Error && error.message.includes('موجود بالفعل')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminListCodes(): Promise<RedeemCodeRecord[]> {
  const path = 'redeemCodes';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as RedeemCodeRecord)
      .sort((a, b) => (b.updatedAt?.toMillis() ?? 0) - (a.updatedAt?.toMillis() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminToggleCode(codeId: string, active: boolean): Promise<void> {
  const path = `redeemCodes/${codeId}`;
  try {
    await updateDoc(doc(db, 'redeemCodes', codeId), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeleteCode(codeId: string): Promise<void> {
  const path = `redeemCodes/${codeId}`;
  try {
    await deleteDoc(doc(db, 'redeemCodes', codeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function sendFriendGift(
  user: CloudUser,
  toUid: string,
  itemKind: GiftItemKind,
  qty: number,
): Promise<void> {
  if (!toUid || toUid === user.uid) {
    throw new Error('لا يمكنك إرسال هدية لنفسك.');
  }
  const safeQty = Math.max(1, Math.min(200, Math.round(qty)));
  const giftId = `g_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `gifts/${giftId}`;
  try {
    await setDoc(doc(db, 'gifts', giftId), {
      fromUid: user.uid,
      fromName: normalizeDisplayName(user.displayName),
      toUid,
      itemKind,
      qty: safeQty,
      claimed: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchIncomingGifts(user: CloudUser): Promise<FriendGiftRecord[]> {
  const path = 'gifts';
  try {
    const q = query(
      collection(db, path),
      where('toUid', '==', user.uid),
      where('claimed', '==', false),
      limit(20),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<FriendGiftRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function claimFriendGift(user: CloudUser, giftId: string): Promise<FriendGiftRecord> {
  const path = `gifts/${giftId}`;
  try {
    const ref = doc(db, 'gifts', giftId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      throw new Error('هذه الهدية لم تعد متاحة.');
    }
    const data = snap.data() as Omit<FriendGiftRecord, 'id'>;
    if (data.toUid !== user.uid) {
      throw new Error('هذه الهدية مخصصة للاعب آخر.');
    }
    if (data.claimed) {
      throw new Error('تم استلام هذه الهدية بالفعل.');
    }
    await updateDoc(ref, {
      claimed: true,
      updatedAt: serverTimestamp(),
    });
    return { id: giftId, ...data, claimed: true };
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('متاحة') ||
        error.message.includes('للاعب آخر') ||
        error.message.includes('بالفعل'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function getCurrentWeekId(): string {
  const now = new Date();
  const target = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dayNum = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((target.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${target.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export async function fetchWeeklyChallenge(): Promise<WeeklyChallengeRecord> {
  const weekId = getCurrentWeekId();
  const path = `weeklyChallenges/${weekId}`;
  try {
    const snap = await getDoc(doc(db, 'weeklyChallenges', weekId));
    if (!snap.exists()) {
      return {
        weekId,
        harvestTotal: 0,
        ordersTotal: 0,
        targetHarvests: 500,
        targetOrders: 120,
      };
    }
    const d = snap.data() as WeeklyChallengeRecord;
    return {
      weekId,
      harvestTotal: d.harvestTotal ?? 0,
      ordersTotal: d.ordersTotal ?? 0,
      targetHarvests: d.targetHarvests ?? 500,
      targetOrders: d.targetOrders ?? 120,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function contributeWeeklyChallenge(
  harvestDelta: number,
  ordersDelta: number,
): Promise<WeeklyChallengeRecord | null> {
  const hAdd = Math.max(0, Math.min(500, Math.round(harvestDelta)));
  const oAdd = Math.max(0, Math.min(100, Math.round(ordersDelta)));
  if (hAdd === 0 && oAdd === 0) return null;
  const weekId = getCurrentWeekId();
  const path = `weeklyChallenges/${weekId}`;
  try {
    const ref = doc(db, 'weeklyChallenges', weekId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const next: WeeklyChallengeRecord = {
        weekId,
        harvestTotal: hAdd,
        ordersTotal: oAdd,
        targetHarvests: 500,
        targetOrders: 120,
      };
      await setDoc(ref, {
        ...next,
        updatedAt: serverTimestamp(),
      });
      return next;
    }
    const d = snap.data() as WeeklyChallengeRecord;
    const next: WeeklyChallengeRecord = {
      weekId,
      harvestTotal: (d.harvestTotal ?? 0) + hAdd,
      ordersTotal: (d.ordersTotal ?? 0) + oAdd,
      targetHarvests: d.targetHarvests ?? 500,
      targetOrders: d.targetOrders ?? 120,
    };
    await updateDoc(ref, {
      harvestTotal: next.harvestTotal,
      ordersTotal: next.ordersTotal,
      updatedAt: serverTimestamp(),
    });
    return next;
  } catch {
    return null;
  }
}

function stripUndefinedDeep(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((v) => stripUndefinedDeep(v));
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out;
  }
  return value;
}
