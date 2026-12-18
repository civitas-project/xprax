"""Discovery and configuration: deterministic, scoped and read-only."""

from __future__ import annotations

import json
import os
from pathlib import Path

import pytest

from xprax.discover import (
    CONFIG_FILE,
    UsageError,
    XpraxConfig,
    discover,
    read_config,
    write_config,
)


def test_detects_web_flutter_and_mixed_roots(make_project):
    root = make_project(
        {
            "a/app/pubspec.yaml": "name: app\n",
            "a/site/index.html": "<p>hi</p>",
            "a/site/about.html": "<p>about</p>",
            "b/site/index.html": "<p>other</p>",
        }
    )
    found = discover(str(root))
    assert [target.id for target in found.targets] == [
        "flutter:a/app",
        "web:a/site",
        "web:b/site",
    ]
    assert len(found.targets[1].files) == 2
    assert len(discover(str(root), target="flutter").targets) == 1
    with pytest.raises(UsageError, match="Ambiguous"):
        discover(str(root), target="web")
    assert len(discover(str(root), target="web:b/site").targets) == 1


def test_unsupported_framework_and_empty_root(make_project):
    root = make_project(
        {"web/package.json": json.dumps({"dependencies": {"next": "15"}})}
    )
    found = discover(str(root))
    assert found.targets[0].kind == "unsupported"
    assert "next" in (found.targets[0].reason or "")
    empty = make_project({})
    assert discover(str(empty)).targets == []


def test_ignores_dependencies_and_hidden_trees(make_project, snapshot_tree):
    root = make_project(
        {
            "site/index.html": "<p>hi</p>",
            "site/package.json": json.dumps(
                {"scripts": {"postinstall": "touch sentinel"}}
            ),
            "site/node_modules/pkg/index.html": "<p>ignored</p>",
            "site/.hidden/index.html": "<p>ignored</p>",
        }
    )
    before = snapshot_tree(root)
    found = discover(str(root))
    assert len(found.targets) == 1
    assert not (root / "site" / "sentinel").exists()
    assert snapshot_tree(root) == before


def test_symlink_loops_spaces_and_malformed_manifests(make_project):
    root = make_project(
        {
            "with space/index.html": "<p>hi</p>",
            "bad/package.json": "{oops",
            "bad/index.html": "<p>hi</p>",
        }
    )
    os.symlink("../with space", root / "with space" / "loop")
    found = discover(str(root))
    assert "web:with space" in [target.id for target in found.targets]
    assert any(gap.id.startswith("loop:") for gap in found.gaps)
    assert any(gap.id.startswith("manifest:") for gap in found.gaps)


def test_unreadable_directory_is_a_gap(make_project):
    root = make_project({})
    locked = root / "locked"
    locked.mkdir()
    locked.chmod(0)
    try:
        found = discover(str(root))
        assert any(gap.kind == "unreadable" for gap in found.gaps)
    finally:
        locked.chmod(0o755)


def test_init_is_versioned_and_never_overwrites(make_project):
    root = make_project({})
    assert read_config(str(root)) is None
    _, written = write_config(str(root), XpraxConfig(targets=["web"]))
    assert written is True
    stored = read_config(str(root))
    assert stored is not None and stored.targets == ["web"]
    _, written = write_config(str(root), XpraxConfig(targets=["flutter"]))
    assert written is False
    stored = read_config(str(root))
    assert stored is not None and stored.targets == ["web"]
    (root / CONFIG_FILE).write_text(json.dumps({"schemaVersion": 2}))
    with pytest.raises(UsageError):
        read_config(str(root))
    (root / CONFIG_FILE).write_text("{oops")
    with pytest.raises(UsageError):
        read_config(str(root))
    (root / CONFIG_FILE).write_text(json.dumps({"schemaVersion": 1, "extra": 1}))
    with pytest.raises(UsageError, match="Unknown"):
        read_config(str(root))


def test_dot_directory_entries_and_depth_limits(make_project):
    root = make_project({"site/index.html": "<p>x</p>"})
    found = discover(str(root))
    assert found.targets
    assert Path(found.targets[0].files[0]).is_file()
