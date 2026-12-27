#!/usr/bin/env node
"use strict";

/*
 * Uses a dashboard with theme(capital) the way a reader does, in Chromium.
 *
 *   node tests/test_capital_browser.js path/to/dashboard.html
 *
 * It opens the page, chooses groups, copies the link, changes charts in the
 * customise window, searches, goes through the page with the keyboard, makes the
 * window as narrow as a phone, switches to dark, prints, saves pictures of
 * charts, and breaks the theme's script to see that the plain page still works.
 * The numbers are not checked here; test_capital_numbers.js does that.
 * One line for each check, "ok" or "FAIL"; "skip" when the page has nothing to
 * try it on. The last line is PASS or FAIL. It takes about 40 seconds.
 *
 * It needs the npm package "playwright" and its Chromium, and says SKIP without
 * them. If Node does not find the package, set SURVEYE_QA_NODE_MODULES to the
 * node_modules folder. Only Chromium is tried, not Firefox or Safari.
 */

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

function dependency(name) {
  const modules = process.env.SURVEYE_QA_NODE_MODULES;
  for (const place of [name, modules && path.join(modules, name)]) {
    try { if (place) return require(place); } catch (error) { if (error.code !== "MODULE_NOT_FOUND") throw error; }
  }
  return null;
}

if (!process.argv[2]) {
  console.error("Usage: node tests/test_capital_browser.js dashboard.html");
  process.exit(2);
}
const file = path.resolve(process.argv[2]);
const html = fs.readFileSync(file, "utf8");
if (!/<body[^>]*data-surveye-finish="capital"/.test(html)) {
  console.error("This file was not built with theme(capital): " + file);
  process.exit(2);
}

/* ---- the list of results ---- */
const lines = [];
let failed = 0;
function check(name, ok, detail) {
  if (!ok) failed++;
  lines.push((ok ? "ok    " : "FAIL  ") + name + (ok || !detail ? "" : "\n        " + detail));
}
function skip(name, why) { lines.push(`skip  ${name}: ${why}`); }

