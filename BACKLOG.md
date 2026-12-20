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

Items picked for the next release. Numbered so they are easy to refer to. Added Dec 19, 2026 from a full design review against Monarch, Copilot and Rocket Money (no household figures here: the repo is public).

**Wrong numbers**
1. "Budget left" ignores spending in categories with no budget, so it shows more left than there is.
2. Saving-up budgets (e.g. Travel, Kids with nothing spent yet) inflate "left to spend". Treat them as savings goals (like Monarch's non-monthly budgets).
3. No warning when the spending pace runs over the month's budget. Say it in plain words on the hero card.
4. Big refunds count as income, and the % vs last month has no cap (a test showed "▲3,045,526%"). Refunds should reduce spending in their category; show "way up" past a sane limit.
5. With unusual data, spending totals disagree between the hero card, the donut/Budgets and the raw rows (3,000-row stress test). Real data matches; trace it anyway.
6. The cumulative "Spent" line can dip downward (curve smoothing or refunds).
7. Bills card shows three different totals for the same bills (Per month / Next month / Paid).
8. Invest: gain/loss headline contradicts the value chart; prices are stamped days older than the chart.
9. Invest value chart has a short bump that looks like something counted twice. Check.
10. Bills expected last month still show as "Not paid yet" in the new month. Ask "Did this stop?" instead (Rocket Money).
11. Variable-bill estimate is too low in winter (uses a low average). Weight recent bills more.
12. Invest empty message says investment accounts are linked when none are.
13. Backup option says "A file on this computer" on a phone.

**Android behavior**
14. Back button doesn't close popups (it navigates instead).
15. Transaction popup focuses the Note box, so the keyboard covers half the screen right away.
16. Popups are centered; use bottom sheets (thumb reach).
17. Toasts cover charts mid-screen; place them just above the tab bar.
18. Stat cards cut off at 375 px ("28% vs No..."). Check every screen at 375 px.

**Design**
19. Overview is very long (about 7–8 screens at 375 px). Keep hero, left to spend, upcoming bills, recent transactions.
20. Move Markets (API key box) and empty cards off Overview.
21. Header: move the version badge to Settings, shrink the alert to a small dot.
22. Bottom bar has 6 tabs; Android guideline is 3–5. Move Audit into Settings.
23. Budget bars colored by pace (green/yellow/red) with a "today" marker, not by category color.
24. Suggested budgets use one month only; use a 3-month average, rounded up.
25. Tap a budget row to edit; drop the pencil buttons.
26. Activity: date headers (Today, Yesterday, Dec 16), shorter rows, filters as chips.
27. Activity: tap row → bottom sheet with a category grid; a swipe review queue (Copilot/Monarch). No dropdown on every row.
28. Clean merchant names ("Amazon.Com*2k4l9", "Netflix Com") and add logos.
29. Hide or group 401(k) "contribution" rows in Activity.
30. Transfers shown gray, not green like income.
31. Search by amount ("$14", "-14.72") and with typos.
32. Transaction popup: rename merchant, exclude from budget, tags, delete. Move its inline help text to the ⓘ.
33. "Gas" means car fuel and the gas utility. Split them; add an "EV charging" category.
34. Clean bill names (e.g. HOA shows as "Online Payment").
35. Donut colors distinct (Housing vs Subscriptions); fix truncated bill text; consistent cents.
36. Shorter welcome screen.

**Settings**
37. Make the status cards match: Automatic backup, Automatic statement import and Banks & accounts. Same layout and behavior on all three:
   - title · status in green (On / Connected), or gray (Off / Not connected), then ⓘ
   - line 1: where: "Google Drive → Budget logs · Change" / "Google Drive → Statements · Change" / "SimpleFIN"
   - line 2 (gray): when: "Last backup today 12:27 AM · 43.7 MB · with PDFs" / "Checked 18 h ago · 123 files" / "Synced …"
   - one button row: main action first (Back up now / Check now / Sync), then the rest
   - folder changes through the same inline Change link on both Drive cards (drop the separate Change folder button), and the same button styles

**Consistency (app-wide)**
38. Anything that does the same job looks and works the same everywhere, not just the three status cards. Audit every screen and make one pattern each for:
   - status cards (connected services, backups, imports)
   - list rows (transactions, bills, accounts, holdings, budgets): same height, icon, name, amount, tap → same bottom sheet
   - tab switchers / segmented controls, month pickers, filters
   - buttons and button rows (main action first, same styles), Change / edit links
   - empty states, toasts, confirm dialogs, ⓘ help
   - charts: same colors, axes, legends and tap behavior

## Later

Ideas for a gig-work household.

- Weekly gig income by app (DoorDash, Instacart, Spark, Flex, Favor) with a trend.
- "Safe to spend this week" for irregular income.
- Tax set-aside from gig pay plus quarterly estimate reminders.
- EV charging linked to DashMap miles for deductions.
- Subscription price-increase alerts.
- Month in review card.
- Cash flow forecast after upcoming bills.
- Who spent it (Carlos / Hannah) and assign transactions for review.

## Needs detail

Logged but too vague to act on yet.


## Done

Shipped items, newest first. Keep the version number so it is possible to trace when
something changed.

- v1.94.0: Automatic statement import shows "Connected · Statements folder" (link) and when it last checked. Banks card shows "Connected · SimpleFIN" and last sync the same way. "Share rules" → Export rules (Google Drive folder or this device, unique file name); Import rules can pick a rules file from Google Drive. One visible "Saves to Google Drive → <folder> · Change" line on the Rules and profile cards, and Change on the backup line; changing it opens the folder picker right there. "Profile file" card → "Export & import profile", buttons in a 2-column grid: Export profile · Import profile · Share profile · Export CSV · Export for Claude. Rules buttons: Apply rules · Export rules · Import rules (+ Review N uncategorized). Text-fit pass at Pixel 10 width: balanced wrapping app-wide (no 1-3 word last lines), bank names in the attention list get the full row, Invest gain/loss % on its own line, "CD interest", smaller account titles on phones.
- v1.93.0: Hannah's data wipe: a compressed safety copy of the data (and the SimpleFIN link) is kept outside the database, so if the phone clears the database the app restores itself; an empty start with Google Drive linked restores the latest backup/profile from Drive (automatically when signed in, one tap otherwise); an empty copy can never win over real data; if the database won't open nothing is saved over it; the debug log records whether the phone granted permanent storage. Settings: one title per card with status next to it (Banks · Connected · synced…, Automatic statement import · checked…, Automatic backup · On/Off · time · size, Profile file · last export, Debug log · entries); all help text in the ⓘ by the title; buttons side by side in one group. Drive card renamed "Automatic statement import", Drive nag removed. Rules: Review / Apply / Share / Import in one row. Backup: Settings (was Change), one Restore with choices (automatic backup, Google Drive, a file), pick your own Drive folder (folder browser), one folder for backups and every export, Back up now asks for a file name (same name updates, new name = separate copy). Share builds first, then shares on a fresh tap, with or without PDFs. Profile/CSV/Claude/debug files go to the Drive folder or Downloads, with date, time and name in the file name. "Name on your files" (was device name), Preferences card. Import box: stacked-files icon, "Add statements · PDF · CSV · OFX". Detailed logging text in ⓘ. Other tabs: dangling ⓘ moved next to titles, Finnhub/market texts in ⓘ, budget buttons side by side. Investments grouped: retirement (401(k)s, IRAs), cash management, CDs.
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
