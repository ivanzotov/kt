#!/bin/sh
# Makes the sample shop a git repository and a work folder next to it: sample.sh <folder>
set -e
root=$(cd "$(dirname "$0")/../.." && pwd)
mkdir -p "$1"
cd "$1"
cp -R "$root/.github/sample/shop" shop
cp "$root/.github/sample/trace.mjs" .
cd shop
git init -q
git add .
GIT_AUTHOR_DATE='2026-01-31T12:00:00Z' GIT_COMMITTER_DATE='2026-01-31T12:00:00Z' git -c user.name=Sample -c user.email=sample@example.com -c commit.gpgsign=false commit -qm 'The book shop'
cd ..
node "$root/scripts/pdf/kt.mjs" new pdf --repo shop
cd pdf
node "$root/scripts/pdf/kt.mjs" prove tests --expect 'fail 0' -- node --test
node "$root/scripts/pdf/kt.mjs" prove run --expect 'answer 201' --expect '"paid":true' -- node ../trace.mjs .
