import * as SQLite from 'expo-sqlite';
import { Order, User } from '../types';

export interface TokenStorageAdapter {
  setItem: (key: string, value: string) => Promise<void>;
  getItem: (key: string) => Promise<string | null>;
  deleteItem: (key: string) => Promise<void>;
}

export interface DailyShiftMetrics {
  dateKey: string;
  cashInHand: number;
  deliveriesCompleted: number;
}

export interface LegalConsentRecord {
  version: string;
  acceptedAt: string;
}

let dbInstance: SQLite.SQLiteDatabase | null = null;
let dbInitPromise: Promise<SQLite.SQLiteDatabase | null> | null = null;
const memoryCache: Record<string, string> = {};
let customTokenStorage: TokenStorageAdapter | null = null;

/**
 * Allows plugging in a hardware-backed store (e.g. expo-secure-store)
 * for access/refresh tokens without coupling the module to native binaries.
 */
export function registerTokenStorage(adapter: TokenStorageAdapter): void {
  customTokenStorage = adapter;
}

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function getDb(): Promise<SQLite.SQLiteDatabase | null> {
  if (dbInstance) return dbInstance;
  if (!dbInitPromise) {
    dbInitPromise = (async () => {
      try {
        const db = await SQLite.openDatabaseAsync('bautistago_driver.db');
        await db.execAsync(`
          CREATE TABLE IF NOT EXISTS driver_settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
          );
        `);
        dbInstance = db;
        return db;
      } catch (error) {
        console.warn('[authStorage] SQLite not available, using memory fallback:', error);
        dbInitPromise = null;
        return null;
      }
    })();
  }
  return dbInitPromise;
}

export async function setItem(key: string, value: string): Promise<void> {
  memoryCache[key] = value;
  const db = await getDb();
  if (db) {
    try {
      await db.runAsync(
        'INSERT OR REPLACE INTO driver_settings (key, value) VALUES (?, ?);',
        [key, value]
      );
    } catch (e) {
      console.warn('[authStorage] Error writing key:', key, e);
    }
  }
}

export async function getItem(key: string): Promise<string | null> {
  if (memoryCache[key] !== undefined) {
    return memoryCache[key];
  }
  const db = await getDb();
  if (db) {
    try {
      const row = await db.getFirstAsync<{ value: string }>(
        'SELECT value FROM driver_settings WHERE key = ?;',
        [key]
      );
      if (row?.value) {
        memoryCache[key] = row.value;
        return row.value;
      }
    } catch (e) {
      console.warn('[authStorage] Error reading key:', key, e);
    }
  }
  return null;
}

export async function removeItem(key: string): Promise<void> {
  delete memoryCache[key];
  const db = await getDb();
  if (db) {
    try {
      await db.runAsync('DELETE FROM driver_settings WHERE key = ?;', [key]);
    } catch (e) {
      console.warn('[authStorage] Error removing key:', key, e);
    }
  }
}

async function setToken(key: string, value: string): Promise<void> {
  if (customTokenStorage) {
    await customTokenStorage.setItem(key, value);
    return;
  }
  await setItem(key, value);
}

async function getToken(key: string): Promise<string | null> {
  if (customTokenStorage) {
    return await customTokenStorage.getItem(key);
  }
  return await getItem(key);
}

async function removeToken(key: string): Promise<void> {
  if (customTokenStorage) {
    await customTokenStorage.deleteItem(key);
    return;
  }
  await removeItem(key);
}

export async function saveAuth(tokens: {
  accessToken: string;
  refreshToken?: string;
  user: User;
}): Promise<void> {
  await setToken('accessToken', tokens.accessToken);
  if (tokens.refreshToken) {
    await setToken('refreshToken', tokens.refreshToken);
  }
  await setItem('user', JSON.stringify(tokens.user));
}

export async function updateAuthTokens(tokens: {
  accessToken: string;
  refreshToken?: string;
}): Promise<void> {
  await setToken('accessToken', tokens.accessToken);
  if (tokens.refreshToken) {
    await setToken('refreshToken', tokens.refreshToken);
  }
}

export async function getAuth(): Promise<{
  accessToken: string | null;
  refreshToken: string | null;
  user: User | null;
}> {
  const accessToken = await getToken('accessToken');
  const refreshToken = await getToken('refreshToken');
  const userJson = await getItem('user');
  let user: User | null = null;
  if (userJson) {
    try {
      user = JSON.parse(userJson);
    } catch {
      user = null;
    }
  }
  return { accessToken, refreshToken, user };
}

export async function clearAuth(): Promise<void> {
  await removeToken('accessToken');
  await removeToken('refreshToken');
  await removeItem('user');
}

export async function getActiveOrderId(): Promise<string | null> {
  return await getItem('activeOrderId');
}

export async function setActiveOrderId(orderId: string | null): Promise<void> {
  if (orderId) {
    await setItem('activeOrderId', orderId);
  } else {
    await removeItem('activeOrderId');
  }
}

export async function saveActiveOrder(order: Order | null): Promise<void> {
  if (order) {
    await setItem('activeOrderId', order.id);
    await setItem('activeOrderData', JSON.stringify(order));
  } else {
    await removeItem('activeOrderId');
    await removeItem('activeOrderData');
  }
}

export async function getSavedActiveOrder(): Promise<Order | null> {
  const raw = await getItem('activeOrderData');
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Order;
  } catch {
    return null;
  }
}

export async function getDailyShiftMetrics(): Promise<DailyShiftMetrics> {
  const today = getTodayDateKey();
  const raw = await getItem('dailyShiftMetrics');
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as DailyShiftMetrics;
      if (parsed.dateKey === today) {
        return {
          dateKey: today,
          cashInHand: Number(parsed.cashInHand) || 0,
          deliveriesCompleted: Number(parsed.deliveriesCompleted) || 0,
        };
      }
    } catch {
      // Fall through to clean state for today
    }
  }
  return {
    dateKey: today,
    cashInHand: 0,
    deliveriesCompleted: 0,
  };
}

export async function recordCashDeliveryInShift(orderTotal: number): Promise<DailyShiftMetrics> {
  const current = await getDailyShiftMetrics();
  const updated: DailyShiftMetrics = {
    dateKey: current.dateKey,
    cashInHand: Math.round((current.cashInHand + Math.max(0, orderTotal)) * 100) / 100,
    deliveriesCompleted: current.deliveriesCompleted + 1,
  };
  await setItem('dailyShiftMetrics', JSON.stringify(updated));
  return updated;
}

export async function resetDailyCashInHand(): Promise<DailyShiftMetrics> {
  const current = await getDailyShiftMetrics();
  const updated: DailyShiftMetrics = {
    ...current,
    cashInHand: 0,
  };
  await setItem('dailyShiftMetrics', JSON.stringify(updated));
  return updated;
}

export async function getLegalConsent(): Promise<LegalConsentRecord | null> {
  const raw = await getItem('legalConsent');
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<LegalConsentRecord>;
    if (typeof parsed.version === 'string' && typeof parsed.acceptedAt === 'string') {
      return {
        version: parsed.version,
        acceptedAt: parsed.acceptedAt,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function saveLegalConsent(version: string): Promise<LegalConsentRecord> {
  const record: LegalConsentRecord = {
    version,
    acceptedAt: new Date().toISOString(),
  };
  await setItem('legalConsent', JSON.stringify(record));
  return record;
}
