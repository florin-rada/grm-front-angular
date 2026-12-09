# 0012. Keep money per currency with integer-cent arithmetic

- Status: Accepted
- Date: 2026-12-09
- Deciders: Project team

## Context
The API returns money as `{currency: "EUR", amount: "12.34"}`, with `amount` as a string, and a list of such values (`Moneys`) for totals. A list can hold several currencies, and an empty list means "no priced jobs". Floating-point arithmetic cannot represent decimal amounts exactly, and adding amounts in different currencies is meaningless. Review focus 1 requires that a report with EUR and USD totals shows each currency separately, and that an empty list shows `—`, never `0.00`.

## Decision
We will keep money in the API shape and do arithmetic on integer cents.

- Money values stay `{currency, amount: string}`. Nothing converts them to `number` for storage or display.
- `CostCalculationService.toCents` converts an amount string to integer cents. `sumMoneys` groups by currency, sums the cents, and returns one `Money` per currency, sorted by currency, with two decimals.
- Amounts are never summed across currencies. `amountFor(ms, currency)` reads one currency.
- The `money` pipe formats a list: one value per currency, or `—` for an empty list.

## Considered alternatives
- Floating-point `number` arithmetic — rejected: rounding errors accumulate and can produce visible cent differences.
- A decimal library such as `decimal.js` — rejected for now: the amounts need only addition and two decimals, which integer cents handle exactly. It can be added if division or rates are needed on the client.
- Convert all currencies to one base currency on the client — rejected: no exchange rates are provided, and a conversion would be an invented figure.

## Consequences
- Totals are exact, and a mixed-currency report can never produce a single misleading number.
- Users see several totals in one report when the data has several currencies, which is more text than a single figure.
- Cost rates (per minute) are sent as decimal strings with up to six decimals; the client must not round them through `number` before sending.
- Values with more than two decimals, if the server ever returns them, would need an explicit rule; the current design assumes two.
- Integer-cent conversion must handle large values within safe integer range; the expected amounts are well inside it.
