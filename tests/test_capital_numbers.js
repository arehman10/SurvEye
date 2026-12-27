#!/usr/bin/env node
"use strict";

/*
 * Checks every number that theme(capital) adds to a dashboard.
 *
 *   node tests/test_capital_numbers.js path/to/dashboard.html
 *
 * The dashboard must have been built with theme(capital). The test takes the
 * raw rows out of the file, works out each number again with the short
 * functions in part 2, and compares the result with what the page prints or
 * draws: without a filter, with one and with two, with few interviews left,
 * with weights on and off, in both currencies, for every choice in "Compare
 * by", and for number questions split by group in the customise window. Nothing
 * in part 2 calls the theme or the engine. The definitions are explained in
 * docs/capital-theme-methods.md.
 * It ends with "PASS <n> numbers" or lists the differences. A line that starts
 * with KNOWN is a wrong median of the engine itself; the note explains it.
 *
 * It needs the npm package "playwright" and its Chromium, and says SKIP without
 * them. If Node does not find the package, set SURVEYE_QA_NODE_MODULES to the
 * node_modules folder.
 *
 * Why a real browser and not jsdom, as in test_dashboard_dom.js: Capital draws
 * the bars, some numbers and the thin lines of the charts on a canvas, and jsdom
 * has no canvas and no page layout. Here the drawing commands are recorded, so
 * the test reads what is really drawn.
 */

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { pathToFileURL } = require("node:url");

function dependency(name) {
  const modules = process.env.SURVEYE_QA_NODE_MODULES;
  for (const place of [name, modules && path.join(modules, name)]) {
    try { if (place) return require(place); } catch (error) { if (error.code !== "MODULE_NOT_FOUND") throw error; }
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* 1  The raw rows and the questionnaire facts inside the HTML file     */
/* ------------------------------------------------------------------ */

if (!process.argv[2]) {
  console.error("Usage: node tests/test_capital_numbers.js dashboard.html");
  process.exit(2);
}
const file = path.resolve(process.argv[2]);
const html = fs.readFileSync(file, "utf8");
if (!/<body[^>]*data-surveye-finish="capital"/.test(html)) {
  console.error("This file was not built with theme(capital): " + file);
  process.exit(2);
}
const payload = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]).find(s => /^\s*var META=/.test(s));
const inside = {};
vm.runInNewContext(payload, inside);
const { META, DATA, CONFIG } = inside;

const SMALLEST = 10;      // a group or question with fewer answers is not shown
const GAP_SMALLEST = 30;  // a group with fewer answers, or fewer effective answers with weights, takes no part in "Widest gaps"
const MOST_GROUPS = 6;    // groups shown side by side under "Split by" and in the widest gaps
const IN_FIGURE = 12;     // groups in an opened figure; the line on its card is there only if these are all of them
const LIST = 3;           // rows in each of the three lists
const BY_MOST = 0.9;      // questions stand side by side only if this part of ALL interviews answered them
const TAIL_FROM = 20;     // a histogram with fewer answers is never cut

/* ------------------------------------------------------------------ */
/* 2  The statistics, written from their definitions                    */
/* ------------------------------------------------------------------ */

let weightsOn = !!CONFIG.weighted, dollars = false;      // the two switches

const kindOf = v => (META[v] || {}).kind;
const isNumber = v => kindOf(v) === "hist" || kindOf(v) === "discrete";
const isMulti = v => !!(META[v] || {}).multi || kindOf(v) === "multibar";
const isBlank = x => x === null || x === undefined || x === "";
const listed = {};                                       // the code lists of each question, kept as sets of text
Object.keys(META).forEach(v => { listed[v] = { missing: new Set((META[v].missing || []).map(String)), special: new Set((META[v].special || []).map(String)) }; });
const setAside = (v, x) => listed[v].missing.has(String(x));     // the codes in missingcodes()
const isSpecial = (v, x) => listed[v].special.has(String(x));    // "don't know", "refused" in the questionnaire
const yesCodes = v => (META[v].affirmative || []).map(String);
const labelOf = v => (META[v] && META[v].label) || v;
const answerLabel = (v, code) => { const names = META[v].labels || {}; return (Object.prototype.hasOwnProperty.call(names, code) && names[code]) || String(code); };   // an answer can be the word "constructor"
const weightOf = row => (weightsOn ? Number(row._w) : 1);
const sum = list => list.reduce((a, b) => a + b, 0);

/* Did this interview give a usable answer to the question? */
function answered(v, row) {
  const x = row[v];
  if (isMulti(v)) return Array.isArray(x) && (x.length === 0 || x.some(code => !isBlank(code) && !setAside(v, code)));
  if (Array.isArray(x)) return x.length > 0;
  if (isBlank(x) || setAside(v, x)) return false;
  if (kindOf(v) === "date") return isDate(String(x).trim());
  if (!isNumber(v)) return true;
  return Number.isFinite(Number(x)) && !(Number(x) < 0 && isSpecial(v, x));   // -9 "don't know" is not a measurement
}

/* A date counts if a year and a month can be read in it: 2024-05-17, 17/05/2024, 17may2024,
   2024m5, 2024q2, or the plain number of a Stata date. */
function isDate(text) {
  const month = m => m >= 1 && m <= 12;
  const joined = text.match(/^\d{4}(m|q|h|w)(\d{1,2})$/i), yearFirst = text.match(/\d{4}[-/.](\d{1,2})/), yearLast = text.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.]\d{4}\b/), word = text.match(/\b\d{1,2}[\s-]*([a-z]{3})[a-z]*[\s-]*\d{4}\b/i);
  if (joined) return joined[1].toLowerCase() === "m" ? month(+joined[2]) : true;
  if (yearFirst) return month(+yearFirst[1]);
  if (word) return "jan feb mar apr may jun jul aug sep oct nov dec".split(" ").includes(word[1].toLowerCase());
  if (yearLast) return month(+yearLast[1]) || month(+yearLast[2]);
  return text !== "" && Number.isFinite(Number(text));
}

/* Was it answered in at least nine in ten of all interviews? Filters play no part. */
const known90 = {};
function answeredByMost(v) {
  if (!(v in known90)) known90[v] = DATA.length > 0 && DATA.filter(row => answered(v, row)).length >= BY_MOST * DATA.length - 1e-9;
  return known90[v];
}

/* Per cent of the answers (weighted when weights are on) that are one of the codes. */
function share(v, codes, rows) {
  const valid = rows.filter(row => answered(v, row)), base = sum(valid.map(weightOf));
  const hit = valid.filter(row => (isMulti(v) ? row[v] : [row[v]]).some(x => codes.includes(String(x))));
  return { value: base > 0 ? 100 * sum(hit.map(weightOf)) / base : null, n: valid.length, raw: hit.length, effective: effective(valid) };
}
/* How many answers with equal weights would tell as much: (sum of w)^2 / sum of w^2. Frequency
   weights stand for interviews that were really made, so there it is the sum of the weights. */
function effective(rows) {
  const w = rows.map(weightOf), all = sum(w);
  if (!weightsOn) return rows.length;
  return String(CONFIG.weightType || "").toLowerCase() === "fweight" ? all : all > 0 ? all * all / sum(w.map(x => x * x)) : 0;
}

/* The answers to a number question as [value, weight], smallest first, in the currency shown. */
function numbers(v, rows) {
  const rate = dollars && CONFIG.usd && CONFIG.usd.variables.includes(v) ? CONFIG.usd.rate : 1;
  return rows.filter(row => answered(v, row)).map(row => [Number(row[v]) / rate, weightOf(row)]).sort((a, b) => a[0] - b[0]);
}

/* Median as in Stata's "summarize, detail": sort, add up the weights, and take
   the first value at which more than half of the weight is reached. If exactly
   half is reached at a value, take the mean of that value and the next one.
   "tie" is then the lower of the two: see known() in part 3. */
function median(v, rows) {
  const points = numbers(v, rows), half = sum(points.map(p => p[1])) / 2;
  let reached = 0, value = null, tie = null;
  for (let i = 0; i < points.length && value === null; i++) {
    reached += points[i][1];
    if (Math.abs(reached - half) < 1e-9 * half) { value = (points[i][0] + points[i + 1][0]) / 2; tie = points[i][0]; }
    else if (reached > half) value = points[i][0];
  }
  return { value, tie, n: points.length };
}
function mean(v, rows) {
  const points = numbers(v, rows), base = sum(points.map(p => p[1]));
  return base > 0 ? sum(points.map(p => p[0] * p[1])) / base : null;
}

/* The codes that occur, in questionnaire order; codes the questionnaire does not list follow. */
function codesIn(v, rows) {
  const seen = new Set(rows.filter(row => answered(v, row)).flatMap(row => row[v]).filter(x => !isBlank(x) && !setAside(v, x)).map(String));
  const codes = (META[v].order || []).map(String).filter(x => seen.has(x));
  seen.forEach(x => { if (!codes.includes(x)) codes.push(x); });
  return codes;
}
/* The answers that most people (by weight) gave: one code, or several if they are level. */
function topAnswers(v, rows) {
  const all = codesIn(v, rows).map(code => ({ code, s: share(v, [code], rows).value })), most = Math.max(...all.map(a => a.s));
  return all.filter(a => a.s >= most - 1e-9).map(a => a.code);
}

