# 27/27 — The 2027 Build Tracker

A private, browser-based operating system for **2027**: three builds, twenty-seven rules, one year — anchored to a birthday on **9 August** (born 2000 — turning 27 on 9 Aug 2027) and mapped against the sky of 2027 (retrogrades, stations, eclipses, moon phases, void-of-course Moon), all in **IST**.

> **Three builds.** Building Wealth · Building Health · Switching Job.
> **Twenty-seven rules.** Your rules, word for word.
> **One hinge.** 9 August 2027 — a birthday reset, a First Quarter Moon, and Saturn stationing retrograde.

![Command view](docs/preview-command.png)

## What's inside

| View | What it does |
| --- | --- |
| **01 Command** | Countdown to 2027 / through the year, Rule of the Day, "today in the sky", this week's Six habits, build progress, next up from your plan and the sky. |
| **02 The Code** | All 27 rules verbatim. Mark each as *not yet / working / living*, attach a field note, and mark one rule as **lived today**. |
| **03 Three Builds** | A north-star metric with progress bar and unit for each build, a deadline, phase-by-phase plan, editable milestone checklist, and a goal statement. |
| **04 Year Map** | A real 2027 calendar with moon phase, moon sign, retrograde dots, eclipse flags, stations and your own dates on each day. Click any day for a full briefing: "Clear window / Proceed with checks / Review & buffer", retrograde stack, void-of-course Moon windows, guidance, and the rule for the day. Add your own events and a monthly intention. |
| **05 Cosmos** | The astro desk: Mercury's three retrograde cycles with shadow dates, a full-year retrograde Gantt chart (8 planets, birthday line, eclipse ticks), the five eclipses, the one-page version, the **Birthday Portal** (Leo Sun-sign reading for 9 Aug 2027), a retrograde playbook, mid-month planetary positions, and a filterable sky log. |
| **06 Review** | Year in numbers, four quarterly debriefs with score, a letter to your 27-year-old self, and backup / import / print / reset. |

It also works as a **phone app**: below 1080px the sidebar becomes a sticky top bar with scrollable tabs.

<p>
  <img src="docs/preview-cosmos.png" alt="Cosmos view: year-long retrograde map" width="49%">
  <img src="docs/preview-calendar.png" alt="Year Map: calendar with the day briefing panel" width="49%">
</p>

## Open it

It is a static site — no build step, no server, no dependencies.

- **Double-click `index.html`**, or
- **Live (GitHub Pages):** <https://sambit-biomedeng.github.io/build-tracker-2027/> once Pages is enabled, or
- Serve the folder locally: `python3 -m http.server 8000` and visit `http://localhost:8000`.

Everything is bundled: the fonts (Instrument Serif, Manrope, JetBrains Mono — latin subset, SIL Open Font License) are embedded in `assets/fonts/fonts.css`, so it looks right offline and with no Google Fonts request.

## Your data stays on your device

- Everything you type is saved in `localStorage` under the key **`twentyseven-2027-v1`**. Nothing is sent anywhere; there is no analytics and no backend.
- Clearing site data, using another browser, or opening the file on another computer will **not** carry your data across.
- Use **Review → Export backup (JSON)** to download `27-27-2027-backup-YYYY-MM-DD.json`, and **Import backup** to restore it. Import replaces the current tracker data.
- "Reset everything" wipes the tracker after a confirmation prompt.

## The astrology, honestly

This is a **reflective planning heuristic**, not a prediction or a command. The tracker itself says it: *necessary care never waits for a retrograde*. Astrology here is used as a calendar of attention — when to push, when to double-check, when to buffer — never as an excuse to delay your life or a reason to skip a deadline.

