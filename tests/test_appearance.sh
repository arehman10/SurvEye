#!/usr/bin/env sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
WORK=$(mktemp -d "${TMPDIR:-/tmp}/surveye-appearance.XXXXXX")
TMP="$WORK/page.html"
trap 'rm -rf "$WORK"' EXIT HUP INT TERM

cat > "$TMP" <<'HTML'
<!doctype html>
<html><head><meta charset="utf-8"><style>body{margin:0}</style></head>
<body data-theme="worldbank"><main class="wrap"><section class="hero"><h1>Preview</h1></section><section class="story"><div class="panel">Panel</div></section></main></body></html>
HTML

java -cp "$ROOT/surveye.jar" org.worldbank.surveye.AppearancePlugin \
  "$TMP" editorial glow editorial rounded soft subtle 1280

grep -Fq 'data-surveye-finish="editorial"' "$TMP"
grep -Fq 'data-surveye-background="glow"' "$TMP"
grep -Fq 'data-surveye-page-width="1280"' "$TMP"
grep -Fq 'id="surveye-appearance-overrides"' "$TMP"
grep -Fq '.brandbar,.topline{display:none!important}' "$TMP"
grep -Fq 'id="surveye-appearance-motion"' "$TMP"
grep -Fq 'radial-gradient(circle at 12% -8%' "$TMP"
grep -Fq '.wrap{max-width:1280px}' "$TMP"
grep -Fq '@media (prefers-reduced-motion:reduce)' "$TMP"

# Applying the finish twice must replace the prior block rather than duplicate it.
java -cp "$ROOT/surveye.jar" org.worldbank.surveye.AppearancePlugin \
  "$TMP" clean auto auto auto auto none 0
[ "$(grep -Fc 'id="surveye-appearance-overrides"' "$TMP")" -eq 1 ]
[ "$(grep -Fc 'id="surveye-appearance-motion"' "$TMP" || true)" -eq 0 ]
grep -Fq 'data-surveye-finish="clean"' "$TMP"
grep -Fq 'data-surveye-background="auto"' "$TMP"

# ---- theme(capital) ---------------------------------------------------------
# Capital brings a style sheet, a script and a typeface from the jar. A Turkish
# title is used because the capital I with a dot once moved the insertion point.

fail() { echo "FAIL: $*" >&2; exit 1; }
# Lays a finish over a page. $1 page, $2 theme, then the finish options; without
# them the ones surveye.ado sends for every theme except editorial.
finish() {
  page=$1; theme=$2; shift 2
  [ "$#" -gt 0 ] || set -- auto auto auto auto none 0
  java -cp "$ENGINE" org.worldbank.surveye.AppearancePlugin "$page" "$theme" "$@"
}
ENGINE="$ROOT/surveye.jar"
PLAIN="$WORK/plain.html"
PAGE="$WORK/capital.html"
cat > "$PLAIN" <<'HTML'
<!doctype html>
<html><head><meta charset="utf-8"><title>İstanbul İşletme Anketi</title><style>body{margin:0}</style>
</head>
<body data-theme="worldbank"><div class="topline"></div><div class="brandbar"><div class="wrap"><img alt="" src="data:image/png;base64,AA=="></div></div><main class="wrap"><h1>İstanbul İşletme Anketi</h1></main>
</body></html>
HTML

cp "$PLAIN" "$PAGE"
finish "$PAGE" capital
grep -Fq 'data-surveye-finish="capital"' "$PAGE" || fail "capital is not the finish of the page"
[ "$(grep -Fc '<style id="surveye-appearance-overrides">' "$PAGE")" -eq 1 ] || fail "capital needs one style block"
[ "$(grep -Fc '<script id="surveye-appearance-theme">' "$PAGE")" -eq 1 ] || fail "capital needs one script block"
[ "$(grep -Fc 'surveye-appearance-motion' "$PAGE" || true)" -eq 0 ] || fail "capital has no entrance motion of its own"
[ "$(grep -Fxc '</head>' "$PAGE")" -eq 1 ] && [ "$(grep -Fxc '</body></html>' "$PAGE")" -eq 1 ] ||
  fail "a block was put inside a tag of the Turkish page"
if grep -Fq '@theme' "$PAGE"; then fail "@theme was left in the page"; fi

