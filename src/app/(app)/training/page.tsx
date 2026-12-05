import { ComingSoon, PageHeader } from "@/components/coming-soon";

export default function TrainingPage() {
  return (
    <>
      <PageHeader
        title="Training"
        subtitle="Log workouts and follow your routines."
      />
      <ComingSoon
        items={[
          "Exercise library with muscle groups and equipment",
          "Log sets, reps, weight and RPE with last-time hints",
          "Save routines as templates",
        ]}
      />
    </>
  );
}
