# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Budget is a private tracker for one person. They log payments on their phone throughout the month and review yearly totals and trends on desktop.

## Product Purpose

Help the user answer two questions at any point in the month. How much is available today? How much will remain once all outstanding bills are paid? When goals compete, the ability to answer both questions takes priority.

## Positioning

Budget connects a payment log to a rolling monthly forecast. A bill already counts against the forecast while unpaid. Marking it paid reduces today's available amount without deducting it from the forecast a second time.

## Operating Context

- On a phone, check the month, add a payment or refund, or mark a bill paid when the money leaves the account. Recent names let the user reuse an amount and category.
- Set up recurring bills once. Each month, review income, set aside savings and reconcile the card statement.
- On desktop, compare income, savings, spending and essential expenses across the year.

## Capabilities and Constraints

- **Available now** equals income plus carry-over from the prior month, less savings and payments already made.
- **End forecast** subtracts outstanding payments from Available now. The closing balance carries into the next month.
- Card purchases belong to the bill that settles them. **Card, untracked** accounts for the difference between the statement and itemised purchases.
- Refunds do not hide gross spending in monthly category charts. Archived categories remain in historical records.
- Access requires sign-in. Public registration is disabled.

## Evidence on Hand

The README describes the workflows. Screenshots in `docs/screenshots/` show mobile and desktop views with fictional demo data.

## Product Principles

1. Keep today's available money and the month-end forecast distinct. Make it clear which payments each figure includes.
2. Keep routine payment entry short enough to complete at the point of purchase.
3. Preserve the history behind yearly totals when bills or categories change.

## Accessibility & Inclusion

Preserve large touch targets and keep controls clear of phone safe areas.