/* ---- opening a page; everything that goes wrong is kept with it ---- */
let browser;
async function open(address, options = {}) {
  const context = await browser.newContext({ viewport: { width: options.width || 1440, height: options.height || 900 }, reducedMotion: "reduce", acceptDownloads: true, offline: true });
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  page.said = { errors: [], warnings: [], requests: [] };
  page.on("pageerror", error => page.said.errors.push(error.message));
  page.on("console", message => {
    if (message.type() === "warning") page.said.warnings.push(message.text());
    else if (message.type() === "error" && !/net::ERR/.test(message.text())) page.said.errors.push(message.text());
  });
  /* the engine's map loads its background when it is open, in every theme; that is not the theme's doing */
  page.on("request", request => { if (!/^(file|data|blob):|^https:\/\/[a-c]\.tile\.openstreetmap\.org\//.test(request.url())) page.said.requests.push(request.url()); });
  /* the filter button to press: one of a filter with two answers or more, because the only answer of a filter leaves nobody out */
  await page.addInitScript(() => { window.someChip = () => { const all = [...document.querySelectorAll(".chip[data-filter]")]; return all.find(c => all.some(d => d !== c && d.dataset.filter === c.dataset.filter)) || null; }; });
  if (options.before) await page.addInitScript(options.before);
  await page.goto(pathToFileURL(address).href + (options.hash || ""));
  await rest(page);
  return page;
}
/* Waits until nothing on the page has changed for a moment. */
function rest(page, quiet = 250) {
  return page.evaluate(ms => new Promise(resolve => {
    let timer;
    const done = () => { watcher.disconnect(); resolve(); };
    const again = () => { clearTimeout(timer); timer = setTimeout(done, ms); };
    const watcher = new MutationObserver(again);
    watcher.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
    again();
  }), quiet);
}
const openSections = page => page.evaluate(() => document.querySelectorAll("details.story").forEach(s => { s.open = true; }));

/* ------------------------------------------------------------------ */

async function opening() {
  const page = await open(file), said = page.said;
  await page.waitForTimeout(500);
  check("opens without an error or a warning", !said.errors.length && !said.warnings.length, [...said.errors, ...said.warnings].slice(0, 3).join(" | "));
  check("asks nothing from the network, apart from the background of an open map", !said.requests.length, said.requests.slice(0, 3).join(" "));
  const seen = await page.evaluate(() => ({ title: !!document.querySelector(".topbar .hero h1"), bar: !!document.querySelector(".cp-bar"), look: document.body.hasAttribute("data-cp-ready"), sections: document.querySelectorAll("details.story").length }));
  check("the title stands in the band and the bar with the sections below it", seen.title && seen.bar && seen.look && seen.sections > 0, JSON.stringify(seen));
  await openSections(page); await rest(page);
  const charts = await page.evaluate(async () => {   // scrolled through like a reader does; each chart is drawn when it comes into view
    const all = [...document.querySelectorAll("canvas.chart")].slice(0, 40), blank = [];
    for (const canvas of all) {
      canvas.scrollIntoView({ block: "center", behavior: "instant" });
      for (let i = 0; i < 30 && !window.Chart.getChart(canvas); i++) await new Promise(r => setTimeout(r, 50));
      const empty = canvas.closest(".chartwrap").querySelector(".empty.show");
      if (!window.Chart.getChart(canvas) && !empty) blank.push(canvas.dataset.variable);
    }
    return { all: all.length, blank };
  });
  check(`the first ${charts.all} charts are drawn as they come into view`, charts.all > 0 && !charts.blank.length, charts.blank.join(" "));
  check("still no error after all sections were opened", !said.errors.length && !said.warnings.length, [...said.errors, ...said.warnings].slice(0, 3).join(" | "));
  await page.context().close();
}

/* "Compare by" stands in the band and again above the widest gaps. One choice, two places. */
async function groups() {
  const page = await open(file);
  const read = () => page.evaluate(() => {
    const menus = [".cp-by", ".gl-pick"].map(sel => document.querySelector(sel)), by = (menus[0] || menus[1] || {}).value;
    return { stand: menus.map(m => m && m.value), offers: menus.filter(Boolean).map(m => [...m.options].map(o => o.value).join()), names: [...document.querySelectorAll(".cp-keyrow .cp-place")].map(n => n.textContent.trim()).join(),
      wanted: by && window.SurvEyeKit.groups(by).list.map(g => g.label).join(), split: [...document.querySelectorAll(".cp-board-tools .cp-switch")].map(n => n.textContent.trim().toLowerCase()), label: by && window.SurvEyeKit.labelOf(by).toLowerCase(), key: !!document.querySelector(".cp-keyrow") };
  });
  const start = await read();
  if (!start.offers.length) skip("compare by", "the page has fewer than two variables to compare by");
  else {
    const menus = [".cp-by", ".gl-pick"].filter((_, i) => start.stand[i] !== null), choices = start.offers[0].split(",").filter((v, i) => i < 6), wrong = [];
    if (menus.length > 1) check("both menus offer the same groups", start.offers[0] === start.offers[1], start.offers.join(" and "));
    for (const [i, v] of choices.concat(choices[0]).entries()) {
      const menu = menus[i % menus.length];
      await page.selectOption(menu, v); await rest(page, 120);
      const now = await read();
      if (now.stand.some(x => x !== null && x !== v)) wrong.push(`${v} chosen in ${menu}: the band says ${now.stand[0]}, the gaps say ${now.stand[1]}`);
      if (now.key && now.names !== now.wanted) wrong.push(`${v}: the names above the bars are ${now.names}`);
      if (now.split.some(t => !t.includes(now.label))) wrong.push(`${v}: the switch says "${now.split[0]}"`);
    }
    check("a choice of groups reaches the band, the gaps and the switches in the sections", !wrong.length, wrong.slice(0, 3).join(" | "));
    check("choosing groups causes no error", !page.said.errors.length && !page.said.warnings.length, [...page.said.errors, ...page.said.warnings].slice(0, 3).join(" | "));
  }
  await page.context().close();
}

/* The band while groups change: the menu stays where it is, a copied link keeps the choice, and gold means one thing. */
async function band() {
  const page = await open(file), menu = await page.$(".cp-by");
  if (!menu) skip("the menu of groups in the band", "the page has fewer than two variables to compare by");
  else {
    const [started, ...names] = await menu.evaluate(m => [m.value, ...[...m.options].map(o => o.value)]), at = [];
    for (const v of names) { await page.selectOption(".cp-by", v); await rest(page, 120); at.push(await menu.evaluate(m => Math.round(m.getBoundingClientRect().top + scrollY))); }
    check("the menu of groups stays in its place when the groups change", new Set(at).size === 1, at.join(" "));
    /* the choice travels in the link, together with the filters */
    await page.selectOption(".cp-by", names.find(v => v !== started)); await page.evaluate(() => { const chip = window.someChip(); if (chip) chip.click(); }); await rest(page); await page.waitForTimeout(400);
    const state = p => p.evaluate(() => [document.querySelector(".cp-by").value, document.querySelector("[data-matched]").textContent].join(", ")), mine = await state(page), hash = await page.evaluate(() => location.hash);
    const other = await open(file, { hash });
    check("a copied link shows the same groups and the same filter", (await state(other)) === mine, `${mine} here, ${await state(other)} there`);
    await other.context().close();
  }
  await page.context().close();

  /* with a filter on: every open section that draws gold lines says what they are */
  const filtered = await open(file, { width: 1240 });
  if (!(await filtered.evaluate(() => !!window.someChip()))) skip("the key to the gold line", "the page has no filter with two answers");
  else {
    await openSections(filtered); await filtered.evaluate(() => window.someChip().click()); await rest(filtered);
    const seen = await filtered.evaluate(() => {
      const visible = e => e.checkVisibility({ visibilityProperty: true }) && e.getClientRects().length > 0, was = document.querySelector(".cp-was:not([hidden])"), ink = was ? getComputedStyle(was).color.match(/\d+/g).map(Number) : [0, 0, 0];
      return { silent: [...document.querySelectorAll("details.story")].filter(s => s.querySelector('canvas[data-kind="bar"],canvas[data-kind="multibar"],.panel[data-row="yesno"]') && ![...s.querySelectorAll(".cp-gold")].some(visible)).map(s => s.id), same: ink[0] > ink[2] + 60,          // more red than blue: a yellow
        other: [document.querySelector(".cp-by"), document.querySelector(".cp-all")].every(Boolean) ? [window.someChip().dataset.filter !== document.querySelector(".cp-by").value, document.querySelector(".cp-all").textContent] : null };
    });
    check("each section with gold lines explains them", !seen.silent.length, seen.silent.join(" "));
    check("the words for all interviews in the band do not have the colour of the gold line", !seen.same);
    if (seen.other && (await filtered.evaluate(() => (CONFIG.locale || "en").startsWith("en")))) check("the key in the band says whether other filters are on", /other filters/.test(seen.other[1]) === seen.other[0], seen.other.join(", "));
  }
  await filtered.context().close();
}

/* A search hides cards. A line of a list still has to lead to its question. */
async function search() {
  const page = await open(file), row = await page.evaluate(() => { const r = document.querySelector(".gl-row[href]:not([href='#overview'])"); return r && document.querySelector("#indicator-search") ? r.getAttribute("href").slice(1) : null; });
  if (!row) skip("a line of a list during a search", "the page has no lists or no search");
  else {
    await page.evaluate(id => { const find = document.querySelector("#indicator-search"); find.value = [...document.querySelectorAll("canvas.chart")].find(c => c.id !== id && c.dataset.variable !== document.getElementById(id).dataset.variable).dataset.variable; find.dispatchEvent(new Event("input", { bubbles: true })); }, row);
    await rest(page);
    const hidden = await page.evaluate(id => document.getElementById(id).closest(".panel").classList.contains("hidden"), row);
    await page.evaluate(id => document.querySelector(`.gl-row[href="#${id}"]`).click(), row); await rest(page); await page.waitForTimeout(500);
    const there = await page.evaluate(id => { const card = document.getElementById(id).closest(".panel"), r = card.getBoundingClientRect(); return r.height > 0 && r.top < innerHeight && r.bottom > 0 && document.activeElement === card; }, row);
    if (hidden) check("a line of a list leads to its question also during a search", there); else skip("a line of a list during a search", "the search did not hide the question");
  }
  await page.context().close();
}

/* Remembers the words written on each canvas since it was last cleared, with place and size. */
function recordWords() {
  const log = new WeakMap(), proto = CanvasRenderingContext2D.prototype, { clearRect, fillText } = proto;
  proto.clearRect = function (...a) { log.set(this.canvas, []); return clearRect.apply(this, a); };
  proto.fillText = function (...a) {
    const m = this.getTransform(), w = this.measureText(a[0]).width, right = this.textAlign === "right" || this.textAlign === (this.direction === "rtl" ? "start" : "end");
    if (!log.has(this.canvas)) log.set(this.canvas, []);
    log.get(this.canvas).push({ text: String(a[0]), x: m.a * (a[1] - (this.textAlign === "center" ? w / 2 : right ? w : 0)) + m.e, y: m.d * a[2] + m.f, w, size: parseFloat(this.font.match(/([\d.]+)px/)[1]) });
    return fillText.apply(this, a);
  };
  window.wordsOn = canvas => log.get(canvas) || [];
}
/* What is wrong with the cards on the screen: words on top of each other, a chart that reaches out of its card, cards on top of each other. */
const crowded = (page, only) => page.evaluate(id => {
  const out = [], panels = [...document.querySelectorAll(".panel")].filter(p => p.getClientRects().length && (!id || p.querySelector("canvas.chart").id === id)), box = e => e.getBoundingClientRect(), cross = (a, b, by) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > by && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > by;
  panels.forEach(p => {
    const canvas = p.querySelector("canvas.chart"), name = canvas.dataset.panelId || canvas.dataset.variable, wrap = canvas.closest(".chartwrap");
    /* the lines of text: of every element that holds words of its own and is not only there for screen readers */
    const forEye = e => { for (let n = e; n && n !== p; n = n.parentElement) if (box(n).width < 2 && getComputedStyle(n).overflow === "hidden") return false; return true; };
    const words = [...p.querySelectorAll("*")].filter(e => !e.closest("svg,.cp-tip,.sr-only,.cp-dots") && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && forEye(e)).flatMap(e => {
      const range = document.createRange(); range.selectNodeContents(e); return [...range.getClientRects()].map(r => ({ e, r })); });
    words.forEach((a, i) => words.slice(i + 1).forEach(b => { if (!a.e.contains(b.e) && !b.e.contains(a.e) && cross(a.r, b.r, 2)) out.push(`${name}: "${a.e.textContent.trim().slice(0, 25)}" on "${b.e.textContent.trim().slice(0, 25)}"`); }));
    if (!canvas.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || !window.Chart.getChart(canvas)) return;          // the Stats view is open, or the chart was not drawn yet
    if (box(wrap).bottom > box(p).bottom + 1 || box(canvas).bottom > box(p).bottom + 1 || box(canvas).right > box(p).right + 1) out.push(`${name}: the chart reaches out of its card`);
    if (p.hasAttribute("data-cell") && box(wrap).width < box(p).width - 80) out.push(`${name}: the chart does not fill its card`);
    words.forEach(a => { if (!wrap.contains(a.e) && box(canvas).height > 30 && cross(a.r, box(canvas), 3)) out.push(`${name}: "${a.e.textContent.trim().slice(0, 25)}" on the chart`); });
    const chart = window.Chart.getChart(canvas);
    if (chart.options.indexAxis !== "y" || !window.wordsOn) return;
    /* the names beside the bars: at least the height of a line apart, and inside the canvas */
    const area = chart.chartArea, names = window.wordsOn(canvas).filter(d => d.y > area.top - 4 && (window.CONFIG.direction === "rtl" ? d.x > area.right : d.x + d.w <= area.left + 1)).sort((a, b) => a.y - b.y);
    names.forEach((d, i) => { if (i && d.y - names[i - 1].y < d.size * 0.98 && d.y !== names[i - 1].y) out.push(`${name}: the names "${names[i - 1].text.slice(0, 20)}" and "${d.text.slice(0, 20)}" are ${(d.y - names[i - 1].y).toFixed(1)} pixels apart`); });
    if (names.length && (names[0].y < names[0].size * 0.4 || names[names.length - 1].y > chart.height - names[0].size * 0.4)) out.push(`${name}: a name is cut at the edge of the chart`);
  });
  if (!id) document.querySelectorAll("details.story").forEach(s => { const cards = [...s.querySelectorAll(".panel")].filter(p => p.getClientRects().length); cards.forEach((a, i) => cards.slice(i + 1).forEach(b => { if (cross(box(a), box(b), 1)) out.push(`the cards ${a.querySelector("canvas").dataset.variable} and ${b.querySelector("canvas").dataset.variable} overlap`); })); });
  return out;
}, only);
const drawAll = page => page.evaluate(() => document.querySelectorAll("canvas.chart").forEach(c => window.SurvEyeDashboard.ensureBuilt(c)));

/* Everything open and drawn, at the width of a phone, a tablet and a screen; and in a browser that does not know subgrid (before 2023). */
async function room() {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "surveye-capital-")), old = path.join(folder, "old.html"), page = await open(file, { before: recordWords });
  try {
    await openSections(page); await drawAll(page);
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 }); await rest(page);
      const plain = await crowded(page);
      const split = await page.evaluate(() => { const b = document.querySelector(".cp-board-tools .cp-switch"); if (b) b.click(); return !!b; }); await rest(page);
      const both = plain.concat(split ? await crowded(page) : []);
      if (split) await page.evaluate(() => document.querySelector(".cp-board-tools .cp-switch").click());
      await page.evaluate(() => document.querySelectorAll('[data-panel-view="stats"]').forEach(b => b.click())); await rest(page);
      both.push(...(await crowded(page)).map(t => "Stats, " + t));
      await page.evaluate(() => document.querySelectorAll('[data-panel-view="chart"],[data-panel-view="distribution"]').forEach(b => b.click())); await rest(page);
      check(`${width} pixels: no words and no cards on top of each other, plain, split by group, and under Stats`, !both.length, [...new Set(both)].slice(0, 5).join(" | "));
    }
    fs.writeFileSync(old, html.replace(/\bsubgrid\b/g, "not-known"));
    const without = await open(old, { before: recordWords });
    await openSections(without); await drawAll(without); await rest(without);
    const wrong = await crowded(without);
    check("a browser without subgrid: no words and no cards on top of each other", !wrong.length, wrong.slice(0, 5).join(" | "));
    await without.context().close();
  } finally { fs.rmSync(folder, { recursive: true, force: true }); }
  await page.context().close();
}

