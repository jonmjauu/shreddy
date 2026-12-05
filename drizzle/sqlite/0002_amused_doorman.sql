CREATE TABLE `pantry_items` (
	`id` text NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`grams` real,
	`food_id` text,
	`expires_on` text,
	`added_at` text NOT NULL,
	PRIMARY KEY(`user_id`, `id`)
);
--> statement-breakpoint
CREATE INDEX `pantry_items_expires_on_idx` ON `pantry_items` (`user_id`,`expires_on`);