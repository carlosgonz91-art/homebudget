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

1. Bug: Overview → Investments & loans → Investments tab shows the 401(k) names as "DTCC 401 · Carlos" / "· Hannah". The "(k)" is dropped; should read "DTCC 401(k) · Carlos".
2. Same card (Overview → Investments & loans → Investments): the per-account bars only compare each account with the largest one and read as unclear progress bars. Remove that meaning; do not add percentages. Redesign the card so it looks clean with the extra accounts now there (5 accounts incl. the two 401(k)s, gain/loss, cash ready, updated time, Mix below). Rearrange for a tidy, consistent layout.
3. Investments: put the two 401(k) accounts at the very bottom of the account lists (Invest tab "Your accounts" and the Overview Investments card). No "Retirement" heading. Also let him rearrange the accounts himself the same way as the Overview widgets: an edit button turns on drag (grip handle), Done saves the order; a manual order becomes the "My order" sort. Dragging only works in edit mode so scrolling never moves accounts.
4. Budgets (Food & Dining, Dec): rows show "-$167 spent" and "-$390 spent" and the header shows "-$557 of $1,930". Dining shows "$1,217 left" and Groceries "$1,270 left", which is budget minus a negative spend. Math matches the stored numbers, but a negative spend is likely a refund or sign problem. Cause: DoorDash and Instacart pay-outs are categorized as Dining and Groceries. The app counts a deposit in a spending category as a refund, so it subtracts from spend. Fix idea: treat delivery pay-outs as income (or exclude them from budget categories), and make sure negative spend can't show in the budget card. Decided by Carlos: money deposited from gig platforms (DoorDash, Instacart, Fiverr, Flex, etc.) is income. Orders he pays for (e.g. DoorDash pizza) stay as spending. Rule: incoming deposits from these payers are income; outgoing charges stay in their category.
5. Messages (bell menu): dismissed warnings come back when Sync is tapped, e.g. "SIMMONS BK PINE BLUFF ARK CD matures today" and "Check Google Drive for new statements". Dismissals should stick until the next calendar day, not a 24-hour timer. A message dismissed at 8 PM comes back after midnight, even if only minutes have passed. Decided: next calendar day (local time).
7. Profile export: split the file into parts under 30 MB so it can be uploaded to chat. Currently too big to attach.
8. Bug: 401(k) contributions show as Income (Activity, Dec: "contribution" from THE DEPOSITORY TRUST & CLEARING CORPORATION, e.g. $171.07, $42.76, $42.78, $85.53). They should not count as income. They are savings: money moved into a retirement account, not new earnings. Fix idea: treat these as a transfer to savings/investments, excluded from Income and from spending. Check that the paycheck is not counted twice.
9. Where it went chart (Overview → Spending): when spending is more than income, the left side shows "Savings & other $43" in grey. Show the deficit instead: a red "Overspent $43" source on the left, like an overdue amount. Same wording and color as the overspent state elsewhere. Note: the 401(k) contributions ($1,839, item 8) are in the Income side now; fixing item 8 changes this chart too.

## Later

Not scheduled. Ideas, nice-to-haves, things that need more thought.

- _(empty)_

## Needs detail

Logged but too vague to act on yet.

- _(empty)_

## Done

Shipped items, newest first. Keep the version number so it is possible to trace when
something changed.

- v1.86.1: Fidelity 401(k)s no longer show twice. When the bank feed (SimpleFIN) sends a plan that was imported from statements, the feed account is the live one and the statement copy is hidden from Investments, Accounts and net worth; the statements stay as history. Matches on plan name, owner and balance, so Carlos and Hannah never swap. The feed 401(k)s now list under Investments, not Cash.
- (docs) CLAUDE.md: "build the patch" rule with fix-now override, plus working notes.
- v1.86.0: Fidelity NetBenefits 401(k) statements ("Retirement Savings Statement" PDF) import as investment accounts (DTCC 401(k) · Carlos / · Hannah) with their funds; they count in Investments, positions, mix and net worth. SimpleFIN does not send these plans.
- v1.85.17: Budgets top card, removed the Income figure (same as the Income row). Income row says "$6,972" instead of "$6,972 received".
