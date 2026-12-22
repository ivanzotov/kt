#!/bin/sh
# Records the pictures of the sample again. Needed after every change in .github/sample/shop, because a record belongs to a commit.
set -e
root=$(cd "$(dirname "$0")/../.." && pwd)
at=$(mktemp -d)
trap 'kill $one $two 2>/dev/null; wait 2>/dev/null; rm -rf "$at"' EXIT
sh "$root/.github/scripts/sample.sh" "$at" >/dev/null
cp -R "$at/shop" "$at/old"
cp "$root/.github/sample/before/OrderCard.js" "$at/old/web/OrderCard.js"
git -C "$at/old" -c user.name=Sample -c user.email=sample@example.com -c commit.gpgsign=false commit -qam 'The card before the change'
node "$root/.github/scripts/serve_shop.mjs" "$at/shop" 4871 & one=$!
node "$root/.github/scripts/serve_shop.mjs" "$at/old" 4872 & two=$!
sleep 1
kt="$root/scripts/pdf/kt.mjs"
node "$kt" screen order http://127.0.0.1:4871/ --click '#pay' --select .order --data 'POST /orders' --work "$at/pdf"
node "$kt" screen order-before http://127.0.0.1:4872/ --click '#pay' --select .order --in "$at/old" --work "$at/pdf"
mkdir -p "$root/assets/pdf/screens"
cp "$at"/pdf/screens/* "$root/assets/pdf/screens/"
