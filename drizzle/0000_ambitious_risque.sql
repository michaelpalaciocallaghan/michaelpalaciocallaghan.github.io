CREATE TABLE `portfolio_receipts` (
	`id` text PRIMARY KEY NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `receipt_age` ON `portfolio_receipts` (`created`);--> statement-breakpoint
CREATE TABLE `portfolio_totals` (
	`kind` text PRIMARY KEY NOT NULL,
	`total` integer DEFAULT 0 NOT NULL
);
