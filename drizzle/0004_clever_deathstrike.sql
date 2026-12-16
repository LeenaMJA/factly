CREATE TABLE `trivia_groups` (
	`id` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`name` text NOT NULL,
	`listed` integer DEFAULT false NOT NULL,
	`players` text NOT NULL,
	`state` text NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`updated` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `trivia_groups_code_unique` ON `trivia_groups` (`code`);--> statement-breakpoint
CREATE INDEX `trivia_public` ON `trivia_groups` (`listed`,`updated`);--> statement-breakpoint
ALTER TABLE `member_daily` ADD `trivia` integer DEFAULT 0 NOT NULL;