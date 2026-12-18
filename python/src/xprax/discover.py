"""Deterministic project discovery, scoped and read-only."""

from __future__ import annotations

import json
import os
import stat
from dataclasses import dataclass, field

from .domain import Gap, Target

CONFIG_FILE = "xprax.json"
CONFIG_SCHEMA_VERSION = 1
MAX_DEPTH = 8
MAX_ENTRIES = 20000
IGNORED = {
    "node_modules",
    ".git",
    "dist",
    "build",
    ".dart_tool",
    "styled-system",
    "coverage",
    ".cache",
    ".panda",
    "target",
}
DYNAMIC_FRAMEWORKS = [
    "next",
    "nuxt",
    "@remix-run/dev",
    "react-scripts",
    "@angular/core",
    "gatsby",
    "svelte-kit",
]


class UsageError(Exception):
    """Invalid input or invocation; the CLI maps it to exit 2."""


@dataclass
class XpraxConfig:
    schema_version: int = CONFIG_SCHEMA_VERSION
    targets: list[str] | None = None
    exclude: list[str] | None = None


def read_config(root: str) -> XpraxConfig | None:
    file = os.path.join(root, CONFIG_FILE)
    if not os.path.exists(file):
        return None
    try:
        with open(file, encoding="utf-8") as handle:
            value = json.load(handle)
    except (OSError, json.JSONDecodeError) as error:
        raise UsageError(f"{CONFIG_FILE} is not valid JSON") from error
    if not isinstance(value, dict):
        raise UsageError(f"{CONFIG_FILE} must be an object")
    if value.get("schemaVersion") != CONFIG_SCHEMA_VERSION:
        raise UsageError(
            f"Unsupported {CONFIG_FILE} schema version "
            f"{value.get('schemaVersion')}; expected {CONFIG_SCHEMA_VERSION}"
        )
    unknown = [
        key for key in value if key not in {"schemaVersion", "targets", "exclude"}
    ]
    if unknown:
        raise UsageError(f"Unknown {CONFIG_FILE} keys: {', '.join(unknown)}")
    for key in ("targets", "exclude"):
        item = value.get(key)
        if item is None:
            continue
        if not isinstance(item, list) or any(
            not isinstance(entry, str) for entry in item
        ):
            raise UsageError(f"{CONFIG_FILE} {key} must be a string array")
    targets = value.get("targets")
    if targets and any(entry not in ("web", "flutter") for entry in targets):
        raise UsageError(f"{CONFIG_FILE} targets must be web or flutter")
    return XpraxConfig(
        schema_version=value["schemaVersion"],
        targets=targets,
        exclude=value.get("exclude"),
    )


def write_config(root: str, config: XpraxConfig) -> tuple[str, bool]:
    file = os.path.join(root, CONFIG_FILE)
    if os.path.exists(file):
        read_config(root)
        return file, False
    payload: dict[str, object] = {"schemaVersion": config.schema_version}
    if config.targets:
        payload["targets"] = config.targets
    if config.exclude:
        payload["exclude"] = config.exclude
    with open(file, "w", encoding="utf-8") as handle:
        handle.write(json.dumps(payload, indent=2) + "\n")
    return file, True


@dataclass
class Walk:
    base: str
    files: list[str] = field(default_factory=list)
    gaps: list[Gap] = field(default_factory=list)


def _walk(base: str, exclude: list[str]) -> Walk:
    walk = Walk(base)
    visited: set[str] = set()
    count = 0
    stopped = False

    def visit(directory: str, depth: int) -> None:
        nonlocal count, stopped
        if stopped:
            return
        label = os.path.relpath(directory, base)
        if depth > MAX_DEPTH:
            walk.gaps.append(
                Gap(
                    id=f"depth:{label}",
                    target="discovery",
                    kind="unsupported",
                    summary=f"Directory depth limit {MAX_DEPTH} reached at {label}",
                )
            )
            return
        try:
            real = os.path.realpath(directory)
        except OSError:
            walk.gaps.append(
                Gap(
                    id=f"unreadable:{label}",
                    target="discovery",
                    kind="unreadable",
                    summary=f"Cannot read {label}",
                )
            )
            return
        if real in visited:
            walk.gaps.append(
                Gap(
                    id=f"loop:{label}",
                    target="discovery",
                    kind="unreadable",
                    summary=f"Symlink cycle skipped at {label}",
                )
            )
            return
        visited.add(real)
        try:
            entries = sorted(os.scandir(directory), key=lambda entry: entry.name)
        except OSError:
            walk.gaps.append(
                Gap(
                    id=f"unreadable:{label}",
                    target="discovery",
                    kind="unreadable",
                    summary=f"Cannot list {label}",
                )
            )
            return
        for entry in entries:
            if stopped:
                return
            if (
                entry.name.startswith(".")
                or entry.name in IGNORED
                or entry.name in exclude
            ):
                continue
            path = os.path.join(directory, entry.name)
            count += 1
            if count > MAX_ENTRIES:
                stopped = True
                walk.gaps.append(
                    Gap(
                        id="limit:entries",
                        target="discovery",
                        kind="unsupported",
                        summary=(
                            f"Stopped after {MAX_ENTRIES} entries; narrow the root "
                            "or exclude directories"
                        ),
                    )
                )
                return
            is_directory = entry.is_dir(follow_symlinks=False)
            is_file = entry.is_file(follow_symlinks=False)
            if entry.is_symlink():
                try:
                    stats = os.stat(path)
                except OSError:
                    walk.gaps.append(
                        Gap(
                            id=f"broken:{os.path.relpath(path, base)}",
                            target="discovery",
                            kind="unreadable",
                            summary=f"Broken symlink {os.path.relpath(path, base)}",
                        )
                    )
                    continue
                is_directory = stat.S_ISDIR(stats.st_mode)
                is_file = stat.S_ISREG(stats.st_mode)
            if is_directory:
                visit(path, depth + 1)
            elif is_file:
                walk.files.append(path)

    visit(base, 0)
    return walk


