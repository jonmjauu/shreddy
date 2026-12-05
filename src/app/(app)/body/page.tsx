import { ComingSoon, PageHeader } from "@/components/coming-soon";

export default function BodyPage() {
  return (
    <>
      <PageHeader
        title="Body"
        subtitle="Track weight, water and measurements."
      />
      <ComingSoon
        items={[
          "Daily weigh-ins with a 7-day average",
          "Water intake",
          "Optional body measurements",
        ]}
      />
    </>
  );
}
