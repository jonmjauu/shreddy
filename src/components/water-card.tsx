import { addWater } from "@/app/(app)/body/actions";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const WATER_TARGET_ML = 2500;
const GLASS_ML = 250;

/** Water as glasses of 250 ml toward the daily target. */
export function WaterCard({ waterMl }: { waterMl: number }) {
  const glasses = WATER_TARGET_ML / GLASS_ML;
  const filled = Math.min(glasses, Math.floor(waterMl / GLASS_ML));
  return (
    <Card>
      <div className="flex items-baseline justify-between">
        <CardTitle>Water</CardTitle>
        <span className="text-sm text-muted-foreground tabular-nums">
          {(waterMl / 1000).toFixed(2)} of {WATER_TARGET_ML / 1000} L
        </span>
      </div>
      <div
        role="img"
        aria-label={`${filled} of ${glasses} glasses`}
        className="mt-4 flex gap-1"
      >
        {Array.from({ length: glasses }, (_, i) => (
          <span
            key={i}
            className={cn(
              "h-7 flex-1 rounded-b-[4px] border-2 border-t-0",
              i < filled
                ? "border-foreground/75 bg-foreground/75"
                : "border-border",
            )}
          />
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {[250, 500].map((ml) => (
          <form key={ml} action={addWater}>
            <input type="hidden" name="ml" value={ml} />
            <Button type="submit" variant="outline">
              Add {ml} ml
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