/* ---- filters and groups ---- */
function passes(v, row, wanted) {
  const x = row[v];
  if (kindOf(v) === "completion" || META[v].filterMode === "completion") return wanted.includes(String(answered(v, row)));
  if (isMulti(v)) return Array.isArray(x) && x.some(code => !setAside(v, code) && wanted.includes(String(code)));
  if (!answered(v, row)) return false;
  return wanted.some(w => w === String(x) || (isNumber(v) && Number(w) === Number(x)));
}
/* The interviews that pass the filters; "but" names a variable whose own filter is ignored. */
function selected(filters, but) {
  return DATA.filter(row => Object.keys(filters).every(v => v === but || passes(v, row, filters[v])));
}
/* Groups that occur, without "don't know" codes; if there are more than "most", the largest of them and any the
   reader filtered to ("wanted"). They stand in questionnaire order. Values the questionnaire does not list, such
   as years, follow in rising order. */
function groupsOf(by, rows, most = MOST_GROUPS, wanted = []) {
  const named = [...new Set((META[by].order || []).map(String).concat(Object.keys(META[by].labels || {})))], found = codesIn(by, rows).filter(k => !isSpecial(by, k)), others = found.filter(k => !named.includes(k));
  if (others.every(k => Number.isFinite(Number(k)))) others.sort((a, b) => a - b); else others.sort();
  const keys = named.filter(k => found.includes(k)).concat(others);
  const all = keys.map((key, i) => ({ key, i, label: answerLabel(by, key), rows: rows.filter(row => passes(by, row, [key])) }));
  const largest = all.slice().sort((a, b) => b.rows.length - a.rows.length || a.i - b.i).slice(0, most);
  return { shown: all.filter(g => largest.includes(g) || wanted.includes(g.key)), largest: largest.length, of: all.length };
}
/* One question split by group. The interviews of each group are the same for every question, so they are kept. */
const kept = {};
function groupsIn(by, filters, most = MOST_GROUPS) {
  const key = by + most + JSON.stringify(filters);
  if (!kept[key]) { const rows = selected(filters, by); kept[key] = { rows, ...groupsOf(by, rows, most, most === IN_FIGURE ? filters[by] : []) }; }
  return kept[key];
}
/* "code" is the answer the figures of a choice question are about. "smallest" is
   10 for bars and dots, 30 for the widest gaps. "most" is the number of groups. */
function split(v, by, filters, code, smallest = SMALLEST, most = MOST_GROUPS) {
  if (v === by || !["yesno", "bar", "donut", "hist", "discrete"].includes(kindOf(v))) return null;
  const { rows, shown } = groupsIn(by, filters, most);
  let measure;
  if (isNumber(v)) measure = r => median(v, r);
  else {
    const codes = yesCodes(v).length ? yesCodes(v) : [code];
    if (codes[0] === undefined) return null;
    measure = r => share(v, codes, r);
  }
  const s = { all: measure(rows), groups: shown.map(g => ({ key: g.key, label: g.label, ...measure(g.rows) })) };
  return s.all.value === null ? null : extremes(s, smallest);
}
function extremes(s, smallest = SMALLEST) {
  s.enough = s.groups.filter(g => g.n >= smallest && g.value !== null && (smallest < GAP_SMALLEST || g.effective >= smallest - 1e-9));
  const values = s.enough.map(g => g.value);
  s.low = Math.min(...values); s.high = Math.max(...values); s.gap = values.length > 1 ? s.high - s.low : null;
  return s;
}
/* The variables a reader can compare by: the filters with separate answers, and the table's groups, if two groups or more occur. */
function groupChoices(filterNames) {
  const usable = v => !isMulti(v) && !["hist", "completion"].includes(kindOf(v)) && META[v].filterMode !== "completion";
  const list = filterNames.filter(usable), own = CONFIG.table && CONFIG.table.by;
  if (own && META[own] && !isMulti(own) && !list.includes(own)) list.unshift(own);
  return list.filter(v => groupsOf(v, DATA).of > 1);
}
/* The page starts with the table's groups if there are 2 to 6 of them, else with
   the first filter that has 2 to 6, else with the table's after all. */
function firstChoice(choices) {
  const own = CONFIG.table && CONFIG.table.by, order = choices.includes(own) ? [own, ...choices] : choices;
  const few = order.find(v => { const n = groupsOf(v, DATA).of; return n >= 2 && n <= MOST_GROUPS; });
  return few || order[0] || null;
}

/* ---- bar charts: which answers get a bar of their own ---- */
function barsOf(v, rows) {
  const codes = codesIn(v, rows), list = codes.map((code, i) => ({ code, i, label: answerLabel(v, code), ...share(v, [code], rows) }));
  if (!(META[v].order || []).length) list.sort((a, b) => b.value - a.value || a.i - b.i);
  /* confidence intervals are drawn by the engine, which stops at seven bars on a compact page */
  const most = Math.max(2, Number(CONFIG.maxCategories) || 12), limit = CONFIG.showCI && CONFIG.density !== "comfortable" ? Math.min(7, most) : most;
  if (list.length <= limit) return { list, rest: null };
  const largest = list.slice().sort((a, b) => b.value - a.value || a.i - b.i).slice(0, limit - 1), out = list.filter(b => !largest.includes(b));
  /* somebody who chose two of the merged answers is counted once */
  return { list: list.filter(b => largest.includes(b)), rest: { size: out.length, ...share(v, out.map(b => b.code), rows) } };
}

/* ---- histograms with a long tail ---- */
/* Must the axis be cut, and just above which value? "upTo" is the weighted 95th
   percentile, or the 99th if the 95th is the smallest value. Where the running sum
   hits the 95 per cent exactly, its last binary digit decides, so both values count. */
function longTail(points) {
  if (points.length < TAIL_FROM) return null;
  const total = sum(points.map(p => p[1])), low = points[0][0], high = points[points.length - 1][0];
  const reach = part => { let up = 0; for (const [x, w] of points) { up += w; if (up >= part) return x; } return high; };
  const plans = [-1e-9, 1e-9].map(hair => {
    const p95 = reach((0.95 + hair) * total), upTo = p95 > low ? p95 : reach((0.99 + hair) * total);
    return upTo > low && high - low > 3 * (upTo - low) ? { upTo } : null;
  });
  return { cut: plans[0], or: plans[1], low, high };
}
/* 1, 2, 2.5 or 5 times a power of ten */
function isRound(step) {
  const power = Math.pow(10, Math.floor(Math.log10(step) + 1e-9));
  return [1, 2, 2.5, 5, 10].some(c => Math.abs(step / power - c) < 1e-6);
}

/* ------------------------------------------------------------------ */
/* 3  How the page writes a number                                      */
/* ------------------------------------------------------------------ */

const locale = CONFIG.locale || "en";
const grouped = x => Number(x).toLocaleString(locale);
/* one decimal, a half goes up, no ".0" */
const percent = x => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 }).format(Math.floor(x * 10 + 0.5) / 1000);
/* 1.83M, 12,345 or up to two decimals */
function bare(x) {
  const size = Math.abs(x);
  return size >= 1e9 ? (x / 1e9).toFixed(2) + "B" : size >= 1e6 ? (x / 1e6).toFixed(2) + "M"
    : size >= 1e4 ? grouped(Math.round(x)) : grouped(Number(x.toFixed(2)));
}
/* the same with the currency in front, if the question is about money */
function amount(v, x) {
  const money = CONFIG.usd && CONFIG.usd.enabled && CONFIG.usd.variables.includes(v);
  return (money ? (dollars ? "USD" : (CONFIG.usd.currency || "").trim()) + " " : "") + bare(x);
}
/* The edge of a bar: as many decimals as the width of the bars needs, at least the usual two (0.0225 with steps of 0.0025). */
function edge(x, step) {
  const size = Math.abs(x), unit = size >= 1e9 ? 1e9 : size >= 1e6 ? 1e6 : 1;
  let decimals = 2;
  while (decimals < 10 && Math.abs(step / unit * 10 ** decimals - Math.round(step / unit * 10 ** decimals)) > 1e-6) decimals++;
  if (unit > 1) return (x / unit).toFixed(decimals) + (unit === 1e9 ? "B" : "M");
  return decimals === 2 && (size < 1e4 || Number.isInteger(step)) ? bare(x) : Number(x.toFixed(decimals)).toLocaleString(locale, { maximumFractionDigits: decimals });
}
const edgeAmount = (v, x, step) => amount(v, 0).slice(0, -1) + edge(x, step);
/* on an axis: 900M, not 900.00M */
const brief = (x, step) => edge(x, step).replace(/(\.\d*?)0+(?=[MB]$)/, "$1").replace(/\.(?=[MB]$)/, "");

/* The name on a key figure: the one the author gave in tablelabels(), if that column of the
   table shows the same statistic (the median of a number, the yes share of a yes/no question);
   otherwise null, and the figure prints the question. */
function shortName(v) {
  const t = CONFIG.table, i = t && t.enabled ? (t.variables || []).indexOf(v) : -1, name = i < 0 ? "" : String((t.labels || [])[i] || "").trim();
  if (!name) return null;
  const stat = String((t.stats || [])[i] || "auto"), codes = yesCodes(v);
  if (isNumber(v)) return ["auto", "median"].includes(stat.toLowerCase()) ? name : null;
  if (kindOf(v) !== "yesno" || codes.length !== 1) return null;
  if (["auto", "share"].includes(stat.toLowerCase())) return name;
  const code = (stat.match(/^share:(.*)$/i) || [])[1];
  return code !== undefined && [codes[0], answerLabel(v, codes[0]).toLowerCase()].includes(code.trim().toLowerCase()) ? name : null;
}

