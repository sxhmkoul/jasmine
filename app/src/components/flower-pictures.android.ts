import type { ImageSourcePropType } from 'react-native';

import type { Flower } from '@/flower';

type Pictures = { bud: ImageSourcePropType; moments: ImageSourcePropType; open: ImageSourcePropType };

/** By the names they have in modules/ring, so the app does not carry them twice. */
export const flowerPictures = (flower: Flower): Pictures => ({
  bud: { uri: `jasmine_${flower}_bud` },
  moments: { uri: `jasmine_${flower}_frames` },
  open: { uri: `jasmine_${flower}_open` },
});