# The bar above the header is hidden only when it holds no picture. The other
# themes hide it always, as before.
grep -Fxq '.brandbar:not(:has(img)){display:none!important}' "$PAGE" || fail "capital must hide an empty logo bar"
if grep -Fq '.brandbar,.topline{display:none!important}' "$PAGE"; then fail "capital must show the logo"; fi

# The same theme again changes nothing; another theme leaves nothing of it.
cp "$PAGE" "$WORK/once.html"
finish "$PAGE" capital
cmp -s "$WORK/once.html" "$PAGE" || fail "applying capital twice changes the page"
finish "$PAGE" capital auto auto auto auto subtle 0
[ "$(grep -Fc '<script id="surveye-appearance-' "$PAGE")" -eq 2 ] || fail "capital with motion needs two script blocks"
finish "$PAGE" clean
cp "$PLAIN" "$WORK/clean.html"
finish "$WORK/clean.html" clean
cmp -s "$WORK/clean.html" "$PAGE" || fail "something of capital stays when another theme follows"

# Both typeface files are inside the page, unchanged.
for font in open-sans-latin-wght-normal.woff2 open-sans-latin-ext-wght-normal.woff2; do
  { printf 'src:url(data:font/woff2;base64,'
    base64 < "$ROOT/src/resources/themes/$font" | tr -d '\n'
    printf ') format("woff2")}\n'; } > "$WORK/font.txt"
  grep -Fq -f "$WORK/font.txt" "$WORK/once.html" || fail "$font is not in the page"
done
[ "$(grep -c '^@font-face{font-family:"Open Sans".*font-weight:300 800;.*unicode-range:U+' "$WORK/once.html")" -eq 2 ] ||
  fail "the two Open Sans rules are not as expected"
grep -Fq 'SIL OPEN FONT LICENSE' "$WORK/once.html" || fail "the typeface travels without its licence"

# The theme adds nothing that a page would fetch. Comments may name an address,
# and SVG needs the name of its format, which looks like one but is never read.
node - "$WORK/once.html" <<'JS'
const page = require("fs").readFileSync(process.argv[2], "utf8");
const block = (tag, id) => page.split("<" + tag + ' id="' + id + '">')[1].split("</" + tag + ">")[0];
const added = block("style", "surveye-appearance-overrides") + block("script", "surveye-appearance-theme");
const code = added.replace(/\/\*[\s\S]*?\*\//g, "").split("http://www.w3.org/2000/svg").join("");
const found = code.match(/(https?:)?\/\/[a-z0-9-]+\.[a-z0-9.\/-]+|@import|\bfetch\s*\(|XMLHttpRequest|importScripts|sendBeacon/gi) || [];
if (found.length) { console.error("FAIL: capital adds an address or a request: " + found.slice(0, 5).join(", ")); process.exit(1); }
JS

# "</script>" and "<!--" inside the theme's script must not end or confuse the
# script block, and must still mean the same to JavaScript.
mkdir "$WORK/engine"
(cd "$WORK/engine" && unzip -q "$ROOT/surveye.jar")
printf '%s\n' 'globalThis.tricky="</script><!-- </SCRIPT >";' > "$WORK/engine/resources/themes/theme-kit.js"
printf '%s\n' 'globalThis.after=1;' > "$WORK/engine/resources/themes/capital.js"
ENGINE="$WORK/engine"
cp "$PLAIN" "$PAGE"
finish "$PAGE" capital
node - "$PAGE" <<'JS'
const page = require("fs").readFileSync(process.argv[2], "utf8");
const script = page.split('<script id="surveye-appearance-theme">')[1].split(/<\/script/i)[0];
new Function(script)();
if (globalThis.after !== 1 || globalThis.tricky !== "</script><!-- </SCRIPT >" || script.includes("<!--")) {
  console.error("FAIL: text that looks like a closing tag breaks the theme's script"); process.exit(1);
}
JS

# A jar without one of the files stops with its name and leaves the page alone.
rm "$WORK/engine/resources/themes/capital.css"
cp "$PLAIN" "$PAGE"
if finish "$PAGE" capital 2> "$WORK/error.txt"; then fail "a missing theme file was not noticed"; fi
grep -Fq 'resources/themes/capital.css' "$WORK/error.txt" || fail "the message does not name the missing theme file"
cmp -s "$PLAIN" "$PAGE" || fail "the page changed although a theme file was missing"
finish "$PAGE" clean || fail "the other themes must not need the files of capital"

echo "Appearance tests passed."
