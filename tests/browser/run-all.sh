#!/usr/bin/env bash
# Builds the app, runs the unit tests, serves the repo on :8765 and runs every browser test.
# Tests whose profiles are missing from tests/browser/data say SKIPPED instead of failing.
set -u
cd "$(dirname "$0")/../.."
python3 build.py || exit 1
node tests/test_core.js | tail -1
node tests/audit_test.js | tail -1
if ! curl -s -o /dev/null http://localhost:8765/index.html; then
  (python3 -m http.server 8765 --directory "$PWD" >/dev/null 2>&1 &) ; sleep 1
fi
cd tests/browser
for t in smoke.test.js backup.test.js wipe-restore-folders.test.js rules-savefolder.test.js android.test.js review.test.js real-data.check.js money.check.js; do
  echo "== $t"; timeout 600 node "$t" 2>&1 | tail -1
done