- **Facts:** positions are calculated with the **Swiss Ephemeris** (`pyswisseph`), **geocentric**, **tropical** zodiac, for **Asia/Kolkata (IST, UTC+05:30)**. Stations, stations-direct, sign ingresses, lunations, eclipses (with eclipse type and degree), the five personal-planet retrograde cycles plus outer-planet background retrograde, Mercury pre/post shadow windows, and void-of-course Moon windows are all computed in `scripts/build_astro_data.py` → `astro-data.js`.
- **Day tone:** a day is **Review & buffer** if Mercury is retrograde, a key planet (Mercury, Venus, Mars, Jupiter, Saturn) stations within ±2 days, or an eclipse falls within ±3 days. It is **Proceed with checks** if Mercury is in its shadow, Mars or Venus is retrograde, or an outer planet stations within ±2 days. Otherwise it is a **Clear window**. (Slow outer-planet retrograde is shown as background weather, not a red flag.)
- **Prime windows** (for high-stakes, hard-to-reverse moves) are runs of days when Mercury is direct and out of shadow, no eclipse is within 3 days and no planet stations within 2 days. A prime window can still overlap Mars retrograde, so read the day's briefing — the calendar tells you both.
- **Birthday reading:** only your birthday (9 Aug, born 2000) is known, so the Birthday Portal is a **Leo Sun-sign reading**, not a full natal chart. It tracks what 2027 does to your birthday Sun at **16°29′ Leo** (Jupiter's closest pass on 13 Apr, the Saturn trine on 29 Mar, Saturn stationing retrograde on your birthday, the eclipses on the Leo/Aquarius axis). House references use a generic Leo-rising chart purely as orientation and are never used elsewhere in the planner. If you ever want a real natal reading, add your birth year, exact time and city.
- **Key 2027 dates (IST)** used throughout:
  - Mercury retrograde: **9 Feb–3 Mar**, **10 Jun–5 Jul**, **7 Oct–28 Oct** (shadows: 26 Jan–13 Mar, 26 May–19 Jul, 24 Sep–13 Nov).
  - Mars retrograde: **10 Jan–1 Apr**. Venus is direct all year.
  - Jupiter retrograde until **13 Apr** (direct at 17°00′ Leo); Saturn stations retrograde **9 Aug** at 23:36 in Aries 27°53′, direct **24 Dec**.
  - Eclipses: **6 Feb**, **21 Feb**, **18 Jul**, **2 Aug (Total Solar, Leo 9°55′)**, **17 Aug**.
  - Birthday **9 Aug 2027**: Sun 16°29′ Leo, First Quarter Moon at 17°16′ Scorpio, Saturn stationing retrograde the same night.

## Regenerating the astro data

`astro-data.js` is generated — don't hand-edit it.

```bash
python3 -m pip install pyswisseph
# download sepl_18.se1, semo_18.se1, seas_18.se1 from the Swiss Ephemeris into ./ephe
python3 scripts/build_astro_data.py --ephe ./ephe --out astro-data.js
```

The generator is deterministic: the same ephemeris files give the same `astro-data.js`. Sources for cross-checking: [Cafe Astrology — Astrology of 2027](https://cafeastrology.com/astrology-of-2027.html) and [NASA Eclipse: Five Millennium Catalog — 2027](https://eclipse.gsfc.nasa.gov/OH/OH2027.html).

## Project structure

```
index.html                  App shell (sidebar, mobile bar, main view)
styles.css                  Design system + all six views + responsive + print
astro-data.js               Generated 2027 sky data (window.ASTRO)
assets/fonts/fonts.css      Self-hosted, base64-embedded fonts (offline)
js/
  content.js                The 27 rules (verbatim), phases, quarters, playbook, habits
  core.js                   State, storage, date + astro helpers, day-tone logic
  components.js             Icons, moon SVG, chips, bars, sidebar birthday card
  views-dashboard.js        Command · The Code · Three Builds
  views-calendar.js         Year Map calendar, month brief, day briefing panel
  views-cosmos.js           Cosmos desk, Gantt, eclipses, Birthday Portal, playbook, log
  views-review.js           Year in numbers, quarterly reviews, letter, backup card
  app.js                    Routing, events, persistence, export / import / reset
scripts/build_astro_data.py Swiss Ephemeris generator
docs/                       Preview screenshots used in this README
```

No frameworks, no bundler, no tracking. Plain scripts so it works straight from `file://`.

## Notes

- Dates are day-first (`9 Aug 2027`); times are 24-hour IST.
- Currency prefix defaults to **₹** and can be changed in *Three Builds → Edit north star*; numbers accept plain values (e.g. `2.5` for ₹2.5 Cr).
- The tracker is designed for the 2027 calendar year. "Today" outside 2027 (for example in Dec 2026) shows a countdown / wrap-up state, and the Year Map's "Today" button falls back to 1 Jan or 31 Dec with a note.
- Fonts are self-hosted subsets of Instrument Serif, Manrope and JetBrains Mono (SIL OFL). Swiss Ephemeris is used under its dual license (AGPL / commercial).
