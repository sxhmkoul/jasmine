import { requireOptionalNativeModule, type EventSubscription } from 'expo';
import { Platform } from 'react-native';

import type { RingTime, RingWords } from '@/domain/reminder';
import { palettes, type Palette } from '@/theme/palette';

/** The Android reminder that beeps until the phone is picked up, and its pop-up. Written in modules/ring. */
type Native = {
  set(settings: string): void;
  off(): void;
  calm(): void;
  tryOut(settings: string): void;
  answers(): string;
  forget(id: number): boolean;
  mayPopUp(): boolean;
  askToPopUp(): void;
  addListener(event: 'onAnswer', fn: () => void): EventSubscription;
};

/** Null on iPhone, and in an Android build made before the module was. There the reminder is a plain notification. */
const native = Platform.OS === 'android' ? requireOptionalNativeModule<Native>('JasmineRing') : null;
export const canPopUp = native !== null;

/** An answer given while the app was closed or in the background. `id` is also the moment it was given. */
export type RingAnswer = { id: number; day: string; action: 'done' | 'skip' | 'undo' };

const colors = ({ bg, card, ink, ink2, cta, onCta, line }: Palette) => ({ bg, card, ink, ink2, cta, onCta, line });

function look({ phase, ...words }: RingWords, day: string | null) {
  return { ...words, day, light: colors(palettes[phase].light), dark: colors(palettes[phase].dark) };
}

export function setRing(r: RingTime & { next: string; minutes: number; words: RingWords }): void {
  native?.set(JSON.stringify({ next: r.next, hour: r.hour, minute: r.minute, minutes: r.minutes, look: look(r.words, r.next) }));
}

export function ringOff(): void {
  native?.off();
}

/** Stops the beeps, the pop-up and a pending "In 10 minutes", because the day is answered. */
export function calmRing(): void {
  native?.calm();
}

/** Rings once with settings that are not saved. Its buttons change nothing. */
export function tryRing(minutes: number, words: RingWords): void {
  native?.tryOut(JSON.stringify({ minutes, look: look(words, null) }));
}

export function ringAnswers(): RingAnswer[] {
  return native ? (JSON.parse(native.answers()) as RingAnswer[]) : [];
}

export function forgetAnswer(id: number): void {
  native?.forget(id);
}

export function onRingAnswer(fn: () => void): () => void {
  const sub = native?.addListener('onAnswer', fn);
  return () => sub?.remove();
}

/** Whether Android lets the pop-up open over the lock screen. Otherwise it is only a notification. */
export function mayPopUp(): boolean {
  return native?.mayPopUp() ?? true;
}

/** Opens Android's setting for it. */
export function askToPopUp(): void {
  native?.askToPopUp();
}
