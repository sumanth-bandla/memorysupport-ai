<div align="center">

<h1>MemorySupport</h1>

<h3>Support That Remembers. Intelligence That Improves.</h3>

An AI-powered customer support platform that combines persistent memory, intelligent reasoning, and real-time learning to deliver better support across conversations.

[![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/API-FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/UI-React%20%2B%20JavaScript-61DAFB?style=for-the-badge&logo=react&logoColor=111827)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Build-Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Groq](https://img.shields.io/badge/Inference-Groq-F55036?style=for-the-badge)](https://console.groq.com/)
[![Hindsight](https://img.shields.io/badge/Persistent%20memory-Hindsight-7657FF?style=for-the-badge)](https://hindsight.ai/oss/)

[Overview](#project-overview) · [Workflow](#real-time-workflow) · [Quick start](#quick-start) · [API](#api-reference) · [Repository](https://github.com/sumanth-bandla/memorysupport-ai)

</div>

> **The idea:** a stateless chatbot starts with the current conversation. MemorySupport can recall relevant customer history, respond with that context, and retain useful facts for a future conversation.

---

## Project overview

MemorySupport is a local demonstration of persistent customer-support memory. It combines a React support workspace, a FastAPI service, Groq for responses and fact extraction, Hindsight for customer-specific recall and retention, and SQLite for structured customer, ticket, and memory-fact data.

Think of it as a support desk with a careful case notebook: before answering, the agent can look up relevant notes for the selected customer; after a memory-enabled exchange, it can add useful new notes. The notebook is isolated by customer bank ID, generated as `memorysupport-{customer_id}`.

The frontend includes five **synthetic** SaaS customer profiles, a support chat, a Memory ON/OFF demo control, and a live memory panel. It is a project demo, not a production support service.

## Why MemorySupport?

Support teams often ask customers to repeat details or rediscover a solution already found in an earlier ticket. This project makes the difference between current-chat context and persistent customer memory visible in one workspace.

- **Less repeated context:** Memory ON can retrieve relevant past issues and environment details.
- **More useful follow-up:** memory-enabled exchanges can retain eligible facts for later recall.
- **A clear comparison:** switch memory off to see the stateless prompt path.
- **Inspectable data:** review structured customer facts and tickets in the live panel.

Memory can improve the context available to an answer; it does not guarantee a correct answer or a verified resolution.

## Main features

| Feature | Implemented behavior |
|:--|:--|
| Customer-aware chat | Select a synthetic customer and send messages through the React workspace. |
| Memory ON/OFF | In the chat-generation path, ON uses Hindsight recall and write-back; OFF skips prompt recall, extraction, and write-back. A separate memory-panel refresh may still recall for display. |
| Persistent customer banks | The Hindsight wrapper derives a separate bank ID for each customer. |
| Fact extraction | Groq extracts issue, environment, resolution, sentiment, and a summary note from memory-enabled exchanges. |
| Structured support data | SQLite stores customer profiles, tickets, and categorized memory facts. |
| Live memory panel | Shows environment details, ticket history, recorded resolutions, sentiment, and returned Hindsight memories. |
| Tom & Jerry pair | A separate Band.ai example runs two Pydantic AI agents that collaborate in a shared Band conversation. |

The resolution extractor can record a suggested workaround as a resolution as well as a customer-confirmed one. Treat the panel as recorded support context, not proof that every listed solution was verified.

## Real-time workflow

This 4D-inspired visual story follows one message through the implemented app. GitHub renders the Mermaid diagram as a static diagram; it is not an interactive 4D simulation.

```mermaid
flowchart TD
    C([Customer message]) --> UI[React support interface]
    UI --> API[FastAPI POST /chat]
    API --> ID[Load selected customer from SQLite]
    ID --> MODE{Memory enabled for chat?}

    MODE -->|Yes| RECALL[Recall relevant customer context]
    RECALL --> BANK[(Customer Hindsight bank)]
    BANK --> PROMPT[Build prompt from recalled context or profile, plus recent chat]
    MODE -->|No| PROMPT_OFF[Build stateless prompt from current chat history]

    PROMPT --> GROQ[Groq response generation]
    PROMPT_OFF --> GROQ
    GROQ --> WRITE{Memory enabled for chat?}

    WRITE -->|Yes| EXTRACT[Extract issue, environment, resolution, sentiment]
    EXTRACT --> RETAIN[Retain exchange in Hindsight]
    RETAIN --> BANK
    EXTRACT --> DB[Write available structured facts to SQLite]
    RETAIN --> RETURN[Return chat response to React]
    DB --> RETURN
    WRITE -->|No| RETURN

    RETURN --> CUSTOMER[Display answer]
    RETURN --> PANEL_API[Frontend requests GET /memory/{customer_id}]
    PANEL_API --> PANEL_DB[Load customer facts and tickets from SQLite]
    PANEL_API --> PANEL_RECALL[Recall for panel display when Hindsight is configured]
    PANEL_DB --> PANEL[Refresh Live Memory Panel]
    PANEL_RECALL --> PANEL
    CUSTOMER -. A later memory-enabled chat can recall retained context .-> RECALL

    classDef user fill:#10172a,stroke:#42b8ff,color:#f4f7ff,stroke-width:2px
    classDef app fill:#111a2b,stroke:#7657ff,color:#f4f7ff,stroke-width:2px
    classDef memory fill:#10251f,stroke:#27d99a,color:#f4f7ff,stroke-width:2px
    classDef model fill:#21172e,stroke:#ad85ff,color:#f4f7ff,stroke-width:2px
    class C,CUSTOMER user
    class UI,API,ID,MODE,PROMPT,PROMPT_OFF,WRITE,EXTRACT,DB,RETURN,PANEL_API,PANEL_DB,PANEL app
    class RECALL,BANK,RETAIN,PANEL_RECALL memory
    class GROQ model
```

**Memory OFF** skips Hindsight recall in the chat prompt, fact extraction, and Hindsight write-back. The current conversation history is still sent to the model; the chat service uses up to the last 10 valid turns. Separately, the frontend refreshes the Live Memory Panel through `GET /memory/{customer_id}` after a chat response; that endpoint may recall Hindsight for display even when Memory is OFF, and those panel results are not added to the stateless answer.

## 3D-inspired system architecture

The visual layers show how the UI, API, model, memory service, and structured metadata store connect. Hindsight is the persistent-memory layer; SQLite stores the app's structured records.

```mermaid
flowchart TB
    subgraph L1["Layer 1 · Presentation"]
        REACT[React + JavaScript]
        VITE[Vite + Tailwind CSS]
        CHAT[Customer selector · chat · live memory panel]
        REACT --> CHAT
        VITE --> REACT
    end

    subgraph L2["Layer 2 · Application"]
        FASTAPI[FastAPI routes]
        CHAT_SERVICE[Chat orchestration]
        MEMORY_CLIENT[Hindsight client wrapper]
        DATA_LAYER[SQLite data access]
        FASTAPI --> CHAT_SERVICE
        CHAT_SERVICE --> MEMORY_CLIENT
        CHAT_SERVICE --> DATA_LAYER
    end

    subgraph L3["Layer 3 · Intelligence"]
        GROQ[Groq API]
        ANSWER[Support response]
        FACTS[Structured fact extraction]
        GROQ --> ANSWER
        GROQ --> FACTS
    end

    subgraph L4["Layer 4 · Persistent memory"]
        HINDSIGHT[Hindsight service]
        BANKS[Customer-specific memory banks]
        RECALL[Recall]
        RETAIN[Retain]
        HINDSIGHT --> BANKS
        MEMORY_CLIENT --> RECALL
        MEMORY_CLIENT --> RETAIN
        RECALL --> HINDSIGHT
        RETAIN --> HINDSIGHT
    end

    subgraph L5["Layer 5 · Structured metadata"]
        SQLITE[(SQLite database)]
        PROFILES[Customer profiles]
        TICKETS[Support tickets]
        MEMORY_FACTS[Categorized memory facts]
        SQLITE --> PROFILES
        SQLITE --> TICKETS
        SQLITE --> MEMORY_FACTS
    end

    CHAT --> FASTAPI
    CHAT_SERVICE --> GROQ
    CHAT_SERVICE --> RECALL
    CHAT_SERVICE --> RETAIN
    CHAT_SERVICE --> SQLITE
    FACTS --> SQLITE

    classDef presentation fill:#10172a,stroke:#42b8ff,color:#f4f7ff,stroke-width:2px
    classDef application fill:#15172d,stroke:#7657ff,color:#f4f7ff,stroke-width:2px
    classDef intelligence fill:#21172e,stroke:#ad85ff,color:#f4f7ff,stroke-width:2px
    classDef memory fill:#10251f,stroke:#27d99a,color:#f4f7ff,stroke-width:2px
    classDef data fill:#172236,stroke:#7084a6,color:#f4f7ff,stroke-width:2px
    class REACT,VITE,CHAT presentation
    class FASTAPI,CHAT_SERVICE,MEMORY_CLIENT,DATA_LAYER application
    class GROQ,ANSWER,FACTS intelligence
    class HINDSIGHT,BANKS,RECALL,RETAIN memory
    class SQLITE,PROFILES,TICKETS,MEMORY_FACTS data
```

## How memory evolves across conversations

The lifecycle below is an **illustrative scenario**, not a recorded production incident. It shows a customer-confirmed fix; the current extractor can also store suggested workarounds, so a recorded resolution is not automatically verified.

### Stage 01 — First conversation

A customer reports a failing webhook. With memory enabled, the service checks that customer's Hindsight bank, generates a response, extracts available facts, and retains the exchange.

### Stage 02 — Learning

The customer confirms that a configuration change fixed delivery. That confirmation becomes part of the current conversation; memory-enabled extraction can retain the exchange and structured facts for later use.

### Stage 03 — Returning customer

In a later conversation, the customer reports the webhook issue again. Hindsight can return the prior issue and confirmed result so the agent can offer a relevant next step.

```mermaid
sequenceDiagram
    autonumber
    actor Customer
    participant UI as React workspace
    participant API as FastAPI
    participant H as Hindsight
    participant G as Groq
    participant DB as SQLite

    Note over Customer,DB: Illustrative scenario, not real customer data
    Customer->>UI: My webhook integration is failing
    UI->>API: POST /chat with memory enabled
    API->>H: Recall this customer's history
    H-->>API: Relevant memories, if any
    API->>G: Generate support response
    G-->>API: Suggested diagnostic step
    API->>G: Extract issue and available facts as JSON
    G-->>API: Facts, possibly including a suggested resolution
    API->>H: Retain the support exchange
    API->>DB: Save available structured facts
    API-->>UI: Return chat response
    UI->>API: GET /memory/{customer_id} for panel refresh
    API->>DB: Read customer facts and tickets
    API->>H: Recall panel context when configured
    H-->>API: Panel memories, if available
    API-->>UI: Return memory-panel data
    UI-->>Customer: Display response and refreshed panel

    Customer->>UI: Confirms the configuration change fixed delivery
    UI->>API: POST /chat with confirmation and memory enabled
    API->>H: Recall this customer's history
    H-->>API: Prior issue and retained context, if available
    API->>G: Respond using the available context
    G-->>API: Follow-up response
    API->>G: Extract facts from the confirmed exchange
    G-->>API: Structured facts
    API->>H: Retain the exchange
    API->>DB: Save available structured facts
    API-->>UI: Return chat response
    UI->>API: GET /memory/{customer_id} for panel refresh
    API->>H: Recall panel context when configured
    H-->>API: Updated panel memories, if available
    API-->>UI: Return refreshed panel data

    Note over Customer,H: A later memory-enabled chat can recall retained context; panel recall is a separate request.
```

## Memory ON vs Memory OFF

| Stateless · Memory OFF | Memory-aware · Memory ON |
|:--|:--|
| Uses the current chat history sent by the frontend. | Can add relevant Hindsight memories to the response context. |
| Does not inject Hindsight recall into the chat prompt. The independent panel request may still recall for display. | Recalls from the selected customer's bank and adds available context to the prompt. |
| Skips fact extraction and write-back for the chat turn. | Extracts eligible facts and retains the exchange in Hindsight; available structured facts go to SQLite. |
| Starts from the stateless system prompt. | Uses retrieved memories, or a customer-profile fallback when no memories are returned. |

```mermaid
flowchart LR
    subgraph OFF["Memory OFF"]
        C0[Customer] --> API0[FastAPI]
        API0 --> G0[Groq]
        G0 --> R0[Response]
    end
    subgraph ON["Memory ON"]
        C1[Customer] --> API1[FastAPI]
        API1 --> H1[Hindsight recall]
        H1 --> G1[Groq response + fact extraction]
        G1 --> R1[Response]
        G1 --> H2[Hindsight retain]
        G1 --> S1[(SQLite facts)]
    end
```

This comparison covers the chat-generation path. After a response, the frontend separately calls `GET /memory/{customer_id}` to refresh the panel; that read may recall Hindsight for display in either mode, but its results are not added to a Memory OFF answer.

Memory provides additional context; it does not guarantee answer accuracy, prevent all repeated questions, or verify suggested solutions.

## Tom and Jerry agent collaboration

Tom and Jerry are a **separate Band.ai demo pair**, not the MemorySupport customer-support agent and not part of the Hindsight customer-memory flow. Both use `PydanticAIAdapter` in the `tom-jerry-agents/` project. Tom's character prompt tells him to look up Jerry as a peer and invite him to the Band conversation; Jerry participates in that shared conversation.

```mermaid
flowchart LR
    USER[You add Tom to a Band chat] --> TOM[Tom agent]
    TOM --> LOOKUP[Find Jerry with Band peer tools]
    LOOKUP --> INVITE[Invite Jerry to the shared chat]
    INVITE --> JERRY[Jerry agent replies]
    TOM <--> CHAT[(Shared Band conversation)]
    JERRY <--> CHAT
```

Before starting the pair, configure `tom-jerry-agents/.env` with the Band REST and WebSocket URLs plus an OpenAI API key. Place your private `agent_config.yaml` (Tom and Jerry agent IDs and keys) in that folder. Both files are intentionally excluded from Git. To provision a new pair, follow the [Band.ai Codex bootstrap guide](https://github.com/band-ai/add-band/blob/main/codex/bootstrap-prompt.md).

Start them in separate terminals:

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

When both are connected, open [Band.ai](https://app.band.ai/), start a chat, add Tom, then send `@Tom catch jerry`.

## Technology stack

| Layer | Verified implementation |
|:--|:--|
| Web interface | React 18, JavaScript, Vite 5, Tailwind CSS 4, and Lucide React. |
| Backend API | Python and FastAPI, served locally with Uvicorn. |
| Language model | Groq API for support responses and JSON-mode fact extraction. |
| Persistent memory | Hindsight Python client with customer-specific bank IDs and recall/retain operations. |
| Structured data | SQLite for customer profiles, support tickets, and memory facts. |
| Agent-pair example | Band SDK, Pydantic AI adapter, `uv`, and an OpenAI-compatible model configuration. |

## Project roadmap

This timeline separates capabilities visible in the repository from possible follow-up work. “Implemented” reflects the current source tree; planned items are not present as product features.

```mermaid
flowchart LR
    subgraph DONE["Implemented in this repository"]
        FOUNDATION[FastAPI + SQLite foundation] --> MEMORY[Hindsight recall + retain]
        MEMORY --> SEED[Synthetic customer and ticket data]
        SEED --> GROQ[Groq response + fact extraction]
        GROQ --> UI[React support workspace]
        UI --> PANEL[Live memory panel + ON/OFF comparison]
        PANEL --> DOCS[README and local setup guide]
    end

    subgraph NEXT["Possible future work · not implemented"]
        AUTH[Authentication and access controls] --> TESTS[Automated test suite]
        TESTS --> OBS[Operational monitoring]
        OBS --> PROD[Production deployment configuration]
    end

    DOCS -. Future iteration .-> AUTH
```

## Quick start

### 1. Configure the backend

Copy the root example file to `backend/.env`.

**Windows PowerShell**

```powershell
Copy-Item .env.example backend/.env
```

**macOS / Linux / Git Bash**

```bash
cp .env.example backend/.env
```

Add your own keys to `backend/.env`:

```dotenv
HINDSIGHT_API_KEY=your_hindsight_api_key
HINDSIGHT_BASE_URL=https://api.hindsight.vectorize.io
GROQ_API_KEY=your_groq_api_key

# Optional; defaults to ./memorysupport.db when omitted
DATABASE_PATH=./memorysupport.db
```

Keep real keys in local environment files. Never add them to README or source code.

### 2. Install and start the backend

In terminal 1, from the repository root:

```bash
cd backend
python -m pip install -r requirements.txt
python seed_data.py
python -m uvicorn main:app --reload --port 8000
```

`python seed_data.py` seeds the five synthetic profiles and their ticket history. The FastAPI startup hook also seeds data if the SQLite customer table is empty.

- API base: [http://localhost:8000](http://localhost:8000)
- Interactive API docs: [http://localhost:8000/docs](http://localhost:8000/docs)

### 3. Install and start the frontend

In terminal 2, from the repository root:

```bash
cd frontend
npm install
npm run dev
```

Open **[http://localhost:5173](http://localhost:5173)**. The Vite development server proxies `/api` requests to `http://localhost:8000`.

## API reference

These are the routes implemented in `backend/main.py`.

| Method | Endpoint | Expected function |
|:--|:--|:--|
| `GET` | [`/health`](http://localhost:8000/health) | Reports service status and whether Hindsight and Groq are configured. This is a configuration check, not a provider connectivity test. |
| `GET` | [`/customers`](http://localhost:8000/customers) | Returns customer profiles from SQLite. |
| `POST` | `/chat` | Processes a support turn with customer ID, message, chat history, and a memory flag. |
| `GET` | `/memory/{customer_id}` | Returns the customer's structured memory-panel data and Hindsight recall results. |
| `POST` | `/seed` | Re-seeds the synthetic customer and ticket data. |

Example `POST /chat` request:

```json
{
  "customer_id": "cust_daniel",
  "message": "Can you check the PDF export issue?",
  "history": [],
  "memory_enabled": true
}
```

OpenAPI documentation is served by FastAPI at [http://localhost:8000/docs](http://localhost:8000/docs) while the backend is running.

## Project structure

```text
memorysupport/
├── backend/
│   ├── main.py                         # FastAPI routes and app startup
│   ├── chat_service.py                 # Chat, recall, and memory write-back
│   ├── hindsight_client_wrapper.py     # Hindsight SDK wrapper
│   ├── llm_client.py                   # Groq responses and fact extraction
│   ├── database.py                     # SQLite schema and data access
│   ├── seed_data.py                    # Synthetic customers and tickets
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx                     # React support workspace
│   │   ├── index.css                   # Frontend styles
│   │   └── main.jsx                    # React entry point
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.js                  # Port 5173 and /api proxy
├── tom-jerry-agents/
│   ├── tom_agent.py                    # Tom's Band agent
│   ├── jerry_agent.py                  # Jerry's Band agent
│   ├── characters.py                   # Shared character prompts
│   └── pyproject.toml                  # Pydantic AI / Band SDK dependencies
├── .env.example                        # Backend environment template
├── .gitignore                          # Excludes local keys, databases, and build output
└── README.md
```

## Security and limitations

- **Secrets:** backend API keys belong in `backend/.env`. Band agent credentials belong in `tom-jerry-agents/agent_config.yaml`; agent settings belong in `tom-jerry-agents/.env`. The repository `.gitignore` excludes these files.
- **Synthetic data:** the bundled customer identities and support history are demonstration data, not real customer records.
- **Customer banks:** the wrapper derives a Hindsight bank ID as `memorysupport-{customer_id}`. This is application-level customer separation; validate authorization and tenant boundaries before using real accounts.
- **External services:** live recall and model responses require the configured Hindsight and Groq services, valid credentials, and network access. The `/health` endpoint reports whether credentials were configured; it does not verify a successful remote request.
- **Local demo:** the API currently has no authentication and allows requests from all CORS origins. Add authentication, authorization, stricter CORS, secrets management, and deployment controls before exposing it to real users.
- **Recorded resolutions:** extracted “resolution” facts can include a suggested workaround; the app does not independently verify that every recorded resolution worked.
- **Generated data:** SQLite is local structured storage; Hindsight is the external persistent-memory service. Keep backups and retention requirements in mind before adapting the demo to real data.

## Demo instructions

1. Start the backend and frontend using [Quick start](#quick-start).
2. Select one of the five synthetic customer profiles.
3. Keep Memory ON and use the suggested prompt or ask about a previous ticket.
4. Inspect recalled context and customer facts in the Live Memory panel.
5. Send a follow-up; memory-enabled exchanges can be written back for a later recall.
6. Switch Memory OFF and compare the stateless system prompt with the current chat history.
7. To see the separate agent-pair demo, start Tom and Jerry as described in [Tom and Jerry agent collaboration](#tom-and-jerry-agent-collaboration).

## Future improvements

These are possible next steps, not features currently implemented:

- Add authentication and role-based access for support users.
- Add automated coverage for chat, memory, and customer isolation paths.
- Track service connectivity and request-level errors beyond configuration status.
- Add audit, retention, and deletion controls for customer memory.
- Add production deployment configuration, observability, and rate limiting.
- Add analytics only when backed by actual persisted metrics.

## Credits and official documentation

- [Hindsight documentation](https://hindsight.ai/oss/). The API base configured by this project is `https://api.hindsight.vectorize.io`.
- [Groq Console](https://console.groq.com/) · [Groq documentation](https://console.groq.com/docs)
- [FastAPI documentation](https://fastapi.tiangolo.com/)
- [React documentation](https://react.dev/) · [Vite documentation](https://vite.dev/) · [Tailwind CSS documentation](https://tailwindcss.com/)
- [SQLite documentation](https://www.sqlite.org/docs.html)
- [Pydantic AI documentation](https://ai.pydantic.dev/)
- [Band.ai](https://app.band.ai/) · [Band.ai Codex bootstrap guide](https://github.com/band-ai/add-band/blob/main/codex/bootstrap-prompt.md)
- [MemorySupport source repository](https://github.com/sumanth-bandla/memorysupport-ai)

No screenshot or animated asset is included in the repository, so the README uses GitHub-rendered Mermaid diagrams rather than unverified image links or fake animations.

## Closing statement

MemorySupport demonstrates a practical AI support loop: identify a customer, retrieve relevant context, generate a response, and retain useful facts for a future conversation. Its diagrams are static GitHub visuals; the memory and chat flows themselves are implemented in the local app.
