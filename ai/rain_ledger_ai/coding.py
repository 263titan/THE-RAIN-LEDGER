"""Human-in-the-loop coding plans and patch proposals for the repository."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Protocol


@dataclass(frozen=True, slots=True)
class ProposedFileChange:
    path: str
    rationale: str
    unified_diff: str

    def __post_init__(self) -> None:
        normalized = self.path.replace("\\", "/")
        if normalized.startswith("/") or ".." in normalized.split("/"):
            raise ValueError("file path must remain inside the repository")
        if not normalized or not self.unified_diff.strip():
            raise ValueError("path and a non-empty unified diff are required")


@dataclass(frozen=True, slots=True)
class CodingPlan:
    summary: str
    steps: tuple[str, ...]
    changes: tuple[ProposedFileChange, ...] = ()
    requires_human_approval: bool = True


class CodingPlanner(Protocol):
    async def plan(self, task: str, repository_context: str) -> CodingPlan: ...


class CodingAgent:
    """Creates plans; it cannot execute shell commands or commit files."""

    def __init__(self, planner: CodingPlanner | None = None) -> None:
        self._planner = planner

    async def plan(self, task: str, repository_context: str = "") -> CodingPlan:
        if not task.strip():
            raise ValueError("task cannot be empty")
        if self._planner is None:
            return CodingPlan(
                summary=f"Implementation plan: {task.strip()}",
                steps=(
                    "Inspect the relevant source files and existing tests.",
                    "Design the smallest change that preserves schema and canon contracts.",
                    "Prepare a patch and add focused regression tests.",
                    "Run formatting, lint, type and test checks.",
                    "Request human approval before applying or merging changes.",
                ),
            )
        result = await self._planner.plan(task, repository_context)
        if not result.requires_human_approval:
            raise ValueError("coding plans must require human approval")
        return result