/* The customise window of a chart: whatever is chosen there, the chart shows it and stays in its card. */
async function customise() {
  const page = await open(file, { before: recordWords });
  await openSections(page); await rest(page);
  const cards = await page.evaluate(() => [...document.querySelectorAll("canvas.chart")].filter(c => c.closest(".panel").querySelector(".panel-customize")).map(c => ({ id: c.id, kind: c.dataset.kind, bars: 0 })));
  if (!cards.length) { skip("the customise window", "the page has no button for it"); await page.context().close(); return; }
  /* which: the words of the engine's own list of choices, "by" for the filters */
  const set = async (id, which, value) => {
    await page.evaluate(([i, w, v]) => {
      document.body.click();                                // closes the window of the chart before
      document.getElementById(i).closest(".panel").querySelector(".panel-customize").click();
      const window_ = document.querySelector(".chart-popover"), menus = [...window_.querySelectorAll("select")], has = o => m => [...m.options].some(x => x.value === o);
      const control = w === "values" ? window_.querySelector("input[type=checkbox]") : w === "reset" ? window_.querySelector(".popover-actions button") : menus.find(has({ size: "xl", font: "1.45", type: "donut" }[w] || v));
      if (!control) return;
      if (w === "reset") control.click(); else { if (w === "values") control.checked = v; else control.value = v; control.dispatchEvent(new Event("change", { bubbles: true })); }
    }, [id, which, value]);
    await rest(page, 150);
  };
  const look = id => page.evaluate(i => { const c = document.getElementById(i), chart = window.Chart.getChart(c), y = chart && chart.options.scales && chart.options.scales.y; return chart ? { high: Math.round(c.getBoundingClientRect().height), bars: (chart.data.labels || []).length, size: y && y.ticks && y.ticks.font ? y.ticks.font.size : 0 } : null; }, id);
  const some = {}, wrong = { by: [], size: [], values: [], font: [], back: [] };
  let tried = 0;
  const filters = await page.evaluate(() => [...new Set([...document.querySelectorAll(".chip[data-filter]")].map(c => c.dataset.filter))]);
  for (const kind of ["hist", "discrete", "yesno", "bar", "completion"]) some[kind] = cards.filter(c => c.kind === kind);
  /* of the bar charts the one with the most answers, where the page and the engine differ */
  const counts = await page.evaluate(ids => ids.map(i => { window.SurvEyeDashboard.ensureBuilt(document.getElementById(i)); const c = window.Chart.getChart(document.getElementById(i)); return c ? c.data.labels.length : 0; }), some.bar.map(c => c.id));
  some.bar.forEach((c, i) => { c.bars = counts[i]; }); some.bar.sort((a, b) => b.bars - a.bars);
  for (const { id, kind } of Object.values(some).flatMap(list => list.slice(0, 1))) {
    await page.evaluate(i => { window.SurvEyeDashboard.ensureBuilt(document.getElementById(i)); document.getElementById(i).scrollIntoView({ block: "center", behavior: "instant" }); }, id); await rest(page, 150);
    const first = await look(id), own = await page.evaluate(i => document.getElementById(i).dataset.variable, id), told = [];
    if (!first) continue;
    tried++;
    for (const by of filters.filter(v => v !== own)) { await set(id, "by", by); (await crowded(page, id)).forEach(t => wrong.by.push(`by ${by}: ${t}`)); }
    await set(id, "by", ""); await set(id, "reset");
    for (const size of ["compact", "tall", "xl"]) { await set(id, "size", size); (await crowded(page)).forEach(t => wrong.size.push(`${size}: ${t}`)); told.push((await look(id)).high); }
    if (!(told[0] < told[1] && told[1] < told[2]) && kind !== "bar") wrong.size.push(`${kind}: compact, tall and extra tall are ${told.join(", ")} pixels high`);
    if (kind === "yesno") {
      const press = () => page.evaluate(() => [window.someChip(), document.querySelector(".cp-board-tools .cp-switch")].forEach(b => { if (b) b.click(); }));
      await set(id, "reset"); await press(); await rest(page, 150);
      for (const [which, value] of [["type", "donut"], ["by", filters.find(v => v !== own)]]) {
        if (value === undefined) continue;
        await set(id, which, value);
        const left = await page.evaluate(i => { const w = document.getElementById(i).closest(".chartwrap"), line = getComputedStyle(w, "::after"), dots = w.querySelector(".cp-dots"); return [line.content !== "none" && line.display !== "none", !!dots && dots.checkVisibility()]; }, id);
        if (left[0] || left[1]) wrong.size.push(`${value}: the ${left[0] ? "gold line" : "dots"} of the plain strip on another kind of chart`);
        await set(id, "reset");
      }
      await press(); await rest(page, 150);
    }
    await set(id, "reset");
    if (kind === "bar") {
      await set(id, "values", false); const quiet = await look(id); if (quiet.bars !== first.bars) wrong.values.push(`${first.bars} bars with their numbers, ${quiet.bars} without`); await set(id, "reset");
      await set(id, "font", "1.45"); const large = await look(id); if (!(large.size > first.size)) wrong.font.push(`${first.size} and ${large.size} pixels`); (await crowded(page, id)).forEach(t => wrong.font.push(t)); await set(id, "reset");
    }
    const last = await look(id);
    if (JSON.stringify(last) !== JSON.stringify(first)) wrong.back.push(`${kind}: ${JSON.stringify(first)} and then ${JSON.stringify(last)}`);
  }
  const short = list => [...new Set(list)].slice(0, 4).join(" | ");
  check(`customise, Compare by, on ${tried} kinds of charts and every filter: names keep apart, the chart stays in its card`, !wrong.by.length, short(wrong.by));
  check("customise, Chart size: the card grows with the chart, and no mark of the plain strip stays", !wrong.size.length, short(wrong.size));
  check("customise, Show value labels off: the same bars, only without their numbers", !wrong.values.length, short(wrong.values));
  check("customise, Font size changes the names of the bars", !wrong.font.length, short(wrong.font));
  check("customise, Reset brings the first chart back", !wrong.back.length, short(wrong.back));
  check("the customise window causes no error", !page.said.errors.length && !page.said.warnings.length, [...page.said.errors, ...page.said.warnings].slice(0, 3).join(" | "));
  await page.context().close();
}

