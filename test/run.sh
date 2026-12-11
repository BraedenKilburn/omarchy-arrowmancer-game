#!/bin/bash
# Plays the game's own files in headless Chromium and prints what happened; exits 1 if anything is wrong.
#   test/run.sh          the checks: rules that were once broken, or that nothing else would notice breaking
#   test/run.sh bots     how far simulated players get, for tuning PACE
# Needs node 22 or later, Chromium or Chrome, and three.min.js in the folder above the repo, or at $THREE.
set -euo pipefail
repo=$(cd "$(dirname "$0")/.." && pwd); script=${1:-checks}; three=${THREE:-$repo/../three.min.js}
[[ -f $repo/test/$script.js ]] || { echo "test/run.sh: there is no test/$script.js" >&2; exit 1; }
[[ -f $three ]] || { echo "test/run.sh: three.min.js isn't at $three" >&2; exit 1; }
for file in "$repo"/src/*.js "$repo"/src/*/*.js; do node --check "$file"; done

tmp=$(mktemp -d); trap 'rm -rf "$tmp" 2>/dev/null || true' EXIT
mkdir "$tmp/game"; cp "$three" "$tmp/three.min.js"
cp -r "$repo"/{index.html,styles.css,src} "$repo/test/$script.js" "$tmp/game/"
sed -i "s#<script src=\"src/main.js\"></script>#&<script src=\"$script.js\"></script>#" "$tmp/game/index.html"
node "$repo/test/page.mjs" "file://$tmp/game/index.html#seed=1" "$tmp/profile"
