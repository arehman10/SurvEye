# The numbers that theme(capital) adds

Capital shows figures that the other themes do not. This note defines each one, gives the Stata lines for it, and names the points a colleague may question.

"Kit" is `src/resources/themes/theme-kit.js`, "capital" is `capital.js` beside it, "engine" is `src/resources/dashboard.js`. The Stata lines follow the manual. **They were not run in Stata.** The same steps, done in Python on the invented file `tests/review_demo_data.csv`, gave the page's yes shares, medians, widest gap and count of answers. The one exception is explained under "Median".

## Rules for every number

- **Valid answer.** Blanks and the codes in `missingcodes()` never count. A "don't know" that the questionnaire lists (say -9) counts as an answer to a yes/no or choice question, so it is in the denominator. In a number question a listed negative code is left out. A date counts if a year and a month can be read in it.
- **Counts and weights.** Every n is a plain count of interviews. Shares and medians use the weights while the weights switch is on. `surveye.ado` drops interviews with a zero or missing weight first.
- **Groups.** One choice of groups serves the whole page: the line on each key figure, the comparison that opens under the figures, the widest gaps and "Split by". The page starts with the `tableby()` variable if it has 2 to 6 groups, otherwise with the first filter that has 2 to 6, otherwise with `tableby()` or, without it, the first filter. "Compare by" changes it (kit `defaultGroup`, capital `setBy`), and "Copy view link" keeps the choice. A variable with only one group in the file is not offered. An opened figure shows up to twelve groups; "Split by" and the widest gaps, where groups stand side by side, use up to six. If there are more, those with the most interviews are taken and a line says so; in an opened figure a group you filtered to is always there. Groups stand in questionnaire order. Values that the questionnaire does not list, such as years, follow in rising order. Interviews without a group are in "All together" but have no bar.
- **Few answers.** A group with fewer than 10 answers to a question shows "–". The widest gaps ask for 30. With weights they also ask for 30 *effective* answers: add up the weights and square the sum, then divide by the sum of the squared weights. This is the number of equally weighted answers that would be as precise. With frequency weights it is the sum of the weights. The note under the list names the groups that were too small for at least one question. A group can therefore be the lowest on a card and be missing from the gaps.
- **Rounding.** Shares have one decimal. Gaps are taken before rounding, so they can differ by 0.1 from the two shares beside them. Equal values keep questionnaire order. USD amounts are divided by `usdrate()`.

## The numbers

"Widely answered" means: a valid answer in at least 90% of all interviews in the file, whatever the filters (kit `answeredByMost`).

| On the page | Definition | Filters | Function |
|---|---|---|---|
| Name on a key figure | The question. A shorter name from `tablelabels()` takes its place only if that column of the table shows the same statistic: the median of a number question, the yes share of a yes/no question. The question is then the first line of the opened comparison | | capital `shortName` |
| "Northern 53.8% to Western 77.3%" under a key figure | The lowest and the highest group with 10 answers or more. If several groups print the same lowest or highest number, none is named: "By Region: 9 to 13". Left out if all print the same number, or if there are more than twelve groups, because then not all were looked at | None, because it gives way to the next line while a filter is on | kit `compare`; capital `paintFigures`, `fromTo` |
| "All interviews: …" there | The same statistic over the whole file; for a question with a choice of answers, one or several, the share of that same answer. Shown while a filter is on | None | capital `overAll` |
| Bars of an opened key figure | In each group: the yes share, the median, or the share of the answer named in the figure, and beside its name the number of answers, n, never weighted. That is the most common one among the interviews shown. Shares run from 0 to 100%, medians from zero to the largest bar | All, but a filter on the grouping variable only highlights | kit `compare`; capital `paintOne` |
| "All together", the last bar | The same figure for everybody, also those without a bar | Same | kit `compare` |
| Highest yes shares | The three highest yes shares among widely answered questions with 10 answers or more in the interviews shown. Without a widely answered yes/no question the page leaves out this list and the next | All | kit `yesShare`, `paintYes` |
| Widest gaps | Highest minus lowest group yes share, in percentage points; the three widest. Widely answered questions, groups with 30 answers or more, also after allowing for the weights. Not tested | All but the grouping filter | kit `gaps`, `paintGaps` |
| Fewest answers | Valid answers to a question, never weighted; the three lowest. Not listed: written answers, and questions answered in all interviews shown. Questions without any answer are only counted, under the list | All | kit `validN`, `paintFew` |
| Large figure on a yes/no row | The yes share, where the engine prints the more common answer | All | kit `leadWithYes` |
| "Split by" dots | The yes share in each group with 10 answers or more. Under the bar stand the lowest and the highest group; two groups that print the same share are both named, three or more are counted ("3 groups 0%") | All but the grouping filter | capital `paintSplit` |
| Number at the end of a row in a grouped card | The yes share of that question, if all questions of the card are yes/no | All | capital, section 7 |
| "Compare by" in the customise window of one chart | Number question: the median in each group. Yes/no question: the yes share. The 20 largest groups | All but the grouping filter | engine `buildByGroup` |
| Thin line in rows, bar charts and "Highest yes shares" | The same share over all interviews. Shown while a filter is on | None | capital `allYes`, `allShares` |
| Thick line in a histogram | The median of the interviews shown | All | capital `guide` |
| Striped last bar "X or more" | All interviews from X upwards, see "Long tails" | All | kit `longTail`; capital `distribution` |
| Bar chart with more than 7 answers | Up to `maxcategories()` bars (12 unless set), the rarest answers together as "Other". The engine's compact page stops at 7; with the option `ci` Capital does too. The shares are the same | All | capital `wholeList` |

