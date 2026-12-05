CREATE TABLE `chat_messages` (
	`id` text NOT NULL,
	`user_id` text NOT NULL,
	`role` text NOT NULL,
	`content` text NOT NULL,
	`created_at` text NOT NULL,
	PRIMARY KEY(`user_id`, `id`)
);
--> statement-breakpoint
CREATE INDEX `chat_messages_created_at_idx` ON `chat_messages` (`user_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `check_ins` (
	`id` text NOT NULL,
	`user_id` text NOT NULL,
	`week_start` text NOT NULL,
	`avg_weight_kg` real,
	`prev_avg_weight_kg` real,
	`avg_kcal` real,
	`logged_days` integer NOT NULL,
	`old_kcal_target` integer,
	`new_kcal_target` integer,
	`applied` integer NOT NULL,
	`note` text,
	`created_at` text NOT NULL,
	PRIMARY KEY(`user_id`, `id`)
);
--> statement-breakpoint
CREATE INDEX `check_ins_week_start_idx` ON `check_ins` (`user_id`,`week_start`);--> statement-breakpoint
CREATE TABLE `coach_memory` (
	`id` text NOT NULL,
	`user_id` text NOT NULL,
	`summary` text NOT NULL,
	`summarized_through` text,
	`updated_at` text NOT NULL,
	PRIMARY KEY(`user_id`, `id`)
);
--> statement-breakpoint
CREATE TABLE `meal_plan_entries` (
	`id` text NOT NULL,
	`user_id` text NOT NULL,
	`plan_day` text NOT NULL,
	`meal` text NOT NULL,
	`title` text NOT NULL,
	`recipe_id` text,
	`ingredients` text NOT NULL,
	`kcal` real NOT NULL,
	`protein_g` real NOT NULL,
	`carbs_g` real NOT NULL,
	`fat_g` real NOT NULL,
	`created_at` text NOT NULL,
	PRIMARY KEY(`user_id`, `id`)
);
--> statement-breakpoint
CREATE INDEX `meal_plan_entries_plan_day_idx` ON `meal_plan_entries` (`user_id`,`plan_day`);--> statement-breakpoint
CREATE TABLE `program_enrollments` (
	`id` text NOT NULL,
	`user_id` text NOT NULL,
	`program_id` text NOT NULL,
	`routine_ids` text NOT NULL,
	`next_day` integer NOT NULL,
	`completed_sessions` integer NOT NULL,
	`active` integer NOT NULL,
	`started_on` text NOT NULL,
	`created_at` text NOT NULL,
	PRIMARY KEY(`user_id`, `id`)
);
--> statement-breakpoint
CREATE TABLE `progress_photos` (
	`id` text NOT NULL,
	`user_id` text NOT NULL,
	`taken_on` text NOT NULL,
	`pose` text,
	`data_url` text NOT NULL,
	`weight_kg` real,
	`waist_cm` real,
	`note` text,
	`created_at` text NOT NULL,
	PRIMARY KEY(`user_id`, `id`)
);
--> statement-breakpoint
CREATE INDEX `progress_photos_taken_on_idx` ON `progress_photos` (`user_id`,`taken_on`);--> statement-breakpoint
CREATE TABLE `recipe_items` (
	`id` text NOT NULL,
	`user_id` text NOT NULL,
	`recipe_id` text NOT NULL,
	`food_id` text,
	`name` text NOT NULL,
	`grams` real NOT NULL,
	`kcal` real NOT NULL,
	`protein_g` real NOT NULL,
	`carbs_g` real NOT NULL,
	`fat_g` real NOT NULL,
	`position` integer NOT NULL,
	PRIMARY KEY(`user_id`, `id`)
);
--> statement-breakpoint
CREATE INDEX `recipe_items_recipe_id_idx` ON `recipe_items` (`user_id`,`recipe_id`);--> statement-breakpoint
CREATE TABLE `recipes` (
	`id` text NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`servings` real NOT NULL,
	`steps` text,
	`created_at` text NOT NULL,
	PRIMARY KEY(`user_id`, `id`)
);
--> statement-breakpoint
CREATE TABLE `shopping_items` (
	`id` text NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`grams` real,
	`checked` integer NOT NULL,
	`source` text NOT NULL,
	`created_at` text NOT NULL,
	PRIMARY KEY(`user_id`, `id`)
);
--> statement-breakpoint
CREATE TABLE `sync_ops` (
	`id` text NOT NULL,
	`user_id` text NOT NULL,
	`kind` text NOT NULL,
	`applied_at` text NOT NULL,
	PRIMARY KEY(`user_id`, `id`)
);
--> statement-breakpoint
ALTER TABLE `habit_logs` ADD `mood` integer;--> statement-breakpoint
ALTER TABLE `habit_logs` ADD `source` text;