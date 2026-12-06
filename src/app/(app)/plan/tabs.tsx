"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/plan", label: "Week plan" },
  { href: "/plan/dinner", label: "Dinner planner" },
  { href: "/plan/shopping", label: "Shopping list" },
  { href: "/plan/recipes", label: "Recipes" },
];

export function PlanTabs() {
  const pathname = usePathname();
  return (
    <div className="mb-4 flex gap-1 border-b border-border">
      {TABS.map((t) => {
        const active =
          t.href === "/plan"
            ? pathname === "/plan"
            : pathname.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm",
              active
                ? "border-brand font-semibold"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </Link>
        );
      })}
    </div>
  );
}