/* Where is the keyboard now, and can the reader see it? "bare" names the place before
   this one if it looks the same now as it did while the keyboard was there. */
const focus = page => page.evaluate(() => {
  const e = document.activeElement, look = x => [x, x.parentElement].filter(Boolean).flatMap(n => [getComputedStyle(n), getComputedStyle(n, "::after")]).map(s => [s.outlineStyle, s.outlineWidth, s.outlineColor, s.boxShadow, s.backgroundColor, s.borderColor, s.textDecorationLine].join()).join("|");
  const last = window.lastPlace, bare = last && last.e !== e && look(last.e) === last.look ? last.what : null;
  if (!e || e === document.body) return null;
  const r = e.getBoundingClientRect();
  const top = document.elementFromPoint(Math.min(Math.max(r.left + r.width / 2, 1), innerWidth - 2), Math.min(Math.max(r.top + Math.min(r.height / 2, 20), 1), innerHeight - 2));
  const grid = e.closest(".story > .grid"), card = grid && [...grid.children].find(c => c.contains(e));
  const what = `${e.tagName.toLowerCase()}${e.id ? "#" + e.id : ""}.${e.getAttribute("class") || ""} "${(e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 30)}"`;
  window.lastPlace = { e, what, look: look(e) };
  return { what, bare, shown: r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && !!top && (e.contains(top) || top.contains(e)),
    order: card ? Number(getComputedStyle(card).order) : null, card: card && card.id, section: grid && grid.closest("details").id };
});

