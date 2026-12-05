import Link from "next/link";
import { Suspense } from "react";
import { BottomNav, SideNav } from "@/components/nav";
import { SetupNotice } from "@/components/setup-notice";
import { getCurrentUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-full flex-1">
      <SideNav />
      <div className="flex flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-border px-4 md:justify-end md:px-8">
          <Link href="/" className="text-lg font-bold md:hidden">
            Shreddy<span className="text-brand">.</span>
          </Link>
          {isSupabaseConfigured && (
            <Suspense
              fallback={
                <span className="text-sm text-muted-foreground">…</span>
              }
            >
              <UserMenu />
            </Suspense>
          )}
        </header>
        <main className="flex-1 p-4 pb-24 md:p-8">
          {isSupabaseConfigured ? children : <SetupNotice />}
        </main>
      </div>
      <BottomNav />
    </div>
  );
}

async function UserMenu() {
  const user = await getCurrentUser();
  return (
    <form
      action="/auth/signout"
      method="post"
      className="flex items-center gap-3 text-sm"
    >
      <span className="text-muted-foreground">{user.email}</span>
      <button type="submit" className="underline-offset-4 hover:underline">
        Sign out
      </button>
    </form>
  );
}
