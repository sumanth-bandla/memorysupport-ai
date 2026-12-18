"""Jerry the mouse agent (Pydantic AI)."""

from __future__ import annotations

import asyncio
import logging
import os

from dotenv import load_dotenv


from characters import generate_jerry_prompt

from band import Agent, configure_logging
from band.adapters import PydanticAIAdapter, PydanticAIAdapterConfig

configure_logging(logging.INFO)
logger = logging.getLogger(__name__)


async def main() -> None:
    load_dotenv()

    # Load Jerry's credentials from agent_config.yaml
    # Create adapter with Jerry's character prompt
    adapter = PydanticAIAdapter(
        PydanticAIAdapterConfig(
            model="openai:gpt-6-luna", custom_section=generate_jerry_prompt("Jerry")
        )
    )

    logger.info("Jerry is cozy in his hole, watching for Tom...")
    async with Agent.from_config(
        "jerry_agent",
        adapter=adapter,
    ) as agent:
        await agent.run_forever()


if __name__ == "__main__":
    asyncio.run(main())
