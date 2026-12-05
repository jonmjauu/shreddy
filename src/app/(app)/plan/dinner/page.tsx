import type { Metadata } from "next";
import { DinnerPlanner } from "./dinner-planner";

export const metadata: Metadata = { title: "Dinner planner" };

export default function DinnerPage() {
  return <DinnerPlanner />;
}
