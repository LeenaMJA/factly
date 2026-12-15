CREATE TABLE `actions` (
	`user` text NOT NULL,
	`target` text NOT NULL,
	`kind` text NOT NULL,
	`time` integer NOT NULL,
	PRIMARY KEY(`user`, `target`, `kind`)
);
--> statement-breakpoint
CREATE INDEX `action_target` ON `actions` (`target`,`kind`);--> statement-breakpoint
CREATE TABLE `challenges` (
	`id` text PRIMARY KEY NOT NULL,
	`user` text NOT NULL,
	`target` text NOT NULL,
	`text` text NOT NULL,
	`time` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `comments` (
	`id` text PRIMARY KEY NOT NULL,
	`user` text NOT NULL,
	`target` text NOT NULL,
	`text` text NOT NULL,
	`time` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `replies` ON `comments` (`target`,`time`);--> statement-breakpoint
CREATE TABLE `hidden` (
	`id` text PRIMARY KEY NOT NULL
);
--> statement-breakpoint
CREATE TABLE `members` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`name` text NOT NULL,
	`handle` text NOT NULL,
	`bio` text NOT NULL,
	`avatar` text NOT NULL,
	`seen` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `members_owner_unique` ON `members` (`owner`);--> statement-breakpoint
CREATE UNIQUE INDEX `members_handle_unique` ON `members` (`handle`);--> statement-breakpoint
CREATE TABLE `posts` (
	`id` text PRIMARY KEY NOT NULL,
	`author` text NOT NULL,
	`text` text NOT NULL,
	`topic` text NOT NULL,
	`url` text NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	`status` text NOT NULL,
	`time` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `post_status` ON `posts` (`status`,`time`);