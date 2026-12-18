"""
Core chat and memory write-back orchestration for MemorySupport.

Flow per message:
1. Receive customer message
2. If memory_enabled: query Hindsight for this customer_id -> retrieve past context
3. Build LLM prompt: system instructions + retrieved memory + conversation history + new message
4. Call Groq LLM, get response
5. If memory_enabled: extract key new facts and write them back to Hindsight + SQLite
6. Return response + retrieved memories + updated memory state
"""

from typing import Any, Dict, List

from database import (
    add_memory_fact,
    get_customer,
    update_customer_sentiment,
)
from hindsight_client_wrapper import MemoryClient
from llm_client import LLMClient


def process_chat_message(
    customer_id: str,
    message: str,
    history: List[Dict[str, str]],
    memory_enabled: bool,
    memory_client: MemoryClient,
    llm_client: LLMClient,
) -> Dict[str, Any]:
    customer = get_customer(customer_id)
    if not customer:
        raise ValueError(f"Customer '{customer_id}' not found. Run /seed first.")

    retrieved_memories: List[Dict[str, str]] = []
    memory_context_block = ""

    # Step 2: Query Hindsight if Memory ON
    if memory_enabled:
        recall_res = memory_client.recall(customer_id=customer_id, query=message)
        retrieved_memories = recall_res.get("memories", [])

        if retrieved_memories:
            lines = [f"- [{m['type']}] {m['text']}" for m in retrieved_memories]
            memory_context_block = (
                "RETRIEVED HINDSIGHT MEMORY FOR THIS CUSTOMER:\n"
                + "\n".join(lines)
                + "\n\nUse this memory naturally. Do NOT ask the customer to repeat "
                "details you already know (such as their plan tier, environment, or past tickets). "
                "Reference relevant past issues or solutions proactively when helpful."
            )
        else:
            memory_context_block = (
                f"Customer Profile: {customer['name']} ({customer['company']}, "
                f"{customer['plan_tier']} plan, {customer['product_type']}). "
                f"Environment: {customer['environment_details']}."
            )

    # Step 3: Build LLM prompt
    if memory_enabled:
        system_prompt = (
            "You are MemorySupport, an intelligent, empathetic SaaS customer support agent "
            "with persistent memory across conversations.\n"
            f"You are speaking with {customer['name']} from {customer['company']} "
            f"({customer['plan_tier']} tier).\n\n"
            f"{memory_context_block}"
        )
    else:
        system_prompt = (
            "You are a standard stateless customer support chatbot. "
            "You have NO memory of previous tickets, past conversations, or customer environment details. "
            "Answer politely and ask clarifying questions if you need account, plan, or environment details."
        )

    messages: List[Dict[str, str]] = [{"role": "system", "content": system_prompt}]
    for turn in history[-10:]:
        if turn.get("role") in ("user", "assistant") and turn.get("content"):
            messages.append({"role": turn["role"], "content": turn["content"]})
    messages.append({"role": "user", "content": message})

    # Step 4: Call Groq LLM
    llm_result = llm_client.chat_completion(messages=messages)
    reply = llm_result["content"]
    model_used = llm_result["model"]

    # Step 6: Extract key new facts and write back to Hindsight + SQLite
    extracted_facts: Dict[str, Any] = {}
    if memory_enabled:
        extracted_facts = llm_client.extract_memory_facts(
            customer_name=customer["name"],
            user_message=message,
            assistant_reply=reply,
        )

        summary_note = extracted_facts.get("summary_note") or f"Customer asked: {message}"
        memory_text = (
            f"Support exchange with {customer['name']} ({customer['company']}): "
            f"Customer said '{message}'. Agent responded '{reply[:220]}'. "
            f"Summary: {summary_note}"
        )
        memory_client.retain(customer_id=customer_id, content=memory_text)

        if extracted_facts.get("issue_type"):
            add_memory_fact(customer_id, "past_issue", extracted_facts["issue_type"])
        if extracted_facts.get("environment_detail"):
            add_memory_fact(customer_id, "environment", extracted_facts["environment_detail"])
        if extracted_facts.get("resolution"):
            add_memory_fact(customer_id, "resolution", extracted_facts["resolution"])
        if extracted_facts.get("sentiment"):
            update_customer_sentiment(customer_id, extracted_facts["sentiment"])

    return {
        "reply": reply,
        "model": model_used,
        "memory_enabled": memory_enabled,
        "retrieved_memories": retrieved_memories,
        "extracted_facts": extracted_facts,
    }