let checked = 0;
const byKind = {}, wrong = [], engineTies = new Set();
function count(kind) { checked++; byKind[kind] = (byKind[kind] || 0) + 1; }
function report(kind, where, printed, expected) { wrong.push(`${kind} | ${where}\n    page:     ${printed}\n    expected: ${expected}`); }
/* The printed text must hold the number as a whole ("6%" is not in "16%" or "6.6%"). A value
   on the edge of rounding may go either way: the order of adding up changes its last binary digit. */
function writtenAs(value, write) {
  if (value === null) return ["–"];
  const hair = 1e-9 * Math.max(1, Math.abs(value));
  return [value, value + hair, value - hair].map(write);
}
function holds(printed, number) {
  for (let i = printed.indexOf(number); i >= 0; i = printed.indexOf(number, i + 1)) {
    if (!/[\p{Nd}.,٫٬]$/u.test(printed.slice(0, i)) && !/^[.,٫٬]?\p{Nd}/u.test(printed.slice(i + number.length))) return true;
  }
  return false;
}
function text(kind, where, printed, value, write) {
  count(kind);
  const accepted = writtenAs(value, write);
  if (!accepted.some(t => holds(printed || "", t))) report(kind, where, printed, accepted[0]);
}
/* One known difference, in the engine and not in Capital (docs/capital-theme-methods.md, "Median"):
   when the weights reach exactly half at a value, but the computer's sum ends a hair above half,
   weightedQuantile() in dashboard.js prints that value instead of the mean of it and the next one.
   Such a case is listed at the end, and the rest of the check goes on with the engine's value. */
function known(where, printed, result, write) {
  if (result.tie === null || result.tie === undefined || !weightsOn || writtenAs(result.value, write).some(t => holds(printed, t)) || !writtenAs(result.tie, write).some(t => holds(printed, t))) return result;
  engineTies.add(`${where}: the page prints ${write(result.tie)}, the definition gives ${write(result.value)}`);
  return { ...result, value: result.tie };
}
function near(kind, where, printed, value, tolerance) {
  count(kind);
  if (!(Math.abs(parseFloat(printed) - value) <= tolerance)) report(kind, where, printed, value);
}
function same(kind, where, printed, expected) {
  count(kind);
  if (String(printed) !== String(expected)) report(kind, where, printed, expected);
}
const noSpaces = t => String(t).replace(/\s+/g, "");

/* ------------------------------------------------------------------ */
/* 4  Reading the page (these functions run inside Chromium)            */
/* ------------------------------------------------------------------ */

/* Before the page starts: remember what is written, filled and ruled on each canvas since it
   was last cleared, in the pixels of the canvas. x is always the left end of a text. */
function recordDrawing() {
  const log = new WeakMap(), proto = CanvasRenderingContext2D.prototype;
  const listOf = ctx => { if (!log.has(ctx.canvas)) log.set(ctx.canvas, []); return log.get(ctx.canvas); };
  const { clearRect, fillText, fillRect, moveTo, stroke } = proto;
  proto.clearRect = function (...a) { log.set(this.canvas, []); return clearRect.apply(this, a); };
  proto.fillText = function (...a) {
    const m = this.getTransform(), w = this.measureText(a[0]).width, rtl = this.direction === "rtl";
    const right = this.textAlign === "right" || this.textAlign === (rtl ? "start" : "end"), left = a[1] - (this.textAlign === "center" ? w / 2 : right ? w : 0);
    listOf(this).push({ text: String(a[0]), x: m.a * left + m.e, y: m.d * a[2] + m.f, w: m.a * w });
    return fillText.apply(this, a);
  };
  proto.fillRect = function (...a) { listOf(this).push({ x: a[0], y: a[1], w: a[2], h: a[3], colour: this.fillStyle }); return fillRect.apply(this, a); };
  proto.moveTo = function (...a) { this.lastMove = a; return moveTo.apply(this, a); };
  proto.stroke = function (...a) { if (this.lastMove) listOf(this).push({ line: this.lastMove[0], colour: this.strokeStyle }); return stroke.apply(this, a); };
  window.drawnOn = canvas => log.get(canvas) || [];
}

/* Waits until the page has stopped changing. */
function settle() {
  return new Promise(resolve => {
    let timer;
    const done = () => { watcher.disconnect(); resolve(); };
    const again = () => { clearTimeout(timer); timer = setTimeout(done, 90); };
    const watcher = new MutationObserver(again);
    watcher.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
    again();
  });
}

/* The cards of the page: which question, what kind, under which title. */
function readCards() {
  const chips = [...document.querySelectorAll(".chip[data-filter]")].map(c => [c.dataset.filter, c.dataset.value]);
  const sections = [...document.querySelectorAll("details.story")].map(s => ({
    id: s.id,
    cards: [...s.querySelectorAll(".panel")].map(p => {
      const canvas = p.querySelector("canvas.chart"), title = p.querySelector(".panel-title");
      return { canvas: canvas.id, id: canvas.dataset.panelId || canvas.dataset.variable, variable: canvas.dataset.variable, kind: canvas.dataset.kind,
        members: (canvas.dataset.members || "").split(/\s+/).filter(Boolean), title: title ? (title.title || title.textContent).trim() : "", heading: title ? title.textContent.trim() : "" };
    }),
  }));
  return { chips, sections };
}

/* What changes with "Compare by": the two menus, the key figures and their comparisons, the widest
   gaps, "Split by". Each figure is clicked open, read and closed again. */
function readGroups() {
  const words = node => (node ? node.textContent.trim() : null), at = (node, name) => node.style.getPropertyValue(name);
  const each = (sel, fn, root) => [...(root || document).querySelectorAll(sel)].map(fn), one = (sel, root) => (root || document).querySelector(sel);
  const menu = sel => { const m = one(sel); return m && { value: m.value, options: [...m.options].map(o => o.value) }; };
  const box = one(".cp-one"), seen = sel => { const node = one(sel, box); return node && !node.hidden ? words(node) : null; };
  const row = (name, lane, number) => ({ key: name.dataset.key, name: words(name.firstElementChild), n: words(one(".cp-n", name)), pale: [name, lane, number].filter(n => n.hasAttribute("data-off")).length, none: lane.hasAttribute("data-none"), from: at(lane.firstChild, "--from"), length: at(lane.firstChild, "--len"), words: words(lane), number: words(number) });
  const read = () => {
    const cells = one(".cp-bars", box).hidden ? [] : [...one(".cp-bars", box).children], rows = [];
    for (let i = 0; i < cells.length; i += 3) rows.push(row(cells[i], cells[i + 1], cells[i + 2]));
    return { title: words(one("h2", box)), note: words(one("header p", box)), shown: rows.length > 0, sorry: seen(".cp-none"), few: seen(".cp-few"), all: rows.pop() || null, rows };
  };
  return {
    menus: { figure: menu(".cp-by"), gaps: menu(".gl-pick") },
    figures: each(".cp-figures .highlight", card => {
      const button = one("button.cp-fig", card), facts = { variable: card.dataset.variable, name: words(one(".highlight-label", card)), whole: one(".cp-fig", card).title, value: words(one(".highlight-value", card)), detail: words(one(".highlight-detail", card)), line: words(one(".cp-line", card)), opened: null };
      if (button) { button.click(); facts.opened = read(); button.click(); }
      return facts;
    }),
    few: each(".cp-regions .cp-few", words),
    gaps: one('.gl-card[data-card="gaps"]') && {
      foot: words(one('.gl-card[data-card="gaps"] .gl-foot')),
      rows: each('.gl-card[data-card="gaps"] .gl-row', row => {
        const range = one(".gl-range", row);
        return { card: row.getAttribute("href").slice(1), label: words(one(".gl-label", row)), value: words(one(".gl-value", row)), ends: each(".gl-end", words, row), low: at(range, "--lo"), high: at(range, "--hi") };
      }) },
    dots: each('.panel[data-row="yesno"]', p => {
      const dots = one(".cp-dots", p), ends = one(".cp-ends", p);
      return { canvas: one("canvas.chart", p).id, split: dots && !dots.hidden ? { dots: each("i", d => ({ title: d.title, at: at(d, "--at") }), dots), ends: each(":scope>span:not(.sr-only)", words, ends), spoken: words(one(".sr-only", ends)) } : null };
    }),
  };
}

