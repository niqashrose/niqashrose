import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeScannerBaseSymbol, parseConcatenatedPair } from './tokenExchangeScanner';

test('normalizeScannerBaseSymbol strips pair suffixes and multipliers cleanly', () => {
  assert.equal(normalizeScannerBaseSymbol('BTCUSDT'), 'BTC');
  assert.equal(normalizeScannerBaseSymbol('BTC-USDT-SWAP'), 'BTC');
  assert.equal(normalizeScannerBaseSymbol('ETH_USDT'), 'ETH');
  assert.equal(normalizeScannerBaseSymbol('BINANCE:SOLUSDT.P'), 'SOL');
  assert.equal(normalizeScannerBaseSymbol('1000PEPEUSDT'), 'PEPE');
  assert.equal(normalizeScannerBaseSymbol('1000000MOGUSDT'), 'MOG');
  assert.equal(normalizeScannerBaseSymbol('1MBABYDOGEUSDT'), 'BABYDOGE');
  assert.equal(normalizeScannerBaseSymbol('kPEPE'), 'PEPE');
  assert.equal(normalizeScannerBaseSymbol('XBTUSDTM'), 'BTC');
  assert.equal(normalizeScannerBaseSymbol('PF_XBTUSD'), 'BTC');
  assert.equal(normalizeScannerBaseSymbol('SUI'), 'SUI');
});

test('parseConcatenatedPair splits concatenated exchange pairs accurately', () => {
  assert.deepEqual(parseConcatenatedPair('BTCUSDT'), { base: 'BTC', quote: 'USDT' });
  assert.deepEqual(parseConcatenatedPair('1000PEPEUSDT'), { base: '1000PEPE', quote: 'USDT' });
  assert.deepEqual(parseConcatenatedPair('ETHUSDC'), { base: 'ETH', quote: 'USDC' });
  assert.equal(parseConcatenatedPair('USDT'), null);
});
