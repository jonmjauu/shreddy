import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SetupNotice } from "@/components/setup-notice";
import { isSupabaseConfigured } from "@/lib/env";
import { signInWithEmail, signInWithGoogle } from "./actions";

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  if (!isSupabaseConfigured) return <SetupNotice />;

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <h1 className="text-2xl font-bold">
          Shreddy<span className="text-brand">.</span>
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Food, training and progress in one place.
        </p>

        <Suspense>
          <Status searchParams={searchParams} />
        </Suspense>

        <form action={signInWithEmail} className="mt-6 space-y-3">
          <label htmlFor="email" className="text-sm font-medium">
            Email
          </label>
          <Input
            id="email"
            name="email"
            type="email"
            placeholder="you@example.com"
            required
          />
          <Button type="submit" className="w-full">
            Send magic link
          </Button>
        </form>

        <div className="my-4 text-center text-xs text-muted-foreground">or</div>

        <form action={signInWithGoogle}>
          <Button type="submit" variant="outline" className="w-full">
            Continue with Google
          </Button>
        </form>
      </Card>
    </main>
  );
}

async function Status({
  searchParams,
}: {
  searchParams: PageProps<"/login">["searchParams"];
}) {
  const params = await searchParams;
  if (params.sent) {
    return (
      <p className="mt-4 rounded-lg bg-muted p-3 text-sm">
        Check your email for a sign-in link.
      </p>
    );
  }
  if (typeof params.error === "string") {
    return (
      <p className="mt-4 rounded-lg bg-red-500/10 p-3 text-sm text-red-600">
        {params.error}
      </p>
    );
  }
  return null;
}