@dataclass
class Discovery:
    root: str
    targets: list[Target] = field(default_factory=list)
    gaps: list[Gap] = field(default_factory=list)


def discover(
    root: str, target: str | None = None, config: XpraxConfig | None = None
) -> Discovery:
    base = os.path.abspath(root)
    if not os.path.exists(base):
        raise UsageError(f"Path does not exist: {root}")
    if os.path.isfile(base):
        if not base.endswith(".html"):
            raise UsageError(f"Not a supported file: {root}")
        return Discovery(
            root=base,
            targets=[
                Target(
                    id=f"web:{os.path.basename(base)}",
                    kind="web",
                    root=os.path.dirname(base) or "/",
                    files=[base],
                )
            ],
        )
    walked = _walk(base, (config.exclude or []) if config else [])
    by_root: dict[str, dict[str, list[str]]] = {}
    for file in walked.files:
        directory = os.path.dirname(file) or "/"
        group = by_root.setdefault(directory, {"html": [], "flutter": []})
        if file.endswith(".html"):
            group["html"].append(file)
        if file.endswith("pubspec.yaml"):
            group["flutter"].append(file)
    targets: list[Target] = []
    for directory in sorted(by_root):
        group = by_root[directory]
        label = os.path.relpath(directory, base)
        label = "." if label == "." else label
        if group["html"]:
            manifest = os.path.join(directory, "package.json")
            targets.append(
                Target(
                    id=f"web:{label}",
                    kind="web",
                    root=directory,
                    files=sorted(group["html"]),
                    manifest=manifest if os.path.exists(manifest) else None,
                )
            )
        if group["flutter"]:
            targets.append(
                Target(
                    id=f"flutter:{label}",
                    kind="flutter",
                    root=directory,
                    files=sorted(group["flutter"]),
                    manifest=group["flutter"][0],
                )
            )
    for file in walked.files:
        if not file.endswith("package.json"):
            continue
        directory = os.path.dirname(file) or "/"
        try:
            with open(file, encoding="utf-8") as handle:
                data = json.load(handle)
            if not isinstance(data, dict):
                data = {}
        except (OSError, json.JSONDecodeError):
            walked.gaps.append(
                Gap(
                    id=f"manifest:{os.path.relpath(directory, base)}",
                    target="discovery",
                    kind="unreadable",
                    summary=f"Malformed package.json in {os.path.relpath(directory, base)}",
                )
            )
            continue
        group = by_root.get(directory)
        if group and (group["html"] or group["flutter"]):
            continue
        declared = [
            name
            for name in {
                **(data.get("dependencies") or {}),
                **(data.get("devDependencies") or {}),
            }
            if name in DYNAMIC_FRAMEWORKS
        ]
        if declared:
            targets.append(
                Target(
                    id=f"unsupported:{os.path.relpath(directory, base)}",
                    kind="unsupported",
                    root=directory,
                    files=[file],
                    manifest=file,
                    reason=(
                        "No static HTML entry point; "
                        + ", ".join(declared)
                        + " needs a running dev server or framework-specific adapter"
                    ),
                )
            )
    targets.sort(key=lambda item: (item.root, item.kind))
    selected = targets
    if config and config.targets and target is None:
        selected = [item for item in selected if item.kind in config.targets]
    if target:
        resolved = os.path.abspath(target)
        matches = [
            item
            for item in targets
            if item.id == target
            or item.kind == target
            or item.root == resolved
            or item.root.startswith(resolved + os.sep)
        ]
        if len(matches) > 1:
            raise UsageError(
                f"Ambiguous target {target}: " + ", ".join(item.id for item in matches)
            )
        if not matches:
            raise UsageError(f"No project matches {target}")
        selected = matches
    return Discovery(root=base, targets=selected, gaps=walked.gaps)
