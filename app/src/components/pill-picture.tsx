import { Image } from 'react-native';

import type { Look } from '@/domain/pills';

/** Pictures of the pill itself (design/pill-art). */
const BIG = { yellow: require('@/assets/images/pack/yasmin.png'), white: require('@/assets/images/pack/white.png') };
const DOT = { yellow: require('@/assets/images/pack/dot-yellow.png'), white: require('@/assets/images/pack/dot-white.png') };

/** The small pictures leave this much room around the pill for its rim and shadow. */
const ROOM = 1.16;

/** The pill as a mark on the ring or in the calendar. It has a score line, so it reads as a tablet; the real imprint looks like a face this small. */
export function PillDot({ look, size }: { look: Look; size: number }) {
  const box = size * ROOM;
  return <Image source={DOT[look]} style={{ width: box, height: box }} fadeDuration={0} accessible={false} />;
}

/** The pill large enough to read its imprint. Always next to words, so a screen reader skips it. */
export function PillPicture({ look, size }: { look: Look; size: number }) {
  return <Image source={BIG[look]} style={{ width: size, height: size }} fadeDuration={0} accessible={false} />;
}
