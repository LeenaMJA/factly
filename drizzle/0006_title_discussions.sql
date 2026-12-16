CREATE TABLE `discussion_likes` (
	`message` text NOT NULL,
	`user` text NOT NULL,
	PRIMARY KEY(`message`, `user`),
	FOREIGN KEY (`message`) REFERENCES `discussion_messages`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `discussion_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`room` text NOT NULL,
	`user` text NOT NULL,
	`text` text NOT NULL,
	`spoiler` integer DEFAULT false NOT NULL,
	`reply_to` text,
	`time` integer NOT NULL,
	`flagged` integer,
	FOREIGN KEY (`room`) REFERENCES `discussion_rooms`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`reply_to`) REFERENCES `discussion_messages`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `discussion_recent` ON `discussion_messages` (`room`,`time`,`id`);--> statement-breakpoint
CREATE INDEX `discussion_member` ON `discussion_messages` (`user`,`room`);--> statement-breakpoint
CREATE INDEX `discussion_replies` ON `discussion_messages` (`reply_to`,`time`);--> statement-breakpoint
CREATE INDEX `discussion_flags` ON `discussion_messages` (`flagged`);--> statement-breakpoint
CREATE TABLE `discussion_rooms` (
	`id` text PRIMARY KEY NOT NULL,
	`medium` text NOT NULL,
	`title` text NOT NULL,
	`search` text NOT NULL
);
