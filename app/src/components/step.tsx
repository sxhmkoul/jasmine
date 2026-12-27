import type { ComponentRef, ReactNode, Ref } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Phase } from '@/domain/pill';
import { space, usePalette } from '@/theme';

import { T } from './ui';

export type Scroller = ComponentRef<typeof ScrollView>;

/** One onboarding step: title, optional lead, scrolling content, and buttons pinned to the bottom. */
export function Step({ title, lead, tint = 'still', scroll, children, footer }: { title: string; lead?: string; tint?: Phase; scroll?: Ref<Scroller>; children?: ReactNode; footer: (p: ReturnType<typeof usePalette>) => ReactNode }) {
  const p = usePalette(tint);
  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <ScrollView ref={scroll} contentContainerStyle={{ padding: space.screen, gap: space.md, paddingBottom: space.lg }} keyboardShouldPersistTaps="handled">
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