/* Everything else Capital prints or draws at this moment. */
function readPage() {
  const words = node => (node ? node.textContent.trim() : null), at = (node, name) => node.style.getPropertyValue(name);
  const each = (sel, fn, root) => [...(root || document).querySelectorAll(sel)].map(fn), one = (sel, root) => (root || document).querySelector(sel);
  const probe = document.createElement("canvas").getContext("2d");
  probe.fillStyle = getComputedStyle(document.body).getPropertyValue("--mark").trim();
  const mark = probe.fillStyle;
  /* the small window at the pointer: title and text, as one string */
  const pointAt = (chart, i) => {
    chart.tooltip.setActiveElements([{ datasetIndex: 0, index: i }], { x: 0, y: 0 });
    const said = [].concat(chart.tooltip.title, ...chart.tooltip.body.map(b => b.lines)).join(" | ");
    chart.tooltip.setActiveElements([], { x: 0, y: 0 });
    return said;
  };
  return {
    lists: Object.fromEntries(each('#glance .gl-card:not([data-card="gaps"])', card => [card.dataset.card, each(".gl-row", row => {
      const bar = one(".gl-bar", row);
      return { card: row.getAttribute("href").slice(1), label: words(one(".gl-label", row)), value: words(one(".gl-value", row)), note: words(one(".gl-note", row)),
        length: at(bar.firstChild, "--v"), all: bar.hasAttribute("data-all") ? at(bar, "--all") : null };
    }, card)])),
    glance: each("#glance .gl-card", card => ({ name: card.dataset.card, foot: words(one(".gl-foot", card)) })),
    dates: each('canvas.chart[data-kind="date"]', canvas => ({ variable: canvas.dataset.variable, stat: words(one(".panel-stat", canvas.closest(".panel"))) })),
    /* grouped cards whose questions all have a yes: the number at the end of each row, and the share the dark part shows */
    families: each('canvas.chart[data-kind="family"]', canvas => {
      const chart = window.Chart.getChart(canvas);
      if (!chart) return null;
      const area = chart.chartArea, rtl = window.CONFIG.direction === "rtl", texts = window.drawnOn(canvas).filter(d => d.text !== undefined && d.y > area.top);
      return { members: canvas.dataset.members.split(/\s+/).filter(Boolean), rows: chart.getDatasetMeta(0).data.map((b, i) => ({ number: texts.filter(d => Math.abs(d.y - b.y) < 12 && (rtl ? d.x < area.left : d.x + d.w > area.right)).map(d => d.text).join(" ") })) };
    }).filter(Boolean),
    yesno: each('.panel[data-row="yesno"]', p => {
      const wrap = one(".chartwrap", p);
      return { canvas: one("canvas.chart", p).id, lead: words(one(".summary-lead strong", p)), all: wrap.hasAttribute("data-all") ? at(wrap, "--all") : null };
    }),
    charts: each('canvas.chart[data-kind="bar"], canvas.chart[data-kind="multibar"], canvas.chart[data-kind="hist"], canvas.chart[data-kind="discrete"]', canvas => {
      const chart = window.Chart.getChart(canvas), drawn = window.drawnOn(canvas), panel = canvas.closest(".panel"), kind = canvas.dataset.kind;
      const card = { canvas: canvas.id, variable: canvas.dataset.variable, kind, stat: words(one(".panel-stat", panel)), table: each(".stats-table td", words, panel) };
      if (!chart) return { ...card, chart: null };
      const area = chart.chartArea, x = chart.scales.x, y = chart.scales.y, bars = chart.getDatasetMeta(0).data, texts = drawn.filter(d => d.text !== undefined);
      if (kind === "hist" || kind === "discrete") {
        const under = texts.filter(d => d.y > area.bottom && d.y <= chart.height), first = Math.min(...under.map(d => d.y));   // the numbers of the axis; its title stands lower
        const data = chart.data.datasets[0].data, median = drawn.find(d => d.line !== undefined && d.colour === mark);
        return { ...card, chart: {
          /* the height and the place come from the drawn bar, "from" and "to" from what stands behind it */
          bars: bars.map((b, i) => ({ height: y.getValueForPixel(b.y), middle: x.getValueForPixel(b.x), from: data[i].lower, to: data[i].upper, last: !!data[i].tail, said: pointAt(chart, i) })),
          axis: under.filter(d => d.y < first + 4).map(d => ({ text: d.text, at: x.getValueForPixel(d.x + d.w / 2), x: d.x, w: d.w })).sort((a, b) => a.x - b.x),
          above: texts.filter(d => d.y < area.top).map(d => d.text), median: median ? x.getValueForPixel(median.line) : null, pixel: Math.abs(x.getValueForPixel(1) - x.getValueForPixel(0)) } };
      }
      const half = bars.length > 1 ? Math.abs(bars[1].y - bars[0].y) / 2 : (area.bottom - area.top) / 2;
      const isName = d => (window.CONFIG.direction === "rtl" ? d.x >= area.right - 3 : d.x + d.w <= area.left + 3);
      return { ...card, chart: { pixel: 100 / (area.right - area.left), bars: bars.map((b, i) => {
        const row = texts.filter(d => Math.abs(d.y - b.y) < half), thin = drawn.find(d => d.w === 3 && d.colour === mark && Math.abs(d.y + d.h / 2 - b.y) < 1.5);
        return { name: row.filter(isName).sort((p, q) => p.y - q.y).map(d => d.text).join(""), number: row.filter(d => !isName(d)).map(d => d.text).join(" "),
          length: x.getValueForPixel(b.x), all: thin ? x.getValueForPixel(thin.x + 1.5) : null, said: pointAt(chart, i) };
      }) } };
    }),
  };
}

/* The buttons a reader would press. */
function press({ filters, weights, usd }) {
  const wanted = c => !!(filters[c.dataset.filter] && filters[c.dataset.filter].includes(c.dataset.value));
  document.querySelectorAll(".chip[data-filter]").forEach(c => { if ((c.getAttribute("aria-pressed") === "true") !== wanted(c)) c.click(); });
  [["weight-toggle", weights], ["usd-toggle", usd]].forEach(([id, on]) => { const box = document.getElementById(id); if (box && !box.disabled && box.checked !== on) box.click(); });
}
/* Charts are drawn as they scroll into view; here all of them are needed. */
function drawCharts() { document.querySelectorAll("canvas.chart").forEach(canvas => window.SurvEyeDashboard.ensureBuilt(canvas)); }
/* The choice of groups stands beside an opened figure and again in the list of gaps; either may be used. */
function compareBy([menu, variable]) {
  const pick = document.querySelector(menu) || document.querySelector(".cp-by, .gl-pick");
  if (pick && pick.value !== variable) { pick.value = variable; pick.dispatchEvent(new Event("change", { bubbles: true })); }
}

/* "Compare by" in the customise window of one chart, chosen as a reader does. An empty name takes it off. */
function splitCard([id, by]) {
  const canvas = document.getElementById(id);
  document.body.click();                                    // closes the window of the chart before
  canvas.closest(".panel").querySelector(".panel-customize").click();
  const menu = [...document.querySelectorAll(".chart-popover select")].find(m => [...m.options].some(o => o.value === (by || window.lastSplit)));
  if (!menu) return false;
  window.lastSplit = by || window.lastSplit; menu.value = by; menu.dispatchEvent(new Event("change", { bubbles: true }));
  return true;
}
function readSplit(id) {
  const canvas = document.getElementById(id), chart = window.Chart.getChart(canvas), area = chart.chartArea, rtl = window.CONFIG.direction === "rtl", texts = window.drawnOn(canvas).filter(d => d.text !== undefined && d.y > area.top - 2), bars = chart.getDatasetMeta(0).data, wide = area.right - area.left;
  const mine = i => texts.filter(d => bars.every(b => Math.abs(d.y - bars[i].y) <= Math.abs(d.y - b.y)));
  return bars.map((b, i) => ({
    name: mine(i).filter(d => (rtl ? d.x >= area.right - 3 : d.x + d.w <= area.left + 3)).sort((p, q) => p.y - q.y).map(d => d.text).join(""), number: mine(i).filter(d => (rtl ? d.x < area.left + 3 : d.x + d.w > area.right - 3)).map(d => d.text).join(" "),
    from: (rtl ? area.right - b.base : b.base - area.left) / wide, to: (rtl ? area.right - b.x : b.x - area.left) / wide }));
}

/* ------------------------------------------------------------------ */
/* 5  Comparing one state of the page with our own numbers              */
/* ------------------------------------------------------------------ */

const near2 = 0.006;   // positions on the page carry two decimals

/* A list of the page against ours. A row must stand at its rank, whichever of two equal questions comes first. */
function ranked(kind, name, rows, expected, value, body) {
  same(kind, `${name}, number of rows`, rows.length, Math.min(LIST, expected.length));
  rows.forEach((row, i) => {
    if (!expected[i]) return;
    const mine = expected.filter(e => e.item.label === row.label && e.item.canvas === row.card), hit = mine.find(e => Math.abs(value(e) - value(expected[i])) < 1e-9);
    count(kind);
    if (!hit) report(kind, `${name}, place ${i + 1}`, `${row.label} ${row.value}`, `${expected[i].item.label} ${value(expected[i])}`);
    else body(row, hit, `${name}, place ${i + 1}, ${hit.item.variable}`);
  });
}

