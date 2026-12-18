#!/usr/bin/env python3
"""M99: measure the installed TypeScript baseline and the Python candidate.

Both executables are addressed by absolute path in a neutral directory, on
identical fixtures and hardware, interleaved per repetition. Raw samples are
kept beside medians and ranges; no previously recorded median is reused.
"""

from __future__ import annotations

import json
import os
import platform
import shutil
import statistics
import subprocess
import sys
import tempfile
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPEATS = int(os.environ.get("XPRAX_MEASURE_REPEATS", "5"))
TYPESCRIPT = os.environ.get(
    "XPRAX_TS", "/tmp/opencode/m89/consumer/node_modules/.bin/xprax"
)
PYTHON = os.environ.get("XPRAX_PY", "/tmp/opencode/m91/consumer/.venv/bin/xprax")
# The real external project path is supplied explicitly and stays out of
# evidence: XPRAX_EXTERNAL=/path/to/project python3 measure.py
EXTERNAL = os.environ.get("XPRAX_EXTERNAL")


def fixture(root: Path) -> Path:
    path = root / "fixture"
    path.mkdir()
    for index in range(40):
        rows = "\n".join(
            f'<p style="color:{"#777777" if row % 2 else "#767676"};'
            f'background:#ffffff">row {row}</p>'
            for row in range(10)
        )
        (path / f"page-{index}.html").write_text(rows)
    return path


def mixed(root: Path) -> Path:
    path = root / "mixed"
    (path / "site").mkdir(parents=True)
    (path / "site" / "index.html").write_text(
        '<link rel="stylesheet" href="shared.css">'
        '<p class="muted">mixed</p>'
    )
    (path / "site" / "shared.css").write_text(
        ".muted{color:#777777;background:#ffffff}"
    )
    (path / "app" / "lib").mkdir(parents=True)
    (path / "app" / "pubspec.yaml").write_text("name: app\n")
    (path / "app" / "lib" / "main.dart").write_text(
        "Widget build() => ColoredBox(color: Color(0xFFFFFFFF), "
        "child: Text('Hello', style: TextStyle(color: Color(0xFF777777))));\n"
    )
    return path


def one(executable: str, args: list[str], cwd: str) -> dict[str, float | int]:
    started = time.perf_counter_ns()
    process = subprocess.Popen(
        [executable, *args],
        cwd=cwd,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        bufsize=1,
    )
    first_line = first_finding = None
    assert process.stdout is not None
    for line in process.stdout:
        now = time.perf_counter_ns()
        if first_line is None:
            first_line = now
        if first_finding is None and '"type":"finding"' in line:
            first_finding = now
    ended = time.perf_counter_ns()
    _, status, usage = os.wait4(process.pid, 0)
    process.returncode = os.waitstatus_to_exitcode(status)
    process.stderr.close()
    return {
        "exit": process.returncode,
        "coldStartMs": ((first_line or started) - started) / 1e6,
        "firstFindingMs": (
            (first_finding - started) / 1e6 if first_finding is not None else None
        ),
        "totalMs": (ended - started) / 1e6,
        "peakRssKiB": usage.ru_maxrss,
        "cpuMs": (usage.ru_utime + usage.ru_stime) * 1000,
    }


def version(executable: str, cwd: str) -> dict[str, float | int]:
    started = time.perf_counter_ns()
    process = subprocess.Popen(
        [executable, "--version"], cwd=cwd, stdout=subprocess.DEVNULL
    )
    _, status, usage = os.wait4(process.pid, 0)
    process.returncode = os.waitstatus_to_exitcode(status)
    return {
        "totalMs": (time.perf_counter_ns() - started) / 1e6,
        "peakRssKiB": usage.ru_maxrss,
        "cpuMs": (usage.ru_utime + usage.ru_stime) * 1000,
    }


def summarize(samples: dict[str, list[float]]) -> dict[str, object]:
    output = {}
    for key, values in samples.items():
        clean = [value for value in values if value is not None]
        if not clean:
            output[key] = {"median": None, "min": None, "max": None, "raw": values}
            continue
        output[key] = {
            "median": statistics.median(clean),
            "min": min(clean),
            "max": max(clean),
            "raw": values,
        }
    return output


def footprint(path: str) -> int:
    total = 0
    for directory, _, files in os.walk(path):
        for name in files:
            try:
                total += os.path.getsize(os.path.join(directory, name))
            except OSError:
                pass
    return total


