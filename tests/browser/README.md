# Browser tests

Playwright + Chromium, at Pixel size (412 px wide). Each test serves the app from the repo root and
answers every Google call with a fake Drive (`fake-drive.js`), so nothing leaves the machine.

## Setup
```
cd tests/browser
npm install                 # playwright
npx playwright install chromium
```
Put test profiles in `tests/browser/data/` (git-ignored: **never commit them**, the repo is public).
A profile is a file from the app: Settings → Export & import profile → Export profile.

| File | Used by |
|---|---|
| `real.json` | Carlos's data: real-data, screenshots, text-fit, wipe tests |
| `hprofile.json` | Hannah's data: real-data |
| `p1.json`, `p2.json`, `qa-profile.json` | profiles with statement PDFs: smoke, backup, wipe, rules tests |
| `check-acct.txt` | optional: last 4 digits of the savings account whose October net real-data checks |

A test whose files are missing prints `SKIPPED` and exits cleanly.

## Run
`bash run-all.sh` builds, runs the unit tests, serves the repo on port 8765 and runs everything.
Or one at a time (the server must be running: `python3 -m http.server 8765 --directory <repo>`):

| Script | Checks |
|---|---|
| `smoke.test.js` | every tab loads without errors, phone and desktop |
| `backup.test.js` | automatic backup: setup, one file per device, skip when unchanged, crash mid-upload, lost folder, restore |
| `wipe-restore-folders.test.js` | phone clears the database → data comes back; empty start restores from Drive; folder picker; exports; named copies; share; investments order |
| `rules-savefolder.test.js` | Export rules / Import rules through Drive, the "Saves to" line, labels |
| `real-data.check.js` | real profiles: income, spend, ledger issues (compare numbers with the last run) |
| `text-fit.check.js` | lists text that wraps onto a short last line or is cut off, on every tab |
| `screenshots.js` | full-page screenshots of every tab, light and dark, into `$HB_SHOTS` (default: system temp) |

Settings: `HB_URL` (app address), `HB_DATA` (profiles folder), `HB_SHOTS` (screenshot folder).
