CREATE TABLE `member_daily` (
	`user` text NOT NULL,
	`day` integer NOT NULL,
	`last` integer NOT NULL,
	`likes` integer DEFAULT 0 NOT NULL,
	`saves` integer DEFAULT 0 NOT NULL,
	`replies` integer DEFAULT 0 NOT NULL,
	`shares` integer DEFAULT 0 NOT NULL,
	`follows` integer DEFAULT 0 NOT NULL,
	`submissions` integer DEFAULT 0 NOT NULL,
	`firstSaveOrComment` integer,
	PRIMARY KEY(`user`, `day`)
);
--> statement-breakpoint
CREATE INDEX `activity_day` ON `member_daily` (`day`);--> statement-breakpoint
CREATE TABLE `rate_limits` (
	`key` text PRIMARY KEY NOT NULL,
	`window` integer NOT NULL,
	`count` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `rate_window` ON `rate_limits` (`window`);--> statement-breakpoint
ALTER TABLE `members` ADD `joined` integer;--> statement-breakpoint
ALTER TABLE `members` ADD `channel` text;