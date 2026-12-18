#!/usr/bin/env bash
# Clean wheel consumer: no editable imports, no Bun or Node on PATH.
set -u
XPRAX=${1:-/tmp/opencode/m91/consumer/.venv/bin/xprax}
PROJECT=${2:-/tmp/opencode/m91/project}
cd "$PROJECT" || exit 2
printf '<p style="color:#777777;background:#ffffff">Delete account</p>\n' >index.html
env PATH=/usr/bin:/bin "$XPRAX" --version || exit 1
env PATH=/usr/bin:/bin "$XPRAX" check . --format json >failing.json
code=$?
test "$code" -eq 1 || { echo "expected exit 1, got $code"; exit 1; }
python3 - <<'EOF' || exit 1
import json
value = json.load(open("failing.json"))
assert value["exit"] == 1
assert value["findings"][0]["ruleId"] == "web.text-contrast"
EOF
printf '<p style="color:#767676;background:#ffffff">Delete account</p>\n' >index.html
env PATH=/usr/bin:/bin "$XPRAX" check . --format json >passing.json || exit 1
python3 - <<'EOF'
import json
value = json.load(open("passing.json"))
assert value["exit"] == 0 and value["findings"] == []
EOF
rm -f failing.json passing.json
echo "consumer ok: installed wheel, no Bun/Node, exits 1 then 0"
