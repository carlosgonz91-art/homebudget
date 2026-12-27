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

Nothing yet.

## Later

- Merchant logos. Needs an outside logo service, which would send merchant names off the phone. Ask Carlos first.
- Deleting a transaction. Bank rows come back on the next sync, so "Leave out of spending" is the safe option for now.
- EV charging linked to DashMap miles for deductions (DashMap is a separate app/repo).
- Assigning a transaction to the other person for review. Each phone keeps its own copy of the data, so this needs a shared place first.

## Needs detail

Logged but too vague to act on yet.


## Done

### v2.0.1
- Gig income: weekly limit comes from the Unemployed & Dangerous app (25% of the $619 benefit = $154.75); no text on the limit line, so bar amounts never hide it.

### v2.0.0
- Every list shows 10, then "View 10 more" (rules list too; no more pages).
- Rules: Delete buttons only in Edit; deleting a rule, an account or everything asks you to type DELETE.
- No emoji icons; category icons fall back to a letter.
- One-line text: account names, gain %, and Audit titles shortened to fit; Invest summary numbers first.

### v1.99.3
- Gig jobs keep updating: when Google sign-in has run out and the jobs are over an hour old, the app renews it silently.

### v1.99.2
- Gig income: Taxes owed is figured from what the gig apps actually paid into the bank; Earned and the $151 limit stay on Gig Driver Assist jobs.

### v1.99.1
- Gig income counts jobs from Gig Driver Assist (GigDriverAssist-backup.csv in Google Drive) on the day you do them, instead of waiting for bank deposits. Matches GD to the cent.
- "Taxes owed" in red; "Over" instead of a negative "Left" past the weekly limit.

### v1.99.0
- Tiles: no colored boxes anywhere. Number on top, label and detail on one line under it, color only on the number. − + = shown where the numbers add up (Cash flow, Bills this month, Month in review). Covers every tile group, the Invest summary, loan details and Audit.
- Invest summary: Gain since bought (green) moved up beside In positions; Ready to invest moved down beside CD interest.
- Mortgage: Servicer is a small button.
- Gig income rebuilt: Week · Month · Year · Custom with ‹ › to go back; bars with the amount on each; Earned, Taxes, and Left under the weekly unemployment limit ($151, editable) with a limit line. Weeks run Sunday–Saturday.

### v1.98.2
- Review queue is uncategorized only.
- Google sign-in: remembers your account; renews itself silently when a Drive backup is due; the "sign in" backup message clears the moment you sign in.
- Disconnect buttons are red; neutral buttons are lighter.
- Removed "Tap Sync" and other "Tap …" hints.

### v1.98.0
- Button colors follow one rule: purple = run it now (Connect, Sync, Check now, Back up now, Start automatic backup); red = Disconnect/delete; everything else is a solid neutral button (white text in dark mode, dark text in light), no longer outline-only.
- "Export CSV" is now "Export transactions"; ⓘ explains it.

### v1.97.4
- Settings: Categories & rules moved right above Audit.

### v1.97.3
- Rules card: Apply · Export · Import on one row; "Saves to Google Drive" line removed.
- Statement import title on one line ("Statement import · Connected").
- Invest: "Your accounts", Reorder and sort on one row.

### v1.97.2
- Cut filler words ("about", "estimated", extra sentences) from app text, e.g. CD shows "+$1,400 interest this year · 3.9%".
- Profile card: removed the "Saves to Google Drive" line (still on the Rules card).
- "Export CSV" renamed "Export all data".
- Debug log: Download button shows its label.

### v1.97.1
- 401(k) line shows contributions only (dividends removed).
- Overview: bigger In/Out to fill the purple card.

### v1.97.0
- Overview hero: In/Out beside the net, budget left as one line with a bar (tiles removed).
- Invest: 401(k) cards show contributions and dividends this year (tap for the start date); CD card shows interest this year, rate, maturity and time left. Bank name comes from the feed.
- Open explainer text moved into ⓘ or cut (Settings, Import, Loans, Split, Invest reorder).

Shipped items, newest first. Keep the version number so it is possible to trace when
something changed.

