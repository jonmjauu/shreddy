CREATE TABLE `chat_messages` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`role` varchar(16) NOT NULL,
	`content` longtext NOT NULL,
	`created_at` varchar(32) NOT NULL,
	CONSTRAINT `chat_messages_user_id_id_pk` PRIMARY KEY(`user_id`,`id`)
);
--> statement-breakpoint
CREATE TABLE `check_ins` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`week_start` varchar(10) NOT NULL,
	`avg_weight_kg` double,
	`prev_avg_weight_kg` double,
	`avg_kcal` double,
	`logged_days` int NOT NULL,
	`old_kcal_target` int,
	`new_kcal_target` int,
	`applied` boolean NOT NULL,
	`note` text,
	`created_at` varchar(32) NOT NULL,
	CONSTRAINT `check_ins_user_id_id_pk` PRIMARY KEY(`user_id`,`id`)
);
--> statement-breakpoint
CREATE TABLE `coach_memory` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`summary` longtext NOT NULL,
	`summarized_through` varchar(32),
	`updated_at` varchar(32) NOT NULL,
	CONSTRAINT `coach_memory_user_id_id_pk` PRIMARY KEY(`user_id`,`id`)
);
--> statement-breakpoint
CREATE TABLE `meal_plan_entries` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`plan_day` varchar(10) NOT NULL,
	`meal` varchar(16) NOT NULL,
	`title` varchar(255) NOT NULL,
	`recipe_id` varchar(36),
	`ingredients` json NOT NULL,
	`kcal` double NOT NULL,
	`protein_g` double NOT NULL,
	`carbs_g` double NOT NULL,
	`fat_g` double NOT NULL,
	`created_at` varchar(32) NOT NULL,
	CONSTRAINT `meal_plan_entries_user_id_id_pk` PRIMARY KEY(`user_id`,`id`)
);
--> statement-breakpoint
CREATE TABLE `program_enrollments` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`program_id` varchar(64) NOT NULL,
	`routine_ids` json NOT NULL,
	`next_day` int NOT NULL,
	`completed_sessions` int NOT NULL,
	`active` boolean NOT NULL,
	`started_on` varchar(10) NOT NULL,
	`created_at` varchar(32) NOT NULL,
	CONSTRAINT `program_enrollments_user_id_id_pk` PRIMARY KEY(`user_id`,`id`)
);
--> statement-breakpoint
CREATE TABLE `progress_photos` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`taken_on` varchar(10) NOT NULL,
	`pose` varchar(32),
	`data_url` longtext NOT NULL,
	`weight_kg` double,
	`waist_cm` double,
	`note` text,
	`created_at` varchar(32) NOT NULL,
	CONSTRAINT `progress_photos_user_id_id_pk` PRIMARY KEY(`user_id`,`id`)
);
--> statement-breakpoint
CREATE TABLE `recipe_items` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`recipe_id` varchar(36) NOT NULL,
	`food_id` varchar(36),
	`name` varchar(255) NOT NULL,
	`grams` double NOT NULL,
	`kcal` double NOT NULL,
	`protein_g` double NOT NULL,
	`carbs_g` double NOT NULL,
	`fat_g` double NOT NULL,
	`position` int NOT NULL,
	CONSTRAINT `recipe_items_user_id_id_pk` PRIMARY KEY(`user_id`,`id`)
);
--> statement-breakpoint
CREATE TABLE `recipes` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`name` varchar(255) NOT NULL,
	`servings` double NOT NULL,
	`steps` text,
	`created_at` varchar(32) NOT NULL,
	CONSTRAINT `recipes_user_id_id_pk` PRIMARY KEY(`user_id`,`id`)
);
--> statement-breakpoint
CREATE TABLE `shopping_items` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`name` varchar(255) NOT NULL,
	`grams` double,
	`checked` boolean NOT NULL,
	`source` varchar(16) NOT NULL,
	`created_at` varchar(32) NOT NULL,
	CONSTRAINT `shopping_items_user_id_id_pk` PRIMARY KEY(`user_id`,`id`)
);
--> statement-breakpoint
CREATE TABLE `sync_ops` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`kind` varchar(16) NOT NULL,
	`applied_at` varchar(32) NOT NULL,
	CONSTRAINT `sync_ops_user_id_id_pk` PRIMARY KEY(`user_id`,`id`)
);
--> statement-breakpoint
ALTER TABLE `habit_logs` ADD `mood` int;--> statement-breakpoint
ALTER TABLE `habit_logs` ADD `source` varchar(32);--> statement-breakpoint
CREATE INDEX `chat_messages_created_at_idx` ON `chat_messages` (`user_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `check_ins_week_start_idx` ON `check_ins` (`user_id`,`week_start`);--> statement-breakpoint
CREATE INDEX `meal_plan_entries_plan_day_idx` ON `meal_plan_entries` (`user_id`,`plan_day`);--> statement-breakpoint
CREATE INDEX `progress_photos_taken_on_idx` ON `progress_photos` (`user_id`,`taken_on`);--> statement-breakpoint
CREATE INDEX `recipe_items_recipe_id_idx` ON `recipe_items` (`user_id`,`recipe_id`);