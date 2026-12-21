import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { space, usePalette } from '@/theme';

import { T } from './ui';

/** One onboarding step: title, optional lead, scrolling content, and buttons pinned to the bottom. */
export function Step({ title, lead, children, footer }: { title: string; lead?: string; children?: ReactNode; footer: (p: ReturnType<typeof usePalette>) => ReactNode }) {
  const p = usePalette('still');
  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <ScrollView contentContainerStyle={{ padding: space.screen, gap: space.md, paddingBottom: space.lg }} keyboardShouldPersistTaps="handled">
          <T p={p} v="title" accessibilityRole="header" style={{ marginTop: space.md }}>{title}</T>
          {lead ? <T p={p} v="body" c="ink2">{lead}</T> : null}
          {children}
        </ScrollView>
        <View style={{ padding: space.screen, gap: space.xs }}>{footer(p)}</View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
