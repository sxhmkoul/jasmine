CREATE TABLE `periods` (
	`start_date` text PRIMARY KEY NOT NULL,
	`length_days` integer,
	`source` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `profile` (
	`id` integer PRIMARY KEY NOT NULL,
	`track_periods` integer NOT NULL,
	`track_method` integer NOT NULL,
	`trying_to_conceive` integer NOT NULL,
	`cycle_length` integer,
	`period_length` integer,
	`irregular` integer DEFAULT false NOT NULL,
	`reminder_time` text,
	`reminder_notification_id` text,
	`onboarded_at` integer NOT NULL
);
