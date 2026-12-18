"""
FastAPI Backend for MemorySupport.

Endpoints:
- GET  /health
- GET  /customers
- POST /chat
- GET  /memory/{customer_id}
- POST /seed
"""

import logging
from typing import Any, Dict, List, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

load_dotenv()

from chat_service import process_chat_message
from database import (
    get_customer,
    get_customer_facts,
    get_customer_tickets,
    init_db,
    list_customers,
)
from hindsight_client_wrapper import MemoryClient
from llm_client import LLMClient
from seed_data import seed_all

logging.basicConfig(level=logging.INFO)

app = FastAPI(
    title="MemorySupport API",
    description="AI Customer Support Agent with Persistent Hindsight Memory",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

memory_client = MemoryClient()
llm_client = LLMClient()


class ChatTurn(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    customer_id: str
    message: str
    history: List[ChatTurn] = Field(default_factory=list)
    memory_enabled: bool = True


@app.on_event("startup")
def on_startup() -> None:
    init_db()
    if not list_customers():
        seed_all(memory_client)


@app.get("/health")
def health() -> Dict[str, Any]:
    return {
        "status": "ok",
        "hindsight_configured": memory_client.is_configured,
        "groq_configured": llm_client.is_configured,
    }


@app.get("/customers")
def get_customers() -> Dict[str, Any]:
    return {"customers": list_customers()}


@app.post("/seed")
def seed_endpoint() -> Dict[str, Any]:
    return seed_all(memory_client)


@app.get("/memory/{customer_id}")
def get_memory(customer_id: str, query: Optional[str] = None) -> Dict[str, Any]:
    customer = get_customer(customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    facts = get_customer_facts(customer_id)
    tickets = get_customer_tickets(customer_id)

    hindsight_memories: List[Dict[str, str]] = []
    if memory_client.is_configured:
        recall_query = query or f"{customer['name']} {customer['company']} issues environment resolutions"
        recall_res = memory_client.recall(customer_id=customer_id, query=recall_query)
        hindsight_memories = recall_res.get("memories", [])

    return {
        "customer": customer,
        "past_issues": [f["fact"] for f in facts if f["category"] == "past_issue"],
        "environment_details": [f["fact"] for f in facts if f["category"] == "environment"],
        "resolutions": [f["fact"] for f in facts if f["category"] == "resolution"],
        "sentiment": customer["sentiment"],
        "tickets": tickets,
        "hindsight_memories": hindsight_memories,
        "hindsight_configured": memory_client.is_configured,
    }


@app.post("/chat")
def chat_endpoint(req: ChatRequest) -> Dict[str, Any]:
    try:
        history_dicts = [{"role": t.role, "content": t.content} for t in req.history]
        result = process_chat_message(
            customer_id=req.customer_id,
            message=req.message,
            history=history_dicts,
            memory_enabled=req.memory_enabled,
            memory_client=memory_client,
            llm_client=llm_client,
        )
        return result
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