async function keyboard() {
  const page = await open(file);
  /* from the top, through the band and the lists */
  const lost = [], bare = [], hidden = [];
  let places = 0;
  await page.evaluate(() => { document.activeElement.blur(); window.scrollTo(0, 0); window.passed = new Set(); });
  while (places < 45) {
    await page.keyboard.press("Tab"); await page.waitForTimeout(15);
    const at = await focus(page);
    if (!at) {                                              // the end of the page, or lost on the way?
      const left = await page.evaluate(() => [...document.querySelectorAll("a[href],button,input,select,textarea,summary,[tabindex]")].filter(e => e.tabIndex >= 0 && !e.disabled && e.getClientRects().length && e.checkVisibility({ visibilityProperty: true }) && !window.passed.has(e)).map(e => e.id || e.getAttribute("class") || e.tagName));
      if (left.length) lost.push(`after ${places} places, before ${left.slice(0, 4).join(", ")}`);
      break;
    }
    if (await page.evaluate(() => { const been = window.passed.has(document.activeElement); window.passed.add(document.activeElement); return been; })) break;      // round once
    places++;
    if (at.bare) bare.push(at.bare);
    if (!at.shown && !/leaflet/.test(at.what)) { await page.waitForTimeout(400); const again = await focus(page); if (again && !again.shown) hidden.push(at.what); }
  }
  check(`Tab goes through ${places} places and is never lost`, places > 5 && !lost.length, lost.join());
  check("each place is marked while the keyboard is there", !bare.length, bare.slice(0, 5).join(" | "));
  check("each place is in view", !hidden.length, hidden.slice(0, 5).join(" | "));

  /* the menu of groups works without a mouse */
  const menu = await page.$(".cp-by") || await page.$(".gl-pick");
  if (!menu) skip("arrow keys in Compare by", "no such menu");
  else {
    const was = await menu.evaluate(m => { m.selectedIndex = 0; m.dispatchEvent(new Event("change")); return m.value; });
    await menu.focus(); await page.keyboard.press("ArrowDown"); await rest(page, 120);
    const now = await page.evaluate(() => [document.activeElement.value, document.activeElement.className]);
    check("the arrow keys change the groups and stay in the menu", now[0] !== was && /^(cp-by|gl-pick)$/.test(now[1]), now.join(" "));
  }

  /* a line of a list opens its question and takes the keyboard there */
  const line = await page.$(".gl-row[href]:not([href='#overview'])");
  if (!line) skip("Enter on a line of the lists", "the page has no lists");
  else {
    const target = await line.evaluate(a => a.getAttribute("href").slice(1));
    await line.focus(); await page.keyboard.press("Enter"); await page.waitForTimeout(700);
    const there = await page.evaluate(id => { const card = document.getElementById(id).closest(".panel"), r = card.getBoundingClientRect(); return { open: card.closest("details").open, focus: card === document.activeElement, seen: r.top < innerHeight && r.bottom > 0 }; }, target);
    check("Enter on a line of a list opens the section and goes to the question", there.open && there.focus && there.seen, JSON.stringify(there));
  }

  /* a filter set and taken off again: the keyboard must not fall back to the top of the page */
  if (!(await page.evaluate(() => !!window.someChip()))) skip("taking a filter off", "the page has no filter with two answers");
  else {
    await page.evaluate(() => { const panel = document.querySelector("#controls-toggle"); if (panel && panel.getAttribute("aria-expanded") !== "true") panel.click(); });
    await rest(page, 120);
    const all = await page.evaluate(() => document.querySelector("[data-matched]").textContent);
    await page.evaluate(() => window.someChip().focus()); await page.keyboard.press("Space"); await rest(page);
    const some = await page.evaluate(() => [document.querySelector("[data-matched]").textContent, document.activeElement.matches(".chip[data-filter]"), document.querySelectorAll(".cp-active:not([hidden]) .cp-off").length]);
    check("the space bar sets a filter and the keyboard stays on the button", some[0] !== all && some[1] && some[2] === 1, some.join(" "));
    await page.focus(".cp-off"); await page.keyboard.press("Enter"); await rest(page);
    const after = await page.evaluate(() => [document.querySelector("[data-matched]").textContent, document.activeElement !== document.body, document.activeElement.id]);
    check("Enter takes the filter off and the keyboard stays near", after[0] === all && after[1], after.join(" "));
  }

  /* the rows of yes/no questions: Tab follows what the eye sees, also after "Highest first" */
  const section = await page.evaluate(() => {
    const s = [...document.querySelectorAll("details.story")].find(x => x.querySelector(".cp-sort"));
    if (!s) return null;
    s.open = true; s.querySelectorAll(".cp-sort button")[1].click(); s.scrollIntoView({ behavior: "instant" });
    s.querySelector(".cp-sort button:last-child").focus();
    return s.id;
  });
  if (!section) skip("Tab after Highest first", "no section with more than three yes/no questions");
  else {
    await rest(page, 120);
    const steps = [];
    for (let i = 0; i < 24; i++) { await page.keyboard.press("Tab"); const at = await focus(page); if (!at || at.section !== section) break; steps.push(at.order); }
    check(`Tab follows the order on the screen after "Highest first" (${steps.length} steps)`, steps.length > 3 && steps.every((o, i) => !i || o >= steps[i - 1]), steps.join(" "));
  }

  /* in a narrow window the section names move into a list; Escape closes it */
  await page.setViewportSize({ width: 600, height: 900 }); await page.evaluate(() => window.scrollTo(0, 0)); await rest(page);
  if (!(await page.evaluate(() => { const b = document.querySelector(".cp-more"); return b && !b.hidden && b.offsetWidth > 0; }))) skip("the list of all sections", "all section names fit at 600 pixels");
  else {
    await page.focus(".cp-more"); await page.keyboard.press("Enter");
    const shown = await page.evaluate(() => !document.querySelector("#cp-sections").hidden);
    await page.keyboard.press("Tab"); await page.keyboard.press("Escape");
    const closed = await page.evaluate(() => [document.querySelector("#cp-sections").hidden, document.activeElement.classList.contains("cp-more")]);
    check("Escape closes the list of sections and goes back to its button", shown && closed[0] && closed[1], `${shown} ${closed}`);
  }
  check("the keyboard causes no error", !page.said.errors.length && !page.said.warnings.length, [...page.said.errors, ...page.said.warnings].slice(0, 3).join(" | "));
  await page.context().close();
}

