# Nepali Calendar

## Purpose

This project is a small, static Bikram Sambat calendar. It displays Nepali dates alongside Gregorian dates and requires no account or application server.

## Features

- Month grids run Sunday through Saturday and support English and Nepali month and weekday names.
- Year and month selectors, previous/next navigation, and a Today control with a persistent English/Nepali language toggle.
- Today is determined in the Asia/Kathmandu time zone, and the highlighted day changes at midnight there.
- A live clock shows Nepal Time (GMT+5:45) with seconds, taken from the device clock.
- Weekly holidays are configurable; Saturdays and Sundays are marked red by default.
- Dated 2083 BS government holidays are listed by month. Limited-scope holidays include an applicability note.
- Tithis are calculated for Kathmandu sunrise using Astronomy Engine.
- The app shell, calendar data, theme toggle, and astronomy runtime are available offline after the first visit.
- A dark mode toggle that follows the system setting until used, then remembers the choice.
- "Today in Nepali History" shows events from the same BS month and day, in Nepali and English.
- Optional, cookie-free analytics count visits and history sources read, and show both numbers below the calendar.
- The calendar supports BS 1990 through BS 2083. BS 2084 is not included until its data is available.

## Project structure

```text
index.html
css/
  styles.css
icons/
  app-icon-source.png
  apple-touch-icon.png
  favicon.ico
  icon-192.png
  icon-512.png
  icon-maskable-512.png
js/
  calendar.js
  config.js
  history.js
  language.js
  main.js
  theme.js
  tithi.js
  ui.js
  vendor/
    astronomy.browser.min.js
    astronomy-engine.LICENSE
    goatcounter-count.v5.js
    goatcounter-count.LICENSE
    nepali-theme-toggle.js
    nepali-theme-toggle.LICENSE
  data/
    history.js
    translations.js
    years.js
    holidays/
      index.js
      2083.js
tests/
  analytics.test.js
  calendar.test.js
  history.test.js
manifest.webmanifest
package.json
sw.js
README.md
```

`calendar.js` contains UTC-based date conversion and navigation without DOM access. `ui.js` renders the calendar, `main.js` connects controls and data, and `tithi.js` calculates lunar tithis. Calendar names, location, and weekly holidays are in `config.js`. Year lengths and holiday entries are data modules.

