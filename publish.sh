#!/bin/zsh
# Tests, packs and puts the game online on the gh-pages branch. The version before stays there, for anyone who still has the old page open.
set -e
cd "${0:A:h}"
for t in core push layers magnet custom copies edits sync haul run; do node test/$t.mjs > /tmp/rp-$t.log || { grep -v '^ok' /tmp/rp-$t.log; exit 1; }; done
node pack.mjs
[[ -f private/private-words.py ]] && { python3 -I private/private-words.py dist; python3 -I private/private-words.py .; }
out=$(mktemp -d)/pages
git fetch -q origin gh-pages 2>/dev/null && git worktree add -q -B gh-pages "$out" origin/gh-pages || git worktree add -q --orphan -B gh-pages "$out"
old=$(sed -n 's#.*src="v/\([0-9a-f]*\)/.*#\1#p' "$out/index.html" 2>/dev/null || true)
new=$(ls dist/v)
for d in "$out"/v/*(N/); do [[ ${d:t} == $old || ${d:t} == $new ]] || git -C "$out" rm -rq "v/${d:t}"; done
cp -R dist/. "$out"/
git -C "$out" add -A
git -C "$out" diff --cached --quiet && echo "nothing new" || { git -C "$out" commit -q -m "Publish version $new"; git push -q origin gh-pages; echo "pushed version $new"; }
git worktree remove --force "$out"
