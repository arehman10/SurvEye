#!/usr/bin/env sh
# A new theme must not touch the themes people already use.
#
#   sh tests/test_existing_themes.sh /path/to/older/surveye.jar
#
# Builds the synthetic review dashboard with the older jar and with this one,
# in each of the five older themes, and compares the files. They must be the
# same byte for byte, except for the version number and the build time in the
# footer. Without an older jar the test says so and stops.
#
# The 2.3.5 jar, the last one before theme(capital), is in the git history:
#   git show f23c121:surveye_2_3_5.jar > /tmp/surveye_2_3_5.jar
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
OLD_JAR=${1:-}
NEW_JAR="$ROOT/surveye.jar"

if [ -z "$OLD_JAR" ]; then
  echo "SKIP existing themes: no older jar given (usage: sh tests/test_existing_themes.sh older.jar)"
  exit 0
fi
if [ ! -f "$OLD_JAR" ]; then
  echo "SKIP existing themes: older jar not found: $OLD_JAR"
  exit 0
fi
OLD_JAR=$(CDPATH= cd -- "$(dirname -- "$OLD_JAR")" && pwd)/$(basename -- "$OLD_JAR")

TMP=$(mktemp -d "${TMPDIR:-/tmp}/surveye-themes.XXXXXX")
trap 'rm -rf "$TMP"' EXIT HUP INT TERM

# One dashboard: the engine writes it, then the finish is laid over it, as the
# Stata command does. $1 jar, $2 output, $3 engine theme, the rest is the finish.
build() {
  jar=$1; page=$2; engine_theme=$3; shift 3
  awk -F '\t' -v OFS='\t' -v page="$page" -v theme="$engine_theme" -v tmp="$TMP" '
    $1 == "output"      { $2 = page }
    $1 == "status"      { $2 = tmp "/status.tsv" }
    $1 == "diagnostics" { $2 = tmp "/diagnostics.txt" }
    $1 == "theme"       { $2 = theme }
    { print }
  ' "$ROOT/tests/review_demo_config.tsv" > "$TMP/config.tsv"
  (cd "$ROOT" && java -jar "$jar" --config "$TMP/config.tsv") > "$TMP/build.log" 2>&1 ||
    { cat "$TMP/build.log" >&2; echo "FAIL: $jar could not build theme $engine_theme" >&2; exit 1; }
  java -cp "$jar" org.worldbank.surveye.AppearancePlugin "$page" "$@"
}

# The footer reads "Generated <time><br>SurvEye <version>". Only that is hidden,
# and it must be there exactly once, so that nothing else can hide behind it.
mask() {
  sed -E 's/[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}([.][0-9]+)?Z<br>SurvEye [0-9]+[.][0-9]+[.][0-9]+/TIME AND VERSION/' "$1" > "$2"
  if [ "$(grep -o 'TIME AND VERSION' "$2" | wc -l)" -ne 1 ]; then
    echo "FAIL: the footer of $1 does not show one time and version" >&2
    exit 1
  fi
}

# $1 what is compared, then the engine theme and the finish.
compare() {
  name=$1; shift
  build "$OLD_JAR" "$TMP/old.html" "$@"
  build "$NEW_JAR" "$TMP/new.html" "$@"
  mask "$TMP/old.html" "$TMP/old.masked"
  mask "$TMP/new.html" "$TMP/new.masked"
  if ! cmp "$TMP/old.masked" "$TMP/new.masked"; then
    echo "FAIL: $name differs from the older version" >&2
    diff "$TMP/old.masked" "$TMP/new.masked" | cut -c1-200 | head -20 >&2
    exit 1
  fi
  echo "same  $name"
}

# The finish options are the ones surveye.ado sends when the user names none.
compare editorial worldbank editorial glow editorial rounded soft subtle 1280
for theme in worldbank clean forest dark; do
  compare "$theme" "$theme" "$theme" auto auto auto auto none 0
done
# And once with every finish option set to something else.
compare "worldbank with its own finish options" \
  worldbank worldbank plain modern square lifted reveal 1600

echo "PASS the five older themes are unchanged"
