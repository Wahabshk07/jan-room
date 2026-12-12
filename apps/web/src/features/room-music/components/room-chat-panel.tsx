"use client";

import { FormEvent, useState } from "react";
import { MessageCircle, Send } from "lucide-react";
import type { RoomChatMessage } from "@/hooks/use-room-music-socket";

type RoomChatPanelProps = {
  messages: RoomChatMessage[];
  onSendMessage: (content: string) => Promise<boolean>;
};

export function RoomChatPanel({ messages, onSendMessage }: RoomChatPanelProps) {
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || sending) return;
    setSending(true);
    try {
      if (await onSendMessage(content)) setDraft("");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="rounded-2xl border border-border bg-muted p-5">
      <h2 className="flex items-center gap-2 font-semibold">
        <MessageCircle size={16} className="text-orange-300" /> Room chat
      </h2>
      <div aria-live="polite" className="mt-4 max-h-64 space-y-3 overflow-y-auto">
        {messages.map((message) => (
          <div key={message.id} className="rounded-xl bg-black/20 px-3 py-2">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-orange-200">
                {message.user.profile?.displayName || "Listener"}
              </span>
              <time className="text-[10px] text-muted-foreground">
                {new Date(message.createdAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </time>
            </div>
            <p className="mt-1 break-words text-xs leading-5 text-zinc-300">
              {message.content}
            </p>
          </div>
        ))}
        {!messages.length && (
          <p className="py-4 text-center text-xs text-muted-foreground">
            Say hello to everyone listening.
          </p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-4 flex gap-2 border-t border-border pt-4">
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          maxLength={1000}
          placeholder="Write a message…"
          aria-label="Chat message"
          className="min-w-0 flex-1 rounded-xl border border-border bg-black/20 px-3 py-3 text-xs outline-none focus:border-orange-400/50"
        />
        <button
          type="submit"
          disabled={!draft.trim() || sending}
          aria-label="Send message"
          className="rounded-xl bg-orange-400 px-3 text-black disabled:opacity-40"
        >
          <Send size={15} />
        </button>
      </form>
    </section>
  );
}
