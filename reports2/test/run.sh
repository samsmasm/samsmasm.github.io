#!/usr/bin/env bash
# Runs the engine tests, then the browser smoke test against a temporary local server.
# The smoke test needs Playwright to be resolvable (global install: NODE_PATH=$(npm root -g)).
set -e
cd "$(dirname "$0")/.."
node test/engine.test.mjs
ROOT="$(cd .. && pwd)"
PORT=$((8200 + RANDOM % 500))
python3 -m http.server "$PORT" --directory "$ROOT" >/dev/null 2>&1 &
SERVER=$!
trap 'kill $SERVER 2>/dev/null' EXIT
sleep 1
NODE_PATH="${NODE_PATH:-$(npm root -g)}" node test/smoke.mjs "http://localhost:$PORT" "$@"
