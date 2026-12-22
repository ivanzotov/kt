#!/bin/sh
# Makes the document of the example pull request again, and the pictures of the README: example.sh <new folder>
# The shop and its pull request: https://github.com/ivanzotov/kt-example
set -e
root=$(cd "$(dirname "$0")/../.." && pwd)
mkdir -p "$1"
cd "$1"
[ -d shop ] || git clone -q -b pay-once https://github.com/ivanzotov/kt-example.git shop
git -C shop rev-parse -q --verify main >/dev/null || git -C shop branch main origin/main
[ -d old ] || git -C shop worktree add -q --detach ../old main
node "$root/scripts/pdf/kt.mjs" new pdf --repo shop
cp "$root/.github/example/charges.mjs" "$root/.github/example/risks.mjs" .
cd pdf
rm art/* screens/*
cp "$root"/.github/example/*.json "$root/.github/example/pages.mjs" "$root/.github/example/short.mjs" "$root/.github/example/theme.css" .
cp "$root"/.github/example/art/*.svg art/
npm i --silent @fontsource-variable/figtree
kt="$root/scripts/pdf/kt.mjs"
node "$kt" prove tests -- node --test
node "$kt" prove before -- node ../charges.mjs ../old 1
node "$kt" prove one-test -- node --test --test-name-pattern=clicks
node "$kt" prove one-server -- node ../charges.mjs . 1
node "$kt" prove two-servers -- node ../charges.mjs . 2
for what in lost refused unknown odd; do node "$kt" prove $what -- node ../risks.mjs . $what; done
(cd ../shop && PORT=4881 exec node server.js) & one=$!
(cd ../old && PORT=4882 exec node server.js) & two=$!
trap 'kill $one $two 2>/dev/null' EXIT
sleep 1
node "$kt" screen card http://127.0.0.1:4881/ --click '#pay' --select .order --data 'POST /orders'
node "$kt" screen card-before http://127.0.0.1:4882/ --click '#pay' --select .order --in ../old
node "$kt" build .
cd ..
npm i --silent --prefix tools playwright-core sharp
NODE_PATH="$PWD/tools" node "$root/.github/scripts/readme.mjs" pdf/out/result.html
