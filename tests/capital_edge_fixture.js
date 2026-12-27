#!/usr/bin/env node
"use strict";

/*
 * Writes a small invented survey for the two tests of theme(capital).
 *
 *   node tests/capital_edge_fixture.js folder
 *
 * The folder gets edge.html (the questionnaire), edge.csv (420 interviews) and
 * edge.tsv (the configuration, output folder/page.html). Every answer comes
 * from a fixed random sequence, so each run writes the same files. The survey
 * holds the cases that the review demo in this folder does not have:
 *
 *   nine regions of very unequal size, so the page starts with another filter,
 *   shows only six regions side by side, and one of the six has fewer than 30 interviews;
 *   16 products and 15 sources, more than the 14 bars of maxcategories(14);
 *   13 districts, a filter with more groups than the 12 of an opened figure;
 *   a headline figure of a question with several answers ("helpers", all in one column),
 *   whose most common answer changes with the filters;
 *   a most common product that changes with the filters;
 *   yes/no questions answered by just under and by exactly 90 per cent;
 *   sections without a yes/no question that most firms answered, one of them
 *   with numbers only, the first put to 60 per cent of the firms;
 *   a yes/no question, "licence", that is a headline figure but has no card;
 *   a region with a long name, which makes its bar chart taller;
 *   long tails: sales, employees, visits (0, 1, 2, ...), fines (nearly all zero), and
 *   floor area, with bars 25 wide and a largest value in the millions;
 *   a year with seven values and no labels, and a country with one value, both filters;
 *   shares near 0.01 and rates with one decimal, whose axis steps are 0.0025 and 0.2;
 *   a filter whose answers are words that also mean something to JavaScript, such as
 *   "constructor" (Spanish for builder);
 *   dates, some of which cannot be read; losses, so that medians are below zero;
 *   two answers with the same words; four yes/no questions in one grouped card.
 */

const fs = require("node:fs");
const path = require("node:path");

const folder = process.argv[2] && path.resolve(process.argv[2]);
if (!folder || !fs.existsSync(folder)) { console.error("Usage: node tests/capital_edge_fixture.js existing-folder"); process.exit(2); }

let seed = 20240517;
const random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
const chance = p => random() < p;
const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
const pick = weights => { let x = random() * weights.reduce((a, b) => a + b, 0); return weights.findIndex(w => (x -= w) < 0) + 1 || weights.length; };

