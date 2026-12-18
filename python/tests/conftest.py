from __future__ import annotations

import itertools
from pathlib import Path

import pytest


@pytest.fixture
def make_project(tmp_path: Path):
    counter = itertools.count()

    def make(entries: dict[str, str | bytes], name: str | None = None) -> Path:
        root = tmp_path / (name or f"p{next(counter)}")
        root.mkdir()
        for relative, content in entries.items():
            file = root / relative
            file.parent.mkdir(parents=True, exist_ok=True)
            if isinstance(content, bytes):
                file.write_bytes(content)
            else:
                file.write_text(content, encoding="utf-8", newline="")
        return root

    return make


@pytest.fixture
def snapshot_tree():
    def snapshot(root: Path) -> dict[str, object]:
        entries: list[str] = []
        bytes_map: dict[str, str] = {}
        for path in sorted(root.rglob("*")):
            entries.append(str(path.relative_to(root)))
            if path.is_file():
                bytes_map[str(path.relative_to(root))] = path.read_bytes().hex()
        return {"entries": sorted(entries), "bytes": sorted(bytes_map.items())}

    return snapshot