/* Everything that depends on the choice of groups. */
function compareGroups(page, state, layout, by) {
  const { filters } = state, { items, cards, choices } = layout, name = `${state.name} by ${by}`;
  const now = selected(filters), narrowed = now.length !== DATA.length;

  /* 5a the two menus offer the same groups and stand on the same choice */
  if (page.figures.length && by) {
    const menus = choices.length > 1 ? [["opened figure", page.menus.figure], ["list of gaps", page.gaps ? page.menus.gaps : null]].filter(m => m[1]) : [];
    menus.forEach(([where, menu]) => { same("compare by", `${name}, menu in the ${where}`, menu.value, by); same("compare by", `${name}, choices in the ${where}`, menu.options.join(" "), choices.join(" ")); });
  }

  /* 5b the key figures: the name, the large number, the line under it, and the comparison that a click opens */
  page.figures.forEach(f => {
    const v = f.variable, where = `${name}, figure ${v}`, isShare = !isNumber(v), detail = f.detail || "", short = shortName(v), opened = f.opened;
    const write = x => (isShare ? percent(x) : amount(v, x)), beside = x => (isShare ? percent(x) : bare(x));   // no currency at a group
    let mine, whole, code;
    if (kindOf(v) === "completion") [mine, whole] = [now, DATA].map(rows => { const all = sum(rows.map(weightOf)); return { value: all > 0 ? 100 * sum(rows.filter(row => answered(v, row)).map(weightOf)) / all : null }; });
    else if (isNumber(v)) [mine, whole] = [median(v, now), median(v, DATA)];
    else {
      /* the answer most common among the interviews shown; if two are level, the one the page names */
      const top = topAnswers(v, now), shorten = t => (t.length > 46 ? t.slice(0, 45) + "…" : t);
      code = top.find(c => detail.startsWith(shorten(answerLabel(v, c)))) || top[0];
      const codes = yesCodes(v).length ? yesCodes(v) : [code];
      mine = share(v, codes, now); whole = share(v, codes, DATA);
      if (mine.value !== null && codes[0] !== undefined) same("figure names its answer", where, detail.startsWith(shorten(codes.map(c => answerLabel(v, c)).join(" / "))), true);
    }
    /* a short name of the author's own stands on the card only if it means the same number; the question is then one click or the pointer away */
    if (short) { same("name of a figure", where, f.name, short); if (opened && f.whole) same("name of a figure", where + ", the question when opened", opened.note.startsWith(f.whole), true); }
    else same("name of a figure", where + ", no short name", !!CONFIG.table && (CONFIG.table.labels || []).includes(f.name) && f.name !== labelOf(v), false);
    const shown = mine.value !== null && (isNumber(v) || kindOf(v) === "completion" || yesCodes(v).length || code !== undefined);
    if (shown) text("large figure", where, f.value, known(where, f.value || "", mine, write).value, write);
    const opens = by && ["yesno", "bar", "donut", "hist", "discrete"].includes(kindOf(v)), overAll = narrowed && whole.value !== null && (isNumber(v) || kindOf(v) === "completion" || yesCodes(v).length || code !== undefined);
    same("figure can be opened", where, !!opened, !!opens);
    if (overAll) { const value = known(where, f.line || "", whole, write).value; text("value for all interviews", where, f.line || "(nothing)", value, write); if (opens && opened) text("value for all interviews", where + ", opened", opened.note, value, write); }
    if (!opens || !opened) { if (!overAll) same("line under a figure", where, f.line, ""); return; }
    same("name of a figure", where + ", title when opened", opened.title, f.name);

    let s = split(v, by, filters, code, SMALLEST, IN_FIGURE);
    if (s) { s.all = known(where, (opened.all || {}).number || "", s.all, beside); s.groups = s.groups.map((g, i) => known(`${where}=${g.key}`, (opened.rows[i] || {}).number || "", g, beside)); extremes(s); }
    if (s && s.gap === null) s = null;
    /* without a filter: the lowest and the highest group, unless both would print the same number or some groups are not looked at.
       Where several groups print the same lowest or highest number, no group is named. */
    if (!overAll) {
      const ends = s && s.gap > 0 && groupsIn(by, filters, IN_FIGURE).of <= IN_FIGURE && !writtenAs(s.low, beside).some(t => writtenAs(s.high, beside).includes(t)) ? [s.low, s.high] : [];
      const level = value => s.enough.filter(g => writtenAs(g.value, beside).some(t => writtenAs(value, beside).includes(t))).length;
      if (!ends.length) same("line under a figure", where, f.line, "");
      else if (ends.some(value => level(value) > 1)) {
        ends.forEach((value, i) => text("line under a figure, ties", `${where}, ${i ? "highest" : "lowest"} value`, f.line, value, beside));
        same("line under a figure, ties", where + ", no group named", s.groups.some(g => f.line.includes(g.label + " ")), false);
        if (locale.startsWith("en")) same("line under a figure, ties", where + ", in words", writtenAs(ends[0], beside).some(a => writtenAs(ends[1], beside).some(b => f.line === `By ${labelOf(by)}: ${a} to ${b}`)), true);
      } else {
        const names = value => s.enough.filter(g => Math.abs(g.value - value) < 1e-9).map(g => g.label), pair = names(ends[0]).flatMap(a => names(ends[1]).map(b => [a, b])).find(([a, b]) => f.line.includes(a + " ") && f.line.lastIndexOf(b + " ") > f.line.indexOf(a + " "));
        same("line under a figure", `${where}, "${f.line}" names the lowest and the highest group`, !!pair, true);
        if (pair) { const at = f.line.lastIndexOf(pair[1] + " "); text("line under a figure", where + ", lowest group", f.line.slice(0, at), ends[0], x => `${pair[0]} ${beside(x)}`); text("line under a figure", where + ", highest group", f.line.slice(at), ends[1], x => `${pair[1]} ${beside(x)}`); }
        if (locale.startsWith("en") && pair) same("line under a figure", where + ", in words", writtenAs(ends[0], beside).some(a => writtenAs(ends[1], beside).some(b => f.line === `${pair[0]} ${a} to ${pair[1]} ${b}`)), true);
      }
    }
    same("opened figure has bars", where, opened.shown, !!s);
    same("opened figure says why there are no bars", where, !!opened.sorry, !s);
    if (!s) return;
    const low = isShare ? 0 : Math.min(0, s.low, s.all.value), high = isShare ? 100 : Math.max(s.high, s.all.value, 0), pos = x => 100 * (x - low) / ((high - low) || 1);
    text("opened figure, all together", where, opened.all.number, s.all.value, beside); text("opened figure, all together", where + ", its answers", opened.all.n, s.all.n, x => "n=" + grouped(x));
    near("opened figure, all together", where + " bar", opened.all.length, Math.abs(pos(s.all.value) - pos(0)), near2);
    if (locale.startsWith("en")) same("opened figure, all together", where + ", its words", opened.all.name, Object.keys(filters).some(w => w !== by) ? "All together, with your other filters" : "All together");
    same("opened figure, groups", where, opened.rows.map(r => r.key).join("|"), s.groups.map(g => g.key).join("|"));
    const picked = !!filters[by];                          // a picked group is always there and stands out
    s.groups.forEach((g, i) => {
      const row = opened.rows[i], small = g.n < SMALLEST || g.value === null, w = `${where}=${g.key} (n=${g.n})`;
      if (!row) return;
      same("opened figure, a group", w + " name", row.name, g.label); text("opened figure, a group", w + ", its answers", row.n, g.n, x => "n=" + grouped(x));
      text("opened figure, a group", w, row.number, small ? null : g.value, beside);
      near("opened figure, a group", w + " bar", row.length, small ? 0 : Math.abs(pos(g.value) - pos(0)), near2);
      if (!small) near("opened figure, a group", w + " start of the bar", row.from, pos(Math.min(0, g.value)), near2);
      same("opened figure, a group", w + " pale", row.pale, picked && !filters[by].includes(g.key) ? 3 : 0);
      same("opened figure, a group", w + " too few answers", row.none && !!row.words, small);
    });
    // One group picked: the large figure and that group's bar must agree.
    const only = filters[by] && filters[by].length === 1 && s.enough.find(g => g.key === filters[by][0]);
    if (only) text("figure agrees with its bar", `${where}=${only.key}`, f.value, only.value, write);
  });
  if (!by) return;

  /* 5c "The 6 largest of 9 groups" in the sections, "The 12 largest of 16 groups" under an opened figure */
  const groups = groupsIn(by, filters), inFigure = groupsIn(by, filters, IN_FIGURE);
  [[page.few, groups], [page.figures.map(f => f.opened && f.opened.few), inFigure]].forEach(([notes, g]) => notes.filter(Boolean).forEach(t => { text("group count", name, t, g.largest, grouped); text("group count", name, t, g.of, grouped); }));
  page.figures.filter(f => f.opened && f.opened.shown).forEach(f => {
    same("group count", `${name}, figure ${f.variable}, note about groups left out`, !!f.opened.few, inFigure.of > inFigure.shown.length);
    if (f.opened.few && locale.startsWith("en")) same("group count", `${name}, figure ${f.variable}, the note mentions groups shown because of a filter`, /those you filtered to/.test(f.opened.few), inFigure.shown.length > inFigure.largest);
  });

  /* 5d widest gaps: yes/no questions answered by most, groups with 30 answers or more.
     A yes/no question that is only a headline figure has no card, but takes part. */
  if (page.gaps) {
    const withoutCard = page.figures.map(f => f.variable).filter(v => kindOf(v) === "yesno" && !items.some(i => i.variable === v)).map(v => ({ variable: v, kind: "yesno", label: labelOf(v), canvas: "overview" }));
    const list = items.concat(withoutCard).filter(i => i.kind === "yesno" && answeredByMost(i.variable)).map(item => ({ item, s: split(item.variable, by, filters, undefined, GAP_SMALLEST) }))
      .filter(e => e.s && e.s.gap !== null).sort((a, b) => b.s.gap - a.s.gap);
    ranked("widest gaps", name, page.gaps.rows, list, e => e.s.gap, (row, e, where) => {
      const points = x => grouped(Number(x.toFixed(1)));
      text("widest gaps", where, row.value, e.s.gap, points);
      near("widest gaps", where + " low", row.low, e.s.low, 1e-6); near("widest gaps", where + " high", row.high, e.s.high, 1e-6);
      [[row.ends[0], e.s.low], [row.ends[1], e.s.high]].forEach(([printed, value]) => {
        text("widest gaps", where, printed || "(nothing)", value, percent);
        same("widest gaps", `${where}, group named at ${percent(value)}`, e.s.enough.some(g => Math.abs(g.value - value) < 1e-9 && (printed || "").startsWith(g.label)), true);
      });
    });
    text("widest gaps, small print", name, page.gaps.foot, GAP_SMALLEST, grouped);
    /* the groups that were too small for at least one of these questions are named */
    const small = new Set(items.concat(withoutCard).filter(i => i.kind === "yesno" && answeredByMost(i.variable)).map(i => split(i.variable, by, filters, undefined, GAP_SMALLEST)).filter(Boolean).flatMap(s => s.groups.filter(g => !s.enough.includes(g)).map(g => g.label)));
    const names = groups.shown.map(g => g.label).filter(label => small.has(label)).join(", "), stop = /\u06d4/.test(page.gaps.foot) ? "\u06d4" : ".";
    if (names) same("widest gaps, groups left out", `${name}, ${names}`, page.gaps.foot.includes(": " + names + stop), true);
    else if (locale.startsWith("en")) same("widest gaps, groups left out", name + ", nobody is named", page.gaps.foot.includes("are left out of it."), true);
    if (locale.startsWith("en")) {
      same("widest gaps, small print", name + ", weights", page.gaps.foot.includes("after allowing for the weights"), weightsOn);
      same("widest gaps, small print", name + ", its own filter plays no part", page.gaps.foot.includes(`Your filter on ${labelOf(by)} does not apply to this list.`), !!filters[by]);
    }
    if (list.length && groups.of > MOST_GROUPS) { text("widest gaps, small print", name, page.gaps.foot, MOST_GROUPS, grouped); text("widest gaps, small print", name, page.gaps.foot, groups.of, grouped); }
  }

  /* 5e "Split by": where each group stands on the bar of a yes/no row */
  if (layout.canSplit) page.dots.forEach(p => {
    const v = cards.get(p.canvas).variable, where = `${name}, ${v}`;
    if (!yesCodes(v).length || v === by) return;
    const s = split(v, by, filters);
    same("split by group", where + " shown", !!p.split, !!s && s.enough.length > 0);
    if (!p.split || !s || !s.enough.length) return;
    same("split by group", where + " number of dots", p.split.dots.length, s.enough.length);
    s.enough.forEach(g => {
      const dot = p.split.dots.find(d => d.title.startsWith(g.label + " ")), w = `${where}, ${by}=${g.key}`;
      if (!dot) { report("split by group", w, "no dot", percent(g.value)); return; }
      text("split by group", w, dot.title, g.value, percent); near("split by group", w, dot.at, g.value, near2); text("split by group", w + " read aloud", p.split.spoken, g.value, x => `${g.label} ${percent(x)}`);
    });
    [s.low, s.high].slice(0, p.split.ends.length).forEach((value, i) => text("split by group", `${where}, ${i ? "highest" : "lowest"} group`, p.split.ends[i], value, percent));
    same("split by group", where + " groups named", p.split.ends.length, percent(s.low) === percent(s.high) ? 1 : 2);
    /* two groups with the same share are both named, three or more are counted */
    [s.low, s.high].slice(0, p.split.ends.length).forEach((value, i) => {
      const level = s.enough.filter(g => percent(g.value) === percent(value)), named = level.filter(g => p.split.ends[i].includes(g.label)).length;
      same("split by group", `${where}, ${i ? "highest" : "lowest"} group, names`, named, level.length > 2 ? 0 : level.length);
      if (level.length > 2) text("split by group", `${where}, ${i ? "highest" : "lowest"} group, how many share it`, p.split.ends[i], level.length, grouped);
    });
  });
}