async function phone() {
  const page = await open(file, { width: 390, height: 844 });
  const wide = () => page.evaluate(() => {
    const room = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth <= room) return "";
    const out = [...document.querySelectorAll("body *")].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > room + 1 || r.left < -1) && !e.closest(".profile-table-scroll,.section-nav .wrap"); });
    return `${document.documentElement.scrollWidth} pixels wide: ${out.slice(0, 4).map(e => e.tagName.toLowerCase() + "." + (e.getAttribute("class") || "")).join(" ")}`;
  });
  const first = await wide();
  await openSections(page);
  await page.evaluate(() => { document.querySelectorAll("canvas.chart").forEach(c => window.SurvEyeDashboard.ensureBuilt(c)); const t = document.querySelector("#controls-toggle"); if (t && t.getAttribute("aria-expanded") !== "true") t.click(); });
  await rest(page);
  const all = await wide();
  check("390 pixels: no sideways scrolling, closed and with everything open", !first && !all, [first, all].filter(Boolean).join(" | "));
  const cut = await page.evaluate(() => [...document.querySelectorAll(".highlight-value,.cp-num,.gl-value,.gl-label,.panel-title,.sec-title")].filter(e => e.getClientRects().length && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== "visible" && getComputedStyle(e).textOverflow !== "ellipsis").map(e => e.textContent.trim().slice(0, 30)));
  check("390 pixels: no figure or title is cut off", !cut.length, cut.slice(0, 4).join(" | "));
  await page.context().close();
}

/* Text against what lies behind it; 4.5 is the usual minimum (WCAG AA), 3 for large text. */
const contrasts = page => page.evaluate(() => {
  const pen = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
  const rgba = colour => { pen.clearRect(0, 0, 1, 1); pen.fillStyle = "#000"; pen.fillStyle = colour; pen.fillRect(0, 0, 1, 1); const d = pen.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const light = c => c.slice(0, 3).map(v => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const over = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3])).concat(1), low = [];
  let looked = 0;
  document.querySelectorAll(".hero h1,.highlight-label,.highlight-value,.highlight-detail,.cp-num,.cp-was,.gl-card h3,.gl-label,.gl-value,.gl-note,.gl-foot,.sec-title,.sec-finding,.cp-peek,.panel-title,.panel-stat,.summary-lead,.chip,.section-nav a,.footer,#summary-profile-table td,#summary-profile-table th").forEach(e => {
    if (!e.getClientRects().length || !e.textContent.trim() || !e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return;
    const s = getComputedStyle(e), behind = [];
    for (let n = e; n; n = n.parentElement) { const c = rgba(getComputedStyle(n).backgroundColor); if (c[3] > 0) { behind.push(c); if (c[3] === 1) break; } }
    const back = behind.reverse().reduce((b, c) => over(c, b), [255, 255, 255, 1]), ink = over(rgba(s.color), back), a = light(ink), b = light(back), ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), size = parseFloat(s.fontSize);
    looked++;
    if (ratio < (size >= 24 || (size >= 18.66 && Number(s.fontWeight) >= 700) ? 3 : 4.5) - 0.02) low.push(`${e.getAttribute("class") || e.tagName} "${e.textContent.trim().slice(0, 20)}" ${ratio.toFixed(2)}`);
  });
  return { looked, low, paper: light(rgba(getComputedStyle(document.body).backgroundColor)) };
});
async function dark() {
  const page = await open(file);
  if (!(await page.$("#theme-toggle"))) { skip("dark mode", "the page has no switch for it"); await page.context().close(); return; }
  await openSections(page); await rest(page);
  const day = await contrasts(page), inks = async () => {   // the first chart, as it is drawn on the screen
    await page.evaluate(() => document.querySelector("canvas.chart").closest(".panel").scrollIntoView({ block: "center", behavior: "instant" })); await rest(page);
    return page.evaluate(() => document.querySelector("canvas.chart").toDataURL());
  };
  const dayChart = await inks();
  await page.click("#theme-toggle"); await rest(page);
  const night = await contrasts(page), nightChart = await inks(), mode = await page.evaluate(() => document.body.dataset.theme);
  check("the switch makes the page dark", mode === "dark" && night.paper < 0.1 && day.paper > 0.5, `${mode}, ${day.paper.toFixed(2)} to ${night.paper.toFixed(2)}`);
  check("the charts change with it", dayChart !== nightChart);
  check(`light: ${day.looked} texts can be read`, day.looked > 5 && !day.low.length, day.low.slice(0, 5).join(" | "));
  check(`dark: ${night.looked} texts can be read`, night.looked > 5 && !night.low.length, night.low.slice(0, 5).join(" | "));
  await page.click("#theme-toggle"); await rest(page);
  check("a second click brings the same light page back", (await inks()) === dayChart && (await page.evaluate(() => document.body.dataset.theme)) !== "dark");
  check("the switch causes no error", !page.said.errors.length && !page.said.warnings.length, [...page.said.errors, ...page.said.warnings].slice(0, 3).join(" | "));
  await page.context().close();
}

