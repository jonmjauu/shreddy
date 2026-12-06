import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Settings } from "lucide-react";
import { BottomNav, SideNav } from "@/components/nav";
import { SyncStatus } from "@/components/offline/sync-status";
import { isPasswordProtected } from "@/lib/session";
import { signOut } from "@/app/login/actions";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-full flex-1">
      <Suspense
        fallback={
          <div className="hidden w-56 shrink-0 border-r border-border md:block" />
        }
      >
        <SideNav />
      </Suspense>
      <div className="flex flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-border px-4 md:justify-end md:px-8">
          <Link href="/" className="font-display text-2xl font-black md:hidden">
            Shreddy<span className="text-brand">.</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link
              href="/settings"
              aria-label="Settings"
              className="text-muted-foreground md:hidden"
            >
              <Settings className="size-5" />
            </Link>
            <Suspense>
              <SignOut />
            </Suspense>
          </div>
        </header>
        <SyncStatus />
        <main className="flex-1 p-4 pb-24 md:p-8">{children}</main>
      </div>
      <Suspense>
        <BottomNav />
      </Suspense>
    </div>
  );
}

async function SignOut() {
  await connection();
  if (!isPasswordProtected()) return null;
  return (
    <form action={signOut}>
      <button
        type="submit"
        className="text-sm underline-offset-4 hover:underline"
      >
        Sign out
      </button>
    </form>
  );
}
