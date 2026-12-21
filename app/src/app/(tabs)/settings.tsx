import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { T } from '@/components/ui';
import { space, usePalette } from '@/theme';

export default function Settings() {
  const p = usePalette('still');
  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <SafeAreaView style={{ flex: 1, padding: space.screen, gap: space.xs }} edges={['top']}>
        <T p={p} v="title" accessibilityRole="header">Settings</T>
        <T p={p} v="body" c="ink2">Not built yet.</T>
      </SafeAreaView>
    </View>
  );
}
