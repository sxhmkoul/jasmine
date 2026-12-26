import { integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/** Calendar dates are stored as local 'YYYY-MM-DD' strings. */

/** One row per day she logs anything. */
export const dayLogs = sqliteTable('day_logs', {
  date: text('date').primaryKey(),
  flow: text('flow', { enum: ['none', 'spotting', 'light', 'medium', 'heavy'] }),
  note: text('note'),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
});

/** Built-in and custom symptoms (cramps, migraine, acne, mood...). */
export const symptoms = sqliteTable('symptoms', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull().unique(),
  category: text('category', { enum: ['body', 'mood', 'other'] }).notNull(),
  builtIn: integer('built_in', { mode: 'boolean' }).notNull().default(false),
  hidden: integer('hidden', { mode: 'boolean' }).notNull().default(false),
});

export const daySymptoms = sqliteTable(
  'day_symptoms',
  {
    date: text('date').notNull(),
    symptomId: integer('symptom_id')
      .notNull()
      .references(() => symptoms.id, { onDelete: 'cascade' }),
    intensity: integer('intensity'),
  },
  (t) => [primaryKey({ columns: [t.date, t.symptomId] })],
);

/**
 * Contraception history. Switching methods closes one row and opens another,
 * so predictions know which regime applied when.
 * For the pill: activeDays/inactiveDays describe the pack (Yasmin 21/7, Yaz 24/4).
 */
export const contraception = sqliteTable('contraception', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  method: text('method', { enum: ['none', 'pill', 'patch', 'ring', 'injection', 'implant', 'iud', 'other'] }).notNull(),
  brand: text('brand'),
  activeDays: integer('active_days'),
  inactiveDays: integer('inactive_days'),
  reminderTime: text('reminder_time'), // 'HH:mm'
  startDate: text('start_date').notNull(),
  endDate: text('end_date'),
  /** Unopened packs at the last count, or null when she does not count them. */
  stockCount: integer('stock_count'),
  /** The newest pack at that count. Each pack started later comes out of the count. */
  stockPackId: integer('stock_pack_id'),
});

/** Each pill pack, on the day it was really started. A pack that has not been started has no row. */
export const pillPacks = sqliteTable('pill_packs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  contraceptionId: integer('contraception_id')
    .notNull()
    .references(() => contraception.id),
  startDate: text('start_date').notNull(),
});

/** One row per pill taken (or explicitly skipped). */
export const pillDoses = sqliteTable('pill_doses', {
  date: text('date').primaryKey(),
  packId: integer('pack_id')
    .notNull()
    .references(() => pillPacks.id, { onDelete: 'cascade' }),
  status: text('status', { enum: ['taken', 'skipped'] }).notNull(),
  takenAt: integer('taken_at', { mode: 'timestamp_ms' }),
  /** The pocket of the pack it came from, from 1, when she pointed at one. */
  slot: integer('slot'),
});

/** The single settings row (id = 1): what she tracks, what she told us in onboarding. Absent until onboarding is finished. */
export const profile = sqliteTable('profile', {
  id: integer('id').primaryKey(),
  trackPeriods: integer('track_periods', { mode: 'boolean' }).notNull(),
  trackMethod: integer('track_method', { mode: 'boolean' }).notNull(),
  tryingToConceive: integer('trying_to_conceive', { mode: 'boolean' }).notNull(),
  /** Usual cycle length in days, as reported. Null when she is not sure. */
  cycleLength: integer('cycle_length'),
  /** Usual bleeding length in days, as reported. Null when she is not sure. */
  periodLength: integer('period_length'),
  irregular: integer('irregular', { mode: 'boolean' }).notNull().default(false),
  /** 'HH:mm' of the daily reminder, or null when there is none. */
  reminderTime: text('reminder_time'),
  reminderNotificationId: text('reminder_notification_id'),
  /** 'beep' is Jasmine's watch beep, 'phone' the phone's own notification sound. */
  reminderSound: text('reminder_sound', { enum: ['beep', 'phone'] }).notNull().default('beep'),
  /** How many minutes the watch beep goes on when nobody picks up the phone. */
  ringMinutes: integer('ring_minutes').notNull().default(5),
  /** The pop-up shows the pill, even on the lock screen, instead of only "Reminder". */
  ringShowsPill: integer('ring_shows_pill', { mode: 'boolean' }).notNull().default(false),
  /** The reminder that packs are running low, or null when none is set. */
  stockNotificationId: text('stock_notification_id'),
  /** Decides which pills and which leaflet come first. Null when she skipped the question. */
  country: text('country', { enum: ['IN', 'GB', 'US', 'other'] }),
  /** The picture for a period day: a soft drop, or a rose for someone who wants it to be less obvious. */
  periodLook: text('period_look', { enum: ['drop', 'rose'] }).notNull().default('drop'),
  /** Ask for the phone's fingerprint, face or screen lock when the app opens. */
  appLock: integer('app_lock', { mode: 'boolean' }).notNull().default(false),
  onboardedAt: integer('onboarded_at', { mode: 'timestamp_ms' }).notNull(),
});

/** One row per period: the day it started. Cycle length is the gap between starts. */
export const periods = sqliteTable('periods', {
  startDate: text('start_date').primaryKey(),
  /** Days of bleeding, once known. */
  lengthDays: integer('length_days'),
  /** 'onboarding' for a date she reported, 'logged' for the "Period started today" button, 'flow' for one made by logging flow on the day sheet. */
  source: text('source', { enum: ['onboarding', 'logged', 'flow'] }).notNull(),
  /** What she said about a long gap before this period: it was a real cycle, or leave it out. Null until asked. */
  gapAnswer: text('gap_answer', { enum: ['long', 'left-out'] }),
});
