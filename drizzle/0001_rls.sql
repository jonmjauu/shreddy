-- Row-level security: every user-owned row is visible and writable only by its owner.
-- Server code that uses DATABASE_URL (postgres role) bypasses RLS, so the app must still
-- filter by user_id; RLS protects any access through the Supabase anon/authenticated keys.

-- Tables keyed by user_id
ALTER TABLE "profiles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "own profile" ON "profiles" FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);--> statement-breakpoint
ALTER TABLE "goals" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "own goals" ON "goals" FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);--> statement-breakpoint
ALTER TABLE "food_logs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "own food logs" ON "food_logs" FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);--> statement-breakpoint
ALTER TABLE "routines" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "own routines" ON "routines" FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);--> statement-breakpoint
ALTER TABLE "workouts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "own workouts" ON "workouts" FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);--> statement-breakpoint
ALTER TABLE "body_metrics" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "own body metrics" ON "body_metrics" FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);--> statement-breakpoint
ALTER TABLE "habit_logs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "own habit logs" ON "habit_logs" FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);--> statement-breakpoint

-- Child tables: access follows the parent row
ALTER TABLE "routine_exercises" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "own routine exercises" ON "routine_exercises" FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM routines r WHERE r.id = routine_id AND r.user_id = (select auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM routines r WHERE r.id = routine_id AND r.user_id = (select auth.uid())));--> statement-breakpoint
ALTER TABLE "workout_sets" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "own workout sets" ON "workout_sets" FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM workouts w WHERE w.id = workout_id AND w.user_id = (select auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM workouts w WHERE w.id = workout_id AND w.user_id = (select auth.uid())));--> statement-breakpoint

-- Shared catalogues: everyone signed in can read shared rows; custom rows only by their creator
ALTER TABLE "foods" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "read foods" ON "foods" FOR SELECT TO authenticated
  USING (created_by IS NULL OR created_by = (select auth.uid()));--> statement-breakpoint
CREATE POLICY "write own custom foods" ON "foods" FOR ALL TO authenticated
  USING (created_by = (select auth.uid())) WITH CHECK (created_by = (select auth.uid()) AND source = 'custom');--> statement-breakpoint
ALTER TABLE "food_servings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "read servings" ON "food_servings" FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM foods f WHERE f.id = food_id AND (f.created_by IS NULL OR f.created_by = (select auth.uid()))));--> statement-breakpoint
ALTER TABLE "exercises" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "read exercises" ON "exercises" FOR SELECT TO authenticated
  USING (created_by IS NULL OR created_by = (select auth.uid()));--> statement-breakpoint
CREATE POLICY "write own custom exercises" ON "exercises" FOR ALL TO authenticated
  USING (created_by = (select auth.uid())) WITH CHECK (created_by = (select auth.uid()) AND is_custom);
