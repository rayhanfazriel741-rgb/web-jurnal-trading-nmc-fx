import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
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
  ADMIN_EMAIL,
  DEFAULT_USD_TO_IDR,
  INITIAL_TRADES,
  STARTING_BALANCE_USD,
} from '../data/seedTrades';
import type {
  ApprovalStatus,
  CurrencyCode,
  MarketSession,
  TradeDirection,
  TradeOutcome,
  TradeRecord,
  TradingAccount,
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
  approvalStatus: ApprovalStatus;
  approvalNote: string;
  mtAccountId: string;
  brokerName: string;
  createdAtMs?: number;
}

export interface AdminSecurityConfig {
  passwordHash: string;
  salt: string;
  iterations: number;
  updatedBy: string;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const DATE_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const PAIR_REGEX = /^[A-Z]{3,10}$/;
const ALLOWED_CURRENCIES: CurrencyCode[] = ['USD', 'IDR', 'IDC', 'CENT'];
const ALLOWED_STYLES: TradingStyle[] = ['Scalping', 'Intraday', 'Swing'];
const ALLOWED_SESSIONS: MarketSession[] = ['Asia', 'London', 'New York', 'Overlap'];
const ALLOWED_OUTCOMES: TradeOutcome[] = ['Profit', 'Loss', 'BEP', 'Open'];

export function isAdminEmail(email?: string | null): boolean {
  return (email ?? '').trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();
}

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

function normalizeCurrency(val: unknown): CurrencyCode {
  return ALLOWED_CURRENCIES.includes(val as CurrencyCode) ? (val as CurrencyCode) : 'USD';
}

function normalizeStatus(val: unknown, fallback: ApprovalStatus = 'pending'): ApprovalStatus {
  if (val === 'approved' || val === 'rejected' || val === 'pending') return val;
  return fallback;
}

function mapUserDoc(uid: string, data: Record<string, unknown>, user?: User): UserProfile {
  const email = String(data.email ?? user?.email ?? '');
  const fallbackStatus: ApprovalStatus = isAdminEmail(email) ? 'approved' : 'pending';
  const created = data.createdAt as { toMillis?: () => number } | undefined;
  return {
    ownerId: uid,
    displayName: String(data.displayName ?? user?.displayName ?? 'Member NMC FX'),
    email,
    photoURL: String(data.photoURL ?? user?.photoURL ?? ''),
    preferredCurrency: normalizeCurrency(data.preferredCurrency),
    startingBalanceUsd: clampNum(
      Number(data.startingBalanceUsd),
      10,
      100000000000,
      STARTING_BALANCE_USD
    ),
    usdToIdrRate: clampNum(Number(data.usdToIdrRate), 1000, 100000, DEFAULT_USD_TO_IDR),
    newsletterOptIn: Boolean(data.newsletterOptIn),
    approvalStatus: isAdminEmail(email)
      ? 'approved'
      : normalizeStatus(data.approvalStatus, fallbackStatus),
    approvalNote: String(data.approvalNote ?? ''),
    mtAccountId: String(data.mtAccountId ?? ''),
    brokerName: String(data.brokerName ?? ''),
    createdAtMs: typeof created?.toMillis === 'function' ? created.toMillis() : undefined,
  };
}

function mapAccountDoc(id: string, data: Record<string, unknown>): TradingAccount {
  const created = data.createdAt as { toMillis?: () => number } | undefined;
  const updated = data.updatedAt as { toMillis?: () => number } | undefined;
  return {
    id,
    ownerId: String(data.ownerId ?? ''),
    ownerName: String(data.ownerName ?? 'Member NMC FX'),
    ownerEmail: String(data.ownerEmail ?? ''),
    name: String(data.name ?? 'Akun Utama'),
    mtAccountId: String(data.mtAccountId ?? ''),
    brokerName: String(data.brokerName ?? ''),
    tradingStyle: ALLOWED_STYLES.includes(data.tradingStyle as TradingStyle)
      ? (data.tradingStyle as TradingStyle)
      : 'Intraday',
    currency: normalizeCurrency(data.currency),
    startingBalance: clampNum(Number(data.startingBalance), 10, 100000000000, 1000),
    notes: String(data.notes ?? ''),
    approvalStatus: normalizeStatus(data.approvalStatus, 'pending'),
    approvalNote: String(data.approvalNote ?? ''),
    createdAtMs: typeof created?.toMillis === 'function' ? created.toMillis() : undefined,
    updatedAtMs: typeof updated?.toMillis === 'function' ? updated.toMillis() : undefined,
  };
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const uid = sanitizeId(user.uid);
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const isAdmin = isAdminEmail(user.email);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const raw = snap.data() as Record<string, unknown>;
      const existing = mapUserDoc(uid, raw, user);

      const missingApprovalStatus = typeof raw.approvalStatus !== 'string';
      const missingApprovalNote = typeof raw.approvalNote !== 'string';
      const missingMtAccountId = typeof raw.mtAccountId !== 'string';
      const missingBrokerName = typeof raw.brokerName !== 'string';
      const adminNeedsPromote = isAdmin && raw.approvalStatus !== 'approved';
      const adminNeedsFields = isAdmin && (!raw.mtAccountId || !raw.brokerName);

      if (
        missingApprovalStatus ||
        missingApprovalNote ||
        missingMtAccountId ||
        missingBrokerName ||
        adminNeedsPromote ||
        adminNeedsFields
      ) {
        const nextStatus: ApprovalStatus = isAdmin
          ? 'approved'
          : normalizeStatus(raw.approvalStatus, 'pending');
        const nextNote = isAdmin
          ? typeof raw.approvalNote === 'string'
            ? raw.approvalNote
            : ''
          : '';
        const nextMtId =
          typeof raw.mtAccountId === 'string' && raw.mtAccountId.length > 0
            ? raw.mtAccountId
            : isAdmin
            ? 'ADMIN-MASTER'
            : '';
        const nextBroker =
          typeof raw.brokerName === 'string' && raw.brokerName.length > 0
            ? raw.brokerName
            : isAdmin
            ? 'NMC FX'
            : '';

        await updateDoc(ref, {
          approvalStatus: nextStatus,
          approvalNote: nextNote,
          mtAccountId: nextMtId,
          brokerName: nextBroker,
          updatedAt: serverTimestamp(),
        });

        return {
          ...existing,
          approvalStatus: nextStatus,
          approvalNote: nextNote,
          mtAccountId: nextMtId,
          brokerName: nextBroker,
        };
      }
      return existing;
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
      approvalStatus: isAdmin ? 'approved' : 'pending',
      approvalNote: '',
      mtAccountId: isAdmin ? 'ADMIN-MASTER' : '',
      brokerName: isAdmin ? 'NMC FX' : '',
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
  updates: Partial<
    Pick<
      UserProfile,
      'displayName' | 'preferredCurrency' | 'startingBalanceUsd' | 'usdToIdrRate'
    >
  >
): Promise<void> {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}`;
  const ref = doc(db, 'users', safeUid);
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };

  if (typeof updates.displayName === 'string') {
    payload.displayName = clampString(updates.displayName, 80, 'Member NMC FX');
  }
  if (updates.preferredCurrency) {
    payload.preferredCurrency = normalizeCurrency(updates.preferredCurrency);
  }
  if (typeof updates.startingBalanceUsd === 'number') {
    payload.startingBalanceUsd = clampNum(
      updates.startingBalanceUsd,
      10,
      100000000000,
      STARTING_BALANCE_USD
    );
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

export async function submitInitialVerification(params: {
  uid: string;
  displayName: string;
  email: string;
  accountName: string;
  mtAccountId: string;
  brokerName: string;
  tradingStyle: TradingStyle;
  currency: CurrencyCode;
  startingBalance: number;
  notes: string;
  existingAccountId?: string;
}): Promise<TradingAccount> {
  const safeUid = sanitizeId(params.uid);
  const accountId = sanitizeId(params.existingAccountId ?? `acc-${safeUid.slice(0, 16)}-${Date.now()}`);
  const safeMtId = clampString(params.mtAccountId, 60, 'MT0000');
  const safeBroker = clampString(params.brokerName, 80, 'Broker');
  const safeName = clampString(params.accountName, 80, 'Akun Utama');
  const safeDisplay = clampString(params.displayName, 80, 'Member NMC FX');
  const safeEmail = clampString(params.email, 160, 'member@nmcfx.id');
  const safeBalance = clampNum(params.startingBalance, 10, 100000000000, 1000);
  const safeCurrency = normalizeCurrency(params.currency);
  const safeStyle: TradingStyle = ALLOWED_STYLES.includes(params.tradingStyle)
    ? params.tradingStyle
    : 'Intraday';
  const safeNotes = clampString(params.notes, 500, '');

  const userRef = doc(db, 'users', safeUid);
  const accRef = doc(db, 'tradingAccounts', accountId);

  try {
    const existingAcc = await getDoc(accRef);
    const batch = writeBatch(db);

    batch.update(userRef, {
      displayName: safeDisplay,
      mtAccountId: safeMtId,
      brokerName: safeBroker,
      preferredCurrency: safeCurrency,
      startingBalanceUsd: safeBalance,
      approvalStatus: 'pending',
      approvalNote: '',
      updatedAt: serverTimestamp(),
    });

    if (existingAcc.exists()) {
      batch.update(accRef, {
        name: safeName,
        mtAccountId: safeMtId,
        brokerName: safeBroker,
        tradingStyle: safeStyle,
        currency: safeCurrency,
        startingBalance: safeBalance,
        notes: safeNotes,
        approvalStatus: 'pending',
        approvalNote: '',
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(accRef, {
        ownerId: safeUid,
        ownerName: safeDisplay,
        ownerEmail: safeEmail,
        name: safeName,
        mtAccountId: safeMtId,
        brokerName: safeBroker,
        tradingStyle: safeStyle,
        currency: safeCurrency,
        startingBalance: safeBalance,
        notes: safeNotes,
        approvalStatus: 'pending',
        approvalNote: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();

    return {
      id: accountId,
      ownerId: safeUid,
      ownerName: safeDisplay,
      ownerEmail: safeEmail,
      name: safeName,
      mtAccountId: safeMtId,
      brokerName: safeBroker,
      tradingStyle: safeStyle,
      currency: safeCurrency,
      startingBalance: safeBalance,
      notes: safeNotes,
      approvalStatus: 'pending',
      approvalNote: '',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `tradingAccounts/${accountId}`);
  }
}

export async function createTradingAccount(params: {
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  name: string;
  mtAccountId: string;
  brokerName: string;
  tradingStyle: TradingStyle;
  currency: CurrencyCode;
  startingBalance: number;
  notes: string;
}): Promise<TradingAccount> {
  const safeUid = sanitizeId(params.ownerId);
  const accountId = sanitizeId(`acc-${Date.now()}-${Math.floor(Math.random() * 1000)}`);
  const isAdmin = isAdminEmail(params.ownerEmail);
  const approvalStatus: ApprovalStatus = isAdmin ? 'approved' : 'pending';

  const account: TradingAccount = {
    id: accountId,
    ownerId: safeUid,
    ownerName: clampString(params.ownerName, 80, 'Member NMC FX'),
    ownerEmail: clampString(params.ownerEmail, 160, 'member@nmcfx.id'),
    name: clampString(params.name, 80, 'Akun Trading Baru'),
    mtAccountId: clampString(params.mtAccountId, 60, 'MT0000'),
    brokerName: clampString(params.brokerName, 80, 'Broker'),
    tradingStyle: ALLOWED_STYLES.includes(params.tradingStyle)
      ? params.tradingStyle
      : 'Intraday',
    currency: normalizeCurrency(params.currency),
    startingBalance: clampNum(params.startingBalance, 10, 100000000000, 1000),
    notes: clampString(params.notes, 500, ''),
    approvalStatus,
    approvalNote: '',
  };

  try {
    await setDoc(doc(db, 'tradingAccounts', accountId), {
      ownerId: account.ownerId,
      ownerName: account.ownerName,
      ownerEmail: account.ownerEmail,
      name: account.name,
      mtAccountId: account.mtAccountId,
      brokerName: account.brokerName,
      tradingStyle: account.tradingStyle,
      currency: account.currency,
      startingBalance: account.startingBalance,
      notes: account.notes,
      approvalStatus: account.approvalStatus,
      approvalNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return account;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `tradingAccounts/${accountId}`);
  }
}

export async function updateTradingAccountDetails(
  accountId: string,
  updates: {
    name: string;
    tradingStyle: TradingStyle;
    notes: string;
    resubmitVerification?: {
      mtAccountId: string;
      brokerName: string;
      currency: CurrencyCode;
      startingBalance: number;
    };
  }
): Promise<void> {
  const safeId = sanitizeId(accountId);
  const path = `tradingAccounts/${safeId}`;
  const payload: Record<string, unknown> = {
    name: clampString(updates.name, 80, 'Akun Trading'),
    tradingStyle: ALLOWED_STYLES.includes(updates.tradingStyle)
      ? updates.tradingStyle
      : 'Intraday',
    notes: clampString(updates.notes, 500, ''),
    updatedAt: serverTimestamp(),
  };

  if (updates.resubmitVerification) {
    payload.mtAccountId = clampString(updates.resubmitVerification.mtAccountId, 60, 'MT0000');
    payload.brokerName = clampString(updates.resubmitVerification.brokerName, 80, 'Broker');
    payload.currency = normalizeCurrency(updates.resubmitVerification.currency);
    payload.startingBalance = clampNum(
      updates.resubmitVerification.startingBalance,
      10,
      100000000000,
      1000
    );
    payload.approvalStatus = 'pending';
    payload.approvalNote = '';
  }

  try {
    await updateDoc(doc(db, 'tradingAccounts', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTradingAccountDoc(accountId: string): Promise<void> {
  const safeId = sanitizeId(accountId);
  try {
    await deleteDoc(doc(db, 'tradingAccounts', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `tradingAccounts/${safeId}`);
  }
}

export function subscribeUserAccounts(
  uid: string,
  onAccounts: (accounts: TradingAccount[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const safeUid = sanitizeId(uid);
  const q = query(
    collection(db, 'tradingAccounts'),
    where('ownerId', '==', safeUid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => mapAccountDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => (a.createdAtMs ?? 0) - (b.createdAtMs ?? 0));
      onAccounts(list);
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.LIST, 'tradingAccounts');
    }
  );
}

export function subscribeUserProfile(
  uid: string,
  onProfile: (profile: UserProfile | null) => void
): Unsubscribe {
  const safeUid = sanitizeId(uid);
  return onSnapshot(
    doc(db, 'users', safeUid),
    (snap) => {
      if (!snap.exists()) {
        onProfile(null);
        return;
      }
      onProfile(mapUserDoc(safeUid, snap.data() as Record<string, unknown>));
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${safeUid}`);
    }
  );
}

