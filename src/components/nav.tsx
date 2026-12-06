"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { MORE, NAV_ITEMS, PHONE_TABS, SETTINGS } from "./nav-items";

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

/** Sidebar on desktop. */
export function SideNav() {
  const pathname = usePathname();
  return (
    <nav className="hidden w-56 shrink-0 flex-col gap-1 border-r border-border p-4 md:flex">
      <Link href="/" className="mb-6 px-3 font-display text-3xl font-black">
        Shreddy<span className="text-brand">.</span>
      </Link>
      {[...NAV_ITEMS, SETTINGS].map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={cn(
            "flex items-center gap-3 rounded-md px-3 py-2 text-sm",
            isActive(pathname, href)
              ? "bg-muted font-semibold"
              : "text-muted-foreground hover:bg-muted",
          )}
        >
          <Icon className="size-4" />
          {label}
        </Link>
      ))}
    </nav>
  );
}

/** Bottom tab bar on phones. */
export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 flex border-t border-border bg-background pb-[env(safe-area-inset-bottom)] md:hidden">
      {[...NAV_ITEMS.filter((i) => PHONE_TABS.includes(i.href)), MORE].map(
        ({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex flex-1 flex-col items-center gap-1 py-2 text-xs",
              isActive(pathname, href) ||
                (href === "/more" &&
                  !PHONE_TABS.some((t) => isActive(pathname, t)))
                ? "text-brand"
                : "text-muted-foreground",
            )}
          >
            <Icon className="size-5" />
            {label}
          </Link>
        ),
      )}
    </nav>
  );
}
