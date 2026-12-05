CREATE TABLE `body_metrics` (
	`id` text NOT NULL,
	`user_id` text NOT NULL,
	`measured_on` text NOT NULL,
	`weight_kg` real,
	`body_fat_pct` real,
	`waist_cm` real,
	PRIMARY KEY(`user_id`, `id`)
);
--> statement-breakpoint
CREATE INDEX `body_metrics_measured_on_idx` ON `body_metrics` (`user_id`,`measured_on`);--> statement-breakpoint
CREATE TABLE `exercises` (
	`id` text NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`primary_muscle` text NOT NULL,
	`secondary_muscles` text NOT NULL,
	`equipment` text,
	`instructions` text,
	`created_at` text NOT NULL,
	PRIMARY KEY(`user_id`, `id`)
);
--> statement-breakpoint
CREATE TABLE `food_logs` (
	`id` text NOT NULL,
	`user_id` text NOT NULL,
	`food_id` text,
	`logged_on` text NOT NULL,
	`meal` text NOT NULL,
	`grams` real NOT NULL,
	`food_name` text NOT NULL,
	`kcal` real NOT NULL,
	`protein_g` real NOT NULL,
	`carbs_g` real NOT NULL,
	`fat_g` real NOT NULL,
	`created_at` text NOT NULL,
	PRIMARY KEY(`user_id`, `id`)
);
--> statement-breakpoint
CREATE INDEX `food_logs_logged_on_idx` ON `food_logs` (`user_id`,`logged_on`);--> statement-breakpoint
CREATE TABLE `food_servings` (
	`id` text NOT NULL,
	`user_id` text NOT NULL,
	`food_id` text NOT NULL,
	`label` text NOT NULL,
	`grams` real NOT NULL,
	PRIMARY KEY(`user_id`, `id`)
);
--> statement-breakpoint
CREATE INDEX `food_servings_food_id_idx` ON `food_servings` (`user_id`,`food_id`);--> statement-breakpoint
CREATE TABLE `foods` (
	`id` text NOT NULL,
	`user_id` text NOT NULL,
	`source` text NOT NULL,
	`external_id` text,
	`name` text NOT NULL,
	`brand` text,
	`barcode` text,
	`kcal` real NOT NULL,
	`protein_g` real NOT NULL,
	`carbs_g` real NOT NULL,
	`fat_g` real NOT NULL,
	`fiber_g` real,
	`created_at` text NOT NULL,
	PRIMARY KEY(`user_id`, `id`)
);
--> statement-breakpoint
CREATE INDEX `foods_barcode_idx` ON `foods` (`user_id`,`barcode`);--> statement-breakpoint
CREATE TABLE `goals` (
	`id` text NOT NULL,
	`user_id` text NOT NULL,
	`type` text NOT NULL,
	`target_weight_kg` real,
	`rate_kg_per_week` real,
	`kcal_target` integer NOT NULL,
	`protein_g` integer NOT NULL,
	`carbs_g` integer NOT NULL,
	`fat_g` integer NOT NULL,
	`starts_on` text NOT NULL,
	`created_at` text NOT NULL,
	PRIMARY KEY(`user_id`, `id`)
);
--> statement-breakpoint
CREATE INDEX `goals_starts_on_idx` ON `goals` (`user_id`,`starts_on`);--> statement-breakpoint
CREATE TABLE `habit_logs` (
	`id` text NOT NULL,
	`user_id` text NOT NULL,
	`logged_on` text NOT NULL,
	`water_ml` integer,
	`sleep_h` real,
	`steps` integer,
	PRIMARY KEY(`user_id`, `id`)
);
--> statement-breakpoint
CREATE INDEX `habit_logs_logged_on_idx` ON `habit_logs` (`user_id`,`logged_on`);--> statement-breakpoint
CREATE TABLE `profiles` (
	`id` text NOT NULL,
	`user_id` text NOT NULL,
	`display_name` text,
	`sex` text,
	`birth_date` text,
	`height_cm` real,
	`activity_level` text,
	`unit_pref` text NOT NULL,
	`created_at` text NOT NULL,
	PRIMARY KEY(`user_id`, `id`)
);
--> statement-breakpoint
CREATE TABLE `routine_exercises` (
	`id` text NOT NULL,
	`user_id` text NOT NULL,
	`routine_id` text NOT NULL,
	`exercise_id` text NOT NULL,
	`position` integer NOT NULL,
	`target_sets` integer,
	`target_reps` integer,
	PRIMARY KEY(`user_id`, `id`)
);
--> statement-breakpoint
CREATE INDEX `routine_exercises_routine_id_idx` ON `routine_exercises` (`user_id`,`routine_id`);--> statement-breakpoint
CREATE TABLE `routines` (
	`id` text NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`created_at` text NOT NULL,
	PRIMARY KEY(`user_id`, `id`)
);
--> statement-breakpoint
CREATE TABLE `workout_sets` (
	`id` text NOT NULL,
	`user_id` text NOT NULL,
	`workout_id` text NOT NULL,
	`exercise_id` text NOT NULL,
	`set_no` integer NOT NULL,
	`reps` integer NOT NULL,
	`weight_kg` real,
	`rpe` real,
	`is_warmup` integer NOT NULL,
	PRIMARY KEY(`user_id`, `id`)
);
--> statement-breakpoint
CREATE INDEX `workout_sets_workout_id_idx` ON `workout_sets` (`user_id`,`workout_id`);--> statement-breakpoint
CREATE INDEX `workout_sets_exercise_id_idx` ON `workout_sets` (`user_id`,`exercise_id`);--> statement-breakpoint
CREATE TABLE `workouts` (
	`id` text NOT NULL,
	`user_id` text NOT NULL,
	`routine_id` text,
	`started_at` text NOT NULL,
	`ended_at` text,
	`notes` text,
	PRIMARY KEY(`user_id`, `id`)
);
--> statement-breakpoint
CREATE INDEX `workouts_started_at_idx` ON `workouts` (`user_id`,`started_at`);