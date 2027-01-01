#!/bin/sh
# Makes the lesson about SQLite from its cards, without a network: lesson.sh <new folder>
set -e
root=$(cd "$(dirname "$0")/../.." && pwd)
kt="$root/scripts/pdf/kt.mjs"
node "$kt" new "$1" --learn SQLite
cp "$root"/.github/sample/lesson/lab/* "$1/lab/"
node "$kt" source https://sqlite.org/about.html "$1" --from "$root/.github/sample/lesson/sources/about.md"
node "$kt" source https://sqlite.org/wal.html "$1" --from "$root/.github/sample/lesson/sources/locking.md"
node "$kt" source https://sqlite.org/pragma.html "$1" --from "$root/.github/sample/lesson/sources/pragma.md"
node "$kt" source https://sqlite.org/foreignkeys.html "$1" --from "$root/.github/sample/lesson/sources/foreignkeys.md"
node "$kt" source https://sqlite.org/queryplanner.html "$1" --from "$root/.github/sample/lesson/sources/queryplanner.md"
node "$kt" source https://sqlite.org/backup.html "$1" --from "$root/.github/sample/lesson/sources/backup.md"
node "$kt" prove run --work "$1" --expect 'after {"orders":1}' --expect 'database is locked' -- node shop.mjs
node "$kt" prove look --work "$1" --expect '1: The Long Road, 12' --expect 'integrity_check' -- node look.mjs
node "$kt" prove links --work "$1" --expect 'new {"error":"FOREIGN KEY constraint failed"}' --expect 'careless {"orders":2}' -- node links.mjs
node "$kt" prove search --work "$1" --expect 'before: SCAN orders' --expect 'USING INDEX orders_buyer' -- node search.mjs
node "$kt" prove copies --work "$1" --expect 'plain {"error":"no such table: orders"}' --expect 'copy {"orders":1}' -- node copies.mjs
node "$root/.github/scripts/fill.mjs" "$1" "$root/.github/sample/lesson/cards.mjs"
node "$kt" next "$1" || true
