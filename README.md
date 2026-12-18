# MemorySupport — Persistent AI Customer Support Agent

**MemorySupport** demonstrates how an AI customer support agent becomes visibly smarter over time when backed by **Hindsight** (persistent memory by Vectorize) compared to a stateless chatbot.

## How Hindsight Memory Works

1. **Per-Customer Memory Banks**: Each customer is assigned an isolated Hindsight bank (`memorysupport-{customer_id}`).
2. **Pre-Seeded Ticket History**: Before the demo starts, 5 synthetic SaaS customers and their 2–3 past support tickets are retained into Hindsight via `client.retain(bank_id=..., content=...)`.
3. **Retrieval (`recall`)**: When a customer sends a message with **Memory ON**, the backend queries `client.recall(bank_id=..., query=message)` and injects the retrieved memories into the Groq LLM system prompt.
4. **Write-Back (`retain`)**: After each response, key facts (issue type, environment details, resolution, sentiment) are extracted via Groq JSON mode and written back to Hindsight (`client.retain(...)`) and SQLite, immediately updating the **Live Memory Panel**.
5. **Before/After Demo Toggle**: Switching **Memory OFF** bypasses Hindsight so you can contrast a generic stateless chatbot with a memory-aware agent.

## Project Structure

```
memorysupport/
├── .env.example
├── README.md
├── backend/
│   ├── main.py                      # FastAPI app & endpoints (/chat, /memory/{id}, /seed)
│   ├── hindsight_client_wrapper.py  # Official Hindsight SDK wrapper (retain & recall)
│   ├── llm_client.py                # Groq client (openai/gpt-oss-120b + qwen/qwen3-32b fallback)
│   ├── chat_service.py              # Chat & memory write-back orchestration
│   ├── database.py                  # SQLite metadata & structured memory store
│   ├── seed_data.py                 # 5 synthetic customers + realistic SaaS tickets
│   └── requirements.txt
└── frontend/
    ├── package.json
    ├── vite.config.js
    └── src/App.jsx                  # React + Tailwind UI (Customer Selector, Chat, Live Memory Panel)
```

## Setup & Running Locally

### 1. Configure Environment Variables
Copy `.env.example` to `.env` in `memorysupport/backend/.env` (or `memorysupport/.env`) and add your keys:
```bash
HINDSIGHT_API_KEY=your_hindsight_api_key
HINDSIGHT_BASE_URL=https://api.hindsight.vectorize.io
GROQ_API_KEY=your_groq_api_key
```

### 2. Start the Backend (FastAPI)
```bash
cd backend
pip install -r requirements.txt
python seed_data.py
uvicorn main:app --reload --port 8000
```

### 3. Start the Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.
