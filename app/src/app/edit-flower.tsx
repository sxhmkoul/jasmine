import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image } from 'react-native';

import { Step } from '@/components/step';
import { Choice, Choices, GhostButton, PrimaryButton, T } from '@/components/ui';
import { getFlower, setFlower, type Flower } from '@/flower';
import { usePalette } from '@/theme';

const FLOWERS = [
  { key: 'pink', label: 'Pink', detail: 'On a cream background.', image: require('@/assets/images/flower/pink.png') },
  { key: 'white', label: 'White', detail: 'On a leaf green background.', image: require('@/assets/images/flower/white.png') },
] as const;

/** Which of the two flowers is Jasmine's icon. Android only: src/flower.ts. */
export default function EditFlower() {
  const router = useRouter();
  const p = usePalette('still');
  const [saved] = useState(getFlower);
  const [flower, pick] = useState<Flower>(saved);

  function save() {
    setFlower(flower);
    router.back();
  }

  return (
    <Step
      title="Flower"
      lead="This is the icon on your home screen and the flower that opens when Jasmine starts."
      footer={() => (
        <>
          <PrimaryButton p={p} label="Save" disabled={flower === saved} onPress={save} />
          <GhostButton p={p} label="Cancel" onPress={() => router.back()} />
        </>
      )}>
      <Choices label="Flower">
        {FLOWERS.map((f) => (
          <Choice key={f.key} p={p} role="radio" label={f.label} detail={f.detail} image={<Image source={f.image} style={{ width: 56, height: 56 }} fadeDuration={0} accessible={false} />} selected={flower === f.key} onPress={() => pick(f.key)} />
        ))}
      </Choices>
      <T p={p} v="callout" c="ink2">The icon changes after you leave the app. If it disappears from your home screen, add it again from your list of apps.</T>
    </Step>
  );
}
