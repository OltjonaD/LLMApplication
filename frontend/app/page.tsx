"use client";

import { useEffect, useRef, useState } from "react";

type Role = "user" | "assistant" | "system";

interface Message {
  id: string;
  role: Role;
  content: string;
}

const DEFAULT_SYSTEM_PROMPT =
  "You are a helpful, concise assistant. Use markdown when helpful.";

const MODELS = [
  "gpt-4o-mini",
  "gpt-4o",
  "gpt-4.1-mini",
  "gpt-4.1",
  "o3-mini",
];

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [systemPrompt, setSystemPrompt] = useState(DEFAULT_SYSTEM_PROMPT);
  const [model, setModel] = useState(MODELS[0]);
  const [temperature, setTemperature] = useState(0.7);
  const [apiKey, setApiKey] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    const stored = typeof window !== "undefined" ? localStorage.getItem("openai_api_key") : null;
    if (stored) setApiKey(stored);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (apiKey) localStorage.setItem("openai_api_key", apiKey);
    else localStorage.removeItem("openai_api_key");
  }, [apiKey]);

  async function sendMessage() {
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;

    setError(null);

    const userMessage: Message = { id: uid(), role: "user", content: trimmed };
    const assistantMessage: Message = { id: uid(), role: "assistant", content: "" };

    const nextMessages = [...messages, userMessage];
    setMessages([...nextMessages, assistantMessage]);
    setInput("");
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          messages: nextMessages.map(({ role, content }) => ({ role, content })),
          system_prompt: systemPrompt || null,
          model,
          temperature,
          api_key: apiKey || null,
        }),
      });

      if (!response.ok || !response.body) {
        const text = await response.text().catch(() => "");
        throw new Error(text || `Request failed with status ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantMessage.id ? { ...m, content: buffer } : m)),
        );
      }
    } catch (err: unknown) {
      if ((err as Error).name === "AbortError") {
        // Stream was cancelled by the user; keep partial content.
      } else {
        const msg = err instanceof Error ? err.message : "Unknown error";
        setError(msg);
        setMessages((prev) => prev.filter((m) => m.id !== assistantMessage.id));
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  }

  function stopStream() {
    abortRef.current?.abort();
  }

  function clearChat() {
    if (isStreaming) stopStream();
    setMessages([]);
    setError(null);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col px-4 py-6 sm:py-10">
      <header className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-glow">
            <span className="text-lg">✦</span>
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">LLM Application</h1>
            <p className="text-xs text-ink-400">Next.js + FastAPI + OpenAI</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setShowSettings((v) => !v)}
            className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-sm transition hover:bg-white/10"
          >
            {showSettings ? "Hide settings" : "Settings"}
          </button>
          <button
            type="button"
            onClick={clearChat}
            className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-sm transition hover:bg-white/10"
          >
            New chat
          </button>
        </div>
      </header>

      {showSettings && (
        <section className="mb-4 rounded-2xl border border-white/10 bg-ink-900/60 p-5 backdrop-blur">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-ink-300">Model</span>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="rounded-lg border border-white/10 bg-ink-950/80 px-3 py-2 text-sm outline-none focus:border-indigo-400"
              >
                {MODELS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-sm">
              <span className="text-ink-300">
                Temperature ({temperature.toFixed(2)})
              </span>
              <input
                type="range"
                min={0}
                max={2}
                step={0.05}
                value={temperature}
                onChange={(e) => setTemperature(Number(e.target.value))}
                className="accent-indigo-500"
              />
            </label>

            <label className="flex flex-col gap-1 text-sm sm:col-span-2">
              <span className="text-ink-300">System prompt</span>
              <textarea
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                rows={2}
                className="resize-none rounded-lg border border-white/10 bg-ink-950/80 px-3 py-2 text-sm outline-none focus:border-indigo-400"
              />
            </label>

            <label className="flex flex-col gap-1 text-sm sm:col-span-2">
              <span className="text-ink-300">
                OpenAI API key (optional — overrides server env var; stored only in your browser)
              </span>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-..."
                autoComplete="off"
                className="rounded-lg border border-white/10 bg-ink-950/80 px-3 py-2 text-sm outline-none focus:border-indigo-400"
              />
            </label>
          </div>
        </section>
      )}

      <div
        ref={scrollRef}
        className="chat-scroll flex-1 overflow-y-auto rounded-2xl border border-white/10 bg-ink-900/40 p-4 backdrop-blur"
      >
        {messages.length === 0 ? (
          <EmptyState onPick={(p) => setInput(p)} />
        ) : (
          <div className="flex flex-col gap-4">
            {messages.map((m) => (
              <MessageBubble key={m.id} message={m} streaming={isStreaming} />
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-200">
          {error}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="mt-4 flex items-end gap-2 rounded-2xl border border-white/10 bg-ink-900/60 p-2 backdrop-blur"
      >
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              sendMessage();
            }
          }}
          placeholder="Ask anything... (Shift+Enter for new line)"
          rows={1}
          className="max-h-40 flex-1 resize-none bg-transparent px-3 py-2 text-sm outline-none placeholder:text-ink-500"
        />
        {isStreaming ? (
          <button
            type="button"
            onClick={stopStream}
            className="rounded-xl bg-red-500/90 px-4 py-2 text-sm font-medium text-white shadow transition hover:bg-red-500"
          >
            Stop
          </button>
        ) : (
          <button
            type="submit"
            disabled={!input.trim()}
            className="rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 px-4 py-2 text-sm font-medium text-white shadow transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Send
          </button>
        )}
      </form>

      <footer className="mt-4 text-center text-xs text-ink-500">
        Powered by OpenAI · Built with Next.js & FastAPI
      </footer>
    </main>
  );
}

function MessageBubble({
  message,
  streaming,
}: {
  message: Message;
  streaming: boolean;
}) {
  const isUser = message.role === "user";
  const isEmptyAssistant =
    !isUser && streaming && message.content.length === 0;

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={[
          "max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed shadow",
          isUser
            ? "bg-gradient-to-br from-indigo-500/90 to-purple-600/90 text-white"
            : "bg-white/5 text-ink-100 ring-1 ring-white/10",
        ].join(" ")}
      >
        {isEmptyAssistant ? (
          <span>
            <span className="dot-typing" />
            <span className="dot-typing" />
            <span className="dot-typing" />
          </span>
        ) : (
          message.content
        )}
      </div>
    </div>
  );
}

function EmptyState({ onPick }: { onPick: (prompt: string) => void }) {
  const suggestions = [
    "Explain quantum entanglement like I'm five.",
    "Write a Python function that flattens a nested list.",
    "Draft a friendly cold email to a potential customer.",
    "Give me a 7-day plan to learn LangChain basics.",
  ];

  return (
    <div className="flex h-full flex-col items-center justify-center gap-6 py-10 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-2xl shadow-glow">
        ✦
      </div>
      <div>
        <h2 className="text-lg font-semibold">Start a conversation</h2>
        <p className="mt-1 text-sm text-ink-400">
          Try one of the prompts below or type your own message.
        </p>
      </div>
      <div className="grid w-full max-w-2xl gap-2 sm:grid-cols-2">
        {suggestions.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onPick(s)}
            className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-left text-sm text-ink-200 transition hover:border-indigo-400/40 hover:bg-white/10"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
