import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, View } from 'react-native';

import { space, type Palette } from '@/theme';

import { Press, T } from './ui';

export type TimeOfDay = { hour: number; minute: number };

function toDate({ hour, minute }: TimeOfDay): Date {
  return new Date(2000, 0, 1, hour, minute);
}

function use24Hour(): boolean {
  try {
    return !new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hour12;
  } catch {
    return false;
  }
}

export function formatTime(t: TimeOfDay): string {
  return toDate(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

/**
 * The phone's own time picker: a spinner on iPhone, the system clock dialog on Android.
 * Follows the phone's 12 or 24-hour setting.
 */
export function TimeField({ p, value, onChange }: { p: Palette; value: TimeOfDay; onChange: (t: TimeOfDay) => void }) {
  const is24Hour = use24Hour();

  if (Platform.OS === 'ios') {
    return (
      <DateTimePicker
        mode="time"
        display="spinner"
        value={toDate(value)}
        is24Hour={is24Hour}
        minuteInterval={5}
        textColor={p.ink}
        onValueChange={(_, d) => onChange({ hour: d.getHours(), minute: d.getMinutes() })}
        style={{ alignSelf: 'center' }}
        accessibilityLabel="Reminder time"
      />
    );
  }

  return (
    <View style={{ alignItems: 'center', gap: space.sm }}>
      <T p={p} v="title" accessibilityLiveRegion="polite">{formatTime(value)}</T>
      <Press
        accessibilityLabel={`Change reminder time, now ${formatTime(value)}`}
        onPress={() =>
          DateTimePickerAndroid.open({
            mode: 'time',
            value: toDate(value),
            is24Hour,
            onValueChange: (_, d) => onChange({ hour: d.getHours(), minute: d.getMinutes() }),
          })
        }
        style={{ minHeight: 52, paddingVertical: space.sm, paddingHorizontal: space.lg, borderRadius: 26, backgroundColor: p.tile, borderWidth: 1, borderColor: p.line, alignItems: 'center', justifyContent: 'center' }}>
        <T p={p} v="label">Change time</T>
      </Press>
    </View>
  );
}
