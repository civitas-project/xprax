"""Retained evidence snapshots with project-relative references and digests.

Persistence is explicit (`xprax evidence --save`) and bounded (five snapshots,
one directory). A lookup never returns changed source bytes: if the file digest
no longer matches the retained snapshot it reports stale and requires a rescan.
"""

from __future__ import annotations

import hashlib
import json
import os
import tempfile
from typing import Any

from .domain import EvaluationResult

DIRECTORY = ".xprax/evidence"
MAX_SNAPSHOTS = 5
MAX_EXCERPT = 400


def _digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def _directory(root: str) -> str:
    return os.path.join(root, DIRECTORY)


def _snapshots(root: str) -> list[str]:
    directory = _directory(root)
    if not os.path.isdir(directory):
        return []
    files = [
        os.path.join(directory, name)
        for name in os.listdir(directory)
        if name.startswith("snapshot-") and name.endswith(".json")
    ]
    return sorted(files, key=os.path.getmtime, reverse=True)


def _excerpt(root: str, file: str, line: int | None) -> str | None:
    try:
        with open(os.path.join(root, file), encoding="utf-8", newline="") as handle:
            lines = handle.readlines()
    except OSError:
        return None
    if not line or line < 1 or line > len(lines):
        return None
    return lines[line - 1][:MAX_EXCERPT]


def save(result: EvaluationResult, root: str) -> dict[str, Any]:
    entries: list[dict[str, Any]] = []
    for finding in result.findings:
        path = os.path.join(root, finding.source.file)
        try:
            with open(path, "rb") as handle:
                data = handle.read()
            digest = _digest(data)
        except OSError:
            digest = None
        entries.append(
            {
                "reference": finding.id,
                "finding": finding.to_dict(),
                "file": finding.source.file,
                "digest": digest,
                "excerpt": _excerpt(root, finding.source.file, finding.source.line),
            }
        )
    payload = {
        "schemaVersion": 1,
        "findings": sorted(entries, key=lambda item: item["reference"]),
        "gaps": [gap.to_dict() for gap in result.gaps],
        "exit": result.exit,
    }
    encoded = json.dumps(payload, sort_keys=True).encode()
    name = f"snapshot-{_digest(encoded)[:16]}.json"
    directory = _directory(root)
    os.makedirs(directory, exist_ok=True)
    destination = os.path.join(directory, name)
    if not os.path.exists(destination):
        descriptor, temporary = tempfile.mkstemp(dir=directory)
        with os.fdopen(descriptor, "wb") as handle:
            handle.write(encoded)
        os.replace(temporary, destination)
    for old in _snapshots(root)[MAX_SNAPSHOTS:]:
        os.unlink(old)
    touch = os.path.join(directory, name)
    os.utime(touch, None)
    return {
        "saved": name,
        "references": [entry["reference"] for entry in entries],
        "exit": result.exit,
    }


def lookup(root: str, reference: str) -> dict[str, Any]:
    files = _snapshots(root)
    if not files:
        return {
            "status": "missing",
            "message": "No retained evidence; run xprax evidence --save first.",
        }
    matches: list[tuple[dict[str, Any], dict[str, Any]]] = []
    for file in files:
        try:
            with open(file, encoding="utf-8") as handle:
                snapshot = json.load(handle)
        except (OSError, json.JSONDecodeError):
            continue
        for entry in snapshot.get("findings", []):
            if entry["reference"] == reference or entry["reference"].startswith(
                reference
            ):
                matches.append((snapshot, entry))
    if not matches:
        return {
            "status": "missing",
            "message": f"No retained evidence matches {reference}.",
        }
    unique = {entry["reference"] for _, entry in matches}
    if len(unique) > 1:
        return {
            "status": "ambiguous",
            "message": f"Ambiguous reference {reference}: {', '.join(sorted(unique))}",
        }
    snapshot, entry = matches[0]
    path = os.path.join(root, entry["file"])
    try:
        with open(path, "rb") as handle:
            current = _digest(handle.read())
    except OSError:
        current = None
    if entry.get("digest") is None or current != entry["digest"]:
        return {
            "status": "stale",
            "reference": entry["reference"],
            "file": entry["file"],
            "retainedDigest": entry.get("digest"),
            "currentDigest": current,
            "message": "Source changed since the retained evidence; rescan required.",
        }
    return {
        "status": "current",
        "reference": entry["reference"],
        "file": entry["file"],
        "digest": entry["digest"],
        "excerpt": entry.get("excerpt"),
        "finding": entry["finding"],
        "exit": snapshot.get("exit"),
    }
