"""Project-local agent setup for OpenCode. Never edits global configuration.

OpenCode V2 reads MCP servers from ``mcp.servers`` in ``opencode.json(c)``.
Setup previews a minimal local server entry, preserves unrelated settings and
refuses to overwrite an entry it does not own. Ownership is recorded in
``.xprax/host.json`` with a digest of the exact entry, so uninstall removes only
an unchanged owned entry and user edits are preserved.
"""

from __future__ import annotations

import difflib
import hashlib
import json
import os
import shutil
import subprocess
import sys
from typing import Any

HOST = "opencode"
SERVER = "xprax"
STATE_FILE = ".xprax/host.json"
CONFIG_CANDIDATES = ("opencode.json", ".opencode/opencode.json")


def _executable(override: str | None = None) -> str:
    if override:
        return os.path.abspath(override)
    candidate = shutil.which("xprax")
    if candidate:
        return os.path.realpath(candidate)
    return os.path.realpath(sys.argv[0])


def _entry(command: str) -> dict[str, Any]:
    return {
        "type": "local",
        "command": [command, "mcp", "."],
        "cwd": ".",
        # The server speaks the classic initialize handshake.
        "protocol": "legacy",
    }


def _digest(entry: dict[str, Any]) -> str:
    return hashlib.sha256(json.dumps(entry, sort_keys=True).encode()).hexdigest()


def _config_path(root: str) -> str:
    for candidate in CONFIG_CANDIDATES:
        path = os.path.join(root, candidate)
        if os.path.exists(path):
            return path
    return os.path.join(root, CONFIG_CANDIDATES[0])


def _state_path(root: str) -> str:
    return os.path.join(root, STATE_FILE)


def _read_config(path: str) -> dict[str, Any]:
    if not os.path.exists(path):
        return {}
    with open(path, encoding="utf-8") as handle:
        text = handle.read()
    try:
        value = json.loads(text)
    except json.JSONDecodeError as error:
        raise ValueError(
            f"{os.path.basename(path)} is not plain JSON (JSONC comments are not "
            "edited automatically); edit it manually or remove comments"
        ) from error
    if not isinstance(value, dict):
        raise ValueError(f"{os.path.basename(path)} must be an object")
    mcp = value.get("mcp")
    if mcp is not None and not isinstance(mcp, dict):
        raise ValueError("mcp must be an object")
    servers = (mcp or {}).get("servers")
    if servers is not None and not isinstance(servers, dict):
        raise ValueError("mcp.servers must be an object")
    return value


def _state(root: str) -> dict[str, Any] | None:
    path = _state_path(root)
    if not os.path.exists(path):
        return None
    try:
        with open(path, encoding="utf-8") as handle:
            return json.load(handle)
    except (OSError, json.JSONDecodeError):
        return None


def _write_json(path: str, value: dict[str, Any]) -> None:
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    temporary = path + ".xprax-tmp"
    with open(temporary, "w", encoding="utf-8") as handle:
        handle.write(json.dumps(value, indent=2) + "\n")
    os.replace(temporary, path)


def _diff(path: str, before: str, after: str) -> str:
    return "".join(
        difflib.unified_diff(
            before.splitlines(keepends=True),
            after.splitlines(keepends=True),
            fromfile=f"a/{path}",
            tofile=f"b/{path}",
        )
    )


def setup(root: str, apply: bool = False, command: str | None = None) -> dict[str, Any]:
    root = os.path.abspath(root)
    path = _config_path(root)
    executable = _executable(command)
    entry = _entry(executable)
    try:
        config = _read_config(path)
    except ValueError as error:
        return {"status": "conflict", "reason": str(error), "config": path}
    servers = config.setdefault("mcp", {}).setdefault("servers", {})
    existing = servers.get(SERVER)
    state = _state(root)
    if existing is not None:
        owned = (
            state is not None
            and state.get("server") == SERVER
            and state.get("digest") == _digest(existing)
        )
        if existing == entry:
            return {
                "status": "unchanged",
                "config": path,
                "entry": entry,
                "preview": "",
            }
        return {
            "status": "conflict",
            "reason": (
                "mcp.servers.xprax already exists and is not the owned entry"
                if not owned
                else "mcp.servers.xprax was edited after setup"
            ),
            "config": path,
            "existing": existing,
        }
    servers[SERVER] = entry
    before = ""
    if os.path.exists(path):
        with open(path, encoding="utf-8") as handle:
            before = handle.read()
    after = json.dumps(config, indent=2) + "\n"
    preview = _diff(path, before, after)
    if not apply:
        return {
            "status": "preview",
            "config": path,
            "entry": entry,
            "preview": preview,
        }
    _write_json(path, config)
    _write_json(
        _state_path(root),
        {
            "host": HOST,
            "config": os.path.relpath(path, root),
            "server": SERVER,
            "entry": entry,
            "digest": _digest(entry),
        },
    )
    return {"status": "written", "config": path, "entry": entry, "preview": preview}


