"""
Hindsight (Vectorize) Memory Client Wrapper.

Uses the official `hindsight-client` SDK:
- `client.retain(bank_id=..., content=...)` to store memories
- `client.recall(bank_id=..., query=...)` to retrieve relevant memories
Docs: https://hindsight.vectorize.io/
"""

import logging
import os
from typing import Any, Dict, List, Optional

logger = logging.getLogger(__name__)

try:
    from hindsight_client import Hindsight
except ImportError:
    Hindsight = None
    logger.warning("hindsight-client package not installed. Run: pip install hindsight-client")


class MemoryClient:
    """Wrapper around the official Hindsight SDK for per-customer memory banks."""

    def __init__(self) -> None:
        self.api_key = os.getenv("HINDSIGHT_API_KEY", "").strip()
        self.base_url = os.getenv("HINDSIGHT_BASE_URL", "https://api.hindsight.vectorize.io").strip()
        self._client: Optional[Any] = None

        if Hindsight is not None and self.api_key:
            try:
                self._client = Hindsight(base_url=self.base_url, api_key=self.api_key)
                logger.info("Hindsight client initialized (base_url=%s)", self.base_url)
            except Exception as exc:
                logger.error("Failed to initialize Hindsight client: %s", exc)
        else:
            logger.warning("Hindsight client not active (missing API key or package).")

    @property
    def is_configured(self) -> bool:
        return self._client is not None

    @staticmethod
    def _bank_id(customer_id: str) -> str:
        """Each customer gets an isolated Hindsight memory bank."""
        return f"memorysupport-{customer_id}"

    def retain(self, customer_id: str, content: str) -> Dict[str, Any]:
        """Store a memory entry into the customer's Hindsight bank."""
        if not self._client:
            return {
                "success": False,
                "error": "Hindsight client is not configured (check HINDSIGHT_API_KEY).",
            }

        bank_id = self._bank_id(customer_id)
        try:
            response = self._client.retain(bank_id=bank_id, content=content)
            return {"success": True, "bank_id": bank_id, "response": str(response)}
        except Exception as exc:
            logger.error("Hindsight retain failed for %s: %s", bank_id, exc)
            return {"success": False, "bank_id": bank_id, "error": str(exc)}

    def recall(self, customer_id: str, query: str) -> Dict[str, Any]:
        """Retrieve relevant memories from the customer's Hindsight bank."""
        if not self._client:
            return {
                "success": False,
                "memories": [],
                "error": "Hindsight client is not configured (check HINDSIGHT_API_KEY).",
            }

        bank_id = self._bank_id(customer_id)
        try:
            result = self._client.recall(bank_id=bank_id, query=query)
            memories: List[Dict[str, str]] = []
            for item in getattr(result, "results", []) or []:
                memories.append(
                    {
                        "type": str(getattr(item, "type", "memory")),
                        "text": str(getattr(item, "text", "")),
                    }
                )
            return {"success": True, "bank_id": bank_id, "memories": memories}
        except Exception as exc:
            logger.error("Hindsight recall failed for %s: %s", bank_id, exc)
            return {"success": False, "bank_id": bank_id, "memories": [], "error": str(exc)}
