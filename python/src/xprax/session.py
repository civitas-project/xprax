"""In-memory per-session cache of static extraction only."""

from __future__ import annotations

import hashlib
import threading
from dataclasses import dataclass, field

from .domain import AdapterResult, Target


def _digest(path: str) -> str | None:
    try:
        with open(path, "rb") as handle:
            return hashlib.sha256(handle.read()).hexdigest()
    except OSError:
        return None


@dataclass
class _Entry:
    inputs: list[tuple[str, str | None]]
    result: AdapterResult


@dataclass
class Session:
    """Entries hold every input the adapter read and its content hash.

    Any changed, removed or newly listed input misses. Runtime evidence is
    never cached, so an old observation cannot become current.
    """

    entries: dict[str, _Entry] = field(default_factory=dict)
    pending: dict[str, dict[str, str | None]] = field(default_factory=dict)
    hits: int = 0
    misses: int = 0
    lock: threading.Lock = field(default_factory=threading.Lock)

    def _base(self, target: Target, scope: str) -> str:
        payload = "\0".join([scope, target.kind, target.root, *sorted(target.files)])
        return hashlib.sha256(payload.encode()).hexdigest()

    def lookup(self, target: Target, scope: str) -> AdapterResult | None:
        with self.lock:
            return self._lookup(target, scope)

    def _lookup(self, target: Target, scope: str) -> AdapterResult | None:
        key = self._base(target, scope)
        entry = self.entries.get(key)
        if entry and all(_digest(path) == digest for path, digest in entry.inputs):
            self.hits += 1
            self.pending.pop(key, None)
            return entry.result
        self.entries.pop(key, None)
        self.misses += 1
        self.pending[key] = {path: _digest(path) for path in target.files}
        return None

    def store(self, target: Target, scope: str, result: AdapterResult) -> None:
        with self.lock:
            self._store(target, scope, result)

    def _store(self, target: Target, scope: str, result: AdapterResult) -> None:
        key = self._base(target, scope)
        before = self.pending.pop(key, None)
        if before:
            for path, digest in before.items():
                if _digest(path) != digest:
                    return
        inputs: list[tuple[str, str | None]] = []
        for path in result.inputs or target.files:
            inputs.append((path, _digest(path)))
        self.entries[key] = _Entry(inputs, result)

    def stats(self) -> dict[str, int]:
        return {"hits": self.hits, "misses": self.misses, "entries": len(self.entries)}

    def clear(self) -> None:
        self.entries.clear()
        self.pending.clear()


__all__ = ["Session"]