/* Everything that does not. */
function comparePage(page, state, layout) {
  const { filters, name } = state, { items, cards } = layout;
  const now = selected(filters), narrowed = now.length !== DATA.length;
  const yesItems = items.filter(i => i.kind === "yesno" && yesCodes(i.variable).length), most = yesItems.filter(i => answeredByMost(i.variable)), english = locale.startsWith("en");
  const yesShares = list => list.filter(i => answeredByMost(i.variable)).map(item => ({ item, ...share(item.variable, yesCodes(item.variable), now) })).filter(e => e.value !== null && e.n >= SMALLEST);

  /* the two lists of yes shares are there only if most interviews answered at least one yes/no question */
  const single = items.filter(i => !["completion", "family", "comparison"].includes(i.kind));
  same("lists at the top", name, page.glance.map(c => c.name).join(" "), [yesItems.length > 3 && most.length ? "yes" : "", yesItems.length > 1 && most.length && layout.by ? "gaps" : "", single.length > 3 ? "answers" : ""].filter(Boolean).join(" "));

  /* 5f the list of highest yes shares: questions answered by most of all interviews */
  if (page.lists.yes) ranked("highest yes", name, page.lists.yes, yesShares(yesItems).sort((a, b) => b.value - a.value), e => e.value, (row, e, where) => {
    text("highest yes", where, row.value, e.value, percent); near("highest yes", where, row.length, e.value, 1e-6); text("highest yes", where + " n", row.note, e.n, grouped);
    if (narrowed) near("highest yes, thin line", where, row.all, share(e.item.variable, yesCodes(e.item.variable), DATA).value, near2); else same("highest yes, thin line", where, row.all, null);
  });

  /* 5g fewest answers: a plain count, weights play no part; questions that everybody answered are not
     listed, and questions without any answer are only counted in the small print */
  if (page.lists.answers) {
    const none = now.length ? single.filter(i => !now.some(row => answered(i.variable, row))).length : 0, foot = page.glance.find(c => c.name === "answers").foot;
    if (none > 1) text("fewest answers", `${name}, questions without an answer`, foot, none, grouped);
    if (english) same("fewest answers", `${name}, small print on questions without an answer`, /no answer in this selection/.test(foot), none > 0);
    const list = single.map(item => ({ item, n: now.filter(row => answered(item.variable, row)).length }))
      .filter(e => e.n > 0 && e.n < now.length).sort((a, b) => a.n - b.n);
    ranked("fewest answers", name, page.lists.answers, list, e => e.n, (row, e, where) => {
      text("fewest answers", where, row.value, e.n, grouped); text("fewest answers", where + " of", row.note, now.length, grouped); near("fewest answers", where + " bar", row.length, 100 * e.n / now.length, 1e-6);
    });
  }

  page.dates.forEach(d => { const n = now.filter(row => answered(d.variable, row)).length; if (n) text("valid dates", `${name}, ${d.variable}`, d.stat, n, grouped); });

  /* 5h yes/no rows: the share printed large and the thin line for all interviews */
  page.yesno.forEach(p => {
    const v = cards.get(p.canvas).variable, codes = yesCodes(v), where = `${name}, ${v}`;
    if (!codes.length) return;
    const mine = share(v, codes, now), whole = share(v, codes, DATA);
    if (p.lead !== null && codes.length === 1) text("yes share printed large", where, p.lead, mine.value, percent);
    if (narrowed && whole.value !== null) near("yes/no thin line", where, p.all, whole.value, near2); else same("yes/no thin line", where, p.all, null);
  });

  page.families.filter(f => f.members.every(v => yesCodes(v).length === 1 && yesCodes(v)[0] === yesCodes(f.members[0])[0])).forEach(f => f.members.forEach((v, i) => {
    if (f.rows[i]) text("yes share in a grouped card", `${name}, ${v}`, f.rows[i].number, share(v, yesCodes(v), now).value, percent);
  }));

  page.charts.forEach(c => (c.kind === "hist" || c.kind === "discrete" ? compareHistogram(c, now, name) : compareBars(c, now, name, narrowed)));

}

/* 5i bar charts: every answer that has a bar of its own, in order, and the bar that merges the rest */
function compareBars(c, rows, name, narrowed) {
  const v = c.variable, where = `${name}, bars of ${v}`, { list, rest } = barsOf(v, rows), base = sum(rows.filter(row => answered(v, row)).map(weightOf));
  same("bar chart drawn", where, !!c.chart, list.length > 0 && base > 0);
  if (!c.chart || !list.length) return;
  const bars = c.chart.bars;
  same("number of bars", where, bars.length, list.length + (rest ? 1 : 0));
  list.forEach((mine, i) => {
    const b = bars[i], w = `${where}, "${mine.label}"`;
    if (!b) return;
    same("name of a bar", w, noSpaces(b.name), noSpaces(mine.label));
    text("share beside a bar", w, b.number, mine.value, percent);
    near("length of a bar", w, b.length, mine.value, 1e-6);
    text("bar, small window", w, b.said, mine.raw, grouped);
    const whole = share(v, [mine.code], DATA).value;
    if (narrowed && whole !== null) near("thin line on a bar chart (drawn)", w, b.all === null ? "none" : b.all, whole, 1.05 * c.chart.pixel);   // drawn on whole pixels
    else same("thin line on a bar chart (drawn)", w, b.all, null);
  });
  if (rest && bars[list.length]) {
    const b = bars[list.length], w = `${where}, the merged bar`;
    text("merged bar", w + ", how many answers", b.name, rest.size, x => "(" + grouped(x));
    text("merged bar", w, b.number, rest.value, percent); near("merged bar", w + " length", b.length, rest.value, 1e-6); text("merged bar", w + " small window", b.said, rest.raw, grouped);
    same("merged bar", w + " thin line", b.all, null);
    if (locale.startsWith("en")) same("merged bar", w + " name", noSpaces(b.name).startsWith(isMulti(v) ? "Anyotherresponse(" : "Other("), true);
  } else if (!isMulti(v)) near("bars add up to 100%", where, sum(bars.map(b => b.length)), 100, 1e-6);
}

