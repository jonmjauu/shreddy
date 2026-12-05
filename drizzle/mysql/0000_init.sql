CREATE TABLE `body_metrics` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`measured_on` varchar(10) NOT NULL,
	`weight_kg` double,
	`body_fat_pct` double,
	`waist_cm` double,
	CONSTRAINT `body_metrics_user_id_id_pk` PRIMARY KEY(`user_id`,`id`)
);
--> statement-breakpoint
CREATE TABLE `exercises` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`name` varchar(120) NOT NULL,
	`primary_muscle` varchar(32) NOT NULL,
	`secondary_muscles` json NOT NULL,
	`equipment` varchar(64),
	`instructions` text,
	`created_at` varchar(32) NOT NULL,
	CONSTRAINT `exercises_user_id_id_pk` PRIMARY KEY(`user_id`,`id`)
);
--> statement-breakpoint
CREATE TABLE `food_logs` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`food_id` varchar(36),
	`logged_on` varchar(10) NOT NULL,
	`meal` varchar(16) NOT NULL,
	`grams` double NOT NULL,
	`food_name` varchar(255) NOT NULL,
	`kcal` double NOT NULL,
	`protein_g` double NOT NULL,
	`carbs_g` double NOT NULL,
	`fat_g` double NOT NULL,
	`created_at` varchar(32) NOT NULL,
	CONSTRAINT `food_logs_user_id_id_pk` PRIMARY KEY(`user_id`,`id`)
);
--> statement-breakpoint
CREATE TABLE `food_servings` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`food_id` varchar(36) NOT NULL,
	`label` varchar(64) NOT NULL,
	`grams` double NOT NULL,
	CONSTRAINT `food_servings_user_id_id_pk` PRIMARY KEY(`user_id`,`id`)
);
--> statement-breakpoint
CREATE TABLE `foods` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`source` varchar(16) NOT NULL,
	`external_id` varchar(64),
	`name` varchar(255) NOT NULL,
	`brand` varchar(255),
	`barcode` varchar(32),
	`kcal` double NOT NULL,
	`protein_g` double NOT NULL,
	`carbs_g` double NOT NULL,
	`fat_g` double NOT NULL,
	`fiber_g` double,
	`created_at` varchar(32) NOT NULL,
	CONSTRAINT `foods_user_id_id_pk` PRIMARY KEY(`user_id`,`id`)
);
--> statement-breakpoint
CREATE TABLE `goals` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`type` varchar(16) NOT NULL,
	`target_weight_kg` double,
	`rate_kg_per_week` double,
	`kcal_target` int NOT NULL,
	`protein_g` int NOT NULL,
	`carbs_g` int NOT NULL,
	`fat_g` int NOT NULL,
	`starts_on` varchar(10) NOT NULL,
	`created_at` varchar(32) NOT NULL,
	CONSTRAINT `goals_user_id_id_pk` PRIMARY KEY(`user_id`,`id`)
);
--> statement-breakpoint
CREATE TABLE `habit_logs` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`logged_on` varchar(10) NOT NULL,
	`water_ml` int,
	`sleep_h` double,
	`steps` int,
	CONSTRAINT `habit_logs_user_id_id_pk` PRIMARY KEY(`user_id`,`id`)
);
--> statement-breakpoint
CREATE TABLE `profiles` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`display_name` varchar(120),
	`sex` varchar(16),
	`birth_date` varchar(10),
	`height_cm` double,
	`activity_level` varchar(16),
	`unit_pref` varchar(16) NOT NULL,
	`created_at` varchar(32) NOT NULL,
	CONSTRAINT `profiles_user_id_id_pk` PRIMARY KEY(`user_id`,`id`)
);
--> statement-breakpoint
CREATE TABLE `routine_exercises` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`routine_id` varchar(36) NOT NULL,
	`exercise_id` varchar(36) NOT NULL,
	`position` int NOT NULL,
	`target_sets` int,
	`target_reps` int,
	CONSTRAINT `routine_exercises_user_id_id_pk` PRIMARY KEY(`user_id`,`id`)
);
--> statement-breakpoint
CREATE TABLE `routines` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`name` varchar(120) NOT NULL,
	`created_at` varchar(32) NOT NULL,
	CONSTRAINT `routines_user_id_id_pk` PRIMARY KEY(`user_id`,`id`)
);
--> statement-breakpoint
CREATE TABLE `workout_sets` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`workout_id` varchar(36) NOT NULL,
	`exercise_id` varchar(36) NOT NULL,
	`set_no` int NOT NULL,
	`reps` int NOT NULL,
	`weight_kg` double,
	`rpe` double,
	`is_warmup` boolean NOT NULL,
	CONSTRAINT `workout_sets_user_id_id_pk` PRIMARY KEY(`user_id`,`id`)
);
--> statement-breakpoint
CREATE TABLE `workouts` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`routine_id` varchar(36),
	`started_at` varchar(32) NOT NULL,
	`ended_at` varchar(32),
	`notes` text,
	CONSTRAINT `workouts_user_id_id_pk` PRIMARY KEY(`user_id`,`id`)
);
--> statement-breakpoint
CREATE INDEX `body_metrics_measured_on_idx` ON `body_metrics` (`user_id`,`measured_on`);--> statement-breakpoint
CREATE INDEX `food_logs_logged_on_idx` ON `food_logs` (`user_id`,`logged_on`);--> statement-breakpoint
CREATE INDEX `food_servings_food_id_idx` ON `food_servings` (`user_id`,`food_id`);--> statement-breakpoint
CREATE INDEX `foods_barcode_idx` ON `foods` (`user_id`,`barcode`);--> statement-breakpoint
CREATE INDEX `goals_starts_on_idx` ON `goals` (`user_id`,`starts_on`);--> statement-breakpoint
CREATE INDEX `habit_logs_logged_on_idx` ON `habit_logs` (`user_id`,`logged_on`);--> statement-breakpoint
CREATE INDEX `routine_exercises_routine_id_idx` ON `routine_exercises` (`user_id`,`routine_id`);--> statement-breakpoint
CREATE INDEX `workout_sets_workout_id_idx` ON `workout_sets` (`user_id`,`workout_id`);--> statement-breakpoint
CREATE INDEX `workout_sets_exercise_id_idx` ON `workout_sets` (`user_id`,`exercise_id`);--> statement-breakpoint
CREATE INDEX `workouts_started_at_idx` ON `workouts` (`user_id`,`started_at`);