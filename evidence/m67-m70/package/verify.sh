#!/usr/bin/env bash
# Requires a built dist (bun run build). Packs, installs into a clean consumer
# and runs the same contract as tools/measure.mjs.
set -euo pipefail
root=$(cd "$(dirname "$0")/../../.." && pwd)
cd "$root"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
bun pm pack --destination "$tmp" --quiet >/dev/null
cd "$tmp"
printf '{"private":true,"type":"module"}' > package.json
bun add "$tmp"/*.tgz --ignore-scripts >/dev/null 2>&1
cp "$root/evidence/m67-m70/package/check.mts" .
echo "bun: $(bun check.mts)"
echo "node: $(node check.mts)"
"$root/node_modules/.bin/tsc" --ignoreConfig --strict --noEmit --module NodeNext --target es2023 check.mts
echo "tsc: OK"
