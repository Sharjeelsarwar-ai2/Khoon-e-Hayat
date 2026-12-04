import { useEffect, useRef, useState } from "react";
import { Droplets, Send, X } from "lucide-react";
import { useLang } from "../lib/i18n";
import { askChat, type ChatMessage } from "../services/chat";

const SUGGESTION_KEYS = ["chat.suggest.1", "chat.suggest.2", "chat.suggest.3", "chat.suggest.4"];

/**
 * Floating AI chat — a blood-drop button at the lower right opens a
 * panel where the user can ask about blood donation, matching, and
 * this app. Answers come from Gemini, grounded in the app's real
 * facts (see src/services/chat.ts). Session-only: nothing persists.
 */
export default function ChatPanel() {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function send(text: string) {
    const q = text.trim();
    if (!q || loading) return;
    const next: ChatMessage[] = [...messages, { role: "user", text: q }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const answer = await askChat(next);
      setMessages([...next, { role: "assistant", text: answer }]);
    } catch {
      setMessages([...next, { role: "assistant", text: t("chat.fallback") }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {open && (
        <section
          aria-label={t("chat.title")}
          className="fixed right-5 bottom-24 z-[60] flex h-[520px] max-h-[70vh] w-[380px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-3xl border border-white/20 bg-linear-to-br from-blood-dark via-blood to-blood-bright text-white shadow-lift"
        >
          <header className="flex items-start gap-3 border-b border-white/20 px-4 py-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-blood shadow-glow">
              <Droplets className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-display text-[17px] leading-tight text-white">
                {t("chat.title")}
              </span>
              <span className="mt-0.5 block text-xs leading-snug text-white/70">{t("chat.subtitle")}</span>
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t("chat.close")}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/80 transition hover:bg-white/15 hover:text-white"
            >
              <X className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
          </header>

          <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
            {messages.length === 0 && !loading ? (
              <div className="flex flex-col gap-2">
                {SUGGESTION_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => void send(t(key))}
                    className="rounded-2xl border border-white/25 bg-white/10 px-3.5 py-2.5 text-left text-sm leading-snug text-white transition hover:border-white/40 hover:bg-white/20"
                  >
                    {t(key)}
                  </button>
                ))}
              </div>
            ) : (
              <ol className="flex flex-col gap-2.5">
                {messages.map((m, i) => (
                  <li
                    key={i}
                    className={
                      m.role === "user"
                        ? "max-w-[85%] self-end rounded-2xl rounded-br-md bg-white px-3.5 py-2.5 text-sm leading-relaxed text-blood-dark"
                        : "max-w-[85%] self-start rounded-2xl rounded-bl-md bg-white/10 px-3.5 py-2.5 text-sm leading-relaxed text-white"
                    }
                  >
                    {m.text}
                  </li>
                ))}
                {loading && (
                  <li
                    aria-label="Assistant is typing"
                    className="flex items-center gap-1.5 self-start rounded-2xl rounded-bl-md bg-white/10 px-4 py-3"
                  >
                    <span className="h-2 w-2 animate-bounce rounded-full bg-white/80 [animation-delay:0ms]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-white/80 [animation-delay:150ms]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-white/80 [animation-delay:300ms]" />
                  </li>
                )}
              </ol>
            )}
          </div>

          <form
            className="flex items-center gap-2 border-t border-white/20 px-3 py-3"
            onSubmit={(e) => {
              e.preventDefault();
              void send(input);
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("chat.placeholder")}
              aria-label={t("chat.placeholder")}
              disabled={loading}
              className="min-w-0 flex-1 rounded-full border border-white/30 bg-white px-4 py-2.5 text-sm text-ink placeholder:text-muted focus:border-white focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={input.trim() === "" || loading}
              aria-label={t("chat.send")}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-blood shadow-glow transition hover:bg-white/90 disabled:opacity-40"
            >
              <Send className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={t("chat.open")}
        aria-expanded={open}
        className="fixed right-5 bottom-5 z-[60] flex h-14 w-14 items-center justify-center rounded-full bg-linear-to-br from-blood-bright via-blood to-blood-dark text-white shadow-lift transition hover:scale-105"
      >
        {open ? <X className="h-6 w-6" aria-hidden="true" /> : <Droplets className="h-6 w-6" aria-hidden="true" />}
      </button>
    </>
  );
}