/* Printing turns the page light, opens everything and draws each chart again. Afterwards nothing of that may stay. */
async function print() {
  const page = await open(file, { before: () => { window.addEventListener("load", () => window.addEventListener("beforeprint", () => { window.onPaper = { mode: document.body.dataset.theme, paper: document.body.dataset.cpPaper, closed: [...document.querySelectorAll("details.story")].filter(d => !d.open).length }; })); } });
  await page.evaluate(() => {
    const night = document.querySelector("#theme-toggle"), chip = window.someChip(), section = document.querySelector("details.story");
    if (night) night.click();
    if (chip) chip.click();
    section.open = true; section.scrollIntoView({ behavior: "instant" });
    document.querySelectorAll("canvas.chart").forEach(c => window.SurvEyeDashboard.ensureBuilt(c));   // a chart writes its n when it is first drawn; printing draws all
  });
  await rest(page); await page.waitForTimeout(300);
  const state = () => page.evaluate(() => [document.body.dataset.theme, localStorage.getItem("surveye-theme-mode"), [...document.querySelectorAll("details")].map(d => d.open).join(), Math.round(scrollY), document.querySelector("main").innerText, document.querySelector(".topbar").innerText]);
  const before = await state(), picture = await page.screenshot(), pdf = await page.pdf({ format: "A4", printBackground: true });
  await rest(page); await page.waitForTimeout(500);
  const after = await state(), again = await page.screenshot(), paper = await page.evaluate(() => window.onPaper);
  const sheets = (pdf.toString("latin1").match(/\/Type\s*\/Page\b(?!s)/g) || []).length;
  check(`prints ${sheets} page${sheets === 1 ? "" : "s"}, light and with every section open`, sheets > 0 && paper && paper.mode !== "dark" && paper.paper === "drawn" && paper.closed === 0, `${sheets} pages, ${JSON.stringify(paper)}`);
  const parts = ["light or dark", "the choice kept for next time", "open and closed sections", "place on the page", "text", "text of the band"].filter((_, i) => String(before[i]) !== String(after[i]));
  check("after printing the page is as before", !parts.length, "different: " + parts.join(", "));
  check("after printing the screen shows the same picture", Buffer.compare(picture, again) === 0);
  await page.emulateMedia({ media: "print" });
  const stuck = await page.evaluate(() => [...document.querySelectorAll(".panel[data-cell] .panel-meta")].filter(m => {
    const lines = e => { const range = document.createRange(); range.selectNodeContents(e); return [...range.getClientRects()]; }, stat = m.querySelector(".panel-stat"), badge = m.querySelector(".varbadge");
    if (!stat || !badge || !stat.textContent.trim() || !badge.getClientRects().length) return false;
    return lines(stat).some(a => lines(badge).some(b => Math.abs(a.top - b.top) < 4 && Math.max(a.left, b.left) - Math.min(a.right, b.right) < 3));
  }).map(m => m.textContent.trim().slice(-40)));
  await page.emulateMedia({ media: null });
  check("on paper the name of a variable stands apart from the count before it", !stuck.length, stuck.slice(0, 3).join(" | "));
  check("printing causes no error", !page.said.errors.length && !page.said.warnings.length, [...page.said.errors, ...page.said.warnings].slice(0, 3).join(" | "));
  await page.context().close();
}

/* The button on a card saves the chart as a picture, whatever kind of chart it is. */
async function pictures() {
  const page = await open(file);
  await openSections(page); await rest(page);
  /* the first chart of each kind, and all bar charts of the first section with one: their height follows the width */
  const kinds = await page.evaluate(() => { const first = {}, list = []; document.querySelectorAll("canvas.chart").forEach(c => { const k = c.dataset.kind, s = c.closest("details"); if (!c.closest(".panel").querySelector("[data-export-chart]")) return; if (!first[k]) first[k] = s; else if (k !== "bar" || list.filter(x => x[0] === "bar").length > 4) return; list.push([k, c.id]); }); return list; });
  if (!kinds.length) skip("pictures of charts", "the page has no button for it");
  for (const [kind, id] of kinds) {
    const size = () => page.evaluate(i => { const c = document.getElementById(i), r = c.getBoundingClientRect(); return [c.width, c.height, Math.round(r.width), Math.round(r.height)].join("x"); }, id);
    await page.evaluate(i => { window.SurvEyeDashboard.ensureBuilt(document.getElementById(i)); document.getElementById(i).scrollIntoView({ block: "center", behavior: "instant" }); }, id);
    await rest(page, 150);
    if (!(await page.evaluate(i => !!window.Chart.getChart(document.getElementById(i)), id))) { skip(`picture of a chart (${kind})`, "this chart has no answers to draw"); continue; }
    const before = await size(), waiting = page.waitForEvent("download", { timeout: 8000 }).catch(() => null);
    await page.evaluate(i => document.getElementById(i).closest(".panel").querySelector("[data-export-chart]").click(), id);
    const saved = await waiting, bytes = saved ? fs.readFileSync(await saved.path()) : Buffer.alloc(0);
    const isPng = bytes.length > 24 && bytes.subarray(1, 4).toString() === "PNG", width = isPng ? bytes.readUInt32BE(16) : 0, height = isPng ? bytes.readUInt32BE(20) : 0;
    await rest(page, 150);
    const after = await size();
    check(`picture of a chart (${kind}): ${width} by ${height} pixels`, isPng && width >= 1520 && height > 200 && bytes.length > 8000 && /\.png$/.test(saved.suggestedFilename()) && before === after, `${bytes.length} bytes; chart on the page ${before}, afterwards ${after}`);
  }
  check("pictures cause no error", !page.said.errors.length && !page.said.warnings.length, [...page.said.errors, ...page.said.warnings].slice(0, 3).join(" | "));
  await page.context().close();
}

