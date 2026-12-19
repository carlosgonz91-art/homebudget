# HomeBudget backlog

Running list of bugs and ideas. Nothing here is being worked on right now.

## How this works

Carlos has ADHD and ideas arrive constantly, usually in the middle of something else.
Writing them down here keeps them from derailing whatever is already in progress.

Rules for anyone working on this repo, human or AI:

1. When Carlos reports a bug or an idea, add it to this file. Do not start fixing it.
2. Write no code until he says "build the patch". Exception: he explicitly says to do one thing now ("fix this now, don't wait for the patch").
3. After adding an item, reply in one or two lines. Confirm it is logged, nothing more.
4. If an item is unclear, add it anyway with a short note that it needs detail. Ask later, in a batch.
5. When an item is shipped, move it to Done with the version it went out in.

Exception: if something is actively broken for users right now, say so plainly and ask
whether to fix it immediately. Do not decide that on your own.

## Next patch

Items picked for the next release. Numbered so they are easy to refer to.

1. Google Drive statements card: rename the title to "Automatic statement import". Merge the top line ("New statements you save to your Statements folder…") and the ⓘ About text ("…imported when you open the app. Google asks you to sign in again about once an hour…") into one short ⓘ info message right under the title. Keep "Checked 9 h ago". Remove the "Check Google Drive for new statements" warning in the ! bubble (shown after 12 h without a check). The import is automatic, so don't nag about it.
2. Categories & rules card: put the "Share with another phone" text in the card's ⓘ next to the title and drop the subheading. Put all the buttons together in one group (Review uncategorized, Apply rules, Share rules, Import rules), side by side, not stacked or split into a top and bottom group. Shorten the wording so they fit (e.g. "Review 1", "Apply rules").
3. Share backup (Settings → Backup → Profile file) doesn't work. Likely the backup (about 44 MB with PDFs) takes too long to build, so the phone no longer allows sharing, or it's too big for the share menu. Check the debug log; fix it so sharing always opens, or offer a smaller backup without PDFs.
4. App-wide pass on every card: (a) clean UI, minimal text. Delete pointless messages and hints, and no explanation paragraphs in the open. Each card's help text goes in one ⓘ next to its title, in the same place on every card. (b) Buttons sit side by side when they fit and live together in one group per card, not stacked one per line or split between the top and bottom. Shorten labels if needed. Screenshot every card at phone size to check.
5. Backup card:
   - One title only. Drop the "Backup & help" + "Automatic backup" title-and-subtitle pair.
   - Use the Profile file heading style: title · last backup today 12:27 AM · 43.7 MB, then ⓘ.
   - "On" in bold green, "Off" in gray.
   - Rename "Change" so it says what it does (it opens backup settings: location, PDFs, turn off).
   - Merge Restore and "Restore another backup…" into one Restore button that lets you pick which backup.
