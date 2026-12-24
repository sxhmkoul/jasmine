import { getRandomBytes } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import { migrate } from 'drizzle-orm/expo-sqlite/migrator';

import migrations from '../../drizzle/migrations';
import * as schema from './schema';

const DB_NAME = 'jasmine.db';
const KEY_NAME = 'jasmine.db.key';

/** A random 256-bit key, created once and kept in the Android Keystore / iOS Keychain. */
async function getOrCreateKey(): Promise<string> {
  const existing = await SecureStore.getItemAsync(KEY_NAME);
  if (existing) return existing;
  const hex = Array.from(getRandomBytes(32), (b) => b.toString(16).padStart(2, '0')).join('');
  await SecureStore.setItemAsync(KEY_NAME, hex, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
  return hex;
}

/**
 * Opens the encrypted database. Refuses to run unencrypted: without SQLCipher
 * compiled in, `PRAGMA key` is silently ignored, so we check first.
 */
async function openEncrypted(): Promise<SQLiteDatabase> {
  const sqlite = openDatabaseSync(DB_NAME);
  const cipher = await sqlite.getFirstAsync<{ cipher_version: string }>('PRAGMA cipher_version');
  if (!cipher?.cipher_version) {
    sqlite.closeSync();
    throw new Error('SQLCipher is not available in this build; refusing to store data unencrypted.');
  }
  const key = await getOrCreateKey();
  // Raw hex key: skips SQLCipher's passphrase derivation.
  await sqlite.execAsync(`PRAGMA key = "x'${key}'"`);
  await sqlite.execAsync('PRAGMA foreign_keys = ON');
  return sqlite;
}

async function open() {
  const sqlite = await openEncrypted();
  const db = drizzle(sqlite, { schema });
  await migrate(db, migrations);
  return db;
}

export type Db = Awaited<ReturnType<typeof open>>;

let opened: Promise<Db> | null = null;

/** Opens the database once and shares it, because the reminder's Done button can need it while the app is opening. */
export function openDb(): Promise<Db> {
  opened ??= open().catch((e) => {
    opened = null;
    throw e;
  });
  return opened;
}