/* If the theme's script stops anywhere, the reader gets the plain page of the engine, with one note in the console. */
async function broken() {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "surveye-capital-"));
  const start = html.lastIndexOf('<script id="surveye-appearance-theme">') >= 0 ? html.lastIndexOf('<script id="surveye-appearance-theme">') : html.lastIndexOf('<script id="surveye-theme">');
  const end = html.indexOf("</script>", start), script = html.slice(start, end);
  const write = (name, theme, body) => { const at = path.join(folder, name + ".html"); fs.writeFileSync(at, (body || (x => x))(html.slice(0, start) + theme + html.slice(end))); return at; };
  /* a survey in which no yes/no question was put to nine in ten: its two lists of yes shares are left out, instead of standing there empty */
  try {
    const some = '\n;(function(){Object.keys(META).filter(function(v){return META[v].kind==="yesno";}).forEach(function(v){DATA.forEach(function(row,i){if(i%6===0)row[v]=null;});});})();\n';
    const page = await open(write("some", script.slice(0, script.indexOf(">") + 1) + some + script.slice(script.indexOf(">") + 1)), {}), seen = await page.evaluate(() => [...document.querySelectorAll(".gl-card")].map(c => c.dataset.card));
    check("no list of yes shares where nothing was widely answered", !seen.includes("yes") && !seen.includes("gaps") && !page.said.errors.length && !page.said.warnings.length, seen.join(" ") + " " + [...page.said.errors, ...page.said.warnings].join(" | "));
    await page.context().close();
  } catch (error) { check("no list of yes shares where nothing was widely answered", false, error.message); }
  const stop = 'throw new Error("stopped by the test");\n', stopAt = mark => (script.split(mark).length === 2 ? script.replace(mark, () => stop + mark) : null);
  const cases = [
    ["at the start of the shared part", stopAt("  var MIN_N=")], ["after the band was moved", stopAt("  /* ---- 2 one navy bar")], ["at its last step", stopAt("  function listen(){")],
    ["because the browser is old", script, () => { delete Element.prototype.replaceChildren; delete Document.prototype.replaceChildren; delete DocumentFragment.prototype.replaceChildren; }],
  ];
  /* what the reader does: opens the first section, waits for its charts, sets a filter and takes it off */
  const use = page => page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms)), section = document.querySelector("details.story"), chip = window.someChip(), shown = () => (document.querySelector("[data-matched]") || {}).textContent;
    section.open = true; section.scrollIntoView({ behavior: "instant" }); await wait(700);
    const cards = [...section.querySelectorAll("canvas.chart")].filter(c => { const r = c.getBoundingClientRect(); return r.height && r.top < innerHeight - 60 && !c.closest(".chartwrap").querySelector(".empty.show"); }), drawn = cards.filter(c => window.Chart.getChart(c)).length, all = shown();
    if (chip) chip.click(); await wait(400);
    const some = shown();
    if (chip) chip.click(); await wait(400);
    const plain = [...document.querySelectorAll("main,.topbar,.section-nav")].map(n => { const copy = n.cloneNode(true); copy.querySelectorAll(".leaflet-container").forEach(map => map.remove()); return copy; }).map(n => n.outerHTML.replace(/<canvas[^>]*>/g, "<canvas>").replace(n.id === "section-nav" ? / class="[^"]*"/g : / (style|class)="[^"]*"/g, "").replace(/ aria-current="true"/g, "")
      .replace(/<(\w+)((?: [^\s=>]+(?:="[^"]*")?)+)>/g, (_, tag, rest) => `<${tag} ${rest.match(/[^\s=]+(?:="[^"]*")?/g).sort().join(" ")}>`)).join("\n");      // the order of the attributes says nothing
    return { cards: cards.length, drawn, filter: !chip || all !== some, look: document.body.getAttribute("data-surveye-finish"), plain };
  });
  try {
    const plainPage = await open(write("plain", script.slice(0, script.indexOf(">") + 1), page => page.replace(' data-surveye-finish="capital"', ""))), plain = await use(plainPage);
    await plainPage.context().close();
    await Promise.all(cases.map(async ([where, theme, before], i) => {
      const name = `the theme stops ${where}: the plain page works`;
      if (!theme) { check(name, false, "the place to stop at was not found in the script; the test needs a new one"); return; }
      const page = await open(write("broken" + i, theme), { before }), now = await use(page), said = page.said;
      const same = now.plain === plain.plain;
      check(name, now.cards > 0 && now.drawn === now.cards && now.filter && now.look === null && same && !said.errors.length && said.warnings.length === 1,
        `charts ${now.drawn} of ${now.cards}, filter ${now.filter}, look ${now.look}, same as the plain page ${same}, warnings ${said.warnings.length}, errors ${said.errors.slice(0, 2).join(" | ")}`);
      await page.context().close();
    }));
  } finally { fs.rmSync(folder, { recursive: true, force: true }); }
}

/* ------------------------------------------------------------------ */

(async () => {
  const playwright = dependency("playwright");
  if (!playwright) { console.log("SKIP capital browser: the npm package playwright is not installed (npm install in tests/, or set SURVEYE_QA_NODE_MODULES)"); return; }
  try { browser = await playwright.chromium.launch(); } catch (error) {
    if (!/Executable doesn't exist/.test(error.message)) throw error;
    console.log("SKIP capital browser: playwright has no Chromium yet (npx playwright install chromium)"); return;
  }
  try {
    for (const together of [[opening, groups, phone], [band, search, room], [customise], [keyboard, dark], [print, pictures], [broken]]) {
      await Promise.all(together.map(part => part().catch(error => check(`${part.name} ran to its end`, false, error.message.split("\n")[0]))));
    }
    console.log(`${path.basename(file)}\n${lines.join("\n")}`);
    if (failed) { console.log(`FAIL ${failed} of ${lines.length} checks`); process.exitCode = 1; } else console.log(`PASS ${lines.length} checks`);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