/* 5k one chart split by group in the customise window: medians in true proportion, or yes shares at the end of the rows */
function compareSplit(rows, item, by, name) {
  const v = item.variable, where = `${name}, ${v} split by ${by} in the customise window`, isShare = !isNumber(v), source = selected({}, by);
  const groups = codesIn(by, source).filter(k => !isSpecial(by, k)).map(key => ({ label: answerLabel(by, key), rows: source.filter(row => passes(by, row, [key])) }));
  groups.forEach(g => Object.assign(g, !isShare ? median(v, g.rows) : kindOf(v) === "completion" ? { value: 100 * sum(g.rows.filter(row => answered(v, row)).map(weightOf)) / sum(g.rows.map(weightOf)) } : share(v, yesCodes(v), g.rows)));
  const write = x => (isShare ? percent(x) : amount(v, x)), rowOf = g => rows.find(row => noSpaces(row.name) === noSpaces(g.label));
  groups.forEach(g => { const row = rowOf(g); if (row) g.value = known(`${where}, "${g.label}"`, row.number, g, write).value; });
  const amounts = groups.map(g => g.value).filter(x => x !== null), low = isShare ? 0 : Math.min(0, ...amounts), high = isShare ? 100 : Math.max(0, ...amounts), pos = x => (x - low) / ((high - low) || 1);
  same("split in the customise window", where + ", number of rows", rows.length, Math.min(20, groups.length));
  rows.forEach(row => {
    const g = groups.find(x => noSpaces(x.label) === noSpaces(row.name)), w = `${where}, "${row.name}"`;
    if (!g) { report("split in the customise window", w, row.name, "the name of a group"); return; }
    if (g.value === null) return;
    text("split in the customise window", w, row.number, g.value, write);
    near("split in the customise window", w + ", start of the bar", Math.min(row.from, row.to), Math.min(pos(0), pos(g.value)), 0.01); near("split in the customise window", w + ", end of the bar", Math.max(row.from, row.to), Math.max(pos(0), pos(g.value)), 0.01);
  });
}

/* 5j histograms: every interview is in exactly one bar, a long tail is cut where the rule says,
   and the median and the mean go on using every value */
function compareHistogram(c, rows, name) {
  const v = c.variable, where = `${name}, histogram of ${v}`, points = numbers(v, rows), total = sum(points.map(p => p[1])), write = x => amount(v, x);
  const middle = median(v, rows), m = known(where, c.stat || "", middle, write);
  if (points.length && total > 0) {
    const cells = c.table;                                 // valid n, missing, mean, sd, minimum, maximum, P25, P75, median, mean + 3 sd
    text("median and mean of all values", where + ", median under the title", c.stat, points.length > 1 || c.kind === "discrete" ? m.value : points[0][0], write);
    [["n", 0, points.length, grouped], ["mean", 2, mean(v, rows), write], ["minimum", 4, points[0][0], write], ["maximum", 5, points[points.length - 1][0], write], ["median", 8, m.value, write]].forEach(([what, i, value, w]) => text("median and mean of all values", `${where}, ${what} under Stats`, cells[i], value, w));
    if (points.length > 1) text("median and mean of all values", where + ", mean under the title", c.stat, mean(v, rows), write);
  }
  const drawn = points.length > (c.kind === "hist" ? 1 : 0) && total > 0;
  same("histogram drawn", where, !!c.chart, drawn);
  if (!drawn || !c.chart) return;
  const { bars, axis, above, median: line, pixel } = c.chart, small = 1e-6 * total, last = bars[bars.length - 1], ordinary = bars.filter(b => !b.last);

  near("histogram holds every interview", where + ", all bars together", sum(bars.map(b => b.height)), total, small);
  const label = above.find(t => t.toLowerCase().startsWith(((CONFIG.strings || {}).median || "median").toLowerCase()));
  text("median written on the chart", where, label || "(nothing)", m.value, write);
  near("median line (drawn)", where, line === null ? "none" : line, m.value, pixel);

  const rule = longTail(points), cut = bars.some(b => b.last);
  same("long tail cut", where, cut, !!(rule && (cut ? rule.cut || rule.or : rule.cut && rule.or)));
  axis.slice(1).forEach((t, i) => { const gap = t.x - axis[i].x - axis[i].w; count("numbers on the axis keep apart"); if (!(gap >= 8)) report("numbers on the axis keep apart", where, `"${axis[i].text}" and "${t.text}", ${gap.toFixed(1)} pixels apart`, "8 pixels or more"); });
  const read = axis.filter(t => !cut || t !== axis[axis.length - 1]).map(t => ({ ...t, value: axisValue(t.text) })).filter(t => t.value !== null);
  read.forEach((t, i) => {
    near("numbers on the axis", `${where}, "${t.text}" stands at its place`, t.at, t.value, pixel);
    if (i > 1) near("numbers on the axis", `${where}, "${t.text}", equal steps`, t.value - read[i - 1].value, read[1].value - read[0].value, 1e-6 * Math.abs(t.value));
    if (i === 1) same("numbers on the axis", `${where}, a round step`, isRound(t.value - read[0].value), true);
  });
  if (!cut || !(rule && (rule.cut || rule.or)) || !ordinary.length) return;

  const upTo = (rule.cut || rule.or).upTo, end = last.from, step = ordinary[0].to - ordinary[0].from, hair = 1e-9 * step, whole = points.every(p => Number.isInteger(p[0]));
  same("long tail, where it is cut", `${where} at ${end}, just above ${upTo}`, end > upTo && end - upTo <= step + hair, true);
  same("long tail, where it is cut", `${where} at ${end}, a round number (step ${step})`, isRound(step) && Math.abs(end / step - Math.round(end / step)) < 1e-6 && (!whole || Number.isInteger(step)), true);
  same("long tail, one last bar", where, last.last && bars.filter(b => b.last).length === 1, true);
  bars.forEach((b, i) => {
    const mine = points.filter(p => (b.last ? p[0] >= end - hair : p[0] >= b.from - hair && p[0] < b.to - hair)), w = `${where}, bar from ${b.from}`;
    near("long tail, height of a bar", w, b.height, sum(mine.map(p => p[1])), small);
    text("long tail, interviews in a bar", w, b.said.split("=").pop(), mine.length, grouped);
    if (i) near("long tail, bars without a gap", w, b.from, bars[i - 1].to, hair);
    near("long tail, place of a bar", w, b.middle, whole && step === 1 && !b.last ? b.from : b.last ? end + step * (whole && step === 1 ? 0.5 : 1) : (b.from + b.to) / 2, 0.01 * step);
    text("long tail, small window", w, b.said, b.from, x => edgeAmount(v, x, step));
  });
  count("long tail, no interview lost");
  if (ordinary[0].from > rule.low + hair || last.to < rule.high - hair) report("long tail, no interview lost", where, `bars from ${ordinary[0].from} to ${last.to}`, `${rule.low} to ${rule.high}`);
  text("long tail, small window", where + ", the largest value", last.said, rule.high, x => (x < 1e6 ? edgeAmount(v, x, step) : write(x)));
  text("long tail, words under the last bar", where, axis.length ? axis[axis.length - 1].text : "(nothing)", end, x => brief(x, step));
  if (locale.startsWith("en")) same("long tail, words under the last bar", where, axis.length && axis[axis.length - 1].text, brief(end, step) + " or more");
}
/* The value of "1,200", "2.5M" or "3B" on an axis; null in a language with other digits. */
function axisValue(printed) {
  const m = locale.startsWith("en") && printed.match(/^(-?[\d.,]+)([MB]?)$/);
  return m ? Number(m[1].replace(/,/g, "")) * { "": 1, M: 1e6, B: 1e9 }[m[2]] : null;
}

/* ------------------------------------------------------------------ */
/* 6  Which states to look at                                           */
/* ------------------------------------------------------------------ */

