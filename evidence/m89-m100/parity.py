#!/usr/bin/env python3
"""Parity between the frozen TypeScript baseline and the Python candidate.

Known, reviewed differences are normalized narrowly and reported:
  * product version strings (the candidate is a new distribution version),
  * repair spans (UTF-16 indices in the TypeScript string API, byte offsets
    in Python) after proving both resolve to the same literal,
  * additive MCP tools (legacy tools must keep identical schemas).

Anything else is a mismatch. The baseline itself is never rewritten.

    python3 parity.py --typescript /abs/xprax-ts --python /abs/xprax-py
"""

from __future__ import annotations

import argparse
import importlib.util
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
RUNNER = HERE / "baseline" / "runner.py"


def load_runner():
    spec = importlib.util.spec_from_file_location("baseline_runner", RUNNER)
    module = importlib.util.module_from_spec(spec)
    assert spec.loader
    spec.loader.exec_module(module)
    return module


def utf16_slice(text: str, start: int, end: int) -> str:
    encoded = text.encode("utf-16-le")
    return encoded[start * 2 : end * 2].decode("utf-16-le")


def normalize_repairs(value, fixtures, case, engine):
    if isinstance(value, dict):
        if set(value) >= {"start", "end", "before"} and "file" not in value:
            return value
        for key in list(value):
            if key == "findings" and isinstance(value[key], list):
                for finding in value[key]:
                    if not isinstance(finding, dict):
                        continue
                    repair = finding.get("repair")
                    if not repair:
                        continue
                    source = finding.get("source", {})
                    content = fixtures[case][0].get(source.get("file", ""), "")
                    if isinstance(content, bytes):
                        content = content.decode("utf-8")
                    before = repair["before"]
                    ok = False
                    if engine == "typescript":
                        ok = utf16_slice(content, repair["start"], repair["end"]) == before
                    else:
                        raw = content.encode()
                        ok = (
                            raw[repair["start"] : repair["end"]].decode()
                            == before
                        )
                    finding["repair"] = {
                        "before": before,
                        "spanResolves": ok,
                    }
            else:
                normalize_repairs(value[key], fixtures, case, engine)
    elif isinstance(value, list):
        for item in value:
            normalize_repairs(item, fixtures, case, engine)


def collect_repairs(value, found=None):
    found = found if found is not None else []
    if isinstance(value, dict):
        if set(value) >= {"start", "end", "before"}:
            found.append((value["start"], value["end"], value["before"]))
        for item in value.values():
            collect_repairs(item, found)
    elif isinstance(value, list):
        for item in value:
            collect_repairs(item, found)
    return found


def normalize_mcp(replies):
    for reply in replies:
        result = reply.get("result") or {}
        info = result.get("serverInfo")
        if isinstance(info, dict) and "version" in info:
            info["version"] = "<VERSION>"
        tools = result.get("tools")
        if isinstance(tools, list):
            reply["_toolNames"] = [tool.get("name") for tool in tools]
    return replies


def compare_case(runner, typescript: str, python: str, case: str, expected):
    actual = runner.run_case(python, case)
    expected_copy = json.loads(json.dumps(expected))
    actual_copy = json.loads(json.dumps(actual))
    fixtures = runner.fixtures()
    normalize_repairs(expected_copy, fixtures, case, "typescript")
    normalize_repairs(actual_copy, fixtures, case, "bytes")
    differences: list[dict[str, str]] = []
    raw_expected = collect_repairs(expected)
    raw_actual = collect_repairs(actual)
    if raw_expected and raw_actual and raw_expected != raw_actual:
        if [item[2] for item in raw_expected] == [item[2] for item in raw_actual]:
            differences.append(
                {
                    "kind": "documented",
                    "detail": (
                        "repair spans are UTF-16 indices in the TypeScript string "
                        "API and byte offsets in Python; both resolve to the same "
                        "literal"
                    ),
                }
            )
    if case == "mcp":
        expected_copy["stdout"] = normalize_mcp(expected_copy["stdout"])
        actual_copy["stdout"] = normalize_mcp(actual_copy["stdout"])
        expected_tools = {
            tool["name"]: tool
            for tool in expected_copy["stdout"][1]["result"]["tools"]
        }
        actual_tools = {
            tool["name"]: tool
            for tool in actual_copy["stdout"][1]["result"]["tools"]
        }
        added = sorted(set(actual_tools) - set(expected_tools))
        for name, tool in expected_tools.items():
            if name not in actual_tools:
                differences.append(
                    {"kind": "mismatch", "detail": f"legacy MCP tool missing: {name}"}
                )
            elif actual_tools[name] != tool:
                differences.append(
                    {"kind": "mismatch", "detail": f"legacy MCP tool changed: {name}"}
                )
        if added:
            differences.append(
                {"kind": "additive", "detail": f"new MCP tools: {', '.join(added)}"}
            )
        for reply in expected_copy["stdout"]:
            reply.pop("_toolNames", None)
        for reply in actual_copy["stdout"]:
            reply.pop("_toolNames", None)
        # tools/list now legitimately carries additive tools; compare the rest.
        expected_copy["stdout"][1]["result"]["tools"] = [
            tool
            for tool in expected_copy["stdout"][1]["result"]["tools"]
            if tool["name"] in actual_tools
        ]
        actual_copy["stdout"][1]["result"]["tools"] = [
            tool
            for tool in actual_copy["stdout"][1]["result"]["tools"]
            if tool["name"] in expected_tools
        ]
    for key in expected_copy:
        if expected_copy[key] != actual_copy.get(key):
            if key == "stdout" and case != "mcp":
                # Repair normalization may differ only in the documented span.
                if expected_copy[key] == actual_copy.get(key):
                    continue
                differences.append(
                    {
                        "kind": "mismatch",
                        "detail": f"stdout differs: "
                        f"{json.dumps(expected_copy[key])[:200]} != "
                        f"{json.dumps(actual_copy.get(key))[:200]}",
                    }
                )
            else:
                differences.append(
                    {
                        "kind": "mismatch",
                        "detail": f"{key} differs: "
                        f"{json.dumps(expected_copy[key])[:200]} != "
                        f"{json.dumps(actual_copy.get(key))[:200]}",
                    }
                )
    return {
        "case": case,
        "status": "PASS"
        if not any(d["kind"] == "mismatch" for d in differences)
        else "MISMATCH",
        "differences": differences,
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--typescript", required=True)
    parser.add_argument("--python", required=True)
    parser.add_argument("--json", action="store_true")
    parser.add_argument("--only", action="append", default=[])
    options = parser.parse_args()
    runner = load_runner()
    expected = json.loads(
        (HERE / "baseline" / "expected.json").read_text(encoding="utf-8")
    )
    cases = options.only or list(expected)
    results = [
        compare_case(runner, options.typescript, options.python, case, expected[case])
        for case in cases
    ]
    report = {
        "typescript": options.typescript,
        "python": options.python,
        "cases": results,
        "mismatches": [
            result["case"] for result in results if result["status"] != "PASS"
        ],
    }
    if options.json:
        print(json.dumps(report, indent=2))
    else:
        for result in results:
            print(f"{result['status']:10} {result['case']}")
            for difference in result["differences"]:
                print(f"           {difference['kind']}: {difference['detail']}")
    return 0 if not report["mismatches"] else 1


if __name__ == "__main__":
    sys.exit(main())
