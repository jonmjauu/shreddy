import { Card, CardTitle } from "@/components/ui/card";

export function SetupNotice() {
  return (
    <Card className="mx-auto mt-16 max-w-lg">
      <CardTitle>Connect Supabase to get started</CardTitle>
      <p className="mt-2 text-sm text-muted-foreground">
        Copy <code>.env.example</code> to <code>.env.local</code> and fill in
        your Supabase URL, anon key and database URL. See the README for the
        full setup.
      </p>
    </Card>
  );
}
