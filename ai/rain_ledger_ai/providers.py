"""Server-side OpenAI-compatible narration adapter; credentials never reach the browser."""

from __future__ import annotations

import asyncio
import json
import os
import urllib.error
import urllib.request
from collections.abc import Mapping
from typing import Any


class OpenAICompatibleNarrationProvider:
    """Calls a configured chat-completions endpoint using server-side environment secrets."""

    def __init__(
        self,
        *,
        endpoint: str,
        api_key: str,
        model: str,
        timeout: float = 30.0,
    ) -> None:
        if not endpoint.startswith("https://"):
            raise ValueError("The model endpoint must use HTTPS")
        if not api_key.strip() or not model.strip():
            raise ValueError("API key and model are required")
        self._endpoint = endpoint
        self._api_key = api_key
        self._model = model
        self._timeout = timeout

    async def narrate(self, context: Mapping[str, object]) -> str:
        return await asyncio.to_thread(self._request, context)

    def _request(self, context: Mapping[str, object]) -> str:
        instruction = str(context.get("instruction", "Narrate only supplied facts."))
        payload = {
            "model": self._model,
            "temperature": 0.4,
            "messages": [
                {"role": "system", "content": instruction},
                {
                    "role": "user",
                    "content": json.dumps(dict(context), ensure_ascii=False),
                },
            ],
        }
        request = urllib.request.Request(
            self._endpoint,
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Authorization": f"Bearer {self._api_key}",
                "Content-Type": "application/json",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(request, timeout=self._timeout) as response:
                result: dict[str, Any] = json.loads(response.read(1_000_000))
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as error:
            raise RuntimeError("The configured narration provider is unavailable.") from error
        try:
            content = result["choices"][0]["message"]["content"]
        except (KeyError, IndexError, TypeError) as error:
            raise RuntimeError(
                "The narration provider returned an unsupported response."
            ) from error
        if not isinstance(content, str) or not content.strip():
            raise RuntimeError("The narration provider returned empty narration.")
        return content.strip()


def configured_narration_provider() -> OpenAICompatibleNarrationProvider | None:
    endpoint = os.environ.get("RAIN_LEDGER_LLM_ENDPOINT", "").strip()
    api_key = os.environ.get("RAIN_LEDGER_LLM_API_KEY", "").strip()
    model = os.environ.get("RAIN_LEDGER_LLM_MODEL", "").strip()
    if not (endpoint and api_key and model):
        return None
    return OpenAICompatibleNarrationProvider(endpoint=endpoint, api_key=api_key, model=model)
