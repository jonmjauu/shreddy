import { ComingSoon, PageHeader } from "@/components/coming-soon";

export default function ProgressPage() {
  return (
    <>
      <PageHeader
        title="Progress"
        subtitle="See how you're trending week over week."
      />
      <ComingSoon
        items={[
          "Weight trend chart",
          "Weekly training volume",
          "Average calories and protein",
        ]}
      />
    </>
  );
}