6. Use that same heading pattern (title · status/last time · ⓘ) on every other card where it fits, e.g. Banks last sync and Drive "checked 9 h ago".
7. "This device's name" field: it's a unique name that's added to every file the app saves (backups, exports, logs), not just a device name. Rename the label to say that, and keep any explanation in the ⓘ.
8. Import files box: rewrite "Add any mix of PDF statements, CSV and OFX/QFX files, as many as you like". Make it short and centered, e.g. "Add statements: PDF, CSV or OFX", and check that it looks good in the box at phone size. Also show that you can add several files at once with something visual (e.g. a stacked-files icon), not more words.
9. Backup setup: let me pick my own folder (I keep other apps' backups there). Google Drive: folder picker. Phone: pick a folder if the phone allows it. If I don't pick one, create "HomeBudget backup" as now.
10. Saving files (profile, debug log, Export for Claude, CSV): all go to one Google Drive folder that I pick and name once (or a default name, e.g. "HomeBudget"). File names must be unique (name + date/time) so nothing overwrites something else.
11. Manual saves (Back up now, and any manual save of something that also backs up automatically): ask for the file name first, pre-filled. Keeping the name overwrites the automatic backup file. A new name makes a separate file, and the automatic backup keeps using its own file. The automatic backup always saves to its own file by itself. If an automatic save fails, the last good backup stays in place (already true since v1.91.0; keep it that way).
12. Debug log: keep the "Detailed logging" checkbox as is. Only the description text after it ("Also records every button tap and step timing…") moves into an ⓘ.
13. URGENT: Hannah's data is wiped after a few days without opening the app (Pixel 9, installed app, live site). Cause unknown. Her last debug log is from Dec 7 and the log is wiped along with the data. Fix: (a) keep a small "had data" marker outside the database; if the app opens empty but the marker says it had data, log it loudly and offer a one-tap restore from the automatic backup; (b) record whether the phone granted permanent storage (navigator.storage.persisted) in the debug log and ask again; (c) never save an empty state over real data if loading failed or was slow; (d) set up automatic backup to Drive on her phone. Correction from her phone (photo, Dec 19): the Google Drive setup SURVIVES (localStorage; "Checked 12 days ago" matches her Dec 7 log), but her data, SimpleFIN link and debug log are gone (IndexedDB), and rules are back to the 19 defaults. So only the database is wiped: either the phone cleared IndexedDB, or the app failed to load it and started fresh. Check loadState/boot for any path that saves an empty state. The "had data" marker in localStorage, plan (a), will catch it.
14. Investments list (Overview → Investments & loans): order it sensibly instead of by value alone, which puts the CD between the two IRAs. Group by type: Retirement (401(k)s, then the IRAs together), then Cash Management/brokerage, then CDs; largest first within each group.

## Later

Not scheduled. Ideas, nice-to-haves, things that need more thought.

- _(empty)_

## Needs detail

Logged but too vague to act on yet.

- _(empty)_

## Done

Shipped items, newest first. Keep the version number so it is possible to trace when
something changed.

- v1.92.0: Settings cleanup from Carlos's marked-up screenshot. One Sync button on the "accounts need attention" card. Import box is one line. Drive card renamed "Statements from Google Drive" and says what it does; shows statements saved; Budget logs line only says who it's shared with; shorter re-import line. Rules: Share rules / Import rules (adds only what's missing, then offers to apply). Backup shows the folder (link), buttons on one row, Turn off moved into Change, "Not in the backup" line removed, "Restore another backup…". Export for Claude text moved under ⓘ; last export next to Profile file. Recent activity, Bank data check and Reset folded under ▸ Advanced. Settings tabs shortened so all 4 fit. Debug log now keeps 1500 entries and records every message shown, console errors, failed network requests (no addresses' secrets), buttons that fail (with a friendly message) and an App opened line.
- v1.91.0: Automatic backup (Settings → Backup & help). One file the app keeps up to date: Google Drive ("HomeBudget backup" folder, one file per device), this phone's app storage, or a picked file on a computer; with or without statement PDFs. Backs up ~2 min after changes stop (at most every 10 min; about once a day with PDFs), skips when nothing changed, runs right away when the app is put away. Shows last backup, Back up now, Change, Restore, Turn off; "Restore from a backup in Google Drive"; welcome screen "Restore a backup". Settings (theme, Google Drive setup) included; bank link and keys are not, and it says so. Errors (file deleted, folder gone, no space, sign-in needed) show in the card and the ! bubble with a fix; a crash mid-save keeps the last good backup. Fix from the Dec 18 debug log: after Discover was re-linked, two interest payments were counted twice (9/30 and 10/31), which broke the October statement check; such copies now merge automatically.
- v1.90.0: New "Work reimbursement" category (neither spending nor income). Split one transaction in two from its details (e.g. $400 reimbursement inside a payout); Undo split puts it back; statement imports still match the bank's full amount. CDs are investments: Marcus CD ••6866 moved to Investments on both phones, shows as a CD position (not cash ready to invest); new CDs land there on a first sync. Everything in an investment account is Investing (fees, foreign tax, buys, sells, transfers), on new syncs and existing rows, and the category is locked there. Offline fix: the app could open as a months-old saved copy (v1.30.0) when the network failed; the offline copy is now only the current version's, old saved copies under any name are deleted, and an older copy that still loads can't save and asks you to reload.
- v1.89.2: 401(k) opening balances ("balanceForward") no longer count as income. The existing rows are removed and are not imported again.
- v1.89.1: Fixed the savings account ending 7566 showing twice (Discover moved to Capital One and the bank sync sent both). The old Discover entry is folded into Capital One 360 and ignored from now on.
- v1.89.0: First-sync account types fixed (Hannah's phone): 401(k)/403(b)/457/IRA/Roth are recognized before "savings", so the plans land in Investments; a bank with vaults (SoFi Savings) takes the type of its main account instead of Other. Accounts already set up wrong are fixed once; a type you change yourself afterwards is kept. 401(k)s get a short name ("DTCC 401(k) ••9525", plus the owner when the bank login names one) even without imported statements, and their contributions count as Investing. Budget logs: shared with everyone on the statements folder except you (owner included), sharing re-checked on every save, and a new "Also share Budget logs with" email box in Settings → Google Drive.
- v1.88.0: Export for Claude and Download debug log ask "Google Drive → Budget logs" or "This device" (remembers your pick). The app creates its own Budget logs folder (next to the statements folder if Google allows, otherwise My Drive), shares it with the same people as the statements folder, and saves parts under 5 MB. First time, Google asks for one extra permission (drive.file: only files the app creates). Settings → Google Drive shows the folder link. If Drive fails, it saves to the device instead.
- v1.87.0: Fixed extra "ACT-..." accounts on the Invest tab (positions left behind after Fidelity was re-linked in SimpleFIN, counted twice in the totals); they are removed and can't come back. Statement copies of linked 401(k)s no longer show as "–" rows in Accounts; the SimpleFIN 401(k)s are named "DTCC 401(k) · Carlos ••5271" / "· Hannah ••9525". Names keep "(k)". Investments card redesigned: no comparison bars, two-line rows (value, gain/loss, cash ready). 401(k)s listed last; Invest → Reorder lets you drag accounts (⠿ grip, or arrow keys), same order on the Overview card, Reset order. Gig pay deposits (DoorDash, Instacart, Amazon Flex, Fiverr, Shipt, Spark, Uber, Lyft...) count as Income; orders and card refunds stay spending. Dismissed messages stay hidden until tomorrow (calendar day), also after Sync or reopening. "Where it went" shows a red "Overspent" source when spending beats income, and its percentages stay at or under 100%. Settings → Export for Claude (no PDFs, parts under 10 MB); the debug log splits too if it ever gets that big.
- v1.86.2: The 401(k)s sent by SimpleFIN are now investment accounts. Their deposits ("contribution") count as Investing, not Income, now and on every sync. Contributions you set yourself are left alone. "Where it went" no longer shows them as a source of money.
- v1.86.1: Fidelity 401(k)s no longer show twice. When the bank feed (SimpleFIN) sends a plan that was imported from statements, the feed account is the live one and the statement copy is hidden from Investments, Accounts and net worth; the statements stay as history. Matches on plan name, owner and balance, so Carlos and Hannah never swap. The feed 401(k)s now list under Investments, not Cash.
- (docs) CLAUDE.md: "build the patch" rule with fix-now override, plus working notes.
- v1.86.0: Fidelity NetBenefits 401(k) statements ("Retirement Savings Statement" PDF) import as investment accounts (DTCC 401(k) · Carlos / · Hannah) with their funds; they count in Investments, positions, mix and net worth. SimpleFIN does not send these plans.
- v1.85.17: Budgets top card, removed the Income figure (same as the Income row). Income row says "$6,972" instead of "$6,972 received".
