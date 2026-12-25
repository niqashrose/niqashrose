import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { SqliteMarketStorage } from './marketStorage.ts';

test('SqliteMarketStorage recovers cleanly from corrupted SQLite file without throwing', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'market-storage-test-'));
  const dbPath = path.join(tmpDir, 'corrupt-test.sqlite');

  try {
    // Write invalid binary payload resembling a damaged database header
    fs.writeFileSync(dbPath, Buffer.from('corrupted-sqlite-header-bytes-000111222333'));
    fs.writeFileSync(`${dbPath}-wal`, Buffer.from('stale-wal-frames'));
    fs.writeFileSync(`${dbPath}-shm`, Buffer.from('stale-shm-bytes'));

    const storage = new SqliteMarketStorage(dbPath);
    const db = storage.getDatabase();

    const integrity = db.prepare('PRAGMA integrity_check;').get() as { integrity_check?: string };
    assert.equal(integrity.integrity_check, 'ok');

    storage.saveUserSettings('user_1', { preferredTimeframe: '15m' });
    const restored = storage.getUserSettings('user_1') as { preferredTimeframe?: string } | null;
    assert.equal(restored?.preferredTimeframe, '15m');

    storage.close();
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('SqliteMarketStorage persists alerts across clean reopen and WAL checkpoint', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'market-storage-reopen-'));
  const dbPath = path.join(tmpDir, 'valid-test.sqlite');

  try {
    const s1 = new SqliteMarketStorage(dbPath);
    const created = s1.createUserAlert('uid_abc', {
      symbol: 'BTCUSDT',
      exchange: 'combined',
      metric: 'price_above',
      threshold: 95000,
      cooldownMin: 15,
      note: 'Test alert',
    });
    assert.ok(created.id);
    s1.close();

    const s2 = new SqliteMarketStorage(dbPath);
    const list = s2.listUserAlerts('uid_abc');
    assert.equal(list.rules.length, 1);
    assert.equal(list.rules[0].symbol, 'BTCUSDT');
    s2.close();
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
