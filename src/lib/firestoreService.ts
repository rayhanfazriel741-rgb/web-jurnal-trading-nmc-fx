import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import {
  DEFAULT_USD_TO_IDR,
  INITIAL_TRADES,
  STARTING_BALANCE_USD,
} from '../data/seedTrades';
import type {
  CurrencyCode,
  MarketSession,
  TradeDirection,
  TradeOutcome,
  TradeRecord,
  TradingStyle,
} from '../types/trading';
import { db, handleFirestoreError, OperationType } from './firebase';

export interface UserProfile {
  ownerId: string;
  displayName: string;
  email: string;
  photoURL: string;
  preferredCurrency: CurrencyCode;
  startingBalanceUsd: number;
  usdToIdrRate: number;
  newsletterOptIn: boolean;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const DATE_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const PAIR_REGEX = /^[A-Z]{3,10}$/;

function sanitizeId(id: string): string {
  const cleaned = id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  return cleaned.length > 0 && VALID_ID_REGEX.test(cleaned)
    ? cleaned
    : `nmc-${Date.now()}`;
}

function clampString(val: string, maxLen: number, fallback = ''): string {
  const trimmed = (val ?? '').trim();
  const out = trimmed.length > 0 ? trimmed : fallback;
  return out.slice(0, maxLen);
}

function clampNum(val: number, min: number, max: number, fallback = 0): number {
  const n = Number.isFinite(val) ? val : fallback;
  return Math.min(max, Math.max(min, n));
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const uid = sanitizeId(user.uid);
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        ownerId: uid,
        displayName: String(data.displayName ?? user.displayName ?? 'Member NMC FX'),
        email: String(data.email ?? user.email ?? ''),
        photoURL: String(data.photoURL ?? user.photoURL ?? ''),
        preferredCurrency: data.preferredCurrency === 'IDR' ? 'IDR' : 'USD',
        startingBalanceUsd: clampNum(Number(data.startingBalanceUsd), 10, 10000000, STARTING_BALANCE_USD),
        usdToIdrRate: clampNum(Number(data.usdToIdrRate), 1000, 100000, DEFAULT_USD_TO_IDR),
        newsletterOptIn: Boolean(data.newsletterOptIn),
      };
    }

    const newProfile: UserProfile = {
      ownerId: uid,
      displayName: clampString(user.displayName ?? 'Member NMC FX', 80, 'Member NMC FX'),
      email: clampString(user.email ?? 'member@nmcfx.id', 160, 'member@nmcfx.id'),
      photoURL: clampString(user.photoURL ?? '', 500, ''),
      preferredCurrency: 'USD',
      startingBalanceUsd: STARTING_BALANCE_USD,
      usdToIdrRate: DEFAULT_USD_TO_IDR,
      newsletterOptIn: false,
    };

    await setDoc(ref, {
      ...newProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return newProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserPreferences(
  uid: string,
  updates: Partial<Pick<UserProfile, 'preferredCurrency' | 'startingBalanceUsd' | 'usdToIdrRate'>>
): Promise<void> {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}`;
  const ref = doc(db, 'users', safeUid);
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };

  if (updates.preferredCurrency) {
    payload.preferredCurrency = updates.preferredCurrency === 'IDR' ? 'IDR' : 'USD';
  }
  if (typeof updates.startingBalanceUsd === 'number') {
    payload.startingBalanceUsd = clampNum(updates.startingBalanceUsd, 10, 10000000, STARTING_BALANCE_USD);
  }
  if (typeof updates.usdToIdrRate === 'number') {
    payload.usdToIdrRate = clampNum(updates.usdToIdrRate, 1000, 100000, DEFAULT_USD_TO_IDR);
  }

  try {
    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateNewsletterPreference(
  uid: string,
  optIn: boolean
): Promise<void> {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}`;
  try {
    await updateDoc(doc(db, 'users', safeUid), {
      newsletterOptIn: Boolean(optIn),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeUserTrades(
  uid: string,
  onTrades: (trades: TradeRecord[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}/trades`;
  const q = query(
    collection(db, path),
    where('ownerId', '==', safeUid),
    limit(200)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const records: TradeRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          date: String(data.date ?? '2026-12-01'),
          pair: String(data.pair ?? 'XAUUSD'),
          direction: (data.direction === 'Sell' ? 'Sell' : 'Buy') as TradeDirection,
          session: (
            ['Asia', 'London', 'New York'].includes(data.session)
              ? data.session
              : 'New York'
          ) as MarketSession,
          style: (
            ['Scalping', 'Intraday', 'Swing'].includes(data.style)
              ? data.style
              : 'Intraday'
          ) as TradingStyle,
          lot: Number(data.lot ?? 0.1),
          entryPrice: Number(data.entryPrice ?? 0),
          stopLoss: Number(data.stopLoss ?? 0),
          takeProfit: Number(data.takeProfit ?? 0),
          exitPrice: Number(data.exitPrice ?? 0),
          pips: Number(data.pips ?? 0),
          riskReward: Number(data.riskReward ?? 0),
          pnlUsd: Number(data.pnlUsd ?? 0),
          outcome: (
            ['Profit', 'Loss', 'BEP'].includes(data.outcome)
              ? data.outcome
              : 'BEP'
          ) as TradeOutcome,
          setup: String(data.setup ?? 'Setup'),
          emotion: String(data.emotion ?? 'Netral'),
          notes: String(data.notes ?? ''),
        };
      });
      onTrades(records);
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

function buildValidatedTradePayload(uid: string, trade: TradeRecord) {
  const safePairRaw = trade.pair.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 10);
  const pair = PAIR_REGEX.test(safePairRaw) ? safePairRaw : 'XAUUSD';
  const date = DATE_REGEX.test(trade.date)
    ? trade.date
    : new Date().toISOString().slice(0, 10);

  return {
    ownerId: sanitizeId(uid),
    date,
    pair,
    direction: trade.direction === 'Sell' ? 'Sell' : 'Buy',
    session: ['Asia', 'London', 'New York'].includes(trade.session)
      ? trade.session
      : 'New York',
    style: ['Scalping', 'Intraday', 'Swing'].includes(trade.style)
      ? trade.style
      : 'Intraday',
    lot: clampNum(trade.lot, 0.01, 1000, 0.1),
    entryPrice: clampNum(trade.entryPrice, 0.00001, 1000000, 1),
    stopLoss: clampNum(trade.stopLoss, 0, 1000000, 0),
    takeProfit: clampNum(trade.takeProfit, 0, 1000000, 0),
    exitPrice: clampNum(trade.exitPrice, 0.00001, 1000000, 1),
    pips: clampNum(trade.pips, -100000, 100000, 0),
    riskReward: clampNum(trade.riskReward, 0, 100, 0),
    pnlUsd: clampNum(trade.pnlUsd, -10000000, 10000000, 0),
    outcome: ['Profit', 'Loss', 'BEP'].includes(trade.outcome)
      ? trade.outcome
      : 'BEP',
    setup: clampString(trade.setup, 120, 'Setup Manual'),
    emotion: clampString(trade.emotion, 40, 'Netral'),
    notes: clampString(trade.notes, 1000, ''),
  };
}

export async function createTradeDoc(uid: string, trade: TradeRecord): Promise<void> {
  const safeUid = sanitizeId(uid);
  const safeTradeId = sanitizeId(trade.id);
  const path = `users/${safeUid}/trades/${safeTradeId}`;
  const payload = buildValidatedTradePayload(safeUid, trade);

  try {
    await setDoc(doc(db, 'users', safeUid, 'trades', safeTradeId), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTradeDoc(uid: string, trade: TradeRecord): Promise<void> {
  const safeUid = sanitizeId(uid);
  const safeTradeId = sanitizeId(trade.id);
  const path = `users/${safeUid}/trades/${safeTradeId}`;
  const payload = buildValidatedTradePayload(safeUid, trade);

  // Exclude immutable ownerId/createdAt from update payload
  const { ownerId: _ignoredOwner, ...mutableFields } = payload;
  void _ignoredOwner;

  try {
    await updateDoc(doc(db, 'users', safeUid, 'trades', safeTradeId), {
      ...mutableFields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTradeDoc(uid: string, tradeId: string): Promise<void> {
  const safeUid = sanitizeId(uid);
  const safeTradeId = sanitizeId(tradeId);
  const path = `users/${safeUid}/trades/${safeTradeId}`;

  try {
    await deleteDoc(doc(db, 'users', safeUid, 'trades', safeTradeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedSampleTradesForUser(uid: string): Promise<void> {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}/trades`;
  const batch = writeBatch(db);

  INITIAL_TRADES.forEach((sample) => {
    const safeId = sanitizeId(sample.id);
    const ref = doc(db, 'users', safeUid, 'trades', safeId);
    const payload = buildValidatedTradePayload(safeUid, sample);
    batch.set(ref, {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
