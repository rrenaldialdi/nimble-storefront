# Points

A points programme, built on the one fact that shapes everything below:
**Shopify has no points.** It knows what was ordered and it knows a discount
code was used. It does not know that 500 points bought that code, and it will
not remember a balance.

Everything here is therefore either derived from order history, or held by this
app. Which one it is matters, and the UI says so on screen rather than in a
footnote.

## The rules

All in `src/lib/loyalty/rules.ts`, in one object. Change the object, run the
tests, done — nothing restates these numbers in copy, because the copy
interpolates them.

| Rule          | Value                            |
| ------------- | -------------------------------- |
| Earning       | 1 point per Rp1.000 spent        |
| Redemption    | 100 points = Rp10.000            |
| Minimum       | 500 points, in steps of 100      |
| Cart ceiling  | 50% of the merchandise subtotal  |
| Expiry        | 12 months from the earning order |

**These are a draft and are flagged as one on the account page.** They are the
figures that were asked for, implemented exactly, and they are expensive:

> 1 point per Rp1.000, each worth Rp100, returns **10% of spend**.

Ten percent is high for apparel sold at these margins. `effectiveRate()`
computes it rather than stating it, and a test asserts it, so the number cannot
drift out of sync with the copy. Two ways to bring it down, both a one-line
change:

- `rupiahPerPoint: 20` → 2% back, redemption becomes 500 points = Rp10.000
- `pointsPerRupiah: 1 / 5000` → 2% back, earning becomes 1 point per Rp5.000

The first keeps the earn rate feeling generous and makes points worth less; the
second does the reverse. The first usually reads better to a customer.

The 50% cart ceiling is **mine, not the client's**. Without it a large balance
takes an order to zero, and an order worth nothing still costs picking, packing
and a courier. Set `maxShareOfSubtotal: 1` to remove it.

## How a balance is computed

Points are held in lots and spent oldest-first, in `src/lib/loyalty/ledger.ts`.

Oldest-first is not arbitrary. The oldest lot is the one closest to expiring,
so spending a newer lot first throws the older one away. The tests cover this
directly, along with the case that matters most: a redemption must not reach a
lot that had already expired when it happened.

A balance is never stored. It is replayed from the ledger every time, which
means a wrong balance can always be traced to the entry that caused it, and a
customer asking where their points went gets a row with a date on it.

## What is missing, and what it breaks

There is no points datastore. `src/lib/account/store.ts` has the interface and
two implementations:

- **Demo** — the showcase account. Earned rows are computed from its orders at
  the real rate, so the demo balance is the balance the real system would
  produce. Complete.
- **Derived** — a live store. Earning is computed from paid orders. Redemption
  cannot be: a used discount code on an order does not record how many points
  bought it, and nothing in Shopify links the two.

So on a live store the balance is **an upper bound, too high by whatever has
been spent**. `complete: false` travels with it and the account page renders
the caveat beside the figure. That is honest, and it is not shippable to
customers.

There is a second hole with the same cause. A redemption mints its discount
code *before* the order exists, so points are committed at redemption. If the
customer abandons the cart, the code expires in two hours but the debit stands
until something reverses it. Nothing does.

**Before launch, one of these has to happen:**

1. **A datastore this app owns** — Postgres, or Upstash Redis. One table of
   ledger entries. `orders/paid` webhook writes an earned row; redemption
   writes a redeemed row; `orders/cancelled` and `refunds/create` write the
   clawback. Implement `PointsStore`, delete `derivedSnapshot`, nothing above
   it changes.
2. **A loyalty app from the Shopify App Store** — Smile.io, LoyaltyLion, Rivo.
   They own the ledger, the expiry and the redemption UI. Less code, a monthly
   fee, and their checkout widgets are built for Shopify's own storefront, so
   a headless storefront usually has to drive them through their API anyway.

Option 2 is faster to launch. Option 1 is what the rest of this code is shaped
for.

## Turning points into a discount

`src/lib/loyalty/discount.ts`. Four properties make a minted code safe to hand
out, and all four matter:

1. **Bound to one customer.** A leaked code is useless to anyone else, which is
   what keeps a redemption off a coupon site.
2. **One use.**
3. **Two-hour expiry.** An abandoned cart leaves no live code behind.
4. **Combines with nothing.** Points on top of a sale price is a decision for
   the client to make deliberately, not one to inherit from a default. Flip
   `combinesWith` when they decide.

This needs an Admin API token (`SHOPIFY_ADMIN_TOKEN`) with `write_discounts`.
Without one, a live store refuses the redemption and says so rather than
applying nothing and letting the customer believe it worked.

### What Shopify's own limits mean for this

- **5 discount codes per order**, plus one shipping code. A points code is one
  of the five.
- **25 active automatic discounts per store**, app-based ones included. Payday,
  double-date and new-launch promos running at once eat into that.
- **Discount Functions** — custom discount logic — are available to any plan
  through a public App Store app, but a *custom* app containing one needs
  Shopify Plus. That is why the points logic lives in this app's own backend
  and reaches Shopify as a plain discount code: a code works on Basic.
- A Discount Function that throws is discarded and **checkout continues without
  the discount**. One more reason not to put points logic there.

## Where the redemption is recorded

`src/lib/loyalty/record.ts`, in an encrypted cookie: the code, the points, and
the cart it belongs to. It is the only link between a Shopify discount code and
the points that bought it, which is what lets the cart say "800 points applied"
rather than showing a code the customer never typed.

Sealed rather than plain so the figure cannot be edited in devtools. Even then
it is only a display value — the real ceiling is the amount baked into the
Shopify discount, which the browser cannot change.

A cookie is per-browser. Redeem on a phone, open the cart on a laptop, and the
discount is there but the sentence explaining it is not. That is another thing
the datastore above fixes.

## Marketplace orders

Orders from Shopee and Tokopedia arrive through Desty and never touch Shopify,
so `orders/paid` never fires for them. If marketplace purchases are meant to
earn points, accrual has to read from Desty, not from Shopify.

That depends on the Desty-versus-Shopify master-data decision in
`CLIENT-BRIEF.md`, which is still open.

## Refunds

Xendit's documentation lists automated refunds for Philippine channels only.
For Indonesia — virtual accounts, QRIS, Alfamart and Indomaret — it says those
channels "generally do not support automated refunds".

So a refund is likely a manual transfer, and the points clawback will be manual
too unless the datastore watches `refunds/create`. The terms and conditions
should say what happens to points on a refunded order **before** the programme
goes live, not after the first customer asks.
