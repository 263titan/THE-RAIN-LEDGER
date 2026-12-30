"""Tests for safe configuration of external narration providers."""

from __future__ import annotations

import unittest
from unittest.mock import patch

from rain_ledger_ai.providers import (
    OpenAICompatibleNarrationProvider,
    configured_narration_provider,
)


class NarrationProviderTests(unittest.TestCase):
    def test_provider_requires_https(self) -> None:
        with self.assertRaises(ValueError):
            OpenAICompatibleNarrationProvider(
                endpoint="http://example.test/v1/chat/completions",
                api_key="test-key",
                model="test-model",
            )

    def test_provider_requires_credentials_and_model(self) -> None:
        with patch.dict(
            "os.environ",
            {
                "RAIN_LEDGER_LLM_ENDPOINT": "",
                "RAIN_LEDGER_LLM_API_KEY": "",
                "RAIN_LEDGER_LLM_MODEL": "",
            },
        ):
            self.assertIsNone(configured_narration_provider())

    def test_provider_requires_all_configuration_values(self) -> None:
        with patch.dict(
            "os.environ",
            {
                "RAIN_LEDGER_LLM_ENDPOINT": "https://example.test/v1/chat/completions",
                "RAIN_LEDGER_LLM_API_KEY": "test-key",
                "RAIN_LEDGER_LLM_MODEL": "",
            },
        ):
            self.assertIsNone(configured_narration_provider())


if __name__ == "__main__":
    unittest.main()
