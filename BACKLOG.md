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

1. Automatic backup (Carlos's spec, Dec 15):
   - Exactly one backup file, overwritten by the app. Never more than one copy.
   - One-time setup: choose where it goes (phone or Google Drive). Access must survive restarts and app updates.
   - Back up silently when data changes (quick changes grouped together), otherwise at most once a day; skip if nothing changed.
   - Contains everything for a full restore: all data and settings. If attachments (statement PDFs) can't be included, say so.
   - Settings shows the last backup time, plus Back up now, Change location and Restore.
   - Restore into a fresh install with no duplicates.
   - Location lost or not writable: tell the user and let them pick a new one. Never fail silently.
   - Never leave a broken or half-written backup if a save is interrupted (write fully, then swap; verify before replacing).
   - Setup lets the user choose both: where it goes (Google Drive or this phone) and whether to include the statement PDFs (full restore, about 43 MB) or leave them out (smaller, faster). Both choices can be changed later in Settings.
   - Test: setup, repeated saves stay 1 file, restore on a fresh install, lost location. Short patch notes after.
   - Notes for the build: Google Drive works on every phone (update the same file in place; Drive only swaps in a new version once the upload finishes, so a crash leaves the old one intact; the PDFs need the large-file upload). Android Chrome can't let a web app pick and keep writing to a file of your choosing, so "on the phone" means the app's own storage there (survives restarts and updates, but not "clear site data" or uninstalling the browser). A real picked file works in desktop Chrome.

## Later

Not scheduled. Ideas, nice-to-haves, things that need more thought.

- _(empty)_

## Needs detail

Logged but too vague to act on yet.

- _(empty)_

## Done

Shipped items, newest first. Keep the version number so it is possible to trace when
something changed.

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
