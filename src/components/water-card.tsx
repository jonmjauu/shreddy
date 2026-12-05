import { addWater } from "@/app/(app)/body/actions";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const WATER_TARGET_ML = 2500;

export function WaterCard({ waterMl }: { waterMl: number }) {
  const pct = Math.min(100, Math.round((waterMl / WATER_TARGET_ML) * 100));
  return (
    <Card>
      <div className="flex items-baseline justify-between">
        <CardTitle>Water</CardTitle>
        <span className="text-sm text-muted-foreground">
          {(waterMl / 1000).toFixed(2)} / {WATER_TARGET_ML / 1000} L
        </span>
      </div>
      <div className="mt-3 h-2 rounded-full bg-muted">
        <div
          className="h-2 rounded-full bg-sky-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {[250, 500].map((ml) => (
          <form key={ml} action={addWater}>
            <input type="hidden" name="ml" value={ml} />
            <Button type="submit" variant="outline">
              +{ml} ml
            </Button>
          </form>
        ))}
        <form action={addWater}>
          <input type="hidden" name="ml" value={-250} />
          <Button type="submit" variant="ghost" disabled={waterMl === 0}>
            Undo 250 ml
          </Button>
        </form>
      </div>
    </Card>
  );
}
