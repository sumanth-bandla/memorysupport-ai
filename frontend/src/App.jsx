import React, { useEffect, useRef, useState } from "react";
import {
  Brain,
  Database,
  RefreshCw,
  Send,
  ShieldAlert,
  Sparkles,
  Terminal,
  User,
  Wrench,
  Zap,
} from "lucide-react";

const API_BASE = "/api";

const DEMO_PROMPTS = {
  cust_elena: "We're seeing 429 errors again on our nightly reconciliation job.",
  cust_marcus: "Hey, our iOS users are getting stuck in a login loop after the latest build.",
  cust_priya: "Our nightly export script is timing out on a 700k row table.",
  cust_daniel: "Can you check why our compliance auditor's PDF export looks off?",
  cust_sofia: "My client says they get a 403 error when opening the preview link.",
};

const SENTIMENT_STYLES = {
  Frustrated: "bg-rose-500/20 text-rose-300 border-rose-500/40",
  Concerned: "bg-amber-500/20 text-amber-300 border-amber-500/40",
  Neutral: "bg-slate-500/20 text-slate-300 border-slate-500/40",
  Satisfied: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
};

const PLAN_STYLES = {
  Enterprise: "bg-indigo-500/20 text-indigo-300 border-indigo-500/40",
  Pro: "bg-cyan-500/20 text-cyan-300 border-cyan-500/40",
  Free: "bg-slate-700/60 text-slate-300 border-slate-600",
};

