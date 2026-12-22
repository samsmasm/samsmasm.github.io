#!/bin/bash
# Every check for sums2: the levels (node), then the page in a real browser. About a minute.
cd "$(dirname "$0")/../.." || exit 1
node sums2/test/levels.js || exit 1
python3 -m http.server 8177 >/dev/null 2>&1 & S=$!; trap 'kill $S' EXIT; sleep 1
node sums2/test/browser.js http://localhost:8177/sums2/