/* ---- the questionnaire ---- */
const YESNO = ["Yes", "No"], PROBLEMS = ["the supply of electricity during working hours", "the water supply", "crime, theft or disorder on the way to the customers of this firm", "customs"], numbered = names => names.map((label, i) => [i + 1, label]);
const REGIONS = ["North Coast and the Great Eastern Corridor Special Economic Zone", "River Valley", "Capital City", "High Plains", "Lake District", "Old Port", "Salt Hills", "Far Islands", "Border Post"];
const FIRMS = [110, 12, 70, 24, 90, 8, 55, 36, 15];
const PRODUCTS = ["Food", "Textiles", "Furniture", "Metal goods", "Paper", "Plastics", "Leather", "Glass", "Machines", "Chemicals", "Ceramics", "Toys", "Boats", "Clocks", "Musical instruments", "Umbrellas"];
const SOURCES = ["Own savings", "Family", "Friends", "Bank", "Supplier credit", "Customer advances", "Microfinance", "Cooperative", "Grant", "Leasing", "Money lender", "Investor", "Crowdfunding", "Pension", "Lottery"];
const HELPERS = ["Family", "Friends", "Hired staff", "Advisers"];
const DISTRICTS = ["Alder", "Birch", "Cedar", "Date", "Elm", "Fir", "Gum", "Hazel", "Ivy", "Juniper", "Kapok", "Larch", "Maple"];
const SECTIONS = [
  ["The firm", [["region", "Region", REGIONS], ["size", "Size of the firm", ["Small", "Medium", "Large"]], ["sector", "Main sector", ["Manufacturing", "Retail", "Transport", "Hotels", "Other services"]],
    ["product", "Which product brings in the largest part of the sales of this firm?", PRODUCTS], ["sources", "Where did the money to start this firm come from?", SOURCES, "multi-select"], ["helpers", "Who helps to run this firm?", HELPERS, "multi-select"],
    ["district", "District", DISTRICTS], ["registered", "Is this firm registered?", YESNO], ["licence", "Does this firm hold a trade licence?", YESNO], ["note", "Notes of the interviewer", null, "text"]]],
  ["Practices", [["website", "Does this firm have its own website?", YESNO], ["training", "Did any employee receive training?", YESNO], ["audited", "Were the accounts checked by an auditor?", YESNO],
    ["insured", "Is this firm insured? (answered by just under nine in ten)", YESNO], ["guard", "Does this firm pay for security? (answered by exactly nine in ten)", YESNO], ["exports", "Does this firm export?", YESNO]]],
  ["Opinions", [["reason", "Why was the last loan refused?", ["Collateral", "Paperwork", "Too small"]], ["obstacle", "What is the largest obstacle to this firm?", ["Electricity", "Taxes", "Transport", "Finance", "Skills"]]]],
  ["Money", [["sales", "Total annual sales", null, "numeric"], ["wages", "Total annual wages", null, "numeric"], ["loan", "Amount of the last loan", null, "numeric"]]],
  ["Follow-up questions", [["appealed", "Did the firm appeal against the refusal?", YESNO], ["again", "Will the firm apply again?", ["This year", "Later", "Never", "Later"]]]],
  ["Counts", [["employees", "Permanent employees", null, "numeric"], ["visits", "Visits by inspectors last year", null, "numeric"], ["fines", "Fines paid last year", null, "numeric"], ["age", "Years since the firm began", null, "numeric"],
    ["capacity", "Share of capacity used (%)", null, "numeric"], ["boats", "Boats owned (asked of few)", null, "numeric"]]],
  ["Premises", [["rent", "Monthly rent (asked of firms that rent)", null, "numeric"], ["floor", "Floor area in square metres", null, "numeric"], ...PROBLEMS.map((what, i) => [`problem${i + 1}`, `Is this firm often stopped by problems with ${what}?`, YESNO])]],
  ["Time and place", [["country", "Country", ["Utopia", "Nowhere"]], ["year", "Year of the interview", null, "numeric"], ["rate", "Interest rate", null, "numeric"], ["defects", "Share of products with a defect (0 to 1)", null, "numeric"],
    ["profit", "Profit or loss last year", null, "numeric"], ["started", "Date the firm began", null, "date"], ["trade", "Trade of the owner, in the owner's words", ["Not asked"]]]],
];
const option = ([code, label]) => `<div class="option"><div class="option-value"><span>${code}</span></div><div class="option-text"><label>${label}</label></div></div>`;
const question = ([name, label, options, type]) => `<div class="question-container"><div class="question"><div class="question-title"><span>C</span>${label}</div></div><div class="answer"><div class="question-meta"><div class="type">${type || "single-select"}</div><div class="variable_name">${name}</div></div>
${options ? `<div class="answer-editor multi-option">\n${numbered(options).map(option).join("\n")}\n</div>` : ""}</div></div>`;
fs.writeFileSync(path.join(folder, "edge.html"), `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Invented survey</title></head><body>
<div class="questionnaire_title"><h1>Invented survey with unusual answers</h1></div>
${SECTIONS.map(([title, list]) => `<section class="section"><div class="section_header"><h2>${title}</h2></div>\n${list.map(question).join("\n")}\n</section>`).join("\n")}
</body></html>
`);

