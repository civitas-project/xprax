"""NDJSON v1 framing shared by the CLI, Studio and MCP projections."""

from __future__ import annotations

import json
from collections.abc import Callable
from typing import Any

from .domain import SCHEMA_VERSION, EvaluationResult

Event = dict[str, Any]


def _encode_event(run_id: str, seq: int, event: Event) -> str:
    return json.dumps(
        {"schemaVersion": SCHEMA_VERSION, "runId": run_id, "seq": seq, **event},
        separators=(",", ":"),
        ensure_ascii=False,
    )


def encode(result: EvaluationResult) -> str:
    events: list[Event] = [
        {"type": "started", "target": result.target, "root": result.root},
        *(
            {"type": "finding", "finding": finding.to_dict()}
            for finding in result.findings
        ),
        *({"type": "gap", "gap": gap.to_dict()} for gap in result.gaps),
        {"type": "progress", "phase": "evaluated", "checked": result.checked},
        {"type": "finished", "summary": result.summary, "exit": result.exit},
    ]
    return "".join(
        _encode_event(result.run_id, seq, event) + "\n"
        for seq, event in enumerate(events)
    )


class Writer:
    """Incremental encoder: each record is written and flushed as it exists."""

    def __init__(self, run_id: str, write: Callable[[str], None]) -> None:
        self.run_id = run_id
        self.write = write
        self.seq = 0

    def event(self, event: Event) -> None:
        self.write(_encode_event(self.run_id, self.seq, event))
        self.seq += 1

    def finish(self, result: EvaluationResult) -> None:
        self.event({"type": "finished", "summary": result.summary, "exit": result.exit})


def read(text: str) -> dict[str, Any]:
    events: list[Event] = []
    for index, line in enumerate(text.split("\n")):
        if not line.strip():
            continue
        try:
            event = json.loads(line)
        except json.JSONDecodeError:
            return {
                "complete": False,
                "reason": f"malformed record at line {index + 1}",
                "events": events,
            }
        if (
            not isinstance(event, dict)
            or event.get("schemaVersion") != SCHEMA_VERSION
            or not isinstance(event.get("runId"), str)
            or not isinstance(event.get("seq"), int)
            or isinstance(event.get("seq"), bool)
            or not isinstance(event.get("type"), str)
        ):
            return {
                "complete": False,
                "reason": f"malformed record at line {index + 1}",
                "events": events,
            }
        if events:
            last = events[-1]
            if event["runId"] != events[0]["runId"]:
                return {"complete": False, "reason": "mixed runs", "events": events}
            if event["type"] == "finished" and any(
                item["type"] == "finished" for item in events
            ):
                return {
                    "complete": False,
                    "reason": "duplicate completion",
                    "events": events,
                }
            if any(item["type"] == "finished" for item in events):
                return {
                    "complete": False,
                    "reason": f"record after finished at line {index + 1}",
                    "events": events,
                }
            if event["seq"] != last["seq"] + 1:
                return {
                    "complete": False,
                    "reason": "missing sequence",
                    "events": events,
                }
        elif event["seq"] != 0:
            return {"complete": False, "reason": "missing sequence", "events": events}
        events.append(event)
    if not events:
        return {"complete": False, "reason": "empty stream", "events": events}
    if events[-1]["type"] != "finished":
        return {"complete": False, "reason": "truncated stream", "events": events}
    return {"complete": True, "events": events}


def reassemble(events: list[Event]) -> Event:
    finished = next((event for event in events if event["type"] == "finished"), None)
    return {
        "findings": [
            event["finding"] for event in events if event["type"] == "finding"
        ],
        "gaps": [event["gap"] for event in events if event["type"] == "gap"],
        "summary": finished.get("summary") if finished else None,
        "exit": finished.get("exit") if finished else None,
    }


def projection(result: EvaluationResult) -> Event:
    return {
        "findings": [finding.to_dict() for finding in result.findings],
        "gaps": [gap.to_dict() for gap in result.gaps],
        "summary": result.summary,
        "exit": result.exit,
    }
