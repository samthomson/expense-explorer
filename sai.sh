#!/bin/bash

# start the app, and run the importer, then open a web browser

set -e
cd "$(dirname "$0")"

[ -f .env ] || { echo "error: .env not found - run: cp .env.sample .env" >&2; exit 1; }

# wait until a curl succeeds: arg 1 is a label, the rest are passed to curl
wait_for() {
	local label="$1"; shift
	printf 'waiting for %s ' "$label"
	for i in $(seq 1 600); do
		curl -sf -o /dev/null "$@" && { echo 'ok'; return 0; }
		printf '.'; sleep 1
	done
	echo; echo "error: $label not available after 600s" >&2; exit 1
}

# containers bind-mount ./server and ./client, so they need host node_modules to run
# (fresh clone only - skipped once installed)
[ -d server/node_modules ] || docker compose run --rm --no-deps server yarn
[ -d client/node_modules ] || docker compose run --rm --no-deps client yarn

# --wait blocks until the elasticsearch healthcheck passes (vs the old fixed sleeps)
docker compose up -d --build --wait

echo "Running data import..."
docker compose run --rm server yarn run import

echo "Waiting for the app to come up..."
# a bare GET /graphql returns 400 by design, so probe it with a real query
wait_for "graphql api" -X POST http://localhost:3300/graphql -H 'Content-Type: application/json' -d '{"query":"{ __typename }"}'
wait_for "web app" http://localhost:3400

echo "Opening browser..."
# linux - others here: https://stackoverflow.com/questions/38147620/shell-script-to-open-a-url#38147878
open http://localhost:3400
