import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { DATA_PLATFORM_DB_PATH, DATA_PLATFORM_STORAGE_DRIVER } from '../config.ts';
import { resetOwnerPanelStore } from '../../ownerPanelStore.ts';
import type {
  AlertMetricType,
  DataViewCandle,
  DataViewExchange,
  DataViewExchangeMode,
  DataViewHeatmapFrame,
  DataViewOrderBook,
  DataViewTimeframe,
  DataViewTrade,
  DataViewWhaleOrder,
  DeepMapPlaybackPayload,
  FundingHistoryPoint,
  LiquidationEvent,
  OpenInterestHistoryPoint,
  StorageDiagnostics,
  TriggeredAlertEvent,
  UserAlertRule,
} from '../../../src/types/dataView.ts';

const RETENTION_MS = {
  candlesShortMs: 7 * 24 * 3600_000, // 1m..5m -> 7 days
  candlesMidMs: 30 * 24 * 3600_000, // 15m..30m -> 30 days
  candlesLongMs: 365 * 24 * 3600_000, // 1h+ -> 365 days
  whaleTradesMs: 30 * 24 * 3600_000, // 30 days
  whaleOrdersMs: 14 * 24 * 3600_000, // 14 days
  liquidationsMs: 30 * 24 * 3600_000, // 30 days
  oiHistoryMs: 90 * 24 * 3600_000, // 90 days
  fundingHistoryMs: 365 * 24 * 3600_000, // 365 days
  orderbookSnapshotsMs: 48 * 3600_000, // 48 hours (throttled 30s snapshots, never raw deltas)
  heatmapSnapshotsMs: 72 * 3600_000, // 72 hours (throttled 30s frames)
  analyticsMs: 90 * 24 * 3600_000, // 90 days
};

const SALVAGE_PERSISTENT_TABLES = [
  'user_alerts',
  'triggered_alert_history',
  'user_settings',
  'user_sessions',
  'members',
  'member_entitlements',
  'entitlement_history',
  'payment_settings',
  'payment_requests',
  'owner_audit_logs',
] as const;

interface SalvagedTableData {
  tableName: string;
  createSql: string | null;
  columns: string[];
  rows: Array<Record<string, SQLInputValue>>;
}

export class SqliteMarketStorage {
  private db!: DatabaseSync;
  private dbPath: string;
  private pruneTimer: ReturnType<typeof setInterval> | null = null;
  private checkpointTimer: ReturnType<typeof setInterval> | null = null;

  constructor(dbPath: string) {
    this.dbPath = dbPath;
    this.openAndVerify();
    this.startRetentionWorker();
    this.startCheckpointWorker();
  }

