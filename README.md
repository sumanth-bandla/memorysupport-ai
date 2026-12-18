<div align="center">

# ✨ MemorySupport

### Support that remembers the details that matter.

A memory-aware AI support demo that connects customer conversations, past tickets, and useful resolutions in one live experience.

[![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/API-FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/UI-React-61DAFB?style=for-the-badge&logo=react&logoColor=111827)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Build-Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Memory](https://img.shields.io/badge/Memory-Hindsight-7C5CFC?style=for-the-badge)](https://hindsight.vectorize.io/)

[Explore the flow ↓](#-how-the-memory-flow-works) · [Quick start](#-quick-start) · [API](#-api-endpoints)

</div>

---

## 🧭 On this page

- [What is MemorySupport?](#-what-is-memorysupport)
- [How the memory flow works](#-how-the-memory-flow-works)
- [Quick start](#-quick-start)
- [Tom & Jerry agents](#-tom--jerry-agents)
- [API endpoints](#-api-endpoints)
- [Project layout](#-project-layout)
- [Security notes](#-security-notes)

## 💡 What is MemorySupport?

MemorySupport is a customer-support assistant that can use relevant details from earlier conversations. Turn memory on to let the agent recall a customer's support history and save useful new facts after each conversation. Turn it off to compare the experience with a stateless chatbot.

The demo includes five sample SaaS customers, a chat interface, and a live memory panel. Each customer has an isolated Hindsight memory bank; structured facts and customer metadata are also kept in SQLite.

### ✨ Highlights

| | Capability | What it does |
|---|---|---|
| 🧠 | Customer memory | Recalls relevant history from a per-customer Hindsight bank. |
| 🔁 | Continuous learning | Extracts useful facts from memory-enabled conversations and writes them back. |
| 🎚️ | Memory toggle | Compare memory-aware and stateless answers in the same interface. |
| 🪟 | Live memory panel | See recalled memories and customer facts alongside the conversation. |
| 🧪 | Ready-made demo data | Explore five synthetic customers and their support history. |

## 🔄 How the memory flow works

The arrows show how a message moves through the app. With memory disabled, the Hindsight recall and write-back steps are skipped.

```mermaid
flowchart TD
    C([👤 Customer]) --> UI[✨ React chat]
    UI --> API[⚡ FastAPI /chat]
    API --> M{🧠 Memory enabled?}
    M -->|Yes| REC[🔎 Recall from Hindsight]
    REC --> PROMPT[🧩 Build response context]
    M -->|No| PROMPT
    PROMPT --> LLM[💬 Groq response]
    LLM --> W{Memory enabled?}
    W -->|Yes| EX[📝 Extract useful facts]
    EX --> RET[📥 Retain to Hindsight]
    EX --> DB[(SQLite facts)]
    RET --> PANEL[🪟 Live memory panel]
    DB --> PANEL
    RET --> OUT[✅ Show reply]
    W -->|No| OUT
    OUT --> UI
```

**In plain language:** the UI sends a message to FastAPI; the backend optionally recalls customer history, asks Groq for a reply, and—when memory is on—stores new context in Hindsight and SQLite. The UI then shows the reply and refreshed memory details.

## 🚀 Quick start

### 1. Configure API keys

Copy the example environment file into the backend folder, then add your Hindsight and Groq keys:

```powershell
Copy-Item .env.example backend/.env
```

Or, in macOS/Linux:

```bash
cp .env.example backend/.env
```

Set these values in `backend/.env`:

```dotenv
HINDSIGHT_API_KEY=your_hindsight_api_key
HINDSIGHT_BASE_URL=https://api.hindsight.vectorize.io
GROQ_API_KEY=your_groq_api_key
```

### 2. Start the backend

In terminal 1:

```bash
cd backend
python -m pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000
```

On first startup, the backend initializes SQLite and seeds the sample customers if the database is empty.

### 3. Start the frontend

In terminal 2:

```bash
cd frontend
npm install
npm run dev
```

Open **[http://localhost:5173](http://localhost:5173)**. The Vite dev server forwards `/api` requests to the FastAPI server on port `8000`.

### 4. Try the memory comparison

1. Choose a sample customer.
2. Ask about a previous issue or support ticket with memory enabled.
3. Check the live memory panel for recalled details.
4. Send another message and watch new facts appear.
5. Turn memory off and compare the stateless response.

## 🐱🐭 Tom & Jerry agents

This repository also includes a separate Band.ai agent-pair project in [`tom-jerry-agents/`](tom-jerry-agents/). It needs two local configuration files before you start it:

1. Create `tom-jerry-agents/.env` with your Band endpoints and OpenAI key:

   ```dotenv
   BAND_REST_URL=https://app.band.ai
   BAND_WS_URL=wss://app.band.ai/api/v1/socket/websocket
   OPENAI_API_KEY=your_openai_api_key
   ```

2. Place the private `agent_config.yaml` from your Band setup in `tom-jerry-agents/`. It holds Tom and Jerry's agent IDs and keys. If you need to provision a new pair, follow the [Band.ai Codex bootstrap guide](https://github.com/band-ai/add-band/blob/main/codex/bootstrap-prompt.md).

Both files are excluded from Git. Keep them private and never commit real keys.

Start each agent in its own terminal:

**Terminal 1 — Tom**

```bash
cd tom-jerry-agents
uv sync
uv run python tom_agent.py
```

**Terminal 2 — Jerry**

```bash
cd tom-jerry-agents
uv run python jerry_agent.py
```

When both agents are connected, open [Band.ai](https://app.band.ai/), start a chat, add **Tom**, then send `@Tom catch jerry`. Tom can invite Jerry into the conversation.

## 🔌 API endpoints

The FastAPI service is available at `http://localhost:8000`.

| Method | Endpoint | Purpose |
|:--|:--|:--|
| `GET` | [`/health`](http://localhost:8000/health) | Check API and provider configuration. |
| `GET` | [`/customers`](http://localhost:8000/customers) | List demo customers. |
| `POST` | `/chat` | Send a message with customer, history, and memory toggle. |
| `GET` | `/memory/{customer_id}` | Retrieve the customer memory-panel data. |
| `POST` | `/seed` | Seed the sample customer and ticket data. |

Interactive API docs are available at [http://localhost:8000/docs](http://localhost:8000/docs) while the backend is running.

## 🗂️ Project layout

```text
memorysupport/
├── backend/
│   ├── main.py                         # FastAPI app and endpoints
│   ├── chat_service.py                 # Chat, recall, and memory write-back
│   ├── hindsight_client_wrapper.py     # Hindsight SDK integration
│   ├── llm_client.py                   # Groq chat and fact extraction
│   ├── database.py                     # SQLite storage
│   └── seed_data.py                    # Demo customers and tickets
├── frontend/
│   └── src/App.jsx                     # React chat and live memory panel
├── tom-jerry-agents/
│   ├── tom_agent.py                    # Tom's Band agent
│   ├── jerry_agent.py                  # Jerry's Band agent
│   └── characters.py                   # Shared character prompts
├── .env.example                        # Backend configuration template
└── README.md
```

## 🔐 Security notes

- Keep API keys in local `.env` files; never paste real keys into source files or commit them.
- The local `.gitignore` excludes environment files, Band agent credentials, SQLite databases, and generated dependencies.
- The bundled customers and tickets are synthetic demo data.

---

<div align="center">

Built to make persistent AI memory visible — one conversation at a time. ✨

</div>

