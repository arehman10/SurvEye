#!/usr/bin/env sh
# The command configurator offers every theme, and what it writes can be used:
# the Stata command names the chosen theme, and the engine accepts the config
# file. Editorial and Capital are finishes that only the Stata command adds; the
# engine stops at their names, so the config file must leave them out.
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
WORK=$(mktemp -d "${TMPDIR:-/tmp}/surveye-configurator.XXXXXX")
trap 'rm -rf "$WORK"' EXIT HUP INT TERM

printf 'mode\tconfigure\nquestionnaire\t%s\noutput\t%s\nstatus\t%s\nreplace\t1\n' \
  "$ROOT/tests/review_demo_questionnaire.html" "$WORK/configure.html" "$WORK/status.tsv" > "$WORK/configure.tsv"
java -jar "$ROOT/surveye.jar" --config "$WORK/configure.tsv" > /dev/null

# Runs the page's own script against the few browser features it needs, picks
# each theme in turn, and saves the config file it offers for download.
node - "$WORK" <<'JS'
const fs = require("fs"), vm = require("vm"), folder = process.argv[2];
const page = fs.readFileSync(folder + "/configure.html", "utf8");
const inner = (open) => page.split(open)[1].split("</script>")[0];
const spec = JSON.parse(inner('<script id="surveye-spec" type="application/json">'));
const made = [];

function element(tag) {
  const node = { tag, childNodes: [], style: {}, dataset: {}, listeners: {}, className: "", value: "", own: "",
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    appendChild(child) { node.childNodes.push(child); return child; },
    addEventListener(type, run) { (node.listeners[type] = node.listeners[type] || []).push(run); },
    setAttribute() {}, remove() {}, click() {}, select() {} };
  Object.defineProperty(node, "textContent", {
    get: () => node.own + node.childNodes.map((child) => child.textContent).join(""),
    set: (text) => { node.own = "" + text; node.childNodes.length = 0; } });
  Object.defineProperty(node, "children", { get: () => node.childNodes });
  Object.defineProperty(node, "firstChild", { get: () => node.childNodes[0] || null });
  made.push(node);
  return node;
}
const specNode = element("script"); specNode.textContent = JSON.stringify(spec);
const app = element("div");
const documentStub = { createElement: element, body: element("body"),
  getElementById: (id) => (id === "surveye-spec" ? specNode : id === "app" ? app : null) };
const store = JSON.stringify({ sel: ["sector", "bank_account"] });
const windowStub = { localStorage: { getItem: () => store, setItem() {} } };
vm.runInNewContext(inner("<script>\n"), { document: documentStub, window: windowStub, navigator: {}, console, setTimeout });

const fail = (text) => { console.error("FAIL: " + text); process.exit(1); };
const reach = (node, all) => { all.push(node); node.childNodes.forEach((child) => reach(child, all)); return all; };
const output = made.find((node) => node.id === "cmd-output");
const note = made.find((node) => node.className === "cmd-note");
const tab = (text) => made.find((node) => node.tag === "button" && node.own === text).listeners.click[0]();
const picker = reach(app, []).find((node) => node.tag === "select" && node.childNodes.some((o) => o.value === "editorial"));
const themes = picker.childNodes.map((option) => option.value);
const expected = ["worldbank", "editorial", "capital", "clean", "forest", "dark"];
if (themes.join() !== expected.join()) fail("the configurator offers " + themes.join(", "));

for (const theme of themes) {
  picker.value = theme; picker.listeners.change[0]();
  tab("Stata command");
  if (!output.textContent.includes("theme(" + theme + ")")) fail("the Stata command leaves out theme(" + theme + ")");
  tab("Engine config (TSV)");
  fs.writeFileSync(folder + "/" + theme + ".tsv", output.textContent);
  const finish = theme === "editorial" || theme === "capital";
  if (finish !== note.textContent.includes("theme(" + theme + ")")) fail("the note beside the config file is wrong for " + theme);
}
JS

# The engine must build a dashboard from each of the six files.
for theme in worldbank editorial capital clean forest dark; do
  awk -F '\t' -v OFS='\t' -v data="$ROOT/tests/review_demo_data.csv" -v page="$WORK/$theme.html" '
    $1 == "data" { $2 = data } $1 == "output" { $2 = page } { print }' "$WORK/$theme.tsv" > "$WORK/run.tsv"
  java -jar "$ROOT/surveye.jar" --config "$WORK/run.tsv" > "$WORK/log.txt" 2>&1 ||
    { cat "$WORK/log.txt" >&2; echo "FAIL: the engine rejects the config file written for $theme" >&2; exit 1; }
  case "$theme" in editorial|capital) base=worldbank ;; *) base=$theme ;; esac
  grep -Fq "<body data-theme=\"$base\"" "$WORK/$theme.html" ||
    { echo "FAIL: the config file written for $theme does not build the $base page" >&2; exit 1; }
done

echo "PASS configurator themes"
