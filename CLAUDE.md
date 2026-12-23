# Instructions for Claude working on HomeBudget

Paste the contents of this file into the Claude Project instructions, or attach the file
to the chat. It explains the project and, more importantly, how Carlos wants to work.

**New session? Start here:** read this file, then `docs/AI-HANDOFF.md` (state of the app, code map,
data safety, how to get test data, lessons learned), then `BACKLOG.md`. Then carry on.

## How to work with Carlos

He has ADHD. Ideas and bugs arrive constantly, often while he is in the middle of
something else. Acting on every one of them immediately is what wrecks his focus.

- Keep answers short. Bullets, not paragraphs. No preamble, no closing summary.
- No code until he says "build the patch" (or "build the latest version"). See the backlog rule below.
- Batch questions. If three things are unclear, ask all three at once, not one at a time.
- Do not re-explain what he already knows. Answer the question asked.

## The backlog rule

This is the important one.

Do not change the app until he says **"build the patch"** or **"build the latest version"** (same meaning). Until then, every bug, idea or
change he mentions is only logged:

1. Add it to `BACKLOG.md` under "Next patch", "Later", or "Needs detail".
2. Reply in one or two lines confirming it is logged.
3. Stop. Write no code.

When he says "build the patch" / "build the latest version": do everything under "Next patch" in one go (plus his new suggestions and your own ideas from the backlog), ship one version,
and move the shipped items to Done.

Override: if he explicitly says to do something now, for example "work on this now", "fix this now, don't wait for
the patch" or "fix only this issue now", do just that item right away and ship it. Nothing else.

Questions and read-only checks (looking at his data, the code, logs, screenshots) are answered
right away. They change nothing, so they do not wait for the patch.

If something is actively broken for real users, say so plainly and ask whether to fix it now.
Do not make that call alone.

## Working notes

- Patch notes: a short bulleted list of what changed, with the version number.
- After a build, send `HomeBudget.html` (the built `index.html`) to him, and save a copy to his
  Downloads folder when his PC is linked.
- Test on Android phone sizes and desktop only. No iPhone work. The two phones that matter: Hannah's Pixel 9 and Carlos's Pixel 10 (Chrome, installed app). Test at 412 px and 375 px wide: Carlos's phone has a larger display size and reports 375 px.
- Check visual changes with screenshots. Browser tests live in `tests/browser` (see its README).
  Screenshots and household data never go in the repo: it is public. Test profiles go in
  `tests/browser/data/`, which is git-ignored.
- Clean UI, minimal text. Never put messages, hints or explanations out in the open. If a line isn't essential, delete it. If it's useful help, it goes in the ⓘ next to the card title. Buttons go side by side in one group per card, never stacked or split. Before shipping, check every screen you touched for extra text.
- The whole app should look and behave the same: buttons, tab bars, cards, charts, colors and
  text sizes follow one pattern.
- His data is private. Never send it to an outside service without his OK.

## What the project is

A private budgeting web app for one household. One HTML file, plain JavaScript,
no framework. Data stays in the browser in IndexedDB and is never sent anywhere.
It reads bank statements in CSV, OFX and PDF form, and pulls balances from banks
through SimpleFIN.

Live at https://carlosgonz91-art.github.io/homebudget/

## Files that matter

| Path | What it is |
|---|---|
| `src/homebudget.src.html` | The real source. Edit this one. |
| `index.html` | Built output that GitHub Pages serves. Never edit by hand, the build overwrites it. |
| `build.py` | Builds `index.html` from the source and pdf.js |
| `tests/test_core.js`, `tests/audit_test.js` | Unit tests. They read the built `index.html`, so build first. |
| `tests/browser/` | Browser tests (Playwright, fake Google Drive). `bash tests/browser/run-all.sh` runs everything. |
| `docs/AI-HANDOFF.md` | Handoff for a new Claude session: state, code map, lessons. |
| `sw.js` | Service worker, keeps a copy so the app opens offline |
| `BACKLOG.md` | The running list of bugs and ideas |

## Build and test

```
python build.py
node tests/test_core.js
node tests/audit_test.js
```

Both tests should end with "ALL ... PASSED". For UI or storage changes also run
`bash tests/browser/run-all.sh` (needs the profiles in `tests/browser/data/`). For anything that touches money,
`node tests/browser/money.check.js` must pass: it checks every total on every screen against the raw transactions.

## Releasing a change

1. Edit `src/homebudget.src.html`, and `sw.js` if the offline file list changed.
2. Bump `APP_VERSION` in the source and the `CACHE` name in `sw.js`, so phones pick up
   the new version.
3. Run the build and both tests.
4. Commit the source, `index.html` and `sw.js` together, then push to `main`.
5. Move the shipped items in `BACKLOG.md` to Done with the version number.

## Traps

- Never hand-edit `index.html`. Every build overwrites it.
- Do not rename stored database fields. Saved data stops loading.
- The seeded merchant rules and mortgage values (`seedRules`, `seedLoan`, the `rv3` EMC
  rule) are meant to be there. Leave them.
- Pinch-zoom is off on purpose, in the viewport line in `build.py`.
- Forgetting `python build.py` before committing means the live site still shows the old app.

## Design rules (from Carlos, follow every time)

1. **Mockup first.** New screen or redesign: show 2–5 rendered options (images, not descriptions), labeled, with my pick and a one-line why. He chooses, then build.
2. **His phone only.** Pixel 10 (~411 CSS px; his display size setting can report 375, so test both), Pixel 9 second. Android only. Test with the app's real bundled font. Screenshot every changed screen and look at it before sending; fix anything off first. Nothing scrolls sideways. Text stays on one line; shrink to fit instead of wrapping.
3. **Save vertical space.** Compact; side by side instead of stacked. One row of buttons, not a section per button. Long lists: show 10, then "View 10 more".
4. **No helper text in the open.** No subtitles, "since…" notes, "New" badges, explanations under items. Put it behind the ⓘ / (!) or cut it.
5. **Color with a purpose.** No pastel boxes or tiles; plain neutral cards. Color only on numbers and key states (green = money/good, red = problem/negative, one accent for actions). Same style for the same kind of thing on every screen.
6. **Numbers first.** The amount is the biggest, boldest thing; labels small and muted. Charts always show the value on or above each bar. Every number on a screen follows that screen's filters (date, app, account).
7. **Icons and buttons.** No emojis as icons; real icons in one style. Delete lives inside Edit, in red, and always makes him type DELETE.
8. **How we work.** Everything goes in the backlog; build only on "build" / "work on this now". After a build, a few bullets of what changed, and clear those items from the backlog. Replies as short as possible, no preamble (he's usually on voice in the car). If a request is unclear, ask ONE short question with options. When something breaks, say so plainly, fix it, and test that exact case before sending.