- v1.96.1: **Backup to Google Drive no longer fails on mobile data.** The ~45 MB backup (with statement PDFs) went up as one request, so any signal drop killed it ("Failed to fetch") and the next try started from zero. Now it goes up in 8 MB pieces; when the connection drops it asks Google how much arrived and continues from there (up to 6 tries with waits), and the old backup is only replaced once every byte is in. Drive calls retry once or twice on a network blip. Automatic backups with PDFs wait for Wi-Fi ("Waiting for Wi-Fi" on the card) and run when Wi-Fi comes back; Back up now always runs and shows % sent. Clear message instead of "Backup failed: Backup failed: Failed to fetch". Fake Drive in the tests speaks the chunked protocol; new test: signal drops mid-upload, backup resumes and finishes complete.
- v1.96.0: **Buttons normalized app-wide**: one icon/label rule per action (icon only for edit, delete, close, share, download, copy, refresh and page arrows, with screen-reader labels and tooltips; icon + text for main actions like Sync, Back up now, Disconnect, Add, Import/Export, Restore, Settings; a chevron instead of a typed ›); every Disconnect looks the same. **Review queue**: new and uncategorized transactions one at a time (tap a category, "Looks right", Skip; swipe right/left), from Activity and the Recent card (`tests/browser/review.test.js`). **Tags** on transactions (shown on rows, search with #tag). **Gig income** card: this week by app, last 8 weeks, tax set-aside % with the next estimated payment date, "Spendable this week" (also on Budgets). **Price went up** badge on bills. **Month in review** card for finished months. **Cash flow** card: cash now, bills and card balances going out in 30 days, what's left. **People**: household names in Preferences, account owners (from account names, editable), Spending → People tab. Money check now also covers people, month in review, gig income and cash flow (590 checks, all pass).
- v1.95.1: Banks & accounts: "Change" link removed from the SimpleFIN line; the old buttons are back (Sync · SimpleFIN ↗ · Disconnect); "Connected" stays next to the title.
- v1.95.0: **Money matches everywhere** (new `tests/browser/money.check.js` checks every month of both phones plus a synthetic profile: hero, donut, Budgets, Trends, bills, net worth, Invest; it catches the old bugs: some months' spending was too high on the donut/Budgets, and "Budget left" was too high every month). Budget left counts spending with no budget; save-up budgets (roll over on) shown on their own and kept out of Left to spend; one `budSum()` feeds every screen. Donut, Budgets groups and month card add up to Spending (refunds that outweigh a category show as "Refunds & credits"). Refunds go back to the merchant's category instead of income. Pace counts bills once and adds bills still due; hero warns "On pace to go $X over budget". % vs last month caps at "3× Nov". Bills tiles: Paid + Still due = This month; bills more than 10 days late ask "Did these stop?" (Stopped / Still paying); winter estimates use the same month last year; generic bank names ("Online Payment") show the category (HOA); the gas utility labelled Natural gas. Invest: "Updated <date>" plus a warning for an account whose bank sent nothing new; "Gain since bought"; honest empty text. Android: Back closes popups and keeps your place, Back returns to Activity; no keyboard on popup open; edit popups slide up from the bottom; toasts above the tab bar; hero tiles fit at 375 px (`tests/browser/android.test.js`). Budget bars colored by pace with a today tick; tap a budget row to edit; suggestions add a 10% cushion to swinging categories. Activity: clean merchant names, date headers, shorter rows, no dropdown per row, transfers gray, investment-account entries grouped behind one line, search by amount ("$14", "-14.72") and with one typo, compact filters. Transaction popup: category chip grid, "Leave out of spending and budgets", help in the ⓘ. EV charging category. Subscriptions color distinct from Housing; net worth rounded. Overview: Recent transactions card; Investments and Markets hidden by default (Edit widgets brings them back), Markets key moved to Settings → Preferences; bills capped at 5. Audit moved from the tab bar into Settings (5 tabs). Header: version badge off on phones, smaller message button. Settings status cards share one layout (status in title, where + Change, when, one button row). Shorter welcome screen.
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
