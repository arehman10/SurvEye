# SurvEye

**Interactive survey dashboards, directly from Stata.**

SurvEye turns your questionnaire and Stata data into a single HTML dashboard. It uses the questionnaire's labels and sections to organize charts and statistics automatically—no chart or web code required.

Open the finished file in a browser. Your readers do not need Stata.

![SurvEye dashboard with filters, summary cards, and a profile table](docs/review-2.3.2/overview-light.png)

*Preview uses synthetic data, not real survey findings.*

## What you can do

- **Explore responses:** view charts, distributions, and summary statistics by questionnaire section.
- **Compare groups:** filter by variables such as region or sector, use survey weights, and export charts or filtered data.
- **Add maps:** show interview locations with country or district boundaries, including compatible boundary ZIP files.

## What you need

**Stata 16 or newer with Java enabled**, your survey dataset, and its questionnaire:

- **Survey Solutions:** questionnaire preview in HTML.
- **SurveyCTO:** form definition in XML (preferred), or a supported printable form in HTML.

No Python, R, or separate web server is needed.

## Install

Run this in Stata:

```stata
net install surveye, from("https://raw.githubusercontent.com/arehman10/SurvEye/main/") replace
```

Restart Stata after updating an existing installation. Regenerate old dashboards to apply updates.

## Create your first dashboard

Load your data and point SurvEye to the matching questionnaire:

```stata
use "survey_data.dta", clear

surveye using "questionnaire.html", ///
    saving("dashboard.html") open
```

Replace the filenames with your own. For SurveyCTO, use your XML or HTML questionnaire instead. SurvEye saves `dashboard.html` and opens it in your browser.

Add `replace` to overwrite an existing dashboard.

### Add a title and filters

For a dataset containing `region` and `sector`:

```stata
surveye using "questionnaire.html", ///
    saving("dashboard.html") ///
    title("Survey results") ///
    filters(region sector) ///
    replace open
```

Readers can then select a region or sector to update the results.

### Choose a theme

`theme()` changes the look, never the estimates. The default is `editorial`; the others are `worldbank`, `clean`, `forest`, `dark`, and `capital`. `theme(capital)` starts with little: a title and up to six key figures, teal on a sand page. A click on a figure compares it across regions or other groups; everything else, from the short lists of what stands out to the sections with all questions, stays closed until the reader opens it. Give the figures short names with `tablelabels()`. Add `logo("your_logo.png")` to show your logo above the title. [How the numbers are made](docs/capital-theme-methods.md).

![The Capital theme: four key figures, one of them opened to compare the regions, and closed rows below](docs/screenshots/capital.png)

*Invented data, not survey findings.*

## Privacy and offline use

**The dashboard contains data, not just pictures.** SurvEye processes data locally and does not upload survey responses. However, the HTML embeds selected data and may include precise GPS coordinates. Store and share it with the same care as the source dataset.

Charts, survey points, and embedded boundaries work offline. Background map tiles require internet access.

## Project wiki

[Open the interactive project wiki](SurvEye-wiki.html) for installation, commands, themes, testing, and troubleshooting. The light-themed guide works offline and includes search, option filters, and copyable examples. It is maintained alongside project changes; see the [maintenance guide](docs/wiki/Maintenance.md).

## Help

For all options—including weights, maps, themes, and simulated-data previews—run:

```stata
help surveye
```

[Example commands](example.do) · [Release notes](CHANGELOG.md) · [Report a problem](https://github.com/arehman10/SurvEye/issues)

## Author and license

**Attique Ur Rehman** · Enterprise Analysis Unit, World Bank

Developed with AI assistance. Thanks to [Fahad Mirza](https://github.com/fahad-mirza) for guidance and inspiration from his Stata tools.

[MIT License](LICENSE). An independent utility; its outputs do not necessarily represent World Bank views. Not affiliated with or endorsed by SurveyCTO.