Theme toggle: [Nepali Theme Toggle](https://github.com/sanamhub/nepali-theme-toggle) by [Sanam Pakuwal](https://sanam.me) (MIT).

## Run locally

Serve this directory over HTTP so the browser can load JavaScript modules and optional holiday files:

```sh
python -m http.server 8000
```

Open <http://localhost:8000>. The project has no build step or npm runtime dependencies. The service worker precaches the app shell and data on its first successful load.

Run the Node.js built-in test runner with:

```sh
npm test
```

Node.js with ES module and `node:test` support is required.

## Add a year

Add a property to `js/data/years.js` using the BS year as its key:

```js
2083: {
  newYear: "2026-04-14",
  days: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30]
}
```

Use the published English date of 1 Baisakh and exactly twelve published month lengths. Keep the entries sorted by year. The selectors, date conversion, and month navigation read the data table automatically. Tests check the number and range of month lengths and continuity between adjacent years.

## Add holidays

Create `js/data/holidays/<year>.js` and export a default object. Register that object in `js/data/holidays/index.js` under its year. Keys are `<zero-based-month-index>-<BS-day>`; values are arrays of holiday objects:

```js
export default {
  "0-1": [{ name: "New Year", nameNe: "नयाँ वर्ष" }],
  "4-13": [
    {
      name: "Gai Jatra",
      nameNe: "गाईजात्रा",
      who: "Kathmandu Valley and Newar community",
    },
  ],
};
```

The `who` field is optional. Its presence labels the holiday as limited-scope instead of making the date a full public holiday. No holiday file is required for a year with only weekly holidays. Registering a new file changes only the data registry, not rendering or calendar logic.

## Data sources and validation

Month lengths were taken from the maintained [`@sbmdkl/nepali-date-converter` dataset](https://github.com/sbmdkl/nepali-date-converter/blob/143121857b31822ddbc8bf50cdd918b79e267a96/src/config.ts) and compared year by year for 2059–2083 with [`@remotemerge/nepali-date-converter`](https://github.com/remotemerge/nepali-date-converter/blob/a06a9d8636006d535e1ccd2c87087f511f3034bc/src/years.ts). The two tables have no month-length differences in that range. The English start dates are derived from those lengths, anchored at 1 Baisakh 2083 = 2026-04-14, as listed in the [Ministry of Home Affairs 2083 holiday notice](https://moha.gov.np/page/government-and-public-holidays-in-2083). Every year's end was checked against the following year's start; the 2083 data ends at the expected 2084 start, 2027-04-14.

The new starts for BS 1990–2058 were derived backwards from the 2059 anchor using the same sbmdkl month-length dataset, with 1 Baisakh 1990 set to 1933-04-13. Sources differ for BS 1991 and 1998, so those year boundaries should be checked against a printed patro before relying on exact dates.

The 2083 holiday file is based on the [Ministry of Home Affairs notice](https://moha.gov.np/page/government-and-public-holidays-in-2083). Undated holidays in that notice are not assigned dates here.

## History events

`js/data/history.js` lists events under the same `<zero-based-month-index>-<BS-day>` keys as the holiday files:

```js
"0-12": [
  { year: 2072, date: "2015-04-25", name: "An earthquake struck Gorkha.", nameNe: "गोरखामा भूकम्प गयो।", url: "https://…" }
]
```

`year` is the BS year, `date` the Gregorian date, and `url` the source. Every entry for the day is shown. If a day has none, the nearest earlier day of the BS year is shown with a note.

Nearly all entries cite English Wikipedia; the executions of the 1941 martyrs cite the Kathmandu Post, and King Birendra's birth cites College NP. Each cited Wikipedia article was checked for the event's date. Gregorian dates were converted with the month lengths described above, extended back to BS 1975 with the second dataset. For events before that, and for the 1941 martyrs, the BS date is the one published in a source. Some birth and death dates are disputed, and dates in BS 1981, 1991 and 1998 could be off by one day because the two datasets differ slightly there. The Nepali text has not been professionally proofread.

## Offline support and cache updates

The service worker uses a cache-first strategy and preloads the local app files, calendar data, theme toggle, GoatCounter client, Astronomy Engine, and app icons. Online links and live analytics counters still require a network connection.

Whenever a file listed in `sw.js` changes, bump `CACHE_NAME` (for example, from `nepali-calendar-v1` to `nepali-calendar-v2`) so returning users receive the updated files. Activation removes only older caches whose names start with `nepali-calendar-`.

## Analytics

Analytics use [GoatCounter](https://www.goatcounter.com), which sets no cookies. To turn them on, create a GoatCounter site and put its code in `js/config.js`:

```js
export const GOATCOUNTER_CODE = "mysite"; // for mysite.goatcounter.com
```

To show both numbers below the calendar, also turn on "Allow adding visitor counts on your website" in the GoatCounter settings. The numbers are public and refresh about once an hour. They stay hidden when GoatCounter cannot be reached; the browser console then says why.

GoatCounter caches each count address for hours, and can keep returning "not found" for a page that was asked about before its first visit. `countUrl` in `js/analytics.js` therefore changes the `start` date in the address every hour. Every date it uses is before the site launched, so the totals are complete.

The dashboard lists two rows:

- `/` is the number of visits.
- `history-read` is the number of people who opened a history source and read it for at least five seconds.

GoatCounter counts a visitor once per row in any eight hours, so reloads and further sources do not add to the totals. Visits from localhost are ignored. To exclude your own browser, open the site once with `#toggle-goatcounter` at the end of the address.

Sources open on other websites, where reading time cannot be measured. A read is counted when the calendar tab stays hidden for five seconds after a source is clicked, so switching to an unrelated tab also counts. Some phones suspend hidden tabs; the read is then counted when the visitor returns to the calendar. Ad blockers can hide both counts.

## Limitations

Tithis are calculated from the Moon's phase at Kathmandu sunrise with the locally hosted Astronomy Engine 2.1.19. They have not been verified against an official patro and can differ from printed calendars. Only BS 1990 through 2083 is included; BS 2084 and holidays outside the available 2083 data are not included.

## Deployment

Deploy this directory as a static site on Vercel. Select no framework, use no build command, and set the output directory to `.`. Keep the directory structure intact so module imports and stylesheet links resolve correctly.