/* ---- the answers ---- */
const yes = p => (chance(p) ? 1 : 2), given = (p, value) => (chance(p) ? value : "");
const firms = FIRMS.flatMap((n, r) => Array.from({ length: n }, () => ({ region: r + 1, order: random() }))).sort((a, b) => a.order - b.order).map(({ region }, i) => {
  const size = pick([6, 3, 1]), large = size - 1, refused = chance(0.35), firm = { region, size, sector: pick([4, 5, 2, 2, 3]) };
  /* the most common product: food in most places, but another one in three regions and among large firms */
  const wanted = PRODUCTS.map((_, p) => (p === 0 ? 7 : 1.2)); wanted[{ 3: 2, 5: 1, 7: 8 }[region] || 0] += 6; wanted[size === 3 ? 3 : 0] += 4;
  firm.product = given(0.98, pick(wanted));
  const sources = SOURCES.map((_, s) => chance(0.5 / (1 + s * 0.45))), answered = chance(0.96);
  SOURCES.forEach((_, s) => { firm[`sources__${s + 1}`] = answered ? Number(sources[s]) : ""; });
  firm.registered = given(0.99, yes(0.55 + 0.2 * large)); firm.licence = given(0.98, yes(region === 5 ? 0.9 : 0.35)); firm.note = given(0.3, "a note");
  firm.website = given(0.97, yes(region === 4 ? 0.97 : 0.3 + 0.15 * large)); firm.training = given(0.96, yes(0.2 + 0.03 * region)); firm.audited = given(0.95, yes(0.1 + 0.3 * large));
  firm.insured = i < 377 ? yes(0.96) : ""; firm.guard = i >= 42 ? yes(0.9) : ""; firm.exports = given(0.98, yes(0.06 + 0.2 * large));
  firm.reason = refused ? pick([3, 2, 1]) : ""; firm.obstacle = given(0.97, pick([5, 4, 3, 3, 2])); firm.appealed = refused ? yes(0.99) : ""; firm.again = given(0.95, pick([2, 4, 1]));
  if (i % 6 === 1) firm.again = 4;                                 // the second answer called "Later"
  firm.sales = given(0.97, Math.round(Math.exp(14 + 1.2 * large + 1.3 * normal()) / 1000) * 1000); firm.wages = firm.sales === "" ? "" : given(0.9, Math.round(firm.sales * (0.1 + 0.2 * random())));
  firm.loan = refused ? "" : given(0.4, 5000 * (1 + Math.floor(60 * random())));
  firm.employees = given(0.99, 1 + Math.floor(Math.exp(1 + 1.1 * large + 0.8 * normal()))); firm.visits = given(0.97, chance(0.03) ? 15 + Math.floor(20 * random()) : pick([5, 4, 3, 1]) - 1);
  firm.fines = i % 140 === 5 ? 20000 : given(0.96, chance(0.03) ? 100 * (1 + Math.floor(5 * random())) : 0); firm.age = given(0.98, 1 + Math.floor(40 * random())); firm.capacity = given(0.94, chance(0.02) ? -99 : 20 + Math.round(160 * random()) / 2);
  firm.boats = i % 28 === 0 ? 1 + i / 28 + (i === 0 ? 90 : 0) : "";
  firm.rent = i % 5 < 3 ? 100 * (3 + (i * 7) % 23) : ""; firm.floor = i % 60 === 9 ? 1500000 + 1000 * i : 20 + (i * 13) % 180;   // a few ports, beside shops
  PROBLEMS.forEach((_, p) => { firm[`problem${p + 1}`] = (i * 7 + p) % [2, 5, 9, 60][p] === 0 ? 1 : 2; });
  firm.country = 1; firm.year = 2016 + (i * 5 + 3) % 7;
  firm.rate = i % 40 === 0 ? [1.2, 1.2, 3, 6][(i / 40) % 4] : (i % 11) / 10; firm.defects = i % 50 === 0 ? 0.3 + i / 1000 : (1 + (i * 7) % 30) / 1000;
  firm.profit = 100 * ((i * 37) % 201 - 120 + 25 * large); firm.started = i % 12 === 0 ? "not known" : i % 12 === 1 ? "" : `20${10 + i % 12}-0${1 + i % 9}-15`;
  firm.trade = ["constructor", "cocinero", "__proto__", "panadero", "constructor"][(i * 3 + region) % 5];
  firm.district = 1 + Math.floor(13 * Math.pow((i * 97 % 420) / 420, 1.5));   // 76 firms in the largest, 22 in the smallest
  const helps = [(i * 3 + region) % 5 < 3, (i * 7) % 10 < ([3, 5, 7].includes(region) ? 8 : 2), (i * 11) % 10 < 4, i % 9 === 0];
  firm.helpers = i % 23 === 0 ? "" : helps.map((yes, h) => (yes ? h + 1 : "")).filter(Boolean).join(" ");   // friends in three regions, family elsewhere
  firm.w = (0.4 + 2.2 * random()).toFixed(3);
  return firm;
});
const columns = Object.keys(firms[0]);
fs.writeFileSync(path.join(folder, "edge.csv"), [columns.join(","), ...firms.map(firm => columns.map(c => firm[c]).join(","))].join("\n") + "\n");

/* ---- the configuration; maxcategories is the 14 that a filter of 13 districts needs ---- */
fs.writeFileSync(path.join(folder, "edge.tsv"), Object.entries({
  mode: "build", questionnaire: path.join(folder, "edge.html"), data: path.join(folder, "edge.csv"), output: path.join(folder, "page.html"), status: path.join(folder, "status.tsv"),
  title: "Invented survey with unusual answers", subtitle: "420 invented interviews", variables: SECTIONS.flatMap(s => s[1].map(q => q[0])).filter(v => v !== "licence").join(" "),
  filters: "region size sector year country trade district", highlights: "sales product sector helpers employees licence", histograms: "sales wages loan fines capacity rent floor rate defects profit", discrete: "employees visits age boats year",
  vargroups: "Often stopped by problems:: problem1 problem2 problem3 problem4",
  maxpanels: 0, maxcategories: 14, missingcodes: "-99", weight: "w", weighttype: "pweight", usdvars: "sales wages loan", usdrate: 280, currency: "LKR",
  tableby: "region", tablevars: "registered sales employees", tablestats: "share:1|median|mean", tablelabels: "Registered firms|Annual sales|Average employees", tabletitle: "Firms by region",
  compare: "registered training exports", compareby: "sector", comparetitle: "Practices by sector", theme: "worldbank", density: "compact", replace: 1,
}).map(line => line.join("\t")).join("\n") + "\n");
console.log(path.join(folder, "edge.tsv"));
