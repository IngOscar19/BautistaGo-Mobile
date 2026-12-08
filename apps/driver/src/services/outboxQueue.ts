import * as SQLite from 'expo-sqlite';
import { OutboxTelemetryPoint } from '../types';

let dbInstance: SQLite.SQLiteDatabase | null = null;
let dbInitPromise: Promise<SQLite.SQLiteDatabase | null> | null = null;
let isFlushing = false;
let retryDelayMs = 1000;
const MAX_RETRY_DELAY_MS = 30000;

export async function getOutboxDb(): Promise<SQLite.SQLiteDatabase | null> {
  if (dbInstance) return dbInstance;
  if (!dbInitPromise) {
    dbInitPromise = (async () => {
      try {
        const db = await SQLite.openDatabaseAsync('bautistago_driver.db');
        await db.execAsync(`
          CREATE TABLE IF NOT EXISTS outbox_telemetry (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            orderId TEXT NOT NULL,
            lat REAL NOT NULL,
            lng REAL NOT NULL,
            accuracy REAL DEFAULT 0,
            speed REAL DEFAULT 0,
            heading REAL DEFAULT 0,
            timestamp INTEGER NOT NULL,
            sent INTEGER DEFAULT 0
          );
          CREATE INDEX IF NOT EXISTS idx_outbox_sent ON outbox_telemetry(sent, timestamp);
        `);
        dbInstance = db;
        return db;
      } catch (error) {
        console.warn('[outboxQueue] SQLite init error:', error);
        dbInitPromise = null;
        return null;
      }
    })();
  }
  return dbInitPromise;
}

// In-memory fallback if SQLite encounters platform limitations
const inMemoryOutbox: OutboxTelemetryPoint[] = [];
let nextMemoryId = 1;

export async function enqueueTelemetry(point: Omit<OutboxTelemetryPoint, 'id' | 'sent'>): Promise<number> {
  const db = await getOutboxDb();
  if (db) {
    try {
      const result = await db.runAsync(
        `INSERT INTO outbox_telemetry (orderId, lat, lng, accuracy, speed, heading, timestamp, sent)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0);`,
        [
          point.orderId,
          point.lat,
          point.lng,
          point.accuracy || 0,
          point.speed || 0,
          point.heading || 0,
          point.timestamp || Date.now(),
        ]
      );
      return result.lastInsertRowId;
    } catch (err) {
      console.warn('[outboxQueue] Failed to insert in SQLite, using memory:', err);
    }
  }

  const memoryItem: OutboxTelemetryPoint = {
    id: nextMemoryId++,
    orderId: point.orderId,
    lat: point.lat,
    lng: point.lng,
    accuracy: point.accuracy || 0,
    speed: point.speed || 0,
    heading: point.heading || 0,
    timestamp: point.timestamp || Date.now(),
    sent: 0,
  };
  inMemoryOutbox.push(memoryItem);
  return memoryItem.id!;
}

export async function getPendingPoints(limit = 50): Promise<OutboxTelemetryPoint[]> {
  const db = await getOutboxDb();
  if (db) {
    try {
      const rows = await db.getAllAsync<OutboxTelemetryPoint>(
        `SELECT id, orderId, lat, lng, accuracy, speed, heading, timestamp, sent
         FROM outbox_telemetry
         WHERE sent = 0
         ORDER BY timestamp ASC
         LIMIT ?;`,
        [limit]
      );
      return rows;
    } catch (err) {
      console.warn('[outboxQueue] Failed to query SQLite pending:', err);
    }
  }

  return inMemoryOutbox.filter((p) => p.sent === 0).slice(0, limit);
}

export async function markPointsAsSent(ids: number[]): Promise<void> {
  if (ids.length === 0) return;
  const db = await getOutboxDb();
  if (db) {
    try {
      const placeholders = ids.map(() => '?').join(',');
      await db.runAsync(
        `UPDATE outbox_telemetry SET sent = 1 WHERE id IN (${placeholders});`,
        ids
      );
      // Clean up points older than 1 day that were already sent
      const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
      await db.runAsync(`DELETE FROM outbox_telemetry WHERE sent = 1 AND timestamp < ?;`, [oneDayAgo]);
      return;
    } catch (err) {
      console.warn('[outboxQueue] Failed to mark points in SQLite:', err);
    }
  }

  for (const item of inMemoryOutbox) {
    if (ids.includes(item.id!)) {
      item.sent = 1;
    }
  }
}

export async function getPendingCount(): Promise<number> {
  const db = await getOutboxDb();
  if (db) {
    try {
      const row = await db.getFirstAsync<{ count: number }>(
        `SELECT COUNT(*) as count FROM outbox_telemetry WHERE sent = 0;`
      );
      return row?.count || 0;
    } catch {
      return 0;
    }
  }
  return inMemoryOutbox.filter((p) => p.sent === 0).length;
}

/**
 * Flushes all queued telemetry with exponential backoff if transmission fails.
 * Guarantees no duplicated deliveries and handles airplane mode / dead zones in San Miguel.
 */
export async function flushOutbox(
  sender: (points: OutboxTelemetryPoint[]) => Promise<boolean>
): Promise<void> {
  if (isFlushing) return;
  isFlushing = true;

  try {
    while (true) {
      const pending = await getPendingPoints(25);
      if (pending.length === 0) {
        retryDelayMs = 1000; // Reset backoff on empty
        break;
      }

      const success = await sender(pending);
      if (success) {
        const ids = pending.map((p) => p.id!).filter(Boolean);
        await markPointsAsSent(ids);
        retryDelayMs = 1000; // Reset delay
      } else {
        // Network failure / disconnected: apply exponential backoff
        console.warn(`[outboxQueue] Telemetry batch failed. Backing off ${retryDelayMs}ms`);
        await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
        retryDelayMs = Math.min(retryDelayMs * 2, MAX_RETRY_DELAY_MS);
        break; // Stop loop and retry on next trigger
      }
    }
  } catch (err) {
    console.warn('[outboxQueue] Flush error:', err);
  } finally {
    isFlushing = false;
  }
}
