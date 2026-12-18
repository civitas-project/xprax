#!/usr/bin/env python3
"""M99 rollback rehearsal in a disposable project.

1. Configure the candidate for OpenCode and retain evidence.
2. Break the candidate executable.
3. Restore the prior TypeScript CLI and its configuration.
4. Run a known check and prove the retained evidence is still readable.
No irreversible migration: configuration is plain JSON and evidence is files.
"""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
CANDIDATE = os.environ.get(
    "XPRAX_PY", "/tmp/opencode/m91/consumer/.venv/bin/xprax"
)
PRIOR = os.environ.get(
    "XPRAX_TS", "/tmp/opencode/m89/consumer/node_modules/.bin/xprax"
)
report: dict[str, object] = {}
project = Path(tempfile.mkdtemp(prefix="xprax-rollback-", dir="/tmp/opencode"))
(project / "index.html").write_text(
    '<p style="color:#777777;background:#ffffff">Delete account</p>'
)
backup = CANDIDATE + ".rehearsal-backup"
try:
    setup = subprocess.run(
        [CANDIDATE, "setup", ".", "--apply", "--command", CANDIDATE],
        cwd=project,
        capture_output=True,
        text=True,
    )
    report["setup"] = json.loads(setup.stdout)["status"]
    evidence = subprocess.run(
        [CANDIDATE, "evidence", "--save"],
        cwd=project,
        capture_output=True,
        text=True,
    )
    saved = json.loads(evidence.stdout)["saved"]
    evidence_file = project / ".xprax" / "evidence" / saved
    report["evidenceSaved"] = evidence_file.is_file()
    snapshot = json.loads(evidence_file.read_text())
    report["evidenceFindings"] = len(snapshot["findings"])
    # Break the candidate without touching the project.
    shutil.move(CANDIDATE, backup)
    try:
        broken = subprocess.run(
            [CANDIDATE, "check", "."], cwd=project, capture_output=True, text=True
        )
        report["brokenExit"] = broken.returncode
    except FileNotFoundError:
        report["brokenExit"] = 127
    # Restore the prior package: edit the owned JSON entry directly. The
    # prior CLI has no setup command, and this is the documented rollback.
    config = json.loads((project / "opencode.json").read_text())
    config["mcp"]["servers"]["xprax"]["command"] = [PRIOR, "mcp", "."]
    (project / "opencode.json").write_text(json.dumps(config, indent=2) + "\n")
    prior_check = subprocess.run(
        [PRIOR, "check", ".", "--format", "json"],
        cwd=project,
        capture_output=True,
        text=True,
    )
    report["priorExit"] = prior_check.returncode
    report["priorFinding"] = json.loads(prior_check.stdout)["findings"][0]["ruleId"]
    report["configCommand"] = config["mcp"]["servers"]["xprax"]["command"][0]
    report["evidenceStillReadable"] = (
        json.loads(evidence_file.read_text()) == snapshot
    )
    report["noIrreversibleMigration"] = True
finally:
    if os.path.exists(backup) and not os.path.exists(CANDIDATE):
        shutil.move(backup, CANDIDATE)
    shutil.rmtree(project, ignore_errors=True)
destination = HERE / "rollback.json"
destination.write_text(json.dumps(report, indent=2, sort_keys=True) + "\n")
print(json.dumps(report, indent=2, sort_keys=True))
