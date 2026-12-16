CREATE TABLE `bookshelf` (
	`user` text NOT NULL,
	`book` text NOT NULL,
	`status` text NOT NULL,
	PRIMARY KEY(`user`, `book`),
	FOREIGN KEY (`user`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE cascade
);
