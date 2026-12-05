import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { PlanTabs } from "./tabs";

export default function PlanLayout({ children }: LayoutProps<"/plan">) {
  return (
    <>
      <PageHeader
        title="Meal prep"
        subtitle="Plan the week from your targets and pantry, then shop for what's missing."
      />
      <Suspense fallback={<div className="mb-4 h-10" />}>
        <PlanTabs />
      </Suspense>
      {children}
    </>
  );
}
