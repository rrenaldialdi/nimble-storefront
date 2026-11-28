# Integrations

Everything below was checked against vendor documentation on 28 November 2026.
Items marked **VERIFY** could not be confirmed from public sources and need
checking against a real account before they are relied on.

## 1. Desty — stock

Mekari acquired Desty in August 2025. There is an official Shopify app:
`apps.shopify.com/desty-omnichannel`.

|                 |                                                        |
| --------------- | ------------------------------------------------------ |
| Install cost    | Free                                                   |
| Ongoing cost    | Credit deducted per completed order, top-up balance    |
| Channels        | Shopee, Tokopedia, Lazada, Blibli, Zalora, TikTok Shop |
| Matching        | By SKU, under a Master Product                         |
| App listing age | Launched Aug 2025, no public reviews                   |

**Risk worth stating.** The Shopify app is new and carries no public reviews,
and the listing does not document sync direction. The architecture assumes Desty
pushes stock _into_ Shopify, which is what "Desty is master" means — but that is
an assumption, not a documented guarantee.

**VERIFY before launch:**

- [ ] Does stock flow Desty → Shopify, Shopify → Desty, or both?
- [ ] What happens on a conflict — last write wins, or does one side always win?
- [ ] How quickly does a Shopee sale decrement Shopify stock? This number is the
      oversell window.
- [ ] Do fulfilment and tracking numbers write back into Shopify orders?
- [ ] Per-order credit cost.

Test it properly: list one product in all three places, sell one unit on Shopee,
and time how long Shopify takes to notice.

**Fallback if the sync is one-way or too slow.** Shopify's own inventory stays
authoritative for the web channel, with a safety buffer — hold back two units
per variant so the oversell window costs an apology rather than a refund.

## 2. Xendit — payments

Installed from the Shopify App Store as a payment gateway, then enabled under
Settings → Payments → "Xendit Payment Gateway (New)". It is not Shopify Payments
(which is not available in Indonesia at all) and it is not a redirect we build.

Payment channels documented for Indonesia:

| Type             | Channels                                                     |
| ---------------- | ------------------------------------------------------------ |
| E-wallets        | OVO, DANA, LinkAja, ShopeePay, AstraPay, Jenius Pay          |
| Virtual accounts | BCA, BNI, Mandiri, Permata, BRI, BJB, BNC, Sahabat Sampoerna |
| QR               | QRIS                                                         |
| Retail           | Alfamart, Indomaret                                          |
| PayLater         | Akulaku, Kredivo, Atome, Indodana                            |

**Two gaps to raise with the client now, not at launch:**

1. **GoPay is not in the documented channel list.** Neither are credit or debit
   cards. For an Indonesian apparel store at this price point, GoPay absence is
   a real conversion question. Confirm with Xendit directly — the help article
   may lag the product.
2. **Shopify charges a transaction fee for third-party gateways.** Shopify
   Payments is unavailable in Indonesia, so this fee is unavoidable on Shopify,
   and it stacks on top of Xendit's own fee. **VERIFY** the exact percentage for
   the chosen plan — it varies by plan and is the single biggest recurring cost
   of the Shopify decision. Model it against expected volume before committing.

**VERIFY:** refund behaviour per channel. Xendit documents refund windows for
the Philippines; Indonesian behaviour is not stated, and bank transfer and
retail-outlet channels generally do not support automated refunds. A store that
cannot refund a virtual-account payment without manual work needs that in its
returns policy.

## 3. Courier shipping and tracking

Shopify's native carrier list does not include Indonesian couriers, so rates and
tracking come from an aggregator. Biteship has a Shopify app and is the default
in `lib/tracking`; IndoKurir and similar are alternatives.

What is needed:

- Live rates at checkout for JNE, J&T, SiCepat, Anteraja, Ninja
- Label printing
- Tracking numbers written back onto the Shopify fulfilment
- A tracking status feed for the `/track` page

The provider sits behind the `TrackingProvider` interface, so swapping it is one
new object, not a refactor. That interface exists precisely because aggregator
choice here turns on price and courier coverage, and both change.

**Open question:** if Desty already handles fulfilment and label printing for
the marketplace channels, running a second shipping stack for the web channel
may be duplicated cost. Worth asking whether Desty can cover web orders too
before paying for both.

## 4. Domain and checkout handoff

The storefront runs on Vercel; checkout is Shopify's page. Both need to feel like
one site.

Recommended split:

| Host             | Serves                     | DNS                    |
| ---------------- | -------------------------- | ---------------------- |
| `nimble.id`      | Next.js storefront         | A/CNAME → Vercel       |
| `shop.nimble.id` | Shopify checkout and admin | Shopify primary domain |

If the domain is registered through Shopify, its DNS manager handles the records
pointing the apex at Vercel. That works — registrar and hosting do not have to
match.

Configure Shopify checkout branding (logo, colours, typography) under Settings →
Checkout. It will not match the site exactly. Set that expectation with the
client early; "why does checkout look different" is a conversation worth having
before launch rather than after.
