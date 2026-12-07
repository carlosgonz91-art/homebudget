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

1. Bug (Hannah's phone, first SimpleFIN sync): the 401(k)s land in Cash/savings with the long legal name. The type guess checks "savings" before "401(k)" ("...401(K) SAVINGS PLAN"), and "401(K)" with brackets isn't recognized. Fix: check 401(k)/403(b)/457/IRA/Roth first; fix accounts already typed wrong; give plan accounts a short name ("DTCC 401(k) ••9525") even without imported statements, so it doesn't depend on the statements being on that phone.
2. Bug: Budget logs folder isn't shared with the other person. Sharing copies the statements folder's people but skips its owner, so Hannah's folder (in her Drive) isn't shared with Carlos, and Carlos's folder shows as private. Fix: share with everyone on the statements folder except yourself (owner included), re-check sharing on every save, and add an "Also share with" email box in Settings → Google Drive.

## Later

Not scheduled. Ideas, nice-to-haves, things that need more thought.

- _(empty)_

## Needs detail

Logged but too vague to act on yet.

- Hannah's phone: "SoFi Savings ••8115" (with 9 vaults) is under Other instead of Cash after her first sync. Need her debug log to see the type SimpleFIN gave it.

## Done

Shipped items, newest first. Keep the version number so it is possible to trace when
something changed.

- v1.88.0: Export for Claude and Download debug log ask "Google Drive → Budget logs" or "This device" (remembers your pick). The app creates its own Budget logs folder (next to the statements folder if Google allows, otherwise My Drive), shares it with the same people as the statements folder, and saves parts under 5 MB. First time, Google asks for one extra permission (drive.file: only files the app creates). Settings → Google Drive shows the folder link. If Drive fails, it saves to the device instead.
- v1.87.0: Fixed extra "ACT-..." accounts on the Invest tab (positions left behind after Fidelity was re-linked in SimpleFIN, counted twice in the totals); they are removed and can't come back. Statement copies of linked 401(k)s no longer show as "–" rows in Accounts; the SimpleFIN 401(k)s are named "DTCC 401(k) · Carlos ••5271" / "· Hannah ••9525". Names keep "(k)". Investments card redesigned: no comparison bars, two-line rows (value, gain/loss, cash ready). 401(k)s listed last; Invest → Reorder lets you drag accounts (⠿ grip, or arrow keys), same order on the Overview card, Reset order. Gig pay deposits (DoorDash, Instacart, Amazon Flex, Fiverr, Shipt, Spark, Uber, Lyft...) count as Income; orders and card refunds stay spending. Dismissed messages stay hidden until tomorrow (calendar day), also after Sync or reopening. "Where it went" shows a red "Overspent" source when spending beats income, and its percentages stay at or under 100%. Settings → Export for Claude (no PDFs, parts under 10 MB); the debug log splits too if it ever gets that big.
- v1.86.2: The 401(k)s sent by SimpleFIN are now investment accounts. Their deposits ("contribution") count as Investing, not Income, now and on every sync. Contributions you set yourself are left alone. "Where it went" no longer shows them as a source of money.
- v1.86.1: Fidelity 401(k)s no longer show twice. When the bank feed (SimpleFIN) sends a plan that was imported from statements, the feed account is the live one and the statement copy is hidden from Investments, Accounts and net worth; the statements stay as history. Matches on plan name, owner and balance, so Carlos and Hannah never swap. The feed 401(k)s now list under Investments, not Cash.
- (docs) CLAUDE.md: "build the patch" rule with fix-now override, plus working notes.
- v1.86.0: Fidelity NetBenefits 401(k) statements ("Retirement Savings Statement" PDF) import as investment accounts (DTCC 401(k) · Carlos / · Hannah) with their funds; they count in Investments, positions, mix and net worth. SimpleFIN does not send these plans.
- v1.85.17: Budgets top card, removed the Income figure (same as the Income row). Income row says "$6,972" instead of "$6,972 received".