```stata
mvdecode has_loan sales, mv(-999999999)                    // what missingcodes() does
generate byte yes = (has_loan == 1) if !missing(has_loan)  // -9 becomes 0, as on the page

summarize yes [aw=w] if region == 1                        // 100*r(mean): yes share
summarize sales [aw=w] if region == 1, detail              // r(p50): median
tabulate sector [aw=w]                                     // shares in a bar chart

count if !missing(has_loan)                                // widely answered if r(N) >= 0.9*_N
count if !missing(loan_amount) & sector == 2               // "Fewest answers", sector 2 shown ...
count if sector == 2                                       // ... of this many interviews

summarize sales [aw=w], detail                             // long tail if r(max)-r(min) > 3*(r(p95)-r(min))
count if sales >= 22500000 & !missing(sales)               // interviews in a last bar "22.5M or more"

bysort region: egen n = count(yes)                         // widest gap (keep the six largest regions)
bysort region: egen double sw  = total(w * !missing(yes))
bysort region: egen double sw2 = total(w^2 * !missing(yes))
collapse (mean) yes [aw=w] if n >= 30 & sw^2/sw2 >= 30 & !missing(region), by(region)
summarize yes                                              // 100*(r(max) - r(min))
```

Leave out `[aw=w]` and the condition on `sw` when the weights switch is off. Use `aw` for pweights and iweights too: `summarize` refuses pweights, and `detail` refuses iweights. The share and the median are the same.

## Long tails

A few very large firms can push everybody else into the first bar. Capital cuts the axis when the whole range is more than 3 times the range from the smallest value to the 95th percentile (weighted while the switch is on). The cut is a round number just above that percentile. One striped bar counts everything from there on; its tooltip gives the largest value. No interview is left out, and the mean, the median and the Stats view use every value.

In the invented survey shown in the README, 95% of sales are at most 20.1 million and the largest is 96 million; the last bar reads "22.5M or more" and holds 27 of 383 firms. With fewer than 20 answers there is no cut. If 95% or more have the smallest value, often zero, the 99th percentile is used. X can change when you filter.

## The cut-offs are conventions, not theory

No textbook gives these values, and others near them would serve. Each guards against one mistake.

- **90% of interviews.** Without it, a follow-up question put to 40 exporters, 95% of them saying yes, would head the list of a survey of 500 firms. The other 10% leave room for refusals. The price: a question to all firms that 12% refused drops out, and a follow-up put to 92% stays in.
- **10 answers.** With nine answers, one firm moves a share by 11 points.
- **30 answers per group in the gaps.** With 30 answers, a share near 50% has a standard error of 9 points, before any design effect. That is a low bar. In a simulation with 50 questions, four groups of 30 and a true share of 50% *everywhere*, the widest gap was typically 40 points; with 300 per group it was 12. Weights make it worse: 100 interviews with very unequal weights can tell no more than 30 with equal ones, which is why Capital counts effective answers. Read the card as questions to look into, not as findings.
- **95th percentile and 3 times.** Beyond 3 times, 95% of the interviews would share less than a third of the chart. A cut above the 95th percentile keeps the last bar at 5% of the weight or less.

To change one, edit the file, run `bash build.sh` and restart Stata:

| Value | Where | Change as well |
|---|---|---|
| 90% | kit `answeredByMost`: `.9*N` | the words "9 in 10" (`yesOut`: English in the kit, Arabic and Urdu in capital) |
| 10, 30, six groups; twelve in an opened figure | kit, first lines: `MIN_N`, `GAP_N`, `MAX_GROUPS`; capital: `MOST` | for 10, the words `tooFew` and `fewGroup`; 30 is filled in by itself |
| 95th and 99th percentile, 3 times, 20 answers | kit `longTail`: `at(.95)`, `at(.99)`, `3*(upper-low)`, `length<20` | nothing |
| 12 answers in a bar chart | the option `maxcategories()` | no code to change |

## What counts as an answer

**The data cannot tell a skipped question from a refused one.** Survey Solutions does record it: in its Stata files `.` means skipped and `.a` means asked but not answered. The difference is lost on the way to the page, because the engine reads an empty field, `.` and `.a` to `.z` as the same blank (`CsvTable.isMissing`). So Capital gives no response rates. It only counts answers, and "Fewest answers" does not say why there are few.

Survey Solutions also has two marks for "not answered" that the engine takes for answers:

- `##N/A##` in a text question counts as a written answer. `missingcodes()` takes only numbers, so clear it first: `replace note = "" if note == "##N/A##"`.
- `-999999999`, found in tab-delimited exports, enters medians, and counts as an answer to a choice question, unless you write `missingcodes(-999999999)`. In a test with this code as the sales of 60 of the 240 invented firms, the page showed a median of 1.22 million (n=232). With the option it showed 2.79 million (n=172).

## Median: does it agree with Stata?

**The definition does, tie rule included.** Stata's manual ([R] summarize) sorts the values, adds up the weights and takes the first value where the sum passes half. If the sum is exactly half at a value, it takes the mean of that value and the next. `weightedQuantile` (engine, line 157) does the same. (`centile` uses another definition.) The percentile that places the cut of a long tail has no tie rule: it is the first value at which the weights reach 95%.

**One exception, in the engine and so in every theme.** Decimal weights can add up to exactly half on paper but a hair more in the computer. The engine then misses the tie. In `tests/review_demo_data.csv`, Western, `interest_rate`: the weights reach 27.70 of 55.40 at 47.4. The definition gives (47.4 + 52.2) / 2 = 49.8; the page prints 47.4. What Stata prints there is worth a check: `summarize interest_rate [aw=review_weight] if region=="01", detail`.
