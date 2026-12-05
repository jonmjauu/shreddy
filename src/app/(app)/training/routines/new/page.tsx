import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { getExercises } from "@/lib/data/training";
import { MUSCLE_ORDER } from "@/lib/training/library";
import { RoutineForm } from "./routine-form";

export default function NewRoutinePage() {
  return (
    <>
      <PageHeader
        title="New routine"
        subtitle="A template you can start with one tap."
      />
      <Card className="max-w-2xl">
        <Suspense fallback={<div className="h-64" />}>
          <Form />
        </Suspense>
      </Card>
    </>
  );
}

async function Form() {
  await connection();
  const exercises = await getExercises();
  const muscles = [
    ...MUSCLE_ORDER,
    ...new Set(
      exercises
        .map((e) => e.primaryMuscle)
        .filter((m) => !MUSCLE_ORDER.includes(m)),
    ),
  ];
  return (
    <RoutineForm
      exercises={exercises.map(({ id, name, primaryMuscle }) => ({
        id,
        name,
        primaryMuscle,
      }))}
      muscles={muscles}
    />
  );
}
