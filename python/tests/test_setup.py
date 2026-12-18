"""Project-local OpenCode setup, doctor and uninstall."""

from __future__ import annotations

import json
import os
import shutil
import sys

from xprax.setup import doctor, setup, uninstall


def executable() -> str:
    candidate = shutil.which("xprax")
    if candidate:
        return candidate
    return os.path.join(os.path.dirname(sys.executable), "xprax")


def read(path):
    return json.loads(path.read_text())


def test_preview_then_apply_preserves_unrelated_settings(make_project):
    root = make_project(
        {"opencode.json": json.dumps({"model": "example/model", "mcp": {"timeout": 5}})}
    )
    config = root / "opencode.json"
    before = config.read_text()
    preview = setup(str(root), apply=False, command=executable())
    assert preview["status"] == "preview"
    assert config.read_text() == before
    written = setup(str(root), apply=True, command=executable())
    assert written["status"] == "written"
    value = read(config)
    assert value["model"] == "example/model"
    assert value["mcp"]["timeout"] == 5
    entry = value["mcp"]["servers"]["xprax"]
    assert entry["type"] == "local"
    assert entry["command"] == [executable(), "mcp", "."]
    assert entry["protocol"] == "legacy"
    again = setup(str(root), apply=True, command=executable())
    assert again["status"] == "unchanged"


def test_conflicting_entry_is_preserved(make_project):
    root = make_project(
        {
            "opencode.json": json.dumps(
                {"mcp": {"servers": {"xprax": {"type": "remote", "url": "http://x"}}}}
            )
        }
    )
    before = (root / "opencode.json").read_text()
    result = setup(str(root), apply=True, command=executable())
    assert result["status"] == "conflict"
    assert (root / "opencode.json").read_text() == before


def test_doctor_reports_a_real_handshake(make_project):
    root = make_project({})
    setup(str(root), apply=True, command=executable())
    report = doctor(str(root), probe=True)
    checks = {item["check"]: item for item in report["checks"]}
    assert checks["config"]["ok"]
    assert checks.get("entry", {"ok": True})["ok"]
    assert checks["executable"]["ok"]
    assert checks["ownership"]["ok"]
    assert checks["handshake"]["ok"], checks["handshake"]


def test_uninstall_only_removes_owned_entries(make_project):
    root = make_project({"opencode.json": json.dumps({"model": "keep/me"})})
    setup(str(root), apply=True, command=executable())
    assert uninstall(str(root), apply=False)["status"] == "preview"
    assert "xprax" in read(root / "opencode.json")["mcp"]["servers"]
    removed = uninstall(str(root), apply=True)
    assert removed["status"] == "removed"
    value = read(root / "opencode.json")
    assert value["model"] == "keep/me"
    assert "mcp" not in value
    assert uninstall(str(root), apply=True)["status"] == "nothing-owned"


def test_uninstall_preserves_user_edits(make_project):
    root = make_project({})
    setup(str(root), apply=True, command=executable())
    config = root / "opencode.json"
    value = read(config)
    value["mcp"]["servers"]["xprax"]["disabled"] = True
    config.write_text(json.dumps(value))
    result = uninstall(str(root), apply=True)
    assert result["status"] == "conflict"
    assert read(config)["mcp"]["servers"]["xprax"]["disabled"] is True


def test_jsonc_is_reported_not_rewritten(make_project):
    root = make_project({"opencode.json": '{\n  // comment\n  "model": "x"\n}\n'})
    before = (root / "opencode.json").read_text()
    result = setup(str(root), apply=True, command=executable())
    assert result["status"] == "conflict"
    assert "JSONC" in result["reason"]
    assert (root / "opencode.json").read_text() == before