function chooseStates(layout) {
  const { by, options } = layout, names = Object.keys(options), others = names.filter(v => v !== by), left = f => selected(f).length;
  const common = v => options[v].slice().sort((a, b) => left({ [v]: [b] }) - left({ [v]: [a] }))[0];
  /* every selection of one or two buttons of different filters */
  const pairs = names.flatMap((v, i) => options[v].flatMap(a => [{ [v]: [a] }, ...names.slice(i + 1).flatMap(w => options[w].map(b => ({ [v]: [a], [w]: [b] })))])).map(f => ({ f, n: left(f) }));
  const closest = n => { const some = pairs.filter(p => p.n > 0).sort((a, b) => Math.abs(a.n - n) - Math.abs(b.n - n))[0]; return some && some.f; };
  const sets = [{}];
  if (options[by]) sets.push({ [by]: [common(by)] });
  if (others[0]) sets.push({ [others[0]]: [common(others[0])] });
  if (options[by] && others[0]) sets.push({ [by]: options[by].slice(0, 2), [others[0]]: [common(others[0])] });
  /* few interviews left: about 40, about 15, and the fewest there are */
  sets.push(closest(40), closest(15), closest(1));
  /* one group too small to show while two others are not */
  const thin = by && pairs.map(p => p.f).filter(f => !f[by]).find(f => { const n = groupsOf(by, selected(f, by)).shown.map(g => g.rows.length); return n.some(x => x > 0 && x < SMALLEST) && n.filter(x => x >= 2 * SMALLEST).length > 1; });
  sets.push(thin);
  /* a group picked that is too small to be one of the six shown, and one that is not among the twelve in an opened figure */
  const many = names.find(v => options[v].length > MOST_GROUPS), most = names.find(v => options[v].length > IN_FIGURE);
  if (most && most !== many) sets.push({ [most]: [options[most].slice().sort((a, b) => left({ [most]: [a] }) - left({ [most]: [b] }))[0]] });
  if (many) sets.push({ [many]: [options[many].slice().sort((a, b) => left({ [many]: [a] }) - left({ [many]: [b] }))[0]] });
  const states = [], seen = new Set();
  sets.filter(Boolean).forEach((filters, i) => [true, false].forEach(weights => [false, true].forEach(usd => {
    if ((!weights && !(CONFIG.weighted && CONFIG.weightToggle)) || (usd && !(CONFIG.usd && CONFIG.usd.enabled))) return;
    if ((usd && i !== 0 && i !== 3) || (!weights && i > 4)) return;   // these switches need no more than a few selections
    const w = weights && !!CONFIG.weighted, said = Object.keys(filters).map(v => `${v}=${filters[v].join("+")}`).join(" ") || "no filter";
    const name = `[${said}; ${left(filters)} interviews; ${w ? "weighted" : "unweighted"}${usd ? "; USD" : ""}]`;
    if (!seen.has(name)) { seen.add(name); states.push({ filters, weights: w, usd, name }); }
  })));
  return states;
}

/* ------------------------------------------------------------------ */
/* 7  The run                                                           */
/* ------------------------------------------------------------------ */

/* The questions once each: the cards, then questions that appear only inside a grouped card. */
function listQuestions(sections) {
  const cards = new Map(), items = [], isGroup = c => c.kind === "family" || c.kind === "comparison";
  sections.forEach(s => s.cards.forEach(c => cards.set(c.canvas, { ...c, section: s.id })));
  const had = new Set([...cards.values()].filter(c => !isGroup(c)).map(c => c.variable));
  cards.forEach(c => {
    if (!isGroup(c)) { items.push({ ...c, label: c.title }); return; }
    const names = ((CONFIG.families || {})[c.id] || (CONFIG.comparisons || {})[c.id] || {}).labels || {};
    c.members.filter(v => !had.has(v) && META[v]).forEach(v => {
      had.add(v);
      const own = names[v] || labelOf(v);
      items.push({ canvas: c.canvas, variable: v, kind: kindOf(v), section: c.section, label: c.kind === "family" && c.heading ? `${c.heading} · ${own}` : own });
    });
  });
  return { cards, items };
}

(async () => {
  const playwright = dependency("playwright");
  if (!playwright) { console.log("SKIP capital numbers: the npm package playwright is not installed (npm install in tests/, or set SURVEYE_QA_NODE_MODULES)"); return; }
  let browser;
  try { browser = await playwright.chromium.launch(); } catch (error) {
    if (!/Executable doesn't exist/.test(error.message)) throw error;
    console.log("SKIP capital numbers: playwright has no Chromium yet (npx playwright install chromium)"); return;
  }
  const errors = [];
  /* a page with every section open and "Split by ..." on, so that everything is there to read */
  async function open() {
    const tab = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
    tab.setDefaultTimeout(120000);
    tab.on("pageerror", error => errors.push(error.message));
    tab.on("console", message => { if (/error|warning/.test(message.type()) && !/net::ERR/.test(message.text())) errors.push(message.text()); });
    await tab.route(/^https?:/, route => route.abort());
    await tab.addInitScript(recordDrawing);
    await tab.goto(pathToFileURL(file).href);
    await tab.evaluate(settle);
    const canSplit = await tab.evaluate(() => {
      document.querySelectorAll("details.story").forEach(s => { s.open = true; });
      const button = document.querySelector(".cp-board-tools .cp-switch");
      if (button) button.click();
      return !!button;
    });
    return { tab, canSplit };
  }
  try {
    const first = await open(), read = await first.tab.evaluate(readCards), { cards, items } = listQuestions(read.sections), options = {};
    read.chips.forEach(([v, value]) => { (options[v] = options[v] || []).push(value); });
    const choices = groupChoices(Object.keys(options)), by = firstChoice(choices);
    const layout = { items, cards, by, options, choices, canSplit: first.canSplit };
    const states = chooseStates(layout), waiting = states.slice();

    async function work(tab) {
      let turn = 0;
      for (let state = waiting.shift(); state; state = waiting.shift()) {
        await tab.evaluate(press, state);
        await tab.evaluate(drawCharts);
        await tab.evaluate(settle);
        const page = await tab.evaluate(readPage);
        weightsOn = state.weights; dollars = state.usd;            // set again after every wait: other pages are read in between
        comparePage(page, state, layout);
        /* every choice in "Compare by", the first one last, through the one menu and the other in turn */
        for (const group of by ? choices.filter(v => v !== by).concat(by) : [null]) {
          if (group) { await tab.evaluate(compareBy, [turn++ % 2 ? ".gl-pick" : ".cp-by", group]); await tab.evaluate(settle); }
          const groups = await tab.evaluate(readGroups);
          weightsOn = state.weights; dollars = state.usd;
          compareGroups(groups, state, layout, group);
        }
      }
    }
    /* before anything is pressed: the groups the page starts with */
    const start = await first.tab.evaluate(readGroups), menu = start.menus.figure || start.menus.gaps;
    if (menu) same("compare by", "the choice a page starts with", menu.value, by);
    const more = await Promise.all([1, 2, 3].slice(0, Math.max(0, states.length - 1)).map(open));
    await Promise.all([first, ...more].map(page => work(page.tab)));

    /* "Highest first": the rows must stand in the order of their yes shares */
    const last = states[states.length - 1];
    await first.tab.evaluate(press, last); await first.tab.evaluate(settle);
    weightsOn = last.weights; dollars = last.usd;
    for (const s of read.sections) {
      const order = await first.tab.evaluate(id => {
        const buttons = document.querySelectorAll(`#${CSS.escape(id)} .cp-sort button`);
        if (!buttons.length) return null;
        buttons[1].click();
        return [...document.querySelectorAll(`#${CSS.escape(id)} .panel[data-row="yesno"]`)].sort((a, b) => a.style.order - b.style.order).map(p => p.querySelector("canvas.chart").dataset.variable);
      }, s.id);
      if (!order) continue;
      const rows = selected(last.filters), values = order.map(v => share(v, yesCodes(v), rows).value);
      values.slice(1).forEach((x, i) => same("order of \"Highest first\"", `${s.id}, ${order[i]} before ${order[i + 1]}`, (values[i] === null ? -1 : values[i]) >= (x === null ? -1 : x) - 1e-9, true));
    }

    /* the first number questions and yes/no questions, split by every filter with separate answers */
    await first.tab.evaluate(press, { filters: {}, weights: !!CONFIG.weighted, usd: false }); await first.tab.evaluate(drawCharts); await first.tab.evaluate(settle);
    weightsOn = !!CONFIG.weighted; dollars = false;
    const single = [...cards.values()].filter(c => ["hist", "discrete"].includes(c.kind)).slice(0, 12).concat([...cards.values()].filter(c => c.kind === "yesno" && yesCodes(c.variable).length === 1).slice(0, 2), [...cards.values()].filter(c => c.kind === "completion").slice(0, 1));
    for (const card of single) {
      for (const group of Object.keys(options).filter(v => v !== card.variable && !isMulti(v) && !["hist", "completion"].includes(kindOf(v)) && META[v].filterMode !== "completion")) {
        if (!(await first.tab.evaluate(splitCard, [card.canvas, group]))) continue;
        await first.tab.evaluate(settle);
        if (await first.tab.evaluate(id => !!window.Chart.getChart(document.getElementById(id)), card.canvas)) compareSplit(await first.tab.evaluate(readSplit, card.canvas), card, group, "[no filter]");
      }
      await first.tab.evaluate(splitCard, [card.canvas, ""]);
    }

    errors.forEach(message => report("page error or warning", file, message, "none"));
    console.log(`${path.basename(file)}: ${DATA.length} interviews, ${items.length} questions, ${states.length} states of the page, compared by ${choices.join(", ") || "(nothing)"}`);
    Object.keys(byKind).sort().forEach(kind => console.log(`  ${String(byKind[kind]).padStart(6)}  ${kind}`));
    if (!checked) { console.log("FAIL nothing was compared"); process.exitCode = 1; return; }
    engineTies.forEach(line => console.log("KNOWN engine difference | " + line));
    if (wrong.length) {
      wrong.slice(0, 12).forEach(line => console.log("WRONG " + line));
      if (wrong.length > 12) console.log(`... and ${wrong.length - 12} more`);
      const kinds = {};
      wrong.forEach(line => { const kind = line.split(" | ")[0]; kinds[kind] = (kinds[kind] || 0) + 1; });
      Object.keys(kinds).forEach(kind => console.log(`  ${String(kinds[kind]).padStart(6)}  wrong in: ${kind}`));
      console.log(`FAIL ${wrong.length} of ${checked} numbers differ`);
      process.exitCode = 1;
    } else console.log(`PASS ${checked} numbers`);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