export default function App() {
  const [customers, setCustomers] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [memoryEnabled, setMemoryEnabled] = useState(true);
  const [messagesByCustomer, setMessagesByCustomer] = useState({});
  const [memoryState, setMemoryState] = useState(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [memoryFlash, setMemoryFlash] = useState(false);
  const [health, setHealth] = useState(null);
  const chatEndRef = useRef(null);

  const currentMessages = messagesByCustomer[selectedId] || [];
  const selectedCustomer = customers.find((c) => c.id === selectedId);

  useEffect(() => {
    fetchHealth();
    fetchCustomers();
  }, []);

  useEffect(() => {
    if (selectedId) {
      fetchMemory(selectedId);
    }
  }, [selectedId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [currentMessages, loading]);

  async function fetchHealth() {
    try {
      const res = await fetch(`${API_BASE}/health`);
      if (res.ok) setHealth(await res.json());
    } catch {
      // ignore
    }
  }

  async function fetchCustomers() {
    try {
      const res = await fetch(`${API_BASE}/customers`);
      const data = await res.json();
      setCustomers(data.customers || []);
      if (data.customers?.length && !selectedId) {
        setSelectedId(data.customers[0].id);
      }
    } catch (err) {
      console.error("Failed to load customers:", err);
    }
  }

  async function fetchMemory(customerId, query = "") {
    try {
      const url = query
        ? `${API_BASE}/memory/${customerId}?query=${encodeURIComponent(query)}`
        : `${API_BASE}/memory/${customerId}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setMemoryState(data);
      }
    } catch (err) {
      console.error("Failed to load memory:", err);
    }
  }

  async function handleSeed() {
    setSeeding(true);
    try {
      await fetch(`${API_BASE}/seed`, { method: "POST" });
      await fetchCustomers();
      if (selectedId) await fetchMemory(selectedId);
      setMemoryFlash(true);
      setTimeout(() => setMemoryFlash(false), 1200);
    } finally {
      setSeeding(false);
    }
  }

  async function handleSend(e, overrideText = null) {
    if (e) e.preventDefault();
    const text = (overrideText ?? input).trim();
    if (!text || !selectedId || loading) return;

    const userTurn = { role: "user", content: text };
    const updatedHistory = [...currentMessages, userTurn];

    setMessagesByCustomer((prev) => ({
      ...prev,
      [selectedId]: updatedHistory,
    }));
    if (!overrideText) setInput("");
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_id: selectedId,
          message: text,
          history: currentMessages,
          memory_enabled: memoryEnabled,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || "Chat request failed");
      }

      const assistantTurn = {
        role: "assistant",
        content: data.reply,
        model: data.model,
        memory_enabled: data.memory_enabled,
        retrieved_count: data.retrieved_memories?.length || 0,
      };

      setMessagesByCustomer((prev) => ({
        ...prev,
        [selectedId]: [...updatedHistory, assistantTurn],
      }));

      await fetchMemory(selectedId, text);
      if (memoryEnabled) {
        setMemoryFlash(true);
        setTimeout(() => setMemoryFlash(false), 1400);
      }
    } catch (err) {
      setMessagesByCustomer((prev) => ({
        ...prev,
        [selectedId]: [
          ...updatedHistory,
          {
            role: "assistant",
            content: `Error: ${err.message}`,
            isError: true,
          },
        ],
      }));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-950 text-slate-100">
      {/* LEFT SIDEBAR: Customer Selector */}
      <aside className="flex w-72 shrink-0 flex-col border-r border-slate-800 bg-slate-900/60">
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Brain className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white">MemorySupport</h1>
              <p className="text-[11px] text-slate-400">Hindsight + Groq AI</p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between px-4 py-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Customers ({customers.length})
          </span>
          <button
            onClick={handleSeed}
            disabled={seeding}
            className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-700 disabled:opacity-50"
            title="Re-seed synthetic customers & tickets into Hindsight"
          >
            <RefreshCw className={`h-3 w-3 ${seeding ? "animate-spin" : ""}`} />
            Re-seed
          </button>
        </div>

        <div className="flex-1 space-y-1.5 overflow-y-auto px-3 pb-4">
          {customers.map((c) => {
            const active = c.id === selectedId;
            return (
              <button
                key={c.id}
                onClick={() => setSelectedId(c.id)}
                className={`w-full rounded-xl border p-3 text-left transition ${
                  active
                    ? "border-indigo-500/60 bg-indigo-500/10"
                    : "border-slate-800/80 bg-slate-900/40 hover:border-slate-700 hover:bg-slate-800/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-semibold text-white">{c.name}</span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                      PLAN_STYLES[c.plan_tier] || PLAN_STYLES.Free
                    }`}
                  >
                    {c.plan_tier}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-xs text-slate-400">{c.company}</p>
                <p className="mt-1 truncate text-[11px] text-slate-500">{c.product_type}</p>
              </button>
            );
          })}
        </div>

        {health && (
          <div className="border-t border-slate-800 px-4 py-3 text-[11px] text-slate-400">
            <div className="flex items-center justify-between">
              <span>Hindsight SDK</span>
              <span className={health.hindsight_configured ? "text-emerald-400" : "text-amber-400"}>
                {health.hindsight_configured ? "Connected" : "Key Missing"}
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between">
              <span>Groq LLM</span>
              <span className={health.groq_configured ? "text-emerald-400" : "text-amber-400"}>
                {health.groq_configured ? "Connected" : "Key Missing"}
              </span>
            </div>
          </div>
        )}
      </aside>

      {/* CENTER PANE: Chat Interface */}
      <main className="flex flex-1 flex-col bg-slate-950">
        {/* Header with Memory Toggle */}
        <header className="flex items-center justify-between border-b border-slate-800 bg-slate-900/40 px-6 py-3.5">
          <div>
            {selectedCustomer ? (
              <>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold text-white">{selectedCustomer.name}</h2>
                  <span className="text-xs text-slate-400">• {selectedCustomer.company}</span>
                </div>
                <p className="text-xs text-slate-400">{selectedCustomer.environment_details}</p>
              </>
            ) : (
              <h2 className="text-base font-semibold text-white">Select a customer</h2>
            )}
          </div>

          {/* Before/After Memory Toggle */}
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-slate-400">Demo Mode:</span>
            <button
              onClick={() => setMemoryEnabled((v) => !v)}
              className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                memoryEnabled
                  ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                  : "border-rose-500/50 bg-rose-500/15 text-rose-300"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  memoryEnabled ? "bg-emerald-400" : "bg-rose-400"
                }`}
              />
              {memoryEnabled ? "Memory ON (Hindsight)" : "Memory OFF (Stateless)"}
            </button>
          </div>
        </header>

        {/* Chat Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          {currentMessages.length === 0 && selectedCustomer && (
            <div className="mx-auto mt-12 max-w-lg rounded-2xl border border-slate-800 bg-slate-900/50 p-6 text-center">
              <Sparkles className="mx-auto h-8 w-8 text-indigo-400" />
              <h3 className="mt-3 text-sm font-semibold text-white">
                Start chatting as {selectedCustomer.name}
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Toggle <span className="font-semibold text-slate-200">Memory ON / OFF</span> above
                to compare how Hindsight persistent memory avoids repetitive questions.
              </p>
              {DEMO_PROMPTS[selectedCustomer.id] && (
                <button
                  onClick={() => handleSend(null, DEMO_PROMPTS[selectedCustomer.id])}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-3.5 py-2 text-xs font-medium text-indigo-300 hover:bg-indigo-500/20"
                >
                  <Zap className="h-3.5 w-3.5" />
                  Try: "{DEMO_PROMPTS[selectedCustomer.id]}"
                </button>
              )}
            </div>
          )}

          {currentMessages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {msg.role === "assistant" && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600/20 text-indigo-400">
                  <Brain className="h-4 w-4" />
                </div>
              )}

              <div
                className={`max-w-xl rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-indigo-600 text-white"
                    : msg.isError
                    ? "border border-rose-500/40 bg-rose-500/10 text-rose-200"
                    : "border border-slate-800 bg-slate-900 text-slate-100"
                }`}
              >
                <p className="whitespace-pre-wrap">{msg.content}</p>
                {msg.role === "assistant" && !msg.isError && (
                  <div className="mt-2 flex items-center gap-3 border-t border-slate-800/80 pt-1.5 text-[10px] text-slate-400">
                    <span>Model: {msg.model}</span>
                    <span>•</span>
                    <span className={msg.memory_enabled ? "text-emerald-400" : "text-rose-400"}>
                      {msg.memory_enabled
                        ? `Recalled ${msg.retrieved_count} Hindsight memories`
                        : "Stateless (Memory OFF)"}
                    </span>
                  </div>
                )}
              </div>

              {msg.role === "user" && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-slate-300">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600/20 text-indigo-400">
                <Brain className="h-4 w-4 animate-pulse" />
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3 text-xs text-slate-400">
                {memoryEnabled
                  ? "Recalling Hindsight memory & generating response..."
                  : "Generating stateless response..."}
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Input Box */}
        <form onSubmit={handleSend} className="border-t border-slate-800 bg-slate-900/40 p-4">
          <div className="flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 focus-within:border-indigo-500">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                selectedCustomer
                  ? `Message support as ${selectedCustomer.name}...`
                  : "Select a customer first..."
              }
              disabled={!selectedId || loading}
              className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />
              Send
            </button>
          </div>
        </form>
      </main>

      {/* RIGHT SIDEBAR: Live Memory Panel */}
      <aside
        className={`flex w-96 shrink-0 flex-col border-l border-slate-800 bg-slate-900/60 transition-colors duration-500 ${
          memoryFlash ? "ring-2 ring-inset ring-emerald-500/60" : ""
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-4">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-emerald-400" />
            <h2 className="text-sm font-bold text-white">Live Memory Panel</h2>
          </div>
          {memoryState?.sentiment && (
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                SENTIMENT_STYLES[memoryState.sentiment] || SENTIMENT_STYLES.Neutral
              }`}
            >
              {memoryState.sentiment}
            </span>
          )}
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-4 text-xs">
          {!memoryState ? (
            <p className="text-slate-500">Select a customer to inspect their memory bank.</p>
          ) : (
            <>
              {/* Environment & Product Details */}
              <section>
                <div className="mb-2 flex items-center gap-1.5 font-semibold uppercase tracking-wider text-slate-400">
                  <Terminal className="h-3.5 w-3.5 text-cyan-400" />
                  Environment & Product
                </div>
                <div className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                  {memoryState.environment_details?.map((env, i) => (
                    <p key={i} className="text-slate-300">
                      • {env}
                    </p>
                  ))}
                </div>
              </section>

              {/* Past Issues */}
              <section>
                <div className="mb-2 flex items-center gap-1.5 font-semibold uppercase tracking-wider text-slate-400">
                  <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
                  Past Issues ({memoryState.past_issues?.length || 0})
                </div>
                <div className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                  {memoryState.past_issues?.length ? (
                    memoryState.past_issues.map((issue, i) => (
                      <p key={i} className="text-slate-300">
                        • {issue}
                      </p>
                    ))
                  ) : (
                    <p className="text-slate-500">No past issues recorded.</p>
                  )}
                </div>
              </section>

              {/* Resolutions That Worked */}
              <section>
                <div className="mb-2 flex items-center gap-1.5 font-semibold uppercase tracking-wider text-slate-400">
                  <Wrench className="h-3.5 w-3.5 text-emerald-400" />
                  Resolutions That Worked
                </div>
                <div className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                  {memoryState.resolutions?.length ? (
                    memoryState.resolutions.map((res, i) => (
                      <p key={i} className="text-slate-300">
                        • {res}
                      </p>
                    ))
                  ) : (
                    <p className="text-slate-500">No resolutions recorded yet.</p>
                  )}
                </div>
              </section>

              {/* Raw Hindsight Retrieved Memories */}
              <section>
                <div className="mb-2 flex items-center justify-between font-semibold uppercase tracking-wider text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <Brain className="h-3.5 w-3.5 text-indigo-400" />
                    Hindsight Bank
                  </span>
                  <span className="text-[10px] font-normal text-slate-500">
                    {memoryState.hindsight_memories?.length || 0} recalled
                  </span>
                </div>
                <div className="space-y-2">
                  {memoryState.hindsight_memories?.length ? (
                    memoryState.hindsight_memories.map((m, i) => (
                      <div
                        key={i}
                        className="rounded-lg border border-indigo-500/20 bg-indigo-500/5 p-2.5 text-[11px] text-slate-300"
                      >
                        <span className="mr-1.5 rounded bg-indigo-500/20 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-indigo-300">
                          {m.type}
                        </span>
                        {m.text}
                      </div>
                    ))
                  ) : (
                    <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-slate-500">
                      {memoryState.hindsight_configured
                        ? "No Hindsight memories recalled yet."
                        : "Set HINDSIGHT_API_KEY in .env to enable live Hindsight recall."}
                    </div>
                  )}
                </div>
              </section>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
