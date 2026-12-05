import { ComingSoon, PageHeader } from "@/components/coming-soon";

export default function TodayPage() {
  return (
    <>
      <PageHeader
        title="Today"
        subtitle="Your targets and what you've logged so far."
      />
      <ComingSoon
        items={[
          "Calorie and macro rings against your daily targets",
          "Today's workout and quick-log buttons",
          "Weight trend at a glance",
        ]}
      />
    </>
  );
}
