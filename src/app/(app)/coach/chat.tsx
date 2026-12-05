"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ChatMessage } from "@/lib/storage/types";
import { cn } from "@/lib/utils";
import { sendCoachMessage } from "./actions";

const STARTERS = [
  "How am I doing this week?",
  "Why isn't my weight going down?",
  "What should I eat for dinner to hit my protein?",
  "My squat has stalled. What should I change?",
];

/** Shown right away while the coach answers; replaced by the saved message. */
function pendingMessage(content: string): ChatMessage {
  const now = new Date();
  return {
    id: `pending-${now.getTime()}`,
    role: "user",
    content,
    createdAt: now.toISOString(),
  };
}

export function CoachChat({ initial }: { initial: ChatMessage[] }) {
  const [messages, setMessages] = useState(initial);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages.length, pending]);

  const send = (q: string) => {
    if (!q.trim() || pending) return;
    setError(null);
    setText("");
    const temp = pendingMessage(q);
    setMessages((m) => [...m, temp]);
    start(async () => {
      const res = await sendCoachMessage(q);
      if ("error" in res) {
        setError(res.error);
        setMessages((m) => m.filter((x) => x.id !== temp.id));
        return;
      }
      setMessages((m) => [
        ...m.filter((x) => x.id !== temp.id),
        res.user,
        res.reply,
      ]);
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="space-y-3" data-testid="chat-log">
        {messages.length === 0 && (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              Ask anything about your food, training, weight or habits. The
              coach reads your logs and remembers every conversation.
            </p>
            <div className="flex flex-wrap gap-2">
              {STARTERS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => send(s)}
                  className="rounded-full border border-border px-3 py-1 text-xs hover:bg-muted"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m) => (
          <div
            key={m.id}
            className={cn(
              "max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm",
              m.role === "user"
                ? "ml-auto bg-brand text-white"
                : "bg-muted text-foreground",
            )}
          >
            {m.content}
          </div>
        ))}
        {pending && (
          <div className="w-fit rounded-2xl bg-muted px-4 py-2 text-sm text-muted-foreground">
            Thinking…
          </div>
        )}
        <div ref={end} />
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(text);
        }}
        className="sticky bottom-20 flex gap-2 bg-background py-2 md:bottom-0"
      >
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send(text);
            }
          }}
          rows={1}
          placeholder="Ask your coach…"
          aria-label="Message"
          className="min-h-10 flex-1 resize-none rounded-lg border border-border bg-transparent px-3 py-2 text-sm"
        />
        <Button
          type="submit"
          disabled={pending || !text.trim()}
          aria-label="Send"
        >
          <Send className="size-4" />
        </Button>
      </form>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
