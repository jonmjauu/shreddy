"use client";

import { useActionState, useState } from "react";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/submit-button";
import { saveOnboarding, type OnboardingState } from "./actions";

export type OnboardingDefaults = {
  displayName: string;
  sex: string;
  birthDate: string;
  heightCm: string;
  weightKg: string;
  activityLevel: string;
  goal: string;
  rateKgPerWeek: string;
  targetWeightKg: string;
};

export function OnboardingForm({ defaults }: { defaults: OnboardingDefaults }) {
  const [state, action] = useActionState<OnboardingState, FormData>(
    saveOnboarding,
    {},
  );
  const [goal, setGoal] = useState(defaults.goal || "lose");

  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <Field label="Name (optional)" htmlFor="displayName">
        <Input
          id="displayName"
          name="displayName"
          defaultValue={defaults.displayName}
        />
      </Field>
      <Field label="Sex *" htmlFor="sex" hint="Used for the calorie formula.">
        <Select id="sex" name="sex" defaultValue={defaults.sex} required>
          <option value="" disabled>
            Choose…
          </option>
          <option value="male">Male</option>
          <option value="female">Female</option>
        </Select>
      </Field>
      <Field label="Date of birth *" htmlFor="birthDate">
        <Input
          id="birthDate"
          name="birthDate"
          type="date"
          defaultValue={defaults.birthDate}
          required
        />
      </Field>
      <Field label="Height (cm) *" htmlFor="heightCm">
        <Input
          id="heightCm"
          name="heightCm"
          inputMode="decimal"
          defaultValue={defaults.heightCm}
          required
        />
      </Field>
      <Field label="Current weight (kg) *" htmlFor="weightKg">
        <Input
          id="weightKg"
          name="weightKg"
          inputMode="decimal"
          defaultValue={defaults.weightKg}
          required
        />
      </Field>
      <Field
        label="Activity level *"
        htmlFor="activityLevel"
        hint="Daily movement plus training."
      >
        <Select
          id="activityLevel"
          name="activityLevel"
          defaultValue={defaults.activityLevel || "moderate"}
        >
          <option value="sedentary">
            Sedentary: desk job, little exercise
          </option>
          <option value="light">Light: exercise 1 to 3 days a week</option>
          <option value="moderate">
            Moderate: exercise 3 to 5 days a week
          </option>
          <option value="active">
            Active: hard exercise 6 to 7 days a week
          </option>
          <option value="very_active">
            Very active: physical job plus training
          </option>
        </Select>
      </Field>
      <Field label="Goal *" htmlFor="goal">
        <Select
          id="goal"
          name="goal"
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
        >
          <option value="lose">Lose fat</option>
          <option value="maintain">Maintain weight</option>
          <option value="gain">Build muscle (gain weight)</option>
        </Select>
      </Field>
      {goal !== "maintain" && (
        <Field
          label="Rate (kg per week)"
          htmlFor="rateKgPerWeek"
          hint="0.25 to 0.5 is sustainable for most people."
        >
          <Select
            id="rateKgPerWeek"
            name="rateKgPerWeek"
            defaultValue={defaults.rateKgPerWeek || "0.5"}
          >
            <option value="0.25">0.25 kg</option>
            <option value="0.5">0.5 kg</option>
            <option value="0.75">0.75 kg</option>
            <option value="1">1 kg</option>
          </Select>
        </Field>
      )}
      <Field label="Target weight (kg, optional)" htmlFor="targetWeightKg">
        <Input
          id="targetWeightKg"
          name="targetWeightKg"
          inputMode="decimal"
          defaultValue={defaults.targetWeightKg}
        />
      </Field>

      <div className="flex items-center gap-4 sm:col-span-2">
        <SubmitButton pendingText="Calculating…">
          Save and calculate targets
        </SubmitButton>
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      </div>
    </form>
  );
}
