import type { SqlStorage } from '@cloudflare/workers-types';
import type { Invitation } from '../../src/lib/roomProtocol';

export const RESERVE_MS = 5 * 60_000;
export const RECONNECT_MS = 15 * 60_000;
export const HEARTBEAT_MS = 5 * 60_000;
export const LEASE_MS = 30 * 60_000;
export const REUSE_PAUSE_MS = 2 * 60_000;
export const LEGACY_WINDOW_MS = 24 * 60 * 60_000;
export const CLAIM_TRIES = 12;
export type Claim = Required<Invitation> & { generation: string };
export interface Access extends Claim {
  creator: string;
  expires: number;
  leaseUntil: number | null;
}

/** Rejection sampling avoids modulo bias. No parsing of public codes as numbers. */
export function randomIndex(count: number, draw = () => crypto.getRandomValues(new Uint16Array(1))[0]) {
  if (!Number.isInteger(count) || count < 1 || count > 10_000) throw new RangeError('Invalid pool size');
  const limit = 65536 - 65536 % count;
  for (let i = 0; i < 32; i++) {
    const x = draw();
    if (x < limit) return x % count;
  }
  throw new Error('Random source unavailable');
}

/** Group IPv6 privacy addresses by /64. CF supplies the address, never the client body. */
export function networkKey(ip: string) {
  if (!ip.includes(':')) return ip;
  const [a, b] = new URL('http://[' + ip + ']/').hostname.slice(1, -1).split('::');
  const left = a ? a.split(':') : [];
  const right = b ? b.split(':') : [];
  return [...left, ...Array(8 - left.length - right.length).fill('0'), ...right].slice(0, 4).join(':') + '::/64';
}

type Row = { code: string; generation: string; until_ms: number; active: number };
/**
 * One SQLite-backed Durable Object owns the whole pool. Holds, leases and cooldowns
 * all expire even if a room is never opened or its alarm fails.
 * All SQL in a claim runs synchronously inside one transaction, with no RPC.
 */
export class CodePool {
  constructor(private readonly sql: SqlStorage, private readonly transaction: <T>(fn: () => T) => T) {}

  init(now: number) {
    const sql = this.sql;
    this.transaction(() => {
      sql.exec('CREATE TABLE IF NOT EXISTS room_slots (code TEXT PRIMARY KEY, generation TEXT NOT NULL, until_ms INTEGER NOT NULL, active INTEGER NOT NULL)');
      sql.exec('CREATE TABLE IF NOT EXISTS room_meta (legacy_until INTEGER NOT NULL)');
      if (!sql.exec('SELECT 1 FROM room_meta').toArray().length) {
        sql.exec(`WITH digit(n) AS (VALUES ('0'),('1'),('2'),('3'),('4'),('5'),('6'),('7'),('8'),('9'))
          INSERT INTO room_slots SELECT a.n||b.n||c.n||d.n, '', 0, 0 FROM digit a, digit b, digit c, digit d`);
        sql.exec('INSERT INTO room_meta VALUES (?)', now + LEGACY_WINDOW_MS);
      }
      sql.exec('CREATE TABLE IF NOT EXISTS room_limits (key TEXT PRIMARY KEY, start_ms INTEGER, hits INTEGER)');
      sql.exec('CREATE INDEX IF NOT EXISTS room_limit_expiry ON room_limits(start_ms)');
    });
  }

  allow(key: string, now: number, limit: number) {
    this.sql.exec('DELETE FROM room_limits WHERE start_ms <= ?', now - 60_000);
    const { hits } = this.sql.exec<{ hits: number }>(
      'INSERT INTO room_limits VALUES (?, ?, 1) ON CONFLICT(key) DO UPDATE SET hits=hits+1 RETURNING hits', key, now,
    ).one();
    return hits <= limit;
  }

  // Charge misses before any legacy RPC, so a burst cannot check unlimited codes
  // in parallel. Also refuse correct guesses once the miss budget is exhausted.
  canLookUp(network: string, now: number, miss: boolean) {
    const key = 'm:' + network;
    if (miss) return this.allow(key, now, 20);
    return !this.sql.exec('SELECT 1 FROM room_limits WHERE key=? AND start_ms>? AND hits>=20', key, now - 60_000).toArray().length;
  }

  // A saved old table is a successful lookup. Refund only the window in
  // which this check was charged, never a newer window after a delayed RPC.
  confirmLegacy(network: string, chargedAt: number) {
    this.sql.exec('UPDATE room_limits SET hits=hits-1 WHERE key=? AND start_ms<=? AND hits>0', 'm:' + network, chargedAt);
  }

  legacyWindow(now: number) {
    return now < this.sql.exec<{legacy_until: number}>('SELECT legacy_until FROM room_meta').one().legacy_until;
  }

  claim(now: number, pick = randomIndex): Claim | null {
    return this.transaction(() => {
      // Cheap primary-key probes at ordinary loads. When the pool is crowded
      // a uniform rank in the remaining free set avoids false "full" results.
      let code: string | undefined;
      for (let attempt = 0; attempt < 8; attempt++) {
        const candidate = String(pick(10_000)).padStart(4, '0');
        if (this.lookup(candidate).until_ms <= now) { code = candidate; break; }
      }
      if (!code) {
        const available = 'FROM room_slots WHERE until_ms <= ?';
        const count = this.sql.exec<{n: number}>('SELECT count(*) AS n ' + available, now).one().n;
        if (!count) return null;
        code = this.sql.exec<{code: string}>('SELECT code ' + available + ' LIMIT 1 OFFSET ?', now, pick(count)).one().code;
      }
      const generation = crypto.randomUUID();
      this.sql.exec('UPDATE room_slots SET generation=?, until_ms=?, active=0 WHERE code=?', generation, now + RESERVE_MS, code);
      return {code, generation};
    });
  }

  activate({code, generation}: Claim, now: number) {
    return this.sql.exec('UPDATE room_slots SET active=1, until_ms=? WHERE code=? AND generation=? AND active=0 AND until_ms>?',
      now + LEASE_MS, code, generation, now).rowsWritten === 1;
  }

  renew({code, generation}: Claim, now: number) {
    return this.sql.exec('UPDATE room_slots SET until_ms=? WHERE code=? AND generation=? AND active=1 AND until_ms>?',
      now + LEASE_MS, code, generation, now).rowsWritten === 1;
  }

  lookup(code: string) {
    return this.sql.exec<Row>('SELECT * FROM room_slots WHERE code=?', code).toArray()[0];
  }

  release({code, generation}: Claim, now: number) {
    // Leave a tombstone for the friendly expired response. A late alarm can
    // never release a different generation, including an in-flight creation.
    this.sql.exec('UPDATE room_slots SET active=0, until_ms=? WHERE code=? AND generation=? AND active=1', now + REUSE_PAUSE_MS, code, generation);
  }
}
