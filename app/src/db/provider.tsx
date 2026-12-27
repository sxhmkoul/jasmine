import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';

import { useOpening } from '@/components/opening';
import { getProfile, type Profile } from '@/data/profile';

import { openDb, type Db } from './client';

type Ready = { db: Db; profile: Profile | null; reloadProfile: () => Promise<void> };
const DbContext = createContext<Ready | null>(null);

/** Opens the encrypted database and reads the settings row before the opening ends, so the right first screen shows. */
export function DbProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState<{ db: Db; profile: Profile | null } | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const { ready: showApp } = useOpening();

  useEffect(() => {
    openDb()
      .then(async (db) => setReady({ db, profile: await getProfile(db) }))
      .catch(setError)
      .finally(showApp);
  }, [showApp]);

  const reloadProfile = useCallback(async () => {
    if (!ready) return;
    const profile = await getProfile(ready.db);
    setReady({ db: ready.db, profile });
  }, [ready]);

  if (error) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Text style={{ textAlign: 'center' }}>Jasmine could not open its encrypted storage.</Text>
        <Text style={{ textAlign: 'center', opacity: 0.6, marginTop: 8 }}>{error.message}</Text>
      </View>
    );
  }
  if (!ready) return null;
  return <DbContext.Provider value={{ ...ready, reloadProfile }}>{children}</DbContext.Provider>;
}

function useReady(): Ready {
  const ctx = useContext(DbContext);
  if (!ctx) throw new Error('useDb must be used inside <DbProvider>');
  return ctx;
}

export function useDb(): Db {
  return useReady().db;
}

export function useProfile() {
  const { profile, reloadProfile } = useReady();
  return { profile, reloadProfile };
}
