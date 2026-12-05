import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/coming-soon";
import { Card } from "@/components/ui/card";
import { getLatestWeightKg } from "@/lib/data/body";
import { getActiveGoal, getProfile } from "@/lib/data/profile";
import { OnboardingForm } from "./onboarding-form";

export default function OnboardingPage() {
  return (
    <>
      <PageHeader
        title="Your goal"
        subtitle="Shreddy turns this into daily calorie and macro targets."
      />
      <Card className="max-w-3xl">
        <Suspense fallback={<div className="h-96" />}>
          <Form />
        </Suspense>
      </Card>
    </>
  );
}

async function Form() {
  await connection();
  const [profile, goal, weight] = await Promise.all([
    getProfile(),
    getActiveGoal(),
    getLatestWeightKg(),
  ]);
  const s = (v: unknown) => (v === null || v === undefined ? "" : String(v));
  return (
    <OnboardingForm
      defaults={{
        displayName: s(profile?.displayName),
        sex: s(profile?.sex),
        birthDate: s(profile?.birthDate),
        heightCm: s(profile?.heightCm),
        weightKg: s(weight),
        activityLevel: s(profile?.activityLevel),
        goal: s(goal?.type),
        rateKgPerWeek: s(goal?.rateKgPerWeek),
        targetWeightKg: s(goal?.targetWeightKg),
      }}
    />
  );
}
