import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { NAV_ITEMS, SETTINGS } from "@/components/nav-items";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";

export default function MorePage() {
  return (
    <>
      <PageHeader title="More" subtitle="Everything in Shreddy." />
      <Card className="p-0">
        <ul className="divide-y divide-border">
          {[...NAV_ITEMS, SETTINGS].map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                className="flex items-center gap-3 px-5 py-3 text-sm hover:bg-muted"
              >
                <Icon className="size-4 text-muted-foreground" />
                <span className="flex-1">{label}</span>
                <ChevronRight className="size-4 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
