CREATE TABLE `stats_backfill` (
	`date` text NOT NULL,
	`client_id` text NOT NULL,
	`effort` text,
	`business_value` text,
	`estimated` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `stats_backfill_date` ON `stats_backfill` (`date`);