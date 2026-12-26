ALTER TABLE `contraception` ADD `stock_count` integer;--> statement-breakpoint
ALTER TABLE `contraception` ADD `stock_pack_id` integer;--> statement-breakpoint
ALTER TABLE `pill_doses` ADD `slot` integer;--> statement-breakpoint
ALTER TABLE `profile` ADD `stock_notification_id` text;--> statement-breakpoint
ALTER TABLE `profile` ADD `country` text;--> statement-breakpoint
-- Packs used to be worked out back to back from one start date. From now on each pack is a row, so write down the ones already shown.
INSERT INTO `pill_packs` (`contraception_id`, `start_date`)
WITH RECURSIVE `runs` (`id`, `start`, `days`, `last`) AS (
  SELECT `id`, `start_date`, `active_days` + coalesce(`inactive_days`, 0), coalesce(`end_date`, date('now', 'localtime'))
  FROM `contraception` WHERE `method` = 'pill' AND `active_days` > 0
  UNION ALL
  SELECT `id`, date(`start`, '+' || `days` || ' days'), `days`, `last`
  FROM `runs` WHERE date(`start`, '+' || `days` || ' days') <= `last`
)
SELECT `id`, `start` FROM `runs`
WHERE NOT EXISTS (SELECT 1 FROM `pill_packs` WHERE `contraception_id` = `runs`.`id` AND `start_date` = `runs`.`start`)
ORDER BY `id`, `start`;
