import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { hasHelp } from '@/domain/help';
import type { Country } from '@/domain/pills';
import type { Palette } from '@/theme';

import { TileButton } from './ui';

/** Opens the questions about the pill, at one answer when `id` is given. Not there when that pill has no such answer. */
export function HelpButton({ p, brand, country, id, label }: { p: Palette; brand: string | null; country: Country | null; id?: string; label: string }) {
  const router = useRouter();
  if (!hasHelp(brand, country, id)) return null;
  return (
    <View style={{ flexDirection: 'row' }}>
      <TileButton p={p} label={label} onPress={() => router.push({ pathname: '/pill-help', params: id ? { open: id } : {} })} />
    </View>
  );
}
