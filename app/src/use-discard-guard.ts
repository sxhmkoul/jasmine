import { usePreventRemove, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

/**
 * Asks before a screen closes with changes that are not saved: on Cancel, on Android's Back and on a swipe down on iPhone.
 * Returns the way to close it once they are saved, or were given up on purpose.
 */
export function useDiscardGuard(changed: boolean): () => void {
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  const release = usePreventRemove(changed && !leaving, ({ repeat }) => {
    Alert.alert('Discard your changes?', 'What you changed here is not saved yet.', [
      { text: 'Keep editing', style: 'cancel' },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: () => {
          setLeaving(true);
          repeat();
        },
      },
    ]);
  });
  return () => {
    setLeaving(true);
    release();
    router.back();
  };
}