  private ensureParentDir(): void {
    const dir = path.dirname(this.dbPath);
    if (dir && !fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  private configurePragmas(db: DatabaseSync): void {
    db.exec('PRAGMA busy_timeout = 5000;');
    db.exec('PRAGMA journal_mode = WAL;');
    db.exec('PRAGMA synchronous = FULL;');
    db.exec('PRAGMA wal_autocheckpoint = 200;');
    db.exec('PRAGMA temp_store = MEMORY;');
  }

  private checkpointWal(mode: 'PASSIVE' | 'TRUNCATE' = 'PASSIVE'): void {
    try {
      this.db?.exec(`PRAGMA wal_checkpoint(${mode});`);
    } catch {
      // ignore transient checkpoint lock
    }
  }

  private openDbHandle(verifyExisting: boolean): void {
    this.ensureParentDir();
    this.db = new DatabaseSync(this.dbPath);
    this.configurePragmas(this.db);
    if (verifyExisting) {
      this.checkpointWal('TRUNCATE');
      const row = this.db.prepare('PRAGMA quick_check(1);').get() as
        | { quick_check?: string }
        | undefined;
      if (row && row.quick_check && row.quick_check.toLowerCase() !== 'ok') {
        throw new Error(`SQLite integrity check failed: ${row.quick_check}`);
      }
    }
    this.initSchema();
  }

  private extractSalvageableTables(): SalvagedTableData[] {
    const salvaged: SalvagedTableData[] = [];
    if (!fs.existsSync(this.dbPath)) return salvaged;

    let roDb: DatabaseSync | null = null;
    try {
      roDb = this.db || new DatabaseSync(this.dbPath, { readOnly: true });
      for (const tableName of SALVAGE_PERSISTENT_TABLES) {
        try {
          const master = roDb
            .prepare(`SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?`)
            .get(tableName) as { sql?: string } | undefined;
          if (!master) continue;
          const rows = roDb.prepare(`SELECT * FROM ${tableName}`).all() as Array<
            Record<string, SQLInputValue>
          >;
          if (rows.length === 0) continue;
          const columns = Object.keys(rows[0]);
          if (columns.length === 0) continue;
          salvaged.push({
            tableName,
            createSql: typeof master.sql === 'string' ? master.sql : null,
            columns,
            rows,
          });
        } catch {
          // Skip damaged individual table while continuing salvage of intact tables
        }
      }
    } catch {
      // Unable to read header cleanly; proceed with clean rebuild
    } finally {
      if (roDb && roDb !== this.db) {
        try {
          roDb.close();
        } catch {
          // ignore
        }
      }
    }
    return salvaged;
  }

  private restoreSalvagedTables(salvaged: SalvagedTableData[]): void {
    if (salvaged.length === 0) return;
    this.db.exec('BEGIN IMMEDIATE;');
    try {
      for (const entry of salvaged) {
        if (entry.createSql) {
          const safeSql = entry.createSql.replace(
            /^CREATE TABLE\s+(?!IF NOT EXISTS)/i,
            'CREATE TABLE IF NOT EXISTS ',
          );
          this.db.exec(safeSql);
        }
        const placeholders = entry.columns.map(() => '?').join(', ');
        const colList = entry.columns.map((c) => `"${c}"`).join(', ');
        const stmt = this.db.prepare(
          `INSERT OR IGNORE INTO ${entry.tableName} (${colList}) VALUES (${placeholders})`,
        );
        for (const row of entry.rows) {
          stmt.run(...entry.columns.map((c) => row[c] ?? null));
        }
      }
      this.db.exec('COMMIT;');
    } catch (err) {
      try {
        this.db.exec('ROLLBACK;');
      } catch {
        // ignore rollback error
      }
      throw err;
    }
  }

  private removeCorruptDbFiles(): void {
    try {
      this.db?.close();
    } catch {
      // ignore close errors on corrupt db
    }
    for (const suffix of ['', '-wal', '-shm', '-journal']) {
      try {
        fs.rmSync(`${this.dbPath}${suffix}`, { force: true });
      } catch {
        // ignore
      }
    }
  }

  private openAndVerify(): void {
    const exists = fs.existsSync(this.dbPath);
    try {
      this.openDbHandle(exists);
      this.pruneExpiredRows();
      this.checkpointWal('TRUNCATE');
    } catch {
      const salvaged = this.extractSalvageableTables();
      this.removeCorruptDbFiles();
      resetOwnerPanelStore();
      this.openDbHandle(false);
      this.restoreSalvagedTables(salvaged);
      this.pruneExpiredRows();
      this.checkpointWal('TRUNCATE');
      console.info(
        `[MarketStorage] Database repaired cleanly${salvaged.length > 0 ? ` (preserved ${salvaged.length} table(s))` : ''}.`,
      );
    }
  }

  private startCheckpointWorker(): void {
    this.checkpointTimer = setInterval(() => {
      this.checkpointWal('PASSIVE');
    }, 60_000);
    if (this.checkpointTimer.unref) this.checkpointTimer.unref();
  }

  public close(): void {
    if (this.pruneTimer) {
      clearInterval(this.pruneTimer);
      this.pruneTimer = null;
    }
    if (this.checkpointTimer) {
      clearInterval(this.checkpointTimer);
      this.checkpointTimer = null;
    }
    this.checkpointWal('TRUNCATE');
    try {
      this.db.close();
    } catch {
      // ignore close error on shutdown
    }
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS historical_candles (
        symbol TEXT NOT NULL,
        exchange TEXT NOT NULL,
        timeframe TEXT NOT NULL,
        open_time INTEGER NOT NULL,
        open REAL NOT NULL,
        high REAL NOT NULL,
        low REAL NOT NULL,
        close REAL NOT NULL,
        volume REAL NOT NULL,
        quote_volume REAL NOT NULL,
        buy_volume REAL,
        sell_volume REAL,
        delta REAL,
        updated_at INTEGER NOT NULL,
        PRIMARY KEY (symbol, exchange, timeframe, open_time)
      );
      CREATE INDEX IF NOT EXISTS idx_candles_lookup
        ON historical_candles (symbol, exchange, timeframe, open_time DESC);

      CREATE TABLE IF NOT EXISTS whale_trades (
        id TEXT PRIMARY KEY,
        symbol TEXT NOT NULL,
        exchange TEXT NOT NULL,
        side TEXT NOT NULL,
        price REAL NOT NULL,
        base_qty REAL NOT NULL,
        usd_value REAL NOT NULL,
        timestamp INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_whale_trades_sym_ts
        ON whale_trades (symbol, timestamp DESC);

      CREATE TABLE IF NOT EXISTS whale_order_observations (
        id TEXT PRIMARY KEY,
        symbol TEXT NOT NULL,
        exchange TEXT NOT NULL,
        side TEXT NOT NULL,
        price REAL NOT NULL,
        base_qty REAL NOT NULL,
        usd_value REAL NOT NULL,
        behavior TEXT NOT NULL,
        observed_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_whale_obs_sym_ts
        ON whale_order_observations (symbol, observed_at DESC);

      CREATE TABLE IF NOT EXISTS liquidation_events (
        id TEXT PRIMARY KEY,
        symbol TEXT NOT NULL,
        exchange TEXT NOT NULL,
        side TEXT NOT NULL,
        price REAL NOT NULL,
        base_qty REAL NOT NULL,
        usd_value REAL NOT NULL,
        source TEXT NOT NULL,
        is_whale INTEGER NOT NULL DEFAULT 0,
        timestamp INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_liq_ts
        ON liquidation_events (timestamp DESC);
      CREATE INDEX IF NOT EXISTS idx_liq_sym_ts
        ON liquidation_events (symbol, timestamp DESC);

      CREATE TABLE IF NOT EXISTS open_interest_history (
        symbol TEXT NOT NULL,
        exchange TEXT NOT NULL,
        timestamp INTEGER NOT NULL,
        oi_base REAL NOT NULL,
        oi_usd REAL NOT NULL,
        PRIMARY KEY (symbol, exchange, timestamp)
      );
      CREATE INDEX IF NOT EXISTS idx_oi_sym_ts
        ON open_interest_history (symbol, timestamp DESC);

      CREATE TABLE IF NOT EXISTS funding_rate_history (
        symbol TEXT NOT NULL,
        exchange TEXT NOT NULL,
        timestamp INTEGER NOT NULL,
        funding_rate REAL NOT NULL,
        PRIMARY KEY (symbol, exchange, timestamp)
      );
      CREATE INDEX IF NOT EXISTS idx_funding_sym_ts
        ON funding_rate_history (symbol, timestamp DESC);

      CREATE TABLE IF NOT EXISTS orderbook_snapshots (
        id TEXT PRIMARY KEY,
        symbol TEXT NOT NULL,
        exchange_mode TEXT NOT NULL,
        timestamp INTEGER NOT NULL,
        best_bid REAL,
        best_ask REAL,
        spread_bps REAL,
        total_bid_usd REAL NOT NULL,
        total_ask_usd REAL NOT NULL,
        imbalance_pct REAL NOT NULL,
        top_levels_json TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_ob_snap_sym_ts
        ON orderbook_snapshots (symbol, timestamp DESC);

      CREATE TABLE IF NOT EXISTS heatmap_snapshots (
        id TEXT PRIMARY KEY,
        symbol TEXT NOT NULL,
        exchange_mode TEXT NOT NULL,
        timestamp INTEGER NOT NULL,
        mid_price REAL NOT NULL,
        step REAL NOT NULL,
        levels_json TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_hm_snap_sym_ts
        ON heatmap_snapshots (symbol, timestamp DESC);

      CREATE TABLE IF NOT EXISTS market_analytics (
        id TEXT PRIMARY KEY,
        symbol TEXT NOT NULL,
        metric_type TEXT NOT NULL,
        timeframe TEXT NOT NULL,
        timestamp INTEGER NOT NULL,
        payload_json TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_analytics_sym_ts
        ON market_analytics (symbol, metric_type, timestamp DESC);

      CREATE TABLE IF NOT EXISTS user_alerts (
        id TEXT PRIMARY KEY,
        uid TEXT NOT NULL,
        symbol TEXT NOT NULL,
        exchange TEXT NOT NULL,
        metric TEXT NOT NULL,
        threshold REAL NOT NULL,
        enabled INTEGER NOT NULL DEFAULT 1,
        cooldown_min INTEGER NOT NULL DEFAULT 15,
        note TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        last_triggered_at TEXT,
        trigger_count INTEGER NOT NULL DEFAULT 0
      );
      CREATE INDEX IF NOT EXISTS idx_alerts_uid ON user_alerts (uid);
      CREATE INDEX IF NOT EXISTS idx_alerts_active ON user_alerts (enabled, symbol);

      CREATE TABLE IF NOT EXISTS triggered_alert_history (
        id TEXT PRIMARY KEY,
        uid TEXT NOT NULL,
        rule_id TEXT NOT NULL,
        symbol TEXT NOT NULL,
        metric TEXT NOT NULL,
        threshold REAL NOT NULL,
        observed_value REAL NOT NULL,
        message TEXT NOT NULL,
        triggered_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_trig_uid_ts
        ON triggered_alert_history (uid, triggered_at DESC);

      CREATE TABLE IF NOT EXISTS user_settings (
        uid TEXT PRIMARY KEY,
        settings_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS user_sessions (
        email_lower TEXT PRIMARY KEY,
        uid TEXT NOT NULL,
        email TEXT NOT NULL,
        session_id TEXT NOT NULL,
        device_label TEXT NOT NULL DEFAULT 'Web Browser',
        status TEXT NOT NULL DEFAULT 'active',
        created_at INTEGER NOT NULL,
        last_seen_at INTEGER NOT NULL,
        revoked_at INTEGER
      );
    `);
  }

  private startRetentionWorker(): void {
    this.pruneTimer = setInterval(() => {
      try {
        this.pruneExpiredRows();
      } catch {
        // non-fatal cleanup error
      }
    }, 15 * 60_000);
    if (this.pruneTimer.unref) this.pruneTimer.unref();
  }

  pruneExpiredRows(): void {
    const now = Date.now();
    const nowSec = Math.floor(now / 1000);
    this.db
      .prepare(
        `DELETE FROM historical_candles WHERE timeframe IN ('1m','3m','5m') AND open_time < ?`,
      )
      .run(nowSec - Math.floor(RETENTION_MS.candlesShortMs / 1000));
    this.db
      .prepare(
        `DELETE FROM historical_candles WHERE timeframe IN ('15m','30m') AND open_time < ?`,
      )
      .run(nowSec - Math.floor(RETENTION_MS.candlesMidMs / 1000));
    this.db
      .prepare(`DELETE FROM historical_candles WHERE open_time < ?`)
      .run(nowSec - Math.floor(RETENTION_MS.candlesLongMs / 1000));
    this.db.prepare(`DELETE FROM whale_trades WHERE timestamp < ?`).run(now - RETENTION_MS.whaleTradesMs);
    this.db
      .prepare(`DELETE FROM whale_order_observations WHERE observed_at < ?`)
      .run(now - RETENTION_MS.whaleOrdersMs);
    this.db.prepare(`DELETE FROM liquidation_events WHERE timestamp < ?`).run(now - RETENTION_MS.liquidationsMs);
    this.db.prepare(`DELETE FROM open_interest_history WHERE timestamp < ?`).run(now - RETENTION_MS.oiHistoryMs);
    this.db
      .prepare(`DELETE FROM funding_rate_history WHERE timestamp < ?`)
      .run(now - RETENTION_MS.fundingHistoryMs);
    this.db
      .prepare(`DELETE FROM orderbook_snapshots WHERE timestamp < ?`)
      .run(now - RETENTION_MS.orderbookSnapshotsMs);
    this.db
      .prepare(`DELETE FROM heatmap_snapshots WHERE timestamp < ?`)
      .run(now - RETENTION_MS.heatmapSnapshotsMs);
    this.db.prepare(`DELETE FROM market_analytics WHERE timestamp < ?`).run(now - RETENTION_MS.analyticsMs);
  }

  saveCandlesBatch(
    symbol: string,
    exchange: DataViewExchangeMode,
    timeframe: DataViewTimeframe,
    candles: DataViewCandle[],
  ): void {
    if (candles.length === 0) return;
    const stmt = this.db.prepare(`
      INSERT INTO historical_candles (
        symbol, exchange, timeframe, open_time, open, high, low, close,
        volume, quote_volume, buy_volume, sell_volume, delta, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(symbol, exchange, timeframe, open_time) DO UPDATE SET
        high = MAX(historical_candles.high, excluded.high),
        low = MIN(historical_candles.low, excluded.low),
        close = excluded.close,
        volume = excluded.volume,
        quote_volume = excluded.quote_volume,
        buy_volume = COALESCE(excluded.buy_volume, historical_candles.buy_volume),
        sell_volume = COALESCE(excluded.sell_volume, historical_candles.sell_volume),
        delta = COALESCE(excluded.delta, historical_candles.delta),
        updated_at = excluded.updated_at
    `);
    const now = Date.now();
    this.db.exec('BEGIN');
    try {
      for (const c of candles.slice(-120)) {
        if (!Number.isFinite(c.time) || !Number.isFinite(c.close) || c.close <= 0) continue;
        stmt.run(
          symbol,
          exchange,
          timeframe,
          Math.floor(c.time),
          c.open,
          c.high,
          c.low,
          c.close,
          c.volume,
          c.quoteVolume,
          c.buyVolume ?? null,
          c.sellVolume ?? null,
          c.delta ?? null,
          now,
        );
      }
      this.db.exec('COMMIT');
    } catch {
      this.db.exec('ROLLBACK');
    }
  }

  saveWhaleTrade(trade: DataViewTrade): void {
    if (!trade.isWhale) return;
    try {
      this.db
        .prepare(
          `INSERT OR IGNORE INTO whale_trades (id, symbol, exchange, side, price, base_qty, usd_value, timestamp)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          trade.id,
          trade.symbol,
          trade.exchange,
          trade.side,
          trade.price,
          trade.baseQty,
          trade.usdValue,
          trade.timestamp,
        );
    } catch {
      // non-fatal
    }
  }

  saveWhaleOrderObservations(walls: DataViewWhaleOrder[]): void {
    if (walls.length === 0) return;
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO whale_order_observations (
        id, symbol, exchange, side, price, base_qty, usd_value, behavior, observed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    this.db.exec('BEGIN');
    try {
      for (const w of walls.slice(0, 12)) {
        const key = `${w.id}:${Math.floor(w.timestamp / 30_000)}`;
        stmt.run(
          key,
          w.symbol,
          w.exchange,
          w.side,
          w.price,
          w.baseQty,
          w.usdValue,
          w.liquidityBehavior || 'STEADY',
          w.timestamp,
        );
      }
      this.db.exec('COMMIT');
    } catch {
      this.db.exec('ROLLBACK');
    }
  }

  saveLiquidationEvent(ev: LiquidationEvent): void {
    try {
      this.db
        .prepare(
          `INSERT OR IGNORE INTO liquidation_events (
            id, symbol, exchange, side, price, base_qty, usd_value, source, is_whale, timestamp
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          ev.id,
          ev.symbol,
          ev.exchange,
          ev.side,
          ev.price,
          ev.baseQty,
          ev.usdValue,
          ev.source,
          ev.isWhale ? 1 : 0,
          ev.timestamp,
        );
    } catch {
      // non-fatal
    }
  }

  getRecentLiquidations(symbol = 'ALL', exchange = 'all', limit = 100): LiquidationEvent[] {
    const safeLimit = Math.max(10, Math.min(300, limit));
    const conditions: string[] = [];
    const params: Array<string | number> = [];
    if (symbol && symbol !== 'ALL') {
      conditions.push('symbol = ?');
      params.push(symbol);
    }
    if (exchange && exchange !== 'all') {
      conditions.push('exchange = ?');
      params.push(exchange);
    }
    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    params.push(safeLimit);

    const rows = this.db
      .prepare(
        `SELECT id, symbol, exchange, side, price, base_qty, usd_value, source, is_whale, timestamp
         FROM liquidation_events ${whereSql}
         ORDER BY timestamp DESC LIMIT ?`,
      )
      .all(...params) as Array<{
      id: string;
      symbol: string;
      exchange: DataViewExchange;
      side: 'long' | 'short';
      price: number;
      base_qty: number;
      usd_value: number;
      source: 'live_ws' | 'rest_history';
      is_whale: number;
      timestamp: number;
    }>;

    return rows.map((r) => ({
      id: r.id,
      symbol: r.symbol,
      exchange: r.exchange,
      side: r.side,
      price: r.price,
      baseQty: r.base_qty,
      usdValue: r.usd_value,
      source: r.source,
      isWhale: Boolean(r.is_whale),
      timestamp: r.timestamp,
    }));
  }

  saveOpenInterestHistory(symbol: string, points: OpenInterestHistoryPoint[]): void {
    if (points.length === 0) return;
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO open_interest_history (symbol, exchange, timestamp, oi_base, oi_usd)
      VALUES (?, ?, ?, ?, ?)
    `);
    this.db.exec('BEGIN');
    try {
      for (const p of points) {
        stmt.run(symbol, p.exchange, p.timestamp, p.openInterestBase, p.openInterestUsd);
      }
      this.db.exec('COMMIT');
    } catch {
      this.db.exec('ROLLBACK');
    }
  }

  saveFundingHistory(symbol: string, points: FundingHistoryPoint[]): void {
    if (points.length === 0) return;
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO funding_rate_history (symbol, exchange, timestamp, funding_rate)
      VALUES (?, ?, ?, ?)
    `);
    this.db.exec('BEGIN');
    try {
      for (const p of points) {
        stmt.run(symbol, p.exchange, p.timestamp, p.fundingRate);
      }
      this.db.exec('COMMIT');
    } catch {
      this.db.exec('ROLLBACK');
    }
  }

  saveOrderBookSnapshot(ob: DataViewOrderBook): void {
    try {
      const id = `${ob.symbol}:${ob.exchangeMode}:${Math.floor(ob.timestamp / 30_000)}`;
      const compact = {
        bids: ob.bids.slice(0, 10).map((b) => [b.price, b.usdValue]),
        asks: ob.asks.slice(0, 10).map((a) => [a.price, a.usdValue]),
      };
      this.db
        .prepare(
          `INSERT OR IGNORE INTO orderbook_snapshots (
            id, symbol, exchange_mode, timestamp, best_bid, best_ask, spread_bps,
            total_bid_usd, total_ask_usd, imbalance_pct, top_levels_json
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          id,
          ob.symbol,
          ob.exchangeMode,
          ob.timestamp,
          ob.bestBid,
          ob.bestAsk,
          ob.spreadBps,
          ob.totalBidUsd,
          ob.totalAskUsd,
          ob.bidAskImbalancePct,
          JSON.stringify(compact),
        );
    } catch {
      // non-fatal
    }
  }

  saveHeatmapSnapshot(symbol: string, exchangeMode: DataViewExchangeMode, frame: DataViewHeatmapFrame): void {
    try {
      const id = `${symbol}:${exchangeMode}:${Math.floor(frame.timestamp / 10_000)}`;
      this.db
        .prepare(
          `INSERT OR IGNORE INTO heatmap_snapshots (
            id, symbol, exchange_mode, timestamp, mid_price, step, levels_json
          ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          id,
          symbol,
          exchangeMode,
          frame.timestamp,
          frame.midPrice,
          frame.step,
          JSON.stringify(frame.levels.slice(0, 90)),
        );
    } catch {
      // non-fatal
    }
  }

  saveAnalyticsSnapshot(symbol: string, metricType: string, timeframe: string, payload: unknown): void {
    try {
      const ts = Date.now();
      const id = `${symbol}:${metricType}:${timeframe}:${Math.floor(ts / 60_000)}`;
      this.db
        .prepare(
          `INSERT OR REPLACE INTO market_analytics (id, symbol, metric_type, timeframe, timestamp, payload_json)
           VALUES (?, ?, ?, ?, ?, ?)`,
        )
        .run(id, symbol, metricType, timeframe, ts, JSON.stringify(payload));
    } catch {
      // non-fatal
    }
  }

  queryArchive(
    type: 'candles' | 'whales' | 'liquidations' | 'oi' | 'funding' | 'heatmaps',
    symbol: string,
    limit = 100,
  ): unknown[] {
    const safeLimit = Math.max(10, Math.min(300, limit));
    if (type === 'candles') {
      return this.db
        .prepare(
          `SELECT symbol, exchange, timeframe, open_time, open, high, low, close, volume, quote_volume, buy_volume, sell_volume, delta
           FROM historical_candles WHERE symbol = ? ORDER BY open_time DESC LIMIT ?`,
        )
        .all(symbol, safeLimit);
    }
    if (type === 'whales') {
      return this.db
        .prepare(
          `SELECT id, symbol, exchange, side, price, base_qty, usd_value, timestamp
           FROM whale_trades WHERE symbol = ? ORDER BY timestamp DESC LIMIT ?`,
        )
        .all(symbol, safeLimit);
    }
    if (type === 'liquidations') {
      return this.getRecentLiquidations(symbol === 'ALL' ? 'ALL' : symbol, 'all', safeLimit);
    }
    if (type === 'oi') {
      return this.db
        .prepare(
          `SELECT symbol, exchange, timestamp, oi_base, oi_usd
           FROM open_interest_history WHERE symbol = ? ORDER BY timestamp DESC LIMIT ?`,
        )
        .all(symbol, safeLimit);
    }
    if (type === 'funding') {
      return this.db
        .prepare(
          `SELECT symbol, exchange, timestamp, funding_rate
           FROM funding_rate_history WHERE symbol = ? ORDER BY timestamp DESC LIMIT ?`,
        )
        .all(symbol, safeLimit);
    }
    return this.db
      .prepare(
        `SELECT id, symbol, exchange_mode, timestamp, mid_price, step
         FROM heatmap_snapshots WHERE symbol = ? ORDER BY timestamp DESC LIMIT ?`,
      )
      .all(symbol, safeLimit);
  }

  getDeepMapPlaybackSeries(
    symbol: string,
    exchangeMode: DataViewExchangeMode,
    timeframe: DataViewTimeframe,
    limit = 180,
  ): DeepMapPlaybackPayload {
    const safeLimit = Math.max(20, Math.min(360, limit));
    const hmRows = this.db
      .prepare(
        `SELECT timestamp, mid_price, step, levels_json
         FROM heatmap_snapshots
         WHERE symbol = ? AND exchange_mode = ?
         ORDER BY timestamp DESC LIMIT ?`,
      )
      .all(symbol, exchangeMode, safeLimit) as Array<{
      timestamp: number;
      mid_price: number;
      step: number;
      levels_json: string;
    }>;

    const fallbackHmRows =
      hmRows.length > 0
        ? hmRows
        : (this.db
            .prepare(
              `SELECT timestamp, mid_price, step, levels_json
               FROM heatmap_snapshots
               WHERE symbol = ?
               ORDER BY timestamp DESC LIMIT ?`,
            )
            .all(symbol, safeLimit) as Array<{
            timestamp: number;
            mid_price: number;
            step: number;
            levels_json: string;
          }>);

    const heatmapFrames: DataViewHeatmapFrame[] = fallbackHmRows
      .slice()
      .reverse()
      .map((r) => {
        let levels: Array<[number, number, number]> = [];
        try {
          const parsed = JSON.parse(r.levels_json);
          if (Array.isArray(parsed)) levels = parsed;
        } catch {
          levels = [];
        }
        return {
          timestamp: r.timestamp,
          midPrice: r.mid_price,
          step: r.step,
          levels,
        };
      });

    const recordedFrom = heatmapFrames.length > 0 ? heatmapFrames[0].timestamp : null;
    const recordedTo =
      heatmapFrames.length > 0 ? heatmapFrames[heatmapFrames.length - 1].timestamp : null;

    const obRows = this.db
      .prepare(
        `SELECT timestamp, best_bid, best_ask, spread_bps, total_bid_usd, total_ask_usd, imbalance_pct, top_levels_json
         FROM orderbook_snapshots
         WHERE symbol = ? AND exchange_mode = ?
         ORDER BY timestamp DESC LIMIT ?`,
      )
      .all(symbol, exchangeMode, safeLimit) as Array<{
      timestamp: number;
      best_bid: number | null;
      best_ask: number | null;
      spread_bps: number | null;
      total_bid_usd: number;
      total_ask_usd: number;
      imbalance_pct: number;
      top_levels_json: string;
    }>;

    const orderBookSnapshots = obRows
      .slice()
      .reverse()
      .map((r) => {
        let bids: Array<[number, number]> = [];
        let asks: Array<[number, number]> = [];
        try {
          const parsed = JSON.parse(r.top_levels_json) as {
            bids?: Array<[number, number]>;
            asks?: Array<[number, number]>;
          };
          if (Array.isArray(parsed?.bids)) bids = parsed.bids;
          if (Array.isArray(parsed?.asks)) asks = parsed.asks;
        } catch {
          // ignore
        }
        return {
          timestamp: r.timestamp,
          bestBid: r.best_bid,
          bestAsk: r.best_ask,
          spreadBps: r.spread_bps,
          totalBidUsd: r.total_bid_usd,
          totalAskUsd: r.total_ask_usd,
          imbalancePct: r.imbalance_pct,
          bids,
          asks,
        };
      });

    const minTs = recordedFrom ? recordedFrom - 3_600_000 : Date.now() - 24 * 3_600_000;
    const whaleRows = this.db
      .prepare(
        `SELECT id, symbol, exchange, side, price, base_qty, usd_value, timestamp
         FROM whale_trades
         WHERE symbol = ? AND timestamp >= ?
         ORDER BY timestamp ASC LIMIT 300`,
      )
      .all(symbol, minTs) as Array<{
      id: string;
      symbol: string;
      exchange: DataViewExchange;
      side: 'buy' | 'sell';
      price: number;
      base_qty: number;
      usd_value: number;
      timestamp: number;
    }>;

    const whaleTrades: DataViewTrade[] = whaleRows.map((w) => ({
      id: w.id,
      exchange: w.exchange,
      symbol: w.symbol,
      price: w.price,
      baseQty: w.base_qty,
      usdValue: w.usd_value,
      side: w.side,
      timestamp: w.timestamp,
      isWhale: true,
    }));

    const candleRows = this.db
      .prepare(
        `SELECT open_time, open, high, low, close, volume, quote_volume, buy_volume, sell_volume, delta
         FROM historical_candles
         WHERE symbol = ? AND timeframe = ?
         ORDER BY open_time DESC LIMIT 240`,
      )
      .all(symbol, timeframe) as Array<{
      open_time: number;
      open: number;
      high: number;
      low: number;
      close: number;
      volume: number;
      quote_volume: number;
      buy_volume: number | null;
      sell_volume: number | null;
      delta: number | null;
    }>;

    let runningCvd = 0;
    const candles: DataViewCandle[] = candleRows
      .slice()
      .reverse()
      .map((c) => {
        if (c.delta !== null) runningCvd += c.delta;
        return {
          time: c.open_time,
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
          volume: c.volume,
          quoteVolume: c.quote_volume,
          buyVolume: c.buy_volume,
          sellVolume: c.sell_volume,
          delta: c.delta,
          cvd: c.delta !== null ? Number(runningCvd.toFixed(4)) : null,
          isLiveOrderFlow: false,
          whaleTradeCount: 0,
          absorptionCount: 0,
        };
      });

    return {
      symbol,
      exchangeMode,
      timeframe,
      hasRecordedSnapshots: heatmapFrames.length > 0,
      recordedFrom,
      recordedTo,
      heatmapFrames,
      orderBookSnapshots,
      candles,
      whaleTrades,
      sourceNote:
        heatmapFrames.length > 0
          ? `Recorded Historical Replay (${heatmapFrames.length} SQLite WAL resting-liquidity frames + archived whale fills & candles).`
          : 'No recorded resting-liquidity frames stored for this symbol yet. Stay connected to live streams to build your local DeepMap archive.',
    };
  }

  // Alerts CRUD
  listUserAlerts(uid: string): { rules: UserAlertRule[]; history: TriggeredAlertEvent[] } {
    const rules = (
      this.db
        .prepare(
          `SELECT id, symbol, exchange, metric, threshold, enabled, cooldown_min, note, created_at, last_triggered_at, trigger_count
           FROM user_alerts WHERE uid = ? ORDER BY created_at DESC LIMIT 100`,
        )
        .all(uid) as Array<{
        id: string;
        symbol: string;
        exchange: DataViewExchangeMode;
        metric: AlertMetricType;
        threshold: number;
        enabled: number;
        cooldown_min: number;
        note: string;
        created_at: string;
        last_triggered_at: string | null;
        trigger_count: number;
      }>
    ).map((r) => ({
      id: r.id,
      symbol: r.symbol,
      exchange: r.exchange,
      metric: r.metric,
      threshold: r.threshold,
      enabled: Boolean(r.enabled),
      cooldownMin: r.cooldown_min,
      note: r.note,
      createdAt: r.created_at,
      lastTriggeredAt: r.last_triggered_at,
      triggerCount: r.trigger_count,
    }));

    const history = (
      this.db
        .prepare(
          `SELECT id, rule_id, symbol, metric, threshold, observed_value, message, triggered_at
           FROM triggered_alert_history WHERE uid = ? ORDER BY triggered_at DESC LIMIT 50`,
        )
        .all(uid) as Array<{
        id: string;
        rule_id: string;
        symbol: string;
        metric: AlertMetricType;
        threshold: number;
        observed_value: number;
        message: string;
        triggered_at: string;
      }>
    ).map((h) => ({
      id: h.id,
      ruleId: h.rule_id,
      symbol: h.symbol,
      metric: h.metric,
      threshold: h.threshold,
      observedValue: h.observed_value,
      message: h.message,
      triggeredAt: h.triggered_at,
    }));

    return { rules, history };
  }

  createUserAlert(
    uid: string,
    input: {
      symbol: string;
      exchange: DataViewExchangeMode;
      metric: AlertMetricType;
      threshold: number;
      cooldownMin?: number;
      note?: string;
    },
  ): UserAlertRule {
    const id = `alr-${crypto.randomUUID()}`;
    const createdAt = new Date().toISOString();
    const cooldownMin = Math.max(1, Math.min(1440, Math.round(input.cooldownMin || 15)));
    const note = (input.note || '').trim().slice(0, 180);

    this.db
      .prepare(
        `INSERT INTO user_alerts (id, uid, symbol, exchange, metric, threshold, enabled, cooldown_min, note, created_at, trigger_count)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, 0)`,
      )
      .run(id, uid, input.symbol, input.exchange, input.metric, input.threshold, cooldownMin, note, createdAt);

    return {
      id,
      symbol: input.symbol,
      exchange: input.exchange,
      metric: input.metric,
      threshold: input.threshold,
      enabled: true,
      cooldownMin,
      note,
      createdAt,
      lastTriggeredAt: null,
      triggerCount: 0,
    };
  }

  toggleUserAlert(uid: string, id: string, enabled: boolean): boolean {
    const info = this.db
      .prepare(`UPDATE user_alerts SET enabled = ? WHERE id = ? AND uid = ?`)
      .run(enabled ? 1 : 0, id, uid);
    return Number(info.changes) > 0;
  }

  deleteUserAlert(uid: string, id: string): boolean {
    const info = this.db.prepare(`DELETE FROM user_alerts WHERE id = ? AND uid = ?`).run(id, uid);
    return Number(info.changes) > 0;
  }

  getAllActiveAlerts(): Array<UserAlertRule & { uid: string }> {
    const rows = this.db
      .prepare(
        `SELECT id, uid, symbol, exchange, metric, threshold, enabled, cooldown_min, note, created_at, last_triggered_at, trigger_count
         FROM user_alerts WHERE enabled = 1 LIMIT 500`,
      )
      .all() as Array<{
      id: string;
      uid: string;
      symbol: string;
      exchange: DataViewExchangeMode;
      metric: AlertMetricType;
      threshold: number;
      enabled: number;
      cooldown_min: number;
      note: string;
      created_at: string;
      last_triggered_at: string | null;
      trigger_count: number;
    }>;

    return rows.map((r) => ({
      id: r.id,
      uid: r.uid,
      symbol: r.symbol,
      exchange: r.exchange,
      metric: r.metric,
      threshold: r.threshold,
      enabled: true,
      cooldownMin: r.cooldown_min,
      note: r.note,
      createdAt: r.created_at,
      lastTriggeredAt: r.last_triggered_at,
      triggerCount: r.trigger_count,
    }));
  }

  recordTriggeredAlert(
    uid: string,
    rule: UserAlertRule,
    observedValue: number,
    message: string,
  ): void {
    const nowIso = new Date().toISOString();
    const evId = `trig-${crypto.randomUUID()}`;
    this.db.exec('BEGIN');
    try {
      this.db
        .prepare(
          `UPDATE user_alerts SET last_triggered_at = ?, trigger_count = trigger_count + 1 WHERE id = ?`,
        )
        .run(nowIso, rule.id);
      this.db
        .prepare(
          `INSERT INTO triggered_alert_history (id, uid, rule_id, symbol, metric, threshold, observed_value, message, triggered_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(evId, uid, rule.id, rule.symbol, rule.metric, rule.threshold, observedValue, message, nowIso);
      this.db.exec('COMMIT');
    } catch {
      this.db.exec('ROLLBACK');
    }
  }

  // User workspace settings
  getUserSettings(uid: string): Record<string, unknown> | null {
    const row = this.db
      .prepare(`SELECT settings_json FROM user_settings WHERE uid = ?`)
      .get(uid) as { settings_json?: string } | undefined;
    if (!row?.settings_json) return null;
    try {
      return JSON.parse(row.settings_json) as Record<string, unknown>;
    } catch {
      return null;
    }
  }

  saveUserSettings(uid: string, settings: Record<string, unknown>): void {
    const nowIso = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO user_settings (uid, settings_json, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(uid) DO UPDATE SET settings_json = excluded.settings_json, updated_at = excluded.updated_at`,
      )
      .run(uid, JSON.stringify(settings), nowIso);
  }

  // Single-active-session enforcement (One Gmail = One Active Session)
  claimSingleUserSession(params: {
    uid: string;
    email: string;
    deviceLabel?: string;
  }): { sessionId: string; replacedPrevious: boolean; createdAt: number } {
    const emailLower = params.email.trim().toLowerCase();
    const existing = this.db
      .prepare(`SELECT session_id, status FROM user_sessions WHERE email_lower = ?`)
      .get(emailLower) as { session_id?: string; status?: string } | undefined;

    const now = Date.now();
    const sessionId = crypto.randomBytes(24).toString('base64url');
    const safeDevice = String(params.deviceLabel || 'Web Browser')
      .replace(/[\r\n\t]+/g, ' ')
      .trim()
      .slice(0, 120) || 'Web Browser';

    this.db
      .prepare(
        `INSERT INTO user_sessions (email_lower, uid, email, session_id, device_label, status, created_at, last_seen_at, revoked_at)
         VALUES (?, ?, ?, ?, ?, 'active', ?, ?, NULL)
         ON CONFLICT(email_lower) DO UPDATE SET
           uid = excluded.uid,
           email = excluded.email,
           session_id = excluded.session_id,
           device_label = excluded.device_label,
           status = 'active',
           created_at = excluded.created_at,
           last_seen_at = excluded.last_seen_at,
           revoked_at = NULL`,
      )
      .run(emailLower, params.uid, params.email, sessionId, safeDevice, now, now);

    return {
      sessionId,
      replacedPrevious: Boolean(existing?.status === 'active' && existing.session_id),
      createdAt: now,
    };
  }

  verifySingleUserSession(
    email: string,
    presentedSessionId: string | null | undefined,
  ): {
    valid: boolean;
    reason?: 'session_required' | 'replaced_by_other_device' | 'logged_out' | 'expired';
    activeSessionId?: string;
    deviceLabel?: string;
    createdAt?: number;
  } {
    const emailLower = email.trim().toLowerCase();
    const row = this.db
      .prepare(
        `SELECT session_id, device_label, status, created_at, last_seen_at FROM user_sessions WHERE email_lower = ?`,
      )
      .get(emailLower) as
      | {
          session_id: string;
          device_label: string;
          status: string;
          created_at: number;
          last_seen_at: number;
        }
      | undefined;

    if (!row || row.status !== 'active') {
      return { valid: false, reason: 'logged_out' };
    }

    const now = Date.now();
    const SESSION_MAX_IDLE_MS = 30 * 24 * 3600_000;
    if (now - Number(row.last_seen_at || 0) > SESSION_MAX_IDLE_MS) {
      this.db
        .prepare(`UPDATE user_sessions SET status = 'logged_out', revoked_at = ? WHERE email_lower = ?`)
        .run(now, emailLower);
      return { valid: false, reason: 'expired' };
    }

    const presented = typeof presentedSessionId === 'string' ? presentedSessionId.trim() : '';
    if (!presented) {
      return {
        valid: false,
        reason: 'session_required',
        deviceLabel: row.device_label,
        createdAt: row.created_at,
      };
    }

    const expectedBuf = Buffer.from(row.session_id, 'utf8');
    const presentedBuf = Buffer.from(presented, 'utf8');
    const matches =
      expectedBuf.length === presentedBuf.length &&
      crypto.timingSafeEqual(expectedBuf, presentedBuf);

    if (!matches) {
      return {
        valid: false,
        reason: 'replaced_by_other_device',
        deviceLabel: row.device_label,
        createdAt: row.created_at,
      };
    }

    if (now - Number(row.last_seen_at || 0) >= 30_000) {
      this.db
        .prepare(`UPDATE user_sessions SET last_seen_at = ? WHERE email_lower = ?`)
        .run(now, emailLower);
    }

    return {
      valid: true,
      activeSessionId: row.session_id,
      deviceLabel: row.device_label,
      createdAt: row.created_at,
    };
  }

  revokeSingleUserSession(
    email: string,
    presentedSessionId: string | null | undefined,
  ): { revoked: boolean } {
    const emailLower = email.trim().toLowerCase();
    const row = this.db
      .prepare(`SELECT session_id, status FROM user_sessions WHERE email_lower = ?`)
      .get(emailLower) as { session_id?: string; status?: string } | undefined;

    if (!row || row.status !== 'active' || !row.session_id) {
      return { revoked: false };
    }

    const presented = typeof presentedSessionId === 'string' ? presentedSessionId.trim() : '';
    if (!presented) {
      return { revoked: false };
    }

    const expectedBuf = Buffer.from(row.session_id, 'utf8');
    const presentedBuf = Buffer.from(presented, 'utf8');
    const matches =
      expectedBuf.length === presentedBuf.length &&
      crypto.timingSafeEqual(expectedBuf, presentedBuf);

    if (!matches) {
      // Never let a stale displaced device revoke the newer active session!
      return { revoked: false };
    }

    const now = Date.now();
    this.db
      .prepare(`UPDATE user_sessions SET status = 'logged_out', revoked_at = ? WHERE email_lower = ?`)
      .run(now, emailLower);
    return { revoked: true };
  }

  getDatabase(): DatabaseSync {
    return this.db;
  }

  getStorageDiagnostics(): StorageDiagnostics {
    const tableDefs: Array<{ table: string; purpose: string; retention: string }> = [
      { table: 'historical_candles', purpose: 'Multi-exchange OHLCV & taker volume bars', retention: '1m-5m: 7d · 15m-30m: 30d · 1h+: 365d' },
      { table: 'whale_trades', purpose: 'Executed institutional whale market fills', retention: '30 days rolling' },
      { table: 'whale_order_observations', purpose: 'Resting L2 whale wall & pulling/stacking logs', retention: '14 days rolling' },
      { table: 'liquidation_events', purpose: 'Real forced Futures liquidations (Binance/Bybit/OKX WS)', retention: '30 days rolling' },
      { table: 'open_interest_history', purpose: 'Exchange-reported Futures Open Interest history', retention: '90 days rolling' },
      { table: 'funding_rate_history', purpose: 'Settled perpetual funding rate history', retention: '365 days rolling' },
      { table: 'orderbook_snapshots', purpose: 'Throttled 30s L2 depth ladder snapshots', retention: '48 hours rolling' },
      { table: 'heatmap_snapshots', purpose: 'Throttled 30s resting liquidity heatmap buckets', retention: '72 hours rolling' },
      { table: 'market_analytics', purpose: 'Volume Profile, Market Profile & L/S ratio rollups', retention: '90 days rolling' },
      { table: 'user_alerts', purpose: 'User alert rules & triggered condition logs', retention: 'Persistent per UID' },
      { table: 'user_settings', purpose: 'Data Intelligence terminal layout & thresholds', retention: 'Persistent per UID' },
    ];

    const retentionPolicy = tableDefs.map((t) => {
      const row = this.db.prepare(`SELECT COUNT(*) AS cnt FROM ${t.table}`).get() as { cnt: number };
      return {
        ...t,
        rowCount: Number(row?.cnt || 0),
      };
    });

    let dbSizeBytes = 0;
    try {
      dbSizeBytes = fs.statSync(DATA_PLATFORM_DB_PATH).size;
    } catch {
      dbSizeBytes = 0;
    }

    return {
      driver: DATA_PLATFORM_STORAGE_DRIVER,
      dbPath: DATA_PLATFORM_DB_PATH,
      dbSizeBytes,
      retentionPolicy,
      productionBlueprint:
        'Modular MarketStorageAdapter active on SQLite WAL locally; set DATA_PLATFORM_STORAGE_DRIVER=postgres-timescale and DATABASE_URL on standalone host for TimescaleDB hypertables + continuous aggregates.',
    };
  }
}

let storageInstance: SqliteMarketStorage | null = null;

export function getMarketStorage(): SqliteMarketStorage {
  if (!storageInstance) {
    storageInstance = new SqliteMarketStorage(DATA_PLATFORM_DB_PATH);
  }
  return storageInstance;
}

export function closeMarketStorage(): void {
  if (!storageInstance) return;
  storageInstance.close();
  storageInstance = null;
  resetOwnerPanelStore();
}

