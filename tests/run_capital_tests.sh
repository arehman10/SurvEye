#!/usr/bin/env sh
# theme(capital) in a real browser.
#
#   sh tests/run_capital_tests.sh
#
# Builds two invented dashboards with the engine in this folder and lays
# theme(capital) over them, as the Stata command does: the review demo, and a
# small survey with unusual answers (tests/capital_edge_fixture.js). Then
# test_capital_numbers.js recomputes every number on them, and
# test_capital_browser.js uses them like a reader. About three minutes.
# Needs the npm package playwright and its Chromium; without them it says SKIP.
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
JAR="$ROOT/surveye.jar"
[ -f "$JAR" ] || { echo "FAIL: $JAR not found; run bash ./build.sh first" >&2; exit 1; }
TMP=$(mktemp -d "${TMPDIR:-/tmp}/surveye-capital.XXXXXX")
trap 'rm -rf "$TMP"' EXIT HUP INT TERM

# $1 configuration file, $2 the page it writes. The finish options are the ones
# surveye.ado sends when the user names none.
build() {
  (cd "$ROOT" && java -jar "$JAR" --config "$1") > "$TMP/build.log" 2>&1 ||
    { cat "$TMP/build.log" >&2; echo "FAIL: no dashboard from $1" >&2; exit 1; }
  java -cp "$JAR" org.worldbank.surveye.AppearancePlugin "$2" capital auto auto auto auto none 0
}

awk -F '\t' -v OFS='\t' -v tmp="$TMP" '
  $1 == "output"      { $2 = tmp "/review_demo.html" }
  $1 == "status"      { $2 = tmp "/status.tsv" }
  $1 == "diagnostics" { $2 = tmp "/diagnostics.txt" }
  { print }
' "$ROOT/tests/review_demo_config.tsv" > "$TMP/review_demo.tsv"
build "$TMP/review_demo.tsv" "$TMP/review_demo.html"

mkdir "$TMP/edge"
node "$ROOT/tests/capital_edge_fixture.js" "$TMP/edge" > /dev/null
build "$TMP/edge/edge.tsv" "$TMP/edge/page.html"
mv "$TMP/edge/page.html" "$TMP/unusual_answers.html"

# Both tests run on both pages, whatever the first one says.
result=0
for page in "$TMP/review_demo.html" "$TMP/unusual_answers.html"; do
  node "$ROOT/tests/test_capital_numbers.js" "$page" || result=1
  node "$ROOT/tests/test_capital_browser.js" "$page" || result=1
done
[ "$result" -eq 0 ] || { echo "FAIL theme(capital) in the browser" >&2; exit 1; }
