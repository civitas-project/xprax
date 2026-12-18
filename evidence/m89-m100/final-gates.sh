#!/usr/bin/env bash
# M100 final gate run. Every command is recorded with its result in
# final-gates.log; the script exits non-zero if any gate fails.
#
#   bash final-gates.sh core   # TypeScript verify/cli jobs + Python unit gates
#   bash final-gates.sh e2e    # measurement, rollback, Studio browser and HMR
#   bash final-gates.sh all    # both, one log
set -u
cd "$(dirname "$0")/../.." || exit 2
REPO=$(pwd)
STAGE=${1:-all}
LOG=evidence/m89-m100/final-gates.log
if [ "$STAGE" != "e2e" ]; then
  : > "$LOG"
fi
FAILED=0
run() {
  local label=$1
  shift
  local start
  start=$(date +%s)
  echo "=== $label: $*" >>"$LOG"
  "$@" >>"$LOG" 2>&1
  local code=$?
  local seconds=$(( $(date +%s) - start ))
  if [ "$code" -eq 0 ]; then
    echo "PASS $label ${seconds}s" | tee -a "$LOG"
  else
    echo "FAIL $label exit=$code ${seconds}s" | tee -a "$LOG"
    FAILED=1
  fi
}
run_in() {
  local dir=$1
  local label=$2
  shift 2
  local start
  start=$(date +%s)
  echo "=== $label (in $dir): $*" >>"$LOG"
  (cd "$dir" && "$@") >>"$LOG" 2>&1
  local code=$?
  local seconds=$(( $(date +%s) - start ))
  if [ "$code" -eq 0 ]; then
    echo "PASS $label ${seconds}s" | tee -a "$LOG"
  else
    echo "FAIL $label exit=$code ${seconds}s" | tee -a "$LOG"
    FAILED=1
  fi
}

if [ "$STAGE" = "core" ] || [ "$STAGE" = "all" ]; then
  # Existing TypeScript workflows: verify and cli jobs.
  run bun-install bun install --frozen-lockfile
  run bun-check bun run check
  run bun-build bun run build
  run studio-asset-sync cp cli/dist/assets/index.html cli/dist/assets/app.js cli/dist/assets/app.css python/src/xprax/assets/
  run bun-tests bun test tests
  run bun-qualify bun run qualify
  run bun-measure bun tools/measure.mjs
  run_in artifacts/solid checksum-solid sha256sum -c SHA256SUMS.txt
  run_in artifacts checksum-artifacts sha256sum -c SHA256SUMS.txt
  run_in adapters/flutter flutter-analyze flutter analyze
  run_in adapters/flutter flutter-test flutter test
  run confirmation bun tools/cli.ts check confirmation
  run package-verify bash evidence/m67-m70/package/verify.sh
  run bun-cli-build bun run cli
  run bun-cli-tests bun test cli/tests

  # Python candidate gates.
  run_in python uv-sync uv sync --locked
  run_in python ruff-check uv run --frozen ruff check .
  run_in python ruff-format uv run --frozen ruff format --check .
  run_in python pyright uv run --frozen pyright
  run_in python pytest uv run --frozen pytest
  run_in python uv-build uv build
  run_in /tmp/opencode/m91/consumer consumer-install uv pip install --python .venv/bin/python --force-reinstall --no-deps $REPO/python/dist/xprax-0.6.0.dev0-py3-none-any.whl
  run consumer-check bash evidence/m89-m100/consumer-check.sh
  run baseline-self-test python3 evidence/m89-m100/baseline/runner.py --xprax /tmp/opencode/m89/consumer/node_modules/.bin/xprax --self-test
  run parity python3 evidence/m89-m100/parity.py --typescript /tmp/opencode/m89/consumer/node_modules/.bin/xprax --python /tmp/opencode/m91/consumer/.venv/bin/xprax
fi

if [ "$STAGE" = "e2e" ] || [ "$STAGE" = "all" ]; then
  run measure python3 evidence/m89-m100/measure.py
  run rollback python3 evidence/m89-m100/rollback.py
  run studio-browser bun evidence/m89-m100/studio-browser.mjs
  run maintainer-hmr bun evidence/m89-m100/maintainer-hmr.mjs
  run whitespace git diff --check
fi

echo "GATES_FAILED=$FAILED" | tee -a "$LOG"
exit "$FAILED"
