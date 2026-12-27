import type { ImageSourcePropType } from 'react-native';

import type { Flower } from '@/flower';

type Pictures = { bud: ImageSourcePropType; moments: ImageSourcePropType; open: ImageSourcePropType };

/** iPhone only has the pink flower. Android reads the pictures that are already in the app for the pop-up: flower-pictures.android.ts. */
export const flowerPictures = (_: Flower): Pictures => ({
  bud: require('../../modules/ring/android/src/main/res/drawable-nodpi/jasmine_pink_bud.webp'),
  moments: require('../../modules/ring/android/src/main/res/drawable-nodpi/jasmine_pink_frames.webp'),
  open: require('../../modules/ring/android/src/main/res/drawable-nodpi/jasmine_pink_open.webp'),
});
