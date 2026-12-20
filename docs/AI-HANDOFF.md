# Handoff for the next Claude

You're picking up HomeBudget from an earlier Claude session. Read this, then `CLAUDE.md`
(how Carlos works: it overrides your defaults), then `BACKLOG.md` (what's done and what's next).
That's enough to continue. You don't need the old chat.

Last updated with v1.94.0 (Dec 19, 2026).

## The people

- **Carlos** owns the app and the repo. He has ADHD and wants short, bulleted answers. Ideas come in
  bursts: log them, don't act on them until he says **"build the patch"** or **"build the latest version"** ("work on this now" = that one item only) (the full rule is in CLAUDE.md).
  He's blunt when something is wrong. Own the mistake in one line and fix it. No long apologies.
- **Hannah**, his wife, uses it on her own phone with her own copy of the data.
- Phones: Hannah has a Pixel 9 and Carlos a Pixel 10, both Chrome with the app installed. Desktop is a
  Windows PC. Never spend time on iPhone.

## The app in one paragraph

One HTML file (`src/homebudget.src.html`, about 6,200 lines of plain JS and CSS, no framework).
`build.py` inlines pdf.js and writes `index.html`, which GitHub Pages serves at
https://carlosgonz91-art.github.io/homebudget/. All data stays on the device in IndexedDB. Money comes in
from bank statements (PDF, CSV, OFX), from SimpleFIN (a bank feed with a token the user pastes in) and
from a Google Drive "Statements" folder that is checked for new files. Tabs: Overview, Budgets,
Activity, Invest, Audit, Settings.

## Map of the source file

Search for the `// ---------- name ----------` markers:

| Section | What's there |
|---|---|
| PDF statement parsing | bank-specific parsers (Chase, Discover, Marcus, Fidelity, NetBenefits 401(k)) |
| audit | `auditCore`: pure checks (statement totals, hand-offs, ledger vs balances); tested by `tests/audit_test.js` |
| state & storage | `S` (all data), `idb`, `kvGet/kvSet`, `persist`, `loadState`, **safety copy** (`mirrorNow`, `hb-mirror`, `hb-had`) |
| views / overview widgets | `render()`, one function per card (`...CardHTML`) |
| Google Drive folder | OAuth (`gdAuth`, `gdTok`), `gdSaveFolder` (the one folder for backups and exports), `gdPickFolder`, `outAsk/outTo` (every export), `autoRestore`, `wipeCheck` |
| investments | holdings, `invSort` / `invGroup` (retirement, then brokerage, then CDs) |
| automatic backup | `bkCfg` (localStorage `hb-bk`), `bkRun`, `bkDrive` (one file per device), `bkCopy` (named copy), `restoreApply` |
| debug log | `dlog(area,msg,data,level)`, `DL.buf`, `debugReport()` |
| actions | `ACT` (clicks, `data-act`), `CHG` (change events, `data-chg`), `INP` (input events) |

Things that bit before:
- A click handler goes in `ACT`, a `<select>` or file input goes in `CHG`. Putting a change handler in
  `ACT` silently does nothing.
- CSS class names are global. `.bgrp` was already the budget-group class, so a new button-group class
  broke the budgets page (now `.btngrp` and `.bgrid2`). Grep before naming a class.
- Use `text-wrap-style:` and not the `text-wrap:` shorthand. The shorthand turns `white-space:nowrap`
  back off.
- Help text goes in `itipH(...)`, the ⓘ next to the card title. `itipHead()` moves any ⓘ up next to its
  card's `h2`. **Status is not help text.** Connected or not, which folder, last sync and On/Off stay
  visible. Hiding them in v1.93 was a mistake Carlos had to point out.
- Buttons say exactly what they act on ("Export rules", never "Export" or "Share"). Group them with
  `.bgrid2` (two columns) or `.btngrp`, never stacked one per line.
- Service worker (`sw.js`): bump `CACHE` with every release, or phones keep the old version.
  `hb-maxver` and `UI.stale` stop an old copy from saving over newer data.

## Data safety (why it's built this way)

Hannah's phone cleared the app's IndexedDB twice. localStorage survived both times. Since v1.93:
1. A gzip copy of the state and the SimpleFIN link is kept in localStorage (`hb-mirror`, `hb-sfm`),
   written about 15 s after saves. `loadState` uses it when the database comes back empty.
2. `hb-had` remembers that the device had data. An empty start with Drive linked restores the newest
   backup or profile from Drive (`autoRestore`).
3. An empty copy never wins over one with data. If the database won't open, nothing is saved (`SAVE_BLOCK`).
4. The debug log records `persistentStorage` (whether Chrome granted persistent storage).
"Delete everything" clears the safety copy too, so it doesn't come back.

## Getting his data to test with

The repo is **public**. Never commit household data, emails, balances or screenshots.
- Ask Carlos to save a profile or debug log to his Google Drive (Settings → Export & import profile,
  or Debug log). With the Google Drive connector you can search for `HomeBudget-debug-*` or
  `homebudget-profile-*` and download them. Hannah's files are shared with him too.
- Put profiles in `tests/browser/data/` (git-ignored). Names the tests expect: `real.json` (Carlos),
  `hprofile.json` (Hannah), plus `p1.json`, `p2.json` and `qa-profile.json` (profiles with PDFs, used by
  the smoke and backup tests).
- A debug log can be large. Read it in parts with code (jq or Python). Don't paste it into the chat.

## Testing

```
python build.py && node tests/test_core.js && node tests/audit_test.js   # unit tests, must say ALL ... PASSED
bash tests/browser/run-all.sh                                           # everything, incl. browser tests
```
Details are in `tests/browser/README.md`. The browser tests use a fake Google Drive (`fake-drive.js`), so
nothing goes over the network. Before shipping UI changes, run `screenshots.js` and `text-fit.check.js`
and look at the screenshots at 412 px and 375 px wide (Pixel; Carlos's phone reports 375), in light and dark mode.

## Releasing

Follow "Releasing a change" in CLAUDE.md, then:
- Send the built `index.html` to Carlos as `HomeBudget.html`. If his PC is linked through the desktop app,
  also save it to `C:\Users\carlo\Downloads\HomeBudget.html`.
- Patch notes: short bullets with the version number. Move the shipped items to Done in BACKLOG.md.

## Lessons from earlier sessions

- Fix the whole rule, not just the example he showed (e.g. "anything in an investment account is
  investing, never spending or income").
- Check it yourself before blaming another device or an old version (one "old copy" was a service-worker bug).
- When he marks up a screenshot, list how you read each mark. Ask only when it's truly ambiguous, and
  batch the questions.
- He reads everything on a phone. A line that wraps to leave 1–3 words alone, or a card full of
  explanation text, counts as a bug to him.
