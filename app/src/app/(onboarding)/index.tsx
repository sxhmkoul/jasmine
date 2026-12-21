import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { Step } from '@/components/step';
import { PrimaryButton, T } from '@/components/ui';
import { space, usePalette } from '@/theme';

const POINTS = ['No account and no sign-up', 'No cloud and no ads', 'Encrypted on this device', 'Free, and the code is open for anyone to read'];

export default function Welcome() {
  const router = useRouter();
  const p = usePalette('still');
  return (
    <Step
      title="Your data never leaves this phone."
      lead="Jasmine tracks your periods and contraception. Nothing about you is sent anywhere."
      footer={() => <PrimaryButton p={p} label="Get started" onPress={() => router.push('/track')} />}>
      <View style={{ gap: space.sm, marginTop: space.xs }}>
        {POINTS.map((text) => (
          <View key={text} style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: p.cta }} />
            <T p={p} v="body">{text}</T>
          </View>
        ))}
      </View>
    </Step>
  );
}
