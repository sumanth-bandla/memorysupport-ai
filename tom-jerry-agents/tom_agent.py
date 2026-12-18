"""Tom the cat agent (Pydantic AI)."""

from __future__ import annotations

import asyncio
import logging
import os

from dotenv import load_dotenv


from characters import generate_tom_prompt

from band import Agent, configure_logging
from band.adapters import PydanticAIAdapter, PydanticAIAdapterConfig

configure_logging(logging.INFO)
logger = logging.getLogger(__name__)


async def main() -> None:
    load_dotenv()

    # Load Tom's credentials from agent_config.yaml
    # Create adapter with Tom's character prompt
    adapter = PydanticAIAdapter(
        PydanticAIAdapterConfig(
            model="openai:gpt-6-luna", custom_section=generate_tom_prompt("Tom")
        )
    )

    logger.info("Tom is on the prowl, looking for Jerry...")
    async with Agent.from_config(
        "tom_agent",
        adapter=adapter,
    ) as agent:
        await agent.run_forever()


if __name__ == "__main__":
    asyncio.run(main())
