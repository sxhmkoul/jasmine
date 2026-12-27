import { Image } from 'react-native';

/** Jasmine's flower in one colour (design/pill-art/flower.cjs). */
export function FlowerMark({ color, size }: { color: string; size: number }) {
  return <Image source={require('@/assets/images/mark.png')} tintColor={color} style={{ width: size, height: size }} fadeDuration={0} accessible={false} />;
}

/**
 * Dates in a month grid grow with the text size only this far, because seven columns have to fit the screen.
 * Each date is also read out in full, and the day sheet shows it at any size.
 */
export const DAY_SCALE = 1.4;
