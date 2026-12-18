import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowRight,
  Brain,
  Building2,
  Check,
  CircleCheck,
  Clock3,
  Command,
  Database,
  FileClock,
  History,
  Headphones,
  Laptop,
  Menu,
  MessageSquare,
  PanelRight,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Terminal,
  Users,
  Wifi,
  X,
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

const PLAN_LABELS = {
  Enterprise: "plan-enterprise",
  Pro: "plan-pro",
  Free: "plan-free",
};

const SENTIMENT_LABELS = {
  Frustrated: "sentiment-frustrated",
  Concerned: "sentiment-concerned",
  Neutral: "sentiment-neutral",
  Satisfied: "sentiment-satisfied",
};

function initials(name = "?") {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function InlineMarkdown({ text }) {
  const tokenPattern = /(\*\*.+?\*\*|__.+?__|`[^`]+`|\[[^\]]+\]\((?:https?:\/\/|\/)[^)]+\))/g;
  const tokens = String(text).split(tokenPattern);

  return tokens.map((token, index) => {
    if ((token.startsWith("**") && token.endsWith("**")) || (token.startsWith("__") && token.endsWith("__"))) {
      return <strong key={index}>{token.slice(2, -2)}</strong>;
    }
    if (token.startsWith("`") && token.endsWith("`")) {
      return <code key={index}>{token.slice(1, -1)}</code>;
    }
    const link = token.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+|\/[^)]+)\)$/);
    if (link) {
      return (
        <a key={index} href={link[2]} target="_blank" rel="noreferrer">
          {link[1]}
        </a>
      );
    }
    return token;
  });
}

function parseTableRow(line) {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function MessageContent({ content }) {
  const lines = String(content || "").split(/\r?\n/);
  const blocks = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) {
      index += 1;
      continue;
    }

    if (line.trim().startsWith("```")) {
      const language = line.trim().slice(3).trim();
      const code = [];
      index += 1;
      while (index < lines.length && !lines[index].trim().startsWith("```")) {
        code.push(lines[index]);
        index += 1;
      }
      index += 1;
      blocks.push(
        <pre className="message-code" key={`code-${blocks.length}`}>
          {language && <span className="code-language">{language}</span>}
          <code>{code.join("\n")}</code>
        </pre>,
      );
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      const Heading = `h${heading[1].length + 2}`;
      blocks.push(
        <Heading className="message-heading" key={`heading-${blocks.length}`}>
          <InlineMarkdown text={heading[2]} />
        </Heading>,
      );
      index += 1;
      continue;
    }

    const isTable = line.trim().startsWith("|") && index + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[index + 1]);
    if (isTable) {
      const rows = [parseTableRow(line)];
      index += 2;
      while (index < lines.length && lines[index].trim().startsWith("|")) {
        rows.push(parseTableRow(lines[index]));
        index += 1;
      }
      blocks.push(
        <div className="message-table-wrap" key={`table-${blocks.length}`}>
          <table className="message-table">
            <thead>
              <tr>{rows[0].map((cell, cellIndex) => <th key={cellIndex}><InlineMarkdown text={cell} /></th>)}</tr>
            </thead>
            <tbody>
              {rows.slice(1).map((row, rowIndex) => (
                <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}><InlineMarkdown text={cell} /></td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    const listMatch = line.match(/^\s*([-*]|\d+\.)\s+(.+)$/);
    if (listMatch) {
      const ordered = /^\d+\.$/.test(listMatch[1]);
      const items = [];
      while (index < lines.length) {
        const item = lines[index].match(/^\s*([-*]|\d+\.)\s+(.+)$/);
        if (!item || /^\d+\.$/.test(item[1]) !== ordered) break;
        items.push(item[2]);
        index += 1;
      }
      const List = ordered ? "ol" : "ul";
      blocks.push(<List className="message-list" key={`list-${blocks.length}`}>{items.map((item, itemIndex) => <li key={itemIndex}><InlineMarkdown text={item} /></li>)}</List>);
      continue;
    }

    const paragraph = [line];
    index += 1;
    while (
      index < lines.length &&
      lines[index].trim() &&
      !lines[index].trim().startsWith("```") &&
      !/^#{1,3}\s+/.test(lines[index]) &&
      !/^\s*([-*]|\d+\.)\s+/.test(lines[index])
    ) {
      paragraph.push(lines[index]);
      index += 1;
    }
    blocks.push(<p className="message-paragraph" key={`paragraph-${blocks.length}`}><InlineMarkdown text={paragraph.join(" ")} /></p>);
  }

  return <div className="message-content">{blocks}</div>;
}

function Avatar({ name, tone = "violet", size = "regular" }) {
  return <div className={`avatar avatar-${tone} avatar-${size}`} aria-hidden="true">{initials(name)}</div>;
}

function StatusDot({ active }) {
  return <span className={`status-dot ${active ? "is-online" : "is-offline"}`} />;
}

function MemorySection({ icon: Icon, title, count, children, tone = "default" }) {
  return (
    <section className={`memory-section memory-section-${tone}`}>
      <div className="section-heading">
        <div className="section-title-wrap">
          <span className="section-icon"><Icon size={15} /></span>
          <h3>{title}</h3>
        </div>
        {count !== undefined && <span className="section-count">{count}</span>}
      </div>
      {children}
    </section>
  );
}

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
  const [searchTerm, setSearchTerm] = useState("");
  const [mobilePanel, setMobilePanel] = useState("");
  const chatEndRef = useRef(null);

  const currentMessages = messagesByCustomer[selectedId] || [];
  const selectedCustomer = customers.find((customer) => customer.id === selectedId);
  const filteredCustomers = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return customers;
    return customers.filter((customer) =>
      [customer.name, customer.company, customer.plan_tier, customer.product_type]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query)),
    );
  }, [customers, searchTerm]);

  useEffect(() => {
    fetchHealth();
    fetchCustomers();
  }, []);

  useEffect(() => {
    if (selectedId) fetchMemory(selectedId);
  }, [selectedId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [currentMessages, loading]);

  async function fetchHealth() {
    try {
      const response = await fetch(`${API_BASE}/health`);
      if (response.ok) setHealth(await response.json());
    } catch {
      setHealth(null);
    }
  }

  async function fetchCustomers() {
    try {
      const response = await fetch(`${API_BASE}/customers`);
      const data = await response.json();
      setCustomers(data.customers || []);
      if (data.customers?.length && !selectedId) setSelectedId(data.customers[0].id);
    } catch (error) {
      console.error("Failed to load customers:", error);
    }
  }

  async function fetchMemory(customerId, query = "") {
    try {
      const url = query
        ? `${API_BASE}/memory/${customerId}?query=${encodeURIComponent(query)}`
        : `${API_BASE}/memory/${customerId}`;
      const response = await fetch(url);
      if (response.ok) setMemoryState(await response.json());
    } catch (error) {
      console.error("Failed to load memory:", error);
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

  async function handleSend(event, overrideText = null) {
    if (event) event.preventDefault();
    const text = (overrideText ?? input).trim();
    if (!text || !selectedId || loading) return;

    const userTurn = { role: "user", content: text };
    const updatedHistory = [...currentMessages, userTurn];
    setMessagesByCustomer((previous) => ({ ...previous, [selectedId]: updatedHistory }));
    if (!overrideText) setInput("");
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_id: selectedId,
          message: text,
          history: currentMessages,
          memory_enabled: memoryEnabled,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Chat request failed");

      const assistantTurn = {
        role: "assistant",
        content: data.reply,
        model: data.model,
        memory_enabled: data.memory_enabled,
        retrieved_count: data.retrieved_memories?.length || 0,
      };
      setMessagesByCustomer((previous) => ({
        ...previous,
        [selectedId]: [...updatedHistory, assistantTurn],
      }));
      await fetchMemory(selectedId, text);
      if (memoryEnabled) {
        setMemoryFlash(true);
        setTimeout(() => setMemoryFlash(false), 1400);
      }
    } catch (error) {
      setMessagesByCustomer((previous) => ({
        ...previous,
        [selectedId]: [...updatedHistory, { role: "assistant", content: error.message, isError: true }],
      }));
    } finally {
      setLoading(false);
    }
  }

  function selectCustomer(customerId) {
    setSelectedId(customerId);
    setMobilePanel("");
  }

  const memoryCount = memoryState?.hindsight_memories?.length || 0;
  const tickets = memoryState?.tickets || [];
  const envDetails = memoryState?.environment_details || [];
  const pastIssues = memoryState?.past_issues || [];
  const resolutions = memoryState?.resolutions || [];

  return (
    <div className="app-shell">
      {mobilePanel && <button className="mobile-scrim" aria-label="Close panel" onClick={() => setMobilePanel("")} />}

      <aside className={`customer-sidebar ${mobilePanel === "customers" ? "mobile-open" : ""}`}>
        <div className="brand-lockup">
          <div className="brand-mark"><Brain size={20} strokeWidth={2.1} /></div>
          <div className="brand-copy">
            <span className="brand-name">MemorySupport</span>
            <span className="brand-caption">Customer intelligence</span>
          </div>
          <button className="icon-button sidebar-close mobile-only" aria-label="Close customers" onClick={() => setMobilePanel("")}><X size={17} /></button>
        </div>

        <div className="workspace-label"><span className="label-kicker">WORKSPACE</span><span className="workspace-plan"><Sparkles size={12} /> DEMO</span></div>
        <div className="nav-active"><Headphones size={16} /><span>Support workspace</span><span className="nav-active-dot" /></div>

        <div className="customer-directory">
          <div className="directory-title-row">
            <div>
              <span className="label-kicker">CUSTOMER DIRECTORY</span>
              <span className="customer-total">{customers.length} profiles</span>
            </div>
            <button className="icon-button small-icon-button" onClick={handleSeed} disabled={seeding} title="Refresh sample customers" aria-label="Refresh sample customers">
              <span className={seeding ? "spin-icon" : "refresh-glyph"}><Activity size={15} /></span>
            </button>
          </div>

          <label className="search-field">
            <Search size={15} />
            <input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Search customers" aria-label="Search customers" />
            <kbd>/</kbd>
          </label>

          <div className="customer-list" role="group" aria-label="Customers">
            {filteredCustomers.map((customer) => {
              const active = customer.id === selectedId;
              return (
                <button className={`customer-card ${active ? "customer-card-active" : ""}`} key={customer.id} onClick={() => selectCustomer(customer.id)}>
                  <Avatar name={customer.name} tone={active ? "violet" : "blue"} />
                  <span className="customer-card-copy">
                    <span className="customer-name-row"><span className="customer-name">{customer.name}</span><span className={`plan-badge ${PLAN_LABELS[customer.plan_tier] || "plan-free"}`}>{customer.plan_tier}</span></span>
                    <span className="customer-company">{customer.company}</span>
                    <span className="customer-product">{customer.product_type}</span>
                  </span>
                  {active && <span className="selected-indicator" />}
                </button>
              );
            })}
            {filteredCustomers.length === 0 && <div className="directory-empty"><Search size={16} /><span>No customers match “{searchTerm}”.</span></div>}
            {customers.length === 0 && <div className="directory-empty"><Users size={16} /><span>Loading customer profiles…</span></div>}
          </div>
        </div>

        <div className="sidebar-footer">
          <span className="label-kicker">CONNECTED SERVICES</span>
          <div className="service-row"><span className="service-icon memory-service"><Database size={14} /></span><span className="service-name">Hindsight memory</span><span className="service-state"><StatusDot active={Boolean(health?.hindsight_configured)} />{health?.hindsight_configured ? "Configured" : "Needs key"}</span></div>
          <div className="service-row"><span className="service-icon ai-service"><Sparkles size={14} /></span><span className="service-name">Groq inference</span><span className="service-state"><StatusDot active={Boolean(health?.groq_configured)} />{health?.groq_configured ? "Configured" : "Needs key"}</span></div>
          <div className="sidebar-version"><span>MemorySupport</span><span>v1.0</span></div>
        </div>
      </aside>

      <main className="workspace-main">
        <header className="topbar">
          <div className="topbar-leading">
            <button className="icon-button mobile-only" aria-label="Open customers" onClick={() => setMobilePanel("customers")}><Menu size={18} /></button>
            <div className="breadcrumbs"><span>Workspace</span><ArrowRight size={13} /><strong>Support</strong></div>
          </div>
          <div className="topbar-actions">
            <div className="demo-pill"><span className="demo-dot" />Demo environment</div>
            <div className="topbar-divider" />
            <span className="memory-label">Memory</span>
            <button className={`memory-switch ${memoryEnabled ? "switch-on" : "switch-off"}`} type="button" role="switch" aria-checked={memoryEnabled} onClick={() => setMemoryEnabled((value) => !value)}>
              <span className="switch-track"><span className="switch-thumb" /></span>
              <span>{memoryEnabled ? "On" : "Off"}</span>
            </button>
            <button className="icon-button mobile-only" aria-label="Open live memory" onClick={() => setMobilePanel("memory")}><PanelRight size={17} /></button>
          </div>
        </header>

        <div className="workspace-canvas">
          <section className="conversation-column">
            <div className="customer-context-bar">
              {selectedCustomer ? (
                <>
                  <Avatar name={selectedCustomer.name} tone="violet" size="large" />
                  <div className="context-copy">
                    <div className="context-title-row"><h1>{selectedCustomer.name}</h1><span className={`plan-badge ${PLAN_LABELS[selectedCustomer.plan_tier] || "plan-free"}`}>{selectedCustomer.plan_tier}</span></div>
                    <div className="context-meta"><span><Building2 size={13} />{selectedCustomer.company}</span><span className="meta-divider" /><span><Laptop size={13} />{selectedCustomer.product_type}</span></div>
                  </div>
                  <div className="context-state"><span className="state-caption">CUSTOMER SENTIMENT</span><span className={`sentiment-pill ${SENTIMENT_LABELS[memoryState?.sentiment || selectedCustomer.sentiment] || "sentiment-neutral"}`}><span />{memoryState?.sentiment || selectedCustomer.sentiment || "Unknown"}</span></div>
                </>
              ) : (
                <div className="context-loading"><span className="skeleton-avatar" /><span className="skeleton-lines"><i /><i /></span></div>
              )}
            </div>

            <div className="conversation-heading">
              <div>
                <div className="eyebrow"><span className="eyebrow-mark"><MessageSquare size={12} /></span>SUPPORT WORKSPACE</div>
                <h2>Conversation <span className="conversation-dot" /></h2>
                <p>{selectedCustomer ? `A focused support session for ${selectedCustomer.company}.` : "Select a customer to start a support session."}</p>
              </div>
              <div className="conversation-tools">
                <span className={`connection-badge ${health ? "connection-ready" : "connection-checking"}`}><StatusDot active={Boolean(health?.groq_configured)} />{health?.groq_configured ? "AI configured" : "AI key needed"}</span>
                <button className="icon-button panel-toggle mobile-only" onClick={() => setMobilePanel("memory")} aria-label="Open memory panel"><PanelRight size={17} /></button>
              </div>
            </div>

            <div className="chat-scroll-area">
              {currentMessages.length === 0 && selectedCustomer && (
                <div className="welcome-state">
                  <div className="welcome-orbit orbit-one" /><div className="welcome-orbit orbit-two" />
                  <div className="welcome-icon"><Brain size={25} /><span><Sparkles size={12} /></span></div>
                  <span className="welcome-kicker">CONTEXT-AWARE SUPPORT</span>
                  <h3>Every conversation<br /><em>starts with context.</em></h3>
                  <p>Ask about a past issue, a technical detail, or the next best step. MemorySupport can bring relevant customer history into the conversation.</p>
                  <div className="welcome-customer-chip"><Avatar name={selectedCustomer.name} tone="violet" size="small" /><span>Talking with <strong>{selectedCustomer.name}</strong></span><span className={`plan-badge ${PLAN_LABELS[selectedCustomer.plan_tier] || "plan-free"}`}>{selectedCustomer.plan_tier}</span></div>
                  {DEMO_PROMPTS[selectedCustomer.id] && (
                    <button className="suggested-prompt" onClick={() => handleSend(null, DEMO_PROMPTS[selectedCustomer.id])}>
                      <span className="prompt-icon"><Zap size={15} /></span>
                      <span className="prompt-copy"><small>TRY A CUSTOMER-SPECIFIC QUESTION</small><strong>{DEMO_PROMPTS[selectedCustomer.id]}</strong></span>
                      <ArrowRight size={16} />
                    </button>
                  )}
                </div>
              )}

              {!selectedCustomer && <div className="empty-workspace"><Users size={22} /><h3>Choose a customer</h3><p>Select a profile from the directory to view their support context.</p></div>}

              {currentMessages.map((message, index) => (
                <article className={`message-row ${message.role === "user" ? "message-row-user" : "message-row-assistant"}`} key={`${selectedId}-${index}`}>
                  {message.role === "assistant" ? <div className="assistant-avatar"><Brain size={16} /></div> : <Avatar name={selectedCustomer?.name || "You"} tone="blue" />}
                  <div className="message-stack">
                    <div className="message-byline"><strong>{message.role === "user" ? (selectedCustomer?.name || "Customer") : "MemorySupport AI"}</strong>{message.role === "assistant" && !message.isError && <span><Sparkles size={11} />AI assistant</span>}</div>
                    <div className={`message-bubble ${message.role === "user" ? "bubble-user" : message.isError ? "bubble-error" : "bubble-assistant"}`}>
                      <MessageContent content={message.content} />
                    </div>
                    {message.role === "assistant" && !message.isError && (
                      <div className="message-footnote">
                        {message.memory_enabled ? <span className="recalled-note"><Brain size={12} />{message.retrieved_count ? `${message.retrieved_count} memories used` : "Memory context checked"}</span> : <span><CircleCheck size={12} />Stateless response</span>}
                        {message.model && <span className="model-note">{message.model}</span>}
                      </div>
                    )}
                  </div>
                </article>
              ))}

              {loading && (
                <article className="message-row message-row-assistant loading-row">
                  <div className="assistant-avatar assistant-avatar-pulse"><Brain size={16} /></div>
                  <div className="message-stack">
                    <div className="message-byline"><strong>MemorySupport AI</strong><span><Sparkles size={11} />Thinking</span></div>
                    <div className="typing-bubble"><i /><i /><i /><span>{memoryEnabled ? "Checking customer context" : "Preparing a response"}</span></div>
                  </div>
                </article>
              )}
              <div ref={chatEndRef} />
            </div>

            <form className="composer-wrap" onSubmit={handleSend}>
              <div className={`composer ${input ? "composer-has-text" : ""}`}>
                <input
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder={selectedCustomer ? `Message support as ${selectedCustomer.name}…` : "Select a customer first…"}
                  disabled={!selectedId || loading}
                  aria-label="Message support"
                />
                <div className="composer-bottom-row">
                  <div className="composer-hints"><span><Command size={12} /> Enter to send</span><span className="composer-memory-hint"><Brain size={12} />{memoryEnabled ? "Memory active" : "Stateless mode"}</span></div>
                  <button className="send-button" type="submit" disabled={!input.trim() || loading || !selectedId} aria-label="Send message">
                    {loading ? <span className="send-loading" /> : <Send size={15} />}
                    <span>Send</span>
                  </button>
                </div>
              </div>
              <p className="composer-disclaimer">AI responses can be inaccurate. Review important support decisions.</p>
            </form>
          </section>

          <aside className={`memory-sidebar ${mobilePanel === "memory" ? "mobile-open" : ""} ${memoryFlash ? "memory-flash" : ""}`}>
            <div className="memory-panel-header">
              <div className="memory-title-lockup"><div className="memory-logo"><Database size={16} /></div><div><span className="eyebrow">INTELLIGENCE LAYER</span><h2>Live memory</h2></div></div>
              <div className="memory-header-actions"><span className="memory-live-label"><StatusDot active={Boolean(health?.hindsight_configured)} />{health?.hindsight_configured ? "READY" : "NEEDS KEY"}</span><button className="icon-button mobile-only" aria-label="Close memory panel" onClick={() => setMobilePanel("")}><X size={17} /></button></div>
            </div>
            <div className="memory-panel-scroll">
              {!selectedCustomer ? (
                <div className="memory-empty-panel"><div className="memory-empty-icon"><Database size={20} /></div><h3>Memory follows the customer</h3><p>Select a customer to inspect their environment, support history, and recalled context.</p></div>
              ) : (
                <>
                  <div className={`memory-mode-card ${memoryEnabled ? "memory-mode-enabled" : "memory-mode-paused"}`}>
                    <div className="mode-icon"><Brain size={16} /></div>
                    <div><strong>{memoryEnabled ? "Memory is active" : "Memory is paused"}</strong><span>{memoryEnabled ? "Context can be recalled and retained." : "This chat runs without Hindsight context."}</span></div>
                    <span className="mode-indicator"><StatusDot active={memoryEnabled} /></span>
                  </div>

                  <div className="memory-metrics">
                    <div className="mini-metric"><span className="metric-icon metric-icon-violet"><Brain size={14} /></span><span className="metric-value">{memoryCount}</span><span className="metric-label">Recalled</span></div>
                    <div className="metric-separator" />
                    <div className="mini-metric"><span className="metric-icon metric-icon-blue"><FileClock size={14} /></span><span className="metric-value">{tickets.length}</span><span className="metric-label">Past tickets</span></div>
                  </div>

                  <MemorySection icon={Terminal} title="Environment" count={envDetails.length}>
                    <div className="memory-detail-card">
                      {envDetails.length ? envDetails.map((detail, index) => <div className="detail-row" key={index}><span className="detail-bullet" /><p>{detail}</p></div>) : <p className="quiet-empty">No environment details recorded.</p>}
                      {selectedCustomer.product_type && <div className="product-chip"><Zap size={12} />{selectedCustomer.product_type}</div>}
                    </div>
                  </MemorySection>

                  <MemorySection icon={History} title="Past issues" count={tickets.length || pastIssues.length} tone="amber">
                    <div className="timeline-list">
                      {tickets.length ? tickets.slice(0, 4).map((ticket) => (
                        <article className="timeline-item" key={ticket.id}>
                          <span className="timeline-marker"><span /></span>
                          <div className="timeline-content"><div className="timeline-date"><Clock3 size={11} />{ticket.date}</div><p>{ticket.issue_description}</p><span className="timeline-resolution"><Check size={11} />Resolution recorded</span></div>
                        </article>
                      )) : pastIssues.length ? pastIssues.slice(0, 4).map((issue, index) => <article className="timeline-item" key={index}><span className="timeline-marker"><span /></span><div className="timeline-content"><p>{issue}</p></div></article>) : <p className="quiet-empty">No past issues recorded.</p>}
                    </div>
                  </MemorySection>

                  <MemorySection icon={ShieldCheck} title="Recorded resolutions" count={resolutions.length} tone="green">
                    <div className="resolution-list">
                      {resolutions.length ? resolutions.slice(0, 4).map((resolution, index) => <div className="resolution-item" key={index}><span className="resolution-check"><Check size={12} /></span><p>{resolution}</p></div>) : <p className="quiet-empty">No resolutions recorded yet.</p>}
                    </div>
                  </MemorySection>

                  <MemorySection icon={Activity} title="Hindsight activity" count={memoryCount} tone="violet">
                    {memoryCount ? (
                      <div className="activity-summary"><div className="activity-summary-icon"><CircleCheck size={14} /></div><div><strong>{memoryCount} {memoryCount === 1 ? "memory" : "memories"} returned</strong><span>Customer-specific context is available to the workspace.</span></div></div>
                    ) : (
                      <div className="memory-empty-state"><span className="empty-state-icon"><Database size={15} /></span><p>{health?.hindsight_configured ? "No memories returned for this customer yet." : "Connect Hindsight to enable live recall."}</p></div>
                    )}
                    {memoryCount > 0 && <div className="memory-record-list">{memoryState.hindsight_memories.slice(0, 3).map((memory, index) => <div className="memory-record" key={index}><span className="record-type">{memory.type || "MEMORY"}</span><p>{memory.text}</p></div>)}</div>}
                  </MemorySection>
                </>
              )}
            </div>
            <div className="memory-panel-footer"><span><Wifi size={12} />Personalized context</span><span>{health?.hindsight_configured ? "Hindsight configured" : "Hindsight unavailable"}</span></div>
          </aside>
        </div>
      </main>
    </div>
  );
}