def main() -> int:
    for executable in (TYPESCRIPT, PYTHON):
        if not os.access(executable, os.X_OK):
            print(f"not executable: {executable}", file=sys.stderr)
            return 2
    work = Path(tempfile.mkdtemp(prefix="xprax-m99-", dir="/tmp/opencode"))
    neutral = work / "neutral"
    neutral.mkdir()
    cases = {
        "fixture40x10": fixture(work),
        "mixedWorkspace": mixed(work),
    }
    if EXTERNAL:
        cases["externalProject"] = Path(EXTERNAL)
    engines = {"typescript": TYPESCRIPT, "python": PYTHON}
    samples: dict[str, dict[str, list[float]]] = {
        f"{engine}:{case}": {
            "coldStartMs": [],
            "firstFindingMs": [],
            "totalMs": [],
            "peakRssKiB": [],
            "cpuMs": [],
        }
        for engine in engines
        for case in cases
    }
    warm: dict[str, list[float]] = {engine: [] for engine in engines}
    versions: dict[str, dict[str, list[float]]] = {
        engine: {"totalMs": [], "peakRssKiB": [], "cpuMs": []}
        for engine in engines
    }
    for repeat in range(REPEATS):
        for engine, executable in engines.items():
            for case, path in cases.items():
                result = one(executable, ["check", str(path), "--format", "ndjson"], str(neutral))
                bucket = samples[f"{engine}:{case}"]
                for key in bucket:
                    bucket[key].append(result[key])  # type: ignore[arg-type]
            # Warm edit: the same changed bytes for both engines, then rerun.
            page = cases["fixture40x10"] / "page-0.html"
            rows = "\n".join(
                f'<p style="color:{"#777777" if row % 2 else "#767676"};'
                f'background:#ffffff">row {row}</p>'
                for row in range(10)
            )
            page.write_text(rows + f"\n<!-- warm {repeat} -->\n")
            result = one(
                executable,
                ["check", str(cases["fixture40x10"]), "--format", "ndjson"],
                str(neutral),
            )
            warm[engine].append(result["totalMs"])  # type: ignore[arg-type]
            measured = version(executable, str(neutral))
            for key, value in measured.items():
                versions[engine][key].append(value)  # type: ignore[arg-type]
    python_site = os.path.join(os.path.dirname(os.path.dirname(PYTHON)), "lib")
    report = {
        "method": (
            "Each sample spawns the installed executable by absolute path in a neutral "
            "directory. First line and first finding are timestamped while reading the "
            "NDJSON stream; total ends at process exit. Peak RSS and CPU come from "
            "os.wait4 on that process. The versions and all cases are interleaved per "
            "repetition. Warm edit appends one comment to one fixture file and reruns."
        ),
        "hardware": {
            "cpu": next(
                (
                    line.split(":", 1)[1].strip()
                    for line in open("/proc/cpuinfo")
                    if line.startswith("model name")
                ),
                "unknown",
            ),
            "cores": os.cpu_count(),
            "os": platform.platform(),
            "arch": platform.machine(),
            "python": platform.python_version(),
        },
        "fixture": {
            "files": 40,
            "textNodes": 400,
            "mixed": "one Web target with linked shared CSS and one Flutter target",
            "external": "<EXTERNAL_PROJECT_A> (path redacted)",
        },
        "repeats": REPEATS,
        "commands": {
            "typescript": TYPESCRIPT,
            "python": PYTHON,
            "external": "<EXTERNAL_PROJECT_A>",
        },
        "cases": {
            key: summarize(value) for key, value in {**samples, "warmEdit:typescript": {"totalMs": warm["typescript"]}, "warmEdit:python": {"totalMs": warm["python"]}}.items()
        },
        "versionProbe": {engine: summarize(value) for engine, value in versions.items()},
        "footprintBytes": {
            "typescriptInstalled": footprint(
                os.path.dirname(os.path.dirname(os.path.realpath(TYPESCRIPT)))
            ),
            "pythonSitePackages": footprint(python_site),
            "note": (
                "TypeScript excludes the Bun runtime and the Core checkout; Python "
                "includes tinycss2 and webencodings but excludes the interpreter."
            ),
        },
        "unsupported": {
            "browserLayout": "Not measured: static analysis has no rendering stage.",
            "fieldWebVitals": "Not measured: no real-user data.",
            "processTreeRss": (
                "Measured for the CLI process itself; neither engine spawns children "
                "during a static check."
            ),
        },
    }
    destination = HERE / "resources.json"
    destination.write_text(json.dumps(report, indent=2, sort_keys=True) + "\n")
    shutil.rmtree(work, ignore_errors=True)
    print(destination)
    for key, value in report["cases"].items():
        rss = value.get("peakRssKiB", {}).get("median")
        print(
            f"{key}: total {value['totalMs']['median']:.1f} ms "
            f"[{value['totalMs']['min']:.1f}, {value['totalMs']['max']:.1f}]"
            + (f" rss {rss:.0f} KiB" if rss is not None else "")
        )
    return 0


if __name__ == "__main__":
    sys.exit(main())