def uninstall(root: str, apply: bool = False) -> dict[str, Any]:
    root = os.path.abspath(root)
    state = _state(root)
    if state is None:
        return {"status": "nothing-owned", "reason": "no setup state"}
    path = os.path.join(root, state["config"])
    try:
        config = _read_config(path)
    except ValueError as error:
        return {"status": "conflict", "reason": str(error), "config": path}
    servers = config.get("mcp", {}).get("servers", {})
    existing = servers.get(SERVER)
    if existing is None:
        if apply and os.path.exists(_state_path(root)):
            os.unlink(_state_path(root))
        return {"status": "already-absent", "config": path}
    if _digest(existing) != state.get("digest"):
        return {
            "status": "conflict",
            "reason": "mcp.servers.xprax was edited after setup; preserving it",
            "config": path,
            "existing": existing,
        }
    with open(path, encoding="utf-8") as handle:
        before = handle.read()
    del servers[SERVER]
    if not servers and config.get("mcp") == {"servers": {}}:
        del config["mcp"]
    after = json.dumps(config, indent=2) + "\n"
    preview = _diff(path, before, after)
    if not apply:
        return {"status": "preview", "config": path, "preview": preview}
    _write_json(path, config)
    os.unlink(_state_path(root))
    directory = os.path.dirname(_state_path(root))
    if os.path.isdir(directory) and not os.listdir(directory):
        os.rmdir(directory)
    return {"status": "removed", "config": path, "preview": preview}


def doctor(root: str, probe: bool = True) -> dict[str, Any]:
    root = os.path.abspath(root)
    path = _config_path(root)
    report: dict[str, Any] = {
        "config": os.path.relpath(path, root),
        "checks": [],
    }
    checks: list[dict[str, Any]] = report["checks"]
    if not os.path.exists(path):
        checks.append({"check": "config", "ok": False, "detail": "no project config"})
        return report
    try:
        config = _read_config(path)
    except ValueError as error:
        checks.append({"check": "config", "ok": False, "detail": str(error)})
        return report
    checks.append({"check": "config", "ok": True, "detail": "parsed"})
    entry = config.get("mcp", {}).get("servers", {}).get(SERVER)
    if entry is None:
        checks.append(
            {"check": "entry", "ok": False, "detail": "mcp.servers.xprax missing"}
        )
        return report
    command = entry.get("command") or []
    executable = command[0] if command else None
    works = bool(executable) and (
        (os.path.isabs(executable) and os.access(executable, os.X_OK))
        or shutil.which(executable) is not None
    )
    checks.append(
        {
            "check": "executable",
            "ok": works,
            "detail": executable or "no command",
        }
    )
    state = _state(root)
    checks.append(
        {
            "check": "ownership",
            "ok": state is not None and state.get("digest") == _digest(entry),
            "detail": "owned entry" if state else "no setup state",
        }
    )
    if probe and works:
        request = (
            "\n".join(
                json.dumps(item)
                for item in [
                    {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {}},
                    {"jsonrpc": "2.0", "id": 2, "method": "tools/list", "params": {}},
                ]
            )
            + "\n"
        )
        try:
            completed = subprocess.run(
                command,
                cwd=root,
                input=request,
                capture_output=True,
                text=True,
                timeout=20,
                check=False,
            )
            replies = [
                json.loads(line)
                for line in completed.stdout.splitlines()
                if line.strip()
            ]
            tools = replies[1]["result"]["tools"] if len(replies) > 1 else []
            checks.append(
                {
                    "check": "handshake",
                    "ok": completed.returncode == 0 and bool(tools),
                    "detail": f"{len(tools)} tools, exit {completed.returncode}",
                }
            )
        except (OSError, subprocess.TimeoutExpired, json.JSONDecodeError) as error:
            checks.append({"check": "handshake", "ok": False, "detail": str(error)})
    return report
