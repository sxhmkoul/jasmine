CREATE TABLE `contraception` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`method` text NOT NULL,
	`brand` text,
	`active_days` integer,
	`inactive_days` integer,
	`reminder_time` text,
	`start_date` text NOT NULL,
	`end_date` text
);
--> statement-breakpoint
CREATE TABLE `day_logs` (
	`date` text PRIMARY KEY NOT NULL,
	`flow` text,
	`note` text,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `day_symptoms` (
	`date` text NOT NULL,
	`symptom_id` integer NOT NULL,
	`intensity` integer,
	PRIMARY KEY(`date`, `symptom_id`),
	FOREIGN KEY (`symptom_id`) REFERENCES `symptoms`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `pill_doses` (
	`date` text PRIMARY KEY NOT NULL,
	`pack_id` integer NOT NULL,
	`status` text NOT NULL,
	`taken_at` integer,
	FOREIGN KEY (`pack_id`) REFERENCES `pill_packs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `pill_packs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`contraception_id` integer NOT NULL,
	`start_date` text NOT NULL,
	FOREIGN KEY (`contraception_id`) REFERENCES `contraception`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `symptoms` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`category` text NOT NULL,
	`built_in` integer DEFAULT false NOT NULL,
	`hidden` integer DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `symptoms_name_unique` ON `symptoms` (`name`);