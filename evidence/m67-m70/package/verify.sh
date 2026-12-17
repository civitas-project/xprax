#!/usr/bin/env bash
# Requires a built dist. Packs the Core package, installs it into a clean
# consumer and runs the five-export contract on Bun and Node.
# Overrides for controlled tests: XPRAX_VERIFY_CONSUMER (prepared directory),
# XPRAX_BUN, XPRAX_NODE, XPRAX_TSC.
set -euo pipefail
root=$(cd "$(dirname "$0")/../../.." && pwd)
consumer=${XPRAX_VERIFY_CONSUMER:-}
cleanup=()
if [[ -z $consumer ]]; then
	consumer=$(mktemp -d)
	cleanup+=("$consumer")
fi
trap 'rm -rf "${cleanup[@]}"' EXIT
if [[ ! -d $consumer/node_modules/xprax ]]; then
	cd "$root"
	bun pm pack --destination "$consumer" --quiet >/dev/null
	cd "$consumer"
	printf '{"private":true,"type":"module"}' > package.json
	bun add "$consumer"/*.tgz --ignore-scripts >/dev/null 2>&1
fi
cp "$root/evidence/m67-m70/package/check.mts" "$consumer/check.mts"
cd "$consumer"
status=0
# Capture output and status first, print afterwards, keep the worst status.
probe() {
	local label=$1 code=0 output
	shift
	output=$("$@" 2>&1) || code=$?
	((code == 0)) || status=$code
	if ((code == 0)); then
		printf '%s: %s\n' "$label" "${output:-OK}"
	else
		printf '%s: %s\n' "$label" "${output:-exit $code}"
	fi
}
probe bun "${XPRAX_BUN:-bun}" check.mts
probe node "${XPRAX_NODE:-node}" check.mts
probe tsc "${XPRAX_TSC:-$root/node_modules/.bin/tsc}" --ignoreConfig --strict --noEmit --module NodeNext --target es2023 check.mts
exit "$status"
