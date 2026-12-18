"""NDJSON v1 framing and real streaming under a controlled barrier."""

from __future__ import annotations

import json
import queue
import threading

from xprax.check import check_project
from xprax.domain import (
    ADAPTER_CONTRACT_VERSION,
    AdapterRegistry,
    AdapterResult,
    RegisteredAdapter,
    Target,
)
from xprax.ndjson import Writer, encode, projection, read, reassemble
from xprax.web import WebAdapter

FAILING = '<p style="color:#777777;background:#ffffff">Delete account</p>'


def _emit(event, events, writer) -> None:
    events.put(event)
    if event["type"] != "progress":
        writer.event(event)


def test_stream_records_one_run_and_rejects_bad_streams(make_project):
    root = make_project({"index.html": FAILING})
    result = check_project(str(root), run_id="stream-run")
    text = encode(result)
    valid = read(text)
    assert valid["complete"] is True
    events = valid["events"]
    assert events[0]["type"] == "started"
    assert events[-1]["type"] == "finished"
    assert sum(event["type"] == "finished" for event in events) == 1
    assert [event["seq"] for event in events] == list(range(len(events)))
    assert reassemble(events) == projection(result)
    lines = text.strip().split("\n")
    mixed = [json.loads(line) for line in lines]
    mixed[1]["runId"] = "other"
    assert read("\n".join(json.dumps(line) for line in mixed))["reason"] == "mixed runs"
    assert read("\n".join(lines[:1] + lines[2:]))["reason"] == "missing sequence"
    assert read("\n".join([lines[0], "{"]))["complete"] is False
    duplicate = text + json.dumps({**json.loads(lines[-1]), "seq": len(lines)}) + "\n"
    assert read(duplicate)["reason"] == "duplicate completion"
    assert read("\n".join(lines[:-1]))["reason"] == "truncated stream"
    assert read("")["reason"] == "empty stream"


def test_a_real_finding_streams_before_the_held_target(make_project):
    root = make_project(
        {
            "a/index.html": FAILING,
            "b/pubspec.yaml": "name: b\n",
        }
    )
    release = threading.Event()
    reached = threading.Event()

    class HeldAdapter:
        id = "held"
        version = "1"
        contract_version = ADAPTER_CONTRACT_VERSION

        def supports(self, target: Target) -> bool:
            return target.kind == "flutter"

        def extract(self, target: Target) -> AdapterResult:
            reached.set()
            assert release.wait(10)
            return AdapterResult(facts=[], gaps=[], checked=0)

    registry = (
        AdapterRegistry()
        .register(RegisteredAdapter(ADAPTER_CONTRACT_VERSION, WebAdapter()))
        .register(RegisteredAdapter(ADAPTER_CONTRACT_VERSION, HeldAdapter()))
    )
    events: queue.Queue[dict] = queue.Queue()
    lines: list[str] = []
    writer = Writer("barrier-run", lines.append)
    outcome: dict = {}

    def run() -> None:
        outcome["result"] = check_project(
            str(root),
            registry=registry,
            run_id="barrier-run",
            emit=lambda event: _emit(event, events, writer),
        )

    worker = threading.Thread(target=run)
    worker.start()
    try:
        first = events.get(timeout=10)
        while first["type"] != "finding":
            first = events.get(timeout=10)
        assert first["finding"]["ruleId"] == "web.text-contrast"
        assert first["finding"]["target"] == "web:a"
        assert first["finding"]["observed"]["surface"] == "#ffffff"
        assert reached.wait(10)
        # Nothing from the held target or the final progress yet.
        collected = []
        while not events.empty():
            collected.append(events.get())
        assert not any(event["type"] == "progress" for event in collected)
    finally:
        release.set()
        worker.join(timeout=10)
    result = outcome["result"]
    writer.finish(result)
    records = [json.loads(line) for line in lines]
    assert [record["seq"] for record in records] == list(range(len(records)))
    assert sum(record["type"] == "finished" for record in records) == 1
    assert read("\n".join(lines))["complete"] is True
