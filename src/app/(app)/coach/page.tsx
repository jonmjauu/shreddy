import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { isAiConfigured } from "@/lib/ai/openrouter";
import { getChatHistory, getCoachMemory } from "@/lib/coach/coach";
import { refreshCoachMemory } from "./actions";
import { CoachChat } from "./chat";

export default function CoachPage({ searchParams }: PageProps<"/coach">) {
  return (
    <>
      <PageHeader
        title="Coach"
        subtitle="Answers from your own logs. Every chat is saved on your server, so the coach remembers them all."
      />
      <Suspense fallback={<div className="h-96" />}>
        <Coach searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const SHOWN = 60;

async function Coach({
  searchParams,
}: {
  searchParams: PageProps<"/coach">["searchParams"];
}) {
  await connection();
  const { all } = await searchParams;
  const [history, memory] = await Promise.all([
    getChatHistory(),
    getCoachMemory(),
  ]);
  const shown = all ? history : history.slice(-SHOWN);
  return (
    <div className="space-y-4">
      {!isAiConfigured() && (
        <Card className="text-sm">
          Add <code>OPENROUTER_API_KEY</code> to turn on the AI coach. Until
          then, messages are still saved and you get a summary of your logs.
        </Card>
      )}
      {history.length > shown.length && (
        <Link
          href="/coach?all=1"
          className="block text-center text-xs text-brand"
        >
          Show all {history.length} messages
        </Link>
      )}
      <CoachChat initial={shown} />
      <details className="text-sm">
        <summary className="cursor-pointer text-xs text-muted-foreground">
          What the coach remembers ({history.length} messages saved)
        </summary>
        <Card className="mt-2 space-y-2">
          <p className="text-xs text-muted-foreground">
            The latest 20 messages are always read in full. Older chats are kept
            word for word in the database, summarised below, and quoted again
            whenever a new question touches the same topic.
          </p>
          <p className="whitespace-pre-wrap">
            {memory?.summary ||
              "No long-term summary yet (it starts once you have more than 20 messages)."}
          </p>
          {memory && (
            <p className="text-xs text-muted-foreground">
              Updated {new Date(memory.updatedAt).toLocaleString("en-GB")}
            </p>
          )}
          {isAiConfigured() && history.length > 20 && (
            <form action={refreshCoachMemory}>
              <Button type="submit" variant="outline">
                Update memory now
              </Button>
            </form>
          )}
        </Card>
      </details>
    </div>
  );
}
