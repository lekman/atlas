CREATE TABLE `github_finished` (
	`repository` text NOT NULL,
	`number` integer NOT NULL,
	`event` text NOT NULL,
	`client` text,
	PRIMARY KEY(`repository`, `number`, `event`)
);
