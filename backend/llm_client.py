"""
Groq LLM Client with retry and model fallback logic.

Primary model: openai/gpt-oss-120b
Fallback model: qwen/qwen3-32b
"""

import json
import logging
import os
import time
from typing import Any, Dict, List, Optional

from groq import Groq

logger = logging.getLogger(__name__)

PRIMARY_MODEL = "openai/gpt-oss-120b"
FALLBACK_MODEL = "qwen/qwen3-32b"


class LLMClient:
    """Wrapper around Groq SDK with retries and fallback model support."""

    def __init__(self) -> None:
        self.api_key = os.getenv("GROQ_API_KEY", "").strip()
        self._client: Optional[Groq] = Groq(api_key=self.api_key) if self.api_key else None
        if not self._client:
            logger.warning("GROQ_API_KEY is not set. LLM calls will fail until configured.")

    @property
    def is_configured(self) -> bool:
        return self._client is not None

    def chat_completion(
        self,
        messages: List[Dict[str, str]],
        temperature: float = 0.4,
        max_tokens: int = 800,
        json_mode: bool = False,
    ) -> Dict[str, Any]:
        """
        Call Groq chat completions with retry + fallback to qwen/qwen3-32b.
        Returns {"content": str, "model": str}.
        """
        if not self._client:
            raise RuntimeError("GROQ_API_KEY is not configured in environment variables.")

        models_to_try = [PRIMARY_MODEL, FALLBACK_MODEL]
        last_error: Optional[Exception] = None

        for model in models_to_try:
            for attempt in range(2):
                try:
                    kwargs: Dict[str, Any] = {
                        "model": model,
                        "messages": messages,
                        "temperature": temperature,
                        "max_tokens": max_tokens,
                    }
                    if json_mode:
                        kwargs["response_format"] = {"type": "json_object"}

                    completion = self._client.chat.completions.create(**kwargs)
                    content = completion.choices[0].message.content or ""
                    return {"content": content.strip(), "model": model}
                except Exception as exc:
                    last_error = exc
                    logger.warning(
                        "Groq call failed (model=%s, attempt=%d): %s",
                        model,
                        attempt + 1,
                        exc,
                    )
                    time.sleep(0.6 * (attempt + 1))

        raise RuntimeError(f"All Groq model attempts failed: {last_error}")

    def extract_memory_facts(
        self,
        customer_name: str,
        user_message: str,
        assistant_reply: str,
    ) -> Dict[str, Any]:
        """
        Extract structured facts from a support exchange for Hindsight write-back
        and the Live Memory Panel.
        """
        prompt = (
            "You are a memory extraction engine for a SaaS customer support system.\n"
            f"Customer: {customer_name}\n"
            f"Customer message: {user_message}\n"
            f"Agent reply: {assistant_reply}\n\n"
            "Extract concise, factual updates from this exchange in JSON format with keys:\n"
            '- "issue_type": short string describing the issue (or null if none)\n'
            '- "environment_detail": any new OS/SDK/plan/browser/product detail mentioned (or null)\n'
            '- "resolution": any solution/workaround suggested or confirmed working (or null)\n'
            '- "sentiment": one of "Frustrated", "Concerned", "Neutral", "Satisfied"\n'
            '- "summary_note": one concise sentence summarizing what to remember for future tickets\n'
        )
        try:
            res = self.chat_completion(
                messages=[
                    {"role": "system", "content": "Return valid JSON only."},
                    {"role": "user", "content": prompt},
                ],
                temperature=0.1,
                max_tokens=300,
                json_mode=True,
            )
            return json.loads(res["content"])
        except Exception as exc:
            logger.warning("Structured memory extraction failed, using fallback: %s", exc)
            return {
                "issue_type": None,
                "environment_detail": None,
                "resolution": None,
                "sentiment": "Neutral",
                "summary_note": f"Customer said: {user_message[:120]}",
            }