export async function updateNewsletterPreference(
  uid: string,
  optIn: boolean
): Promise<void> {
  const safeUid = sanitizeId(uid);
  try {
    await updateDoc(doc(db, 'users', safeUid), {
      newsletterOptIn: Boolean(optIn),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${safeUid}`);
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
    limit(400)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const records: TradeRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          accountId: String(data.accountId ?? 'legacy'),
          date: String(data.date ?? '2026-12-01'),
          pair: String(data.pair ?? 'XAUUSD'),
          direction: (data.direction === 'Sell' ? 'Sell' : 'Buy') as TradeDirection,
          session: (
            ALLOWED_SESSIONS.includes(data.session) ? data.session : 'New York'
          ) as MarketSession,
          style: (
            ALLOWED_STYLES.includes(data.style) ? data.style : 'Intraday'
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
            ALLOWED_OUTCOMES.includes(data.outcome) ? data.outcome : 'BEP'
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
  const outcome: TradeOutcome = ALLOWED_OUTCOMES.includes(trade.outcome)
    ? trade.outcome
    : 'BEP';

  return {
    ownerId: sanitizeId(uid),
    accountId: sanitizeId(trade.accountId || 'legacy'),
    date,
    pair,
    direction: trade.direction === 'Sell' ? 'Sell' : 'Buy',
    session: ALLOWED_SESSIONS.includes(trade.session) ? trade.session : 'New York',
    style: ALLOWED_STYLES.includes(trade.style) ? trade.style : 'Intraday',
    lot: clampNum(trade.lot, 0.01, 1000, 0.1),
    entryPrice: clampNum(trade.entryPrice, 0.00001, 1000000, 1),
    stopLoss: clampNum(trade.stopLoss, 0, 1000000, 0),
    takeProfit: clampNum(trade.takeProfit, 0, 1000000, 0),
    exitPrice: outcome === 'Open' ? clampNum(trade.exitPrice, 0, 1000000, 0) : clampNum(trade.exitPrice, 0, 1000000, 0),
    pips: clampNum(trade.pips, -100000, 100000, 0),
    riskReward: clampNum(trade.riskReward, 0, 100, 0),
    pnlUsd: clampNum(trade.pnlUsd, -100000000000, 100000000000, 0),
    outcome,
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

export async function seedSampleTradesForAccount(
  uid: string,
  accountId: string
): Promise<void> {
  const safeUid = sanitizeId(uid);
  const safeAccId = sanitizeId(accountId);
  const path = `users/${safeUid}/trades`;
  const batch = writeBatch(db);

  INITIAL_TRADES.slice(0, 8).forEach((sample, idx) => {
    const safeId = sanitizeId(`sample-${safeAccId.slice(0, 12)}-${idx + 1}`);
    const ref = doc(db, 'users', safeUid, 'trades', safeId);
    const payload = buildValidatedTradePayload(safeUid, {
      ...sample,
      id: safeId,
      accountId: safeAccId,
    });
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

// ============================================================
// ADMIN FUNCTIONS (Strictly enforced for rayhanfazriel741@gmail.com)
// ============================================================

export async function getAdminSecurityConfig(): Promise<AdminSecurityConfig | null> {
  try {
    const snap = await getDoc(doc(db, 'adminConfig', 'security'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      passwordHash: String(data.passwordHash ?? ''),
      salt: String(data.salt ?? ''),
      iterations: Number(data.iterations ?? 120000),
      updatedBy: String(data.updatedBy ?? ADMIN_EMAIL),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'adminConfig/security');
  }
}

export async function saveAdminSecurityConfig(config: {
  passwordHash: string;
  salt: string;
  iterations: number;
}): Promise<void> {
  try {
    await setDoc(doc(db, 'adminConfig', 'security'), {
      passwordHash: config.passwordHash,
      salt: config.salt,
      iterations: config.iterations,
      updatedBy: ADMIN_EMAIL,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'adminConfig/security');
  }
}

export async function fetchAllAdminData(): Promise<{
  members: UserProfile[];
  accounts: TradingAccount[];
}> {
  try {
    const [usersSnap, accountsSnap] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(200))),
      getDocs(query(collection(db, 'tradingAccounts'), limit(300))),
    ]);

    const members = usersSnap.docs
      .map((d) => mapUserDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));

    const accounts = accountsSnap.docs
      .map((d) => mapAccountDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));

    return { members, accounts };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin-fetch');
  }
}

export async function adminSetMemberApproval(params: {
  userId: string;
  status: ApprovalStatus;
  note: string;
  memberPendingAccountIds?: string[];
}): Promise<void> {
  const safeUid = sanitizeId(params.userId);
  const safeNote = clampString(params.note, 500, '');
  const batch = writeBatch(db);

  batch.update(doc(db, 'users', safeUid), {
    approvalStatus: params.status,
    approvalNote: safeNote,
    updatedAt: serverTimestamp(),
  });

  if (params.status === 'approved' && params.memberPendingAccountIds?.length) {
    params.memberPendingAccountIds.forEach((accId) => {
      batch.update(doc(db, 'tradingAccounts', sanitizeId(accId)), {
        approvalStatus: 'approved',
        approvalNote: safeNote,
        updatedAt: serverTimestamp(),
      });
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${safeUid}`);
  }
}

export async function adminSetAccountApproval(params: {
  accountId: string;
  ownerId: string;
  status: ApprovalStatus;
  note: string;
}): Promise<void> {
  const safeAccId = sanitizeId(params.accountId);
  const safeOwnerId = sanitizeId(params.ownerId);
  const safeNote = clampString(params.note, 500, '');
  const batch = writeBatch(db);

  batch.update(doc(db, 'tradingAccounts', safeAccId), {
    approvalStatus: params.status,
    approvalNote: safeNote,
    updatedAt: serverTimestamp(),
  });

  // Approving a member's account also grants member access if still pending
  if (params.status === 'approved') {
    batch.update(doc(db, 'users', safeOwnerId), {
      approvalStatus: 'approved',
      approvalNote: safeNote,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tradingAccounts/${safeAccId}`);
  }
}
