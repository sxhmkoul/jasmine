import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

/** Jasmine's logo: a pink flower on cream, or a white one on leaf green. */
export type Flower = 'pink' | 'white';

type Native = { flower?: () => Flower; setFlower?: (flower: Flower) => void };

/**
 * Android only, in modules/ring. The choice is kept outside the encrypted database, because the start screen shows it before that opens.
 * On iPhone the start screen cannot change and a second icon needs native code that is not written, so the flower is always pink there.
 */
const native = Platform.OS === 'android' ? requireOptionalNativeModule<Native>('JasmineRing') : null;
export const canChooseFlower = typeof native?.setFlower === 'function';

/** Whether this build has the pictures of the flower opening. An Android build from before them has not. */
export const hasOpening = Platform.OS === 'ios' || canChooseFlower;

export function getFlower(): Flower {
  return native?.flower?.() ?? 'pink';
}

/** The home screen and the start screen follow once the app is left. */
export function setFlower(flower: Flower): void {
  native?.setFlower?.(flower);
}
