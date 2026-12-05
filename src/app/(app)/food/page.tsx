import { ComingSoon, PageHeader } from "@/components/coming-soon";

export default function FoodPage() {
  return (
    <>
      <PageHeader
        title="Food"
        subtitle="Log meals and hit your calorie and macro targets."
      />
      <ComingSoon
        items={[
          "Search foods (Open Food Facts, USDA) and scan barcodes",
          "Meals by day: breakfast, lunch, dinner, snacks",
          "Custom foods and copy yesterday's meals",
        ]}
      />
    </>
  );
}
