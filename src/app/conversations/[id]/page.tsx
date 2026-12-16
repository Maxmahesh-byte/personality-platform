"use client";
import {
  Suspense,
  type FormEvent,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useParams, useRouter } from "next/navigation";

type Conversation = {
  id: string;
  title: string;
  personality_id: string;
  created_at: string;
};

type Personality = {
  id: string;
  slug: string;
  name: string;
  era: string;
  category: string;
  description: string;
};

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
};

type ConversationResponse = {
  conversation?: Conversation;
  personality?: Personality;
  error?: string;
};

type MessagesResponse = {
  messages?: ChatMessage[];
  error?: string;
};

type SendMessageResponse = {
  message?: ChatMessage;
  assistantMessage?: ChatMessage | null;
  warning?: string | null;
  error?: string;
};

function ConversationContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const conversationId = params.id;

  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [personality, setPersonality] = useState<Personality | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadConversation() {
      setIsLoading(true);
      setError(null);

      try {
        const detailResponse = await fetch(
          `/api/conversations/${encodeURIComponent(conversationId)}`,
          {
            method: "GET",
            cache: "no-store",
            signal: controller.signal,
          }
        );

        if (detailResponse.status === 401) {
          router.replace("/login");
          return;
        }

        const detailResult: ConversationResponse =
          await detailResponse.json();

        if (
          !detailResponse.ok ||
          !detailResult.conversation ||
          !detailResult.personality
        ) {
          throw new Error(
            detailResult.error ?? "We couldn't load this conversation."
          );
        }

        const messagesResponse = await fetch(
          `/api/conversations/${encodeURIComponent(conversationId)}/messages`,
          {
            method: "GET",
            cache: "no-store",
            signal: controller.signal,
          }
        );

        if (messagesResponse.status === 401) {
          router.replace("/login");
          return;
        }

        const messagesResult: MessagesResponse =
          await messagesResponse.json();

        if (
          !messagesResponse.ok ||
          !Array.isArray(messagesResult.messages)
        ) {
          throw new Error(
            messagesResult.error ??
              "We couldn't load the message history."
          );
        }

        if (controller.signal.aborted) return;

        setConversation(detailResult.conversation);
        setPersonality(detailResult.personality);
        setMessages(messagesResult.messages);
      } catch (loadError) {
        if (
          loadError instanceof Error &&
          loadError.name === "AbortError"
        ) {
          return;
        }

        setError(
          loadError instanceof Error
            ? loadError.message
            : "An unexpected error occurred."
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    loadConversation();

    return () => controller.abort();
  }, [conversationId, router]);

  const initials = useMemo(() => {
    if (!personality) return "";

    const known: Record<string, string> = {
      arjuna: "A",
      "john-d-rockefeller": "JDR",
      "marcus-aurelius": "MA",
      "napoleon-bonaparte": "NB",
      "leonardo-da-vinci": "LD",
      socrates: "S",
      "marie-curie": "MC",
    };

    return (
      known[personality.slug] ??
      personality.name
        .split(/[\s.-]+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join("")
    );
  }, [personality]);

  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const content = draft.trim();

    if (!content || isSending) return;

    if (content.length > 20000) {
      setError("Your message must be 20,000 characters or fewer.");
      return;
    }

    setIsSending(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/conversations/${encodeURIComponent(conversationId)}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content }),
        }
      );

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      const result: SendMessageResponse = await response.json();

      if (!response.ok || !result.message) {
        throw new Error(
          result.error ?? "Your message could not be saved."
        );
      }

      setMessages((current) => {
        const updated = [...current, result.message!];

        if (result.assistantMessage) {
          updated.push(result.assistantMessage);
        }

        return updated;
      });

      setDraft("");
      setError(result.warning ?? null);
    } catch (sendError) {
      setError(
        sendError instanceof Error
          ? sendError.message
          : "An unexpected error occurred while sending your message."
      );
    } finally {
      setIsSending(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col bg-[#f7f6f2] text-[#202923]">
      <header className="border-b border-[#e7e5de] bg-white">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-4 sm:px-8">
          <a href="/" className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#263b30] text-sm font-bold text-white">
              P
            </div>
            <span className="text-sm font-semibold tracking-[0.16em]">
              PERSONALITY PLATFORM
            </span>
          </a>

          <a
            href="/account"
            className="text-sm font-medium text-[#687168] transition hover:text-[#263b30]"
          >
            My account
          </a>
        </div>
      </header>

      <section className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-6 sm:px-8 sm:py-8">
        {isLoading && (
          <div className="flex flex-1 items-center justify-center">
            <p className="text-sm text-[#778078]">
              Loading your conversation...
            </p>
          </div>
        )}

        {!isLoading && error && !personality && (
          <div className="my-auto rounded-2xl border border-[#eadbd5] bg-white p-8 text-center">
            <h1 className="text-xl font-semibold">
              Conversation unavailable
            </h1>
            <p className="mt-3 text-sm leading-6 text-[#778078]">
              {error}
            </p>
            <a
              href="/"
              className="mt-6 inline-flex rounded-full bg-[#263b30] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#385443]"
            >
              Return to personalities
            </a>
          </div>
        )}

        {!isLoading && personality && conversation && (
          <>
            <div className="mb-6 flex items-center gap-4 border-b border-[#e4e5dd] pb-6">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#263b30] font-serif text-xl text-white">
                {initials}
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#879183]">
                  {personality.category} · {personality.era}
                </p>
                <h1 className="mt-1 truncate text-2xl font-semibold tracking-tight">
                  {personality.name}
                </h1>
                <p className="mt-1 text-sm text-[#778078]">
                  {conversation.title}
                </p>
              </div>

              <a
                href="/"
                className="hidden rounded-full border border-[#dfe2da] px-4 py-2 text-sm font-medium text-[#526057] transition hover:bg-white sm:inline-flex"
              >
                Change personality
              </a>
            </div>

            <div className="mb-5 rounded-xl border border-[#e5e7df] bg-white px-4 py-3 text-xs leading-6 text-[#737d72]">
              Your conversation is saved to your account. Arjuna's replies
              are generated locally using your Qwen model.
            </div>

            <div
              className="flex-1 space-y-4 pb-6"
              aria-live="polite"
              aria-busy={isSending}
            >
              {messages.length === 0 && (
                <div className="flex min-h-64 flex-col items-center justify-center rounded-3xl border border-dashed border-[#dfe2da] bg-white/60 px-6 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e9eee7] font-serif text-lg text-[#415b48]">
                    {initials}
                  </div>
                  <h2 className="mt-5 text-lg font-semibold">
                    Begin your conversation
                  </h2>
                  <p className="mt-2 max-w-md text-sm leading-6 text-[#778078]">
                    Ask Arjuna about discipline, learning, dharma, courage,
                    leadership or the challenges of everyday life.
                  </p>
                </div>
              )}

              {messages.map((message) => {
                const isUser = message.role === "user";

                return (
                  <div
                    key={message.id}
                    className={`flex ${
                      isUser ? "justify-end" : "justify-start"
                    }`}
                  >
                    <article
                      className={`max-w-[88%] rounded-2xl px-5 py-4 sm:max-w-[75%] ${
                        isUser
                          ? "rounded-br-md bg-[#263b30] text-white"
                          : "rounded-bl-md border border-[#e8e8e1] bg-white text-[#344137]"
                      }`}
                    >
                      <p
                        className={`mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] ${
                          isUser ? "text-[#c5d2c4]" : "text-[#879183]"
                        }`}
                      >
                        {isUser ? "You" : personality.name}
                      </p>

                      <p className="whitespace-pre-wrap break-words text-sm leading-7">
                        {message.content}
                      </p>

                      <p
                        className={`mt-2 text-right text-[10px] ${
                          isUser ? "text-[#bdcbbd]" : "text-[#9aa197]"
                        }`}
                      >
                        {new Date(message.created_at).toLocaleTimeString(
                          [],
                          {
                            hour: "2-digit",
                            minute: "2-digit",
                          }
                        )}
                      </p>
                    </article>
                  </div>
                );
              })}

              {isSending && (
                <div className="flex justify-start">
                  <article className="max-w-[88%] rounded-2xl rounded-bl-md border border-[#e8e8e1] bg-white px-5 py-4 sm:max-w-[75%]">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#879183]">
                      {personality.name}
                    </p>
                    <p className="text-sm text-[#778078]">
                      Thinking...
                    </p>
                  </article>
                </div>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="mb-3 rounded-xl border border-[#eadbd5] bg-[#fbf6f3] px-4 py-3 text-sm text-[#80594c]"
              >
                {error}
              </div>
            )}

            <form
              onSubmit={handleSend}
              className="sticky bottom-0 rounded-2xl border border-[#e3e4dd] bg-white p-3 shadow-lg"
            >
              <label htmlFor="message" className="sr-only">
                Write your message
              </label>

              <textarea
                id="message"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={`Write a message to ${personality.name}...`}
                rows={3}
                maxLength={20000}
                disabled={isSending}
                className="w-full resize-y border-0 bg-transparent px-3 py-2 text-sm leading-6 outline-none placeholder:text-[#a1a69d] disabled:opacity-60"
              />

              <div className="flex items-center justify-between gap-3 border-t border-[#eeeee8] px-2 pt-3">
                <span className="text-[11px] text-[#969d93]">
                  {draft.length.toLocaleString()} / 20,000
                </span>

                <button
                  type="submit"
                  disabled={!draft.trim() || isSending}
                  className="rounded-full bg-[#263b30] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#385443] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {isSending ? "Thinking..." : "Send message →"}
                </button>
              </div>
            </form>
          </>
        )}
      </section>
    </main>
  );
}
export default function ConversationPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#f7f6f2]">
          <p className="text-sm text-[#778078]">
            Loading your conversation...
          </p>
        </main>
      }
    >
      <ConversationContent />
    </Suspense>
  );
}
