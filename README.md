# Take Home Pay Calculator 2027

Open-source 2027 US paycheck / take-home pay calculator — the exact tax math behind [takehomepaymath.com](https://takehomepaymath.com). Zero dependencies, works in Node and in the browser.

**Live demo:** https://takehomepaymath.github.io/take-home-pay-calculator/
**Full calculators:** https://takehomepaymath.com

## What it does

`takeHomePay(gross, { filingStatus, state, cityRate })` returns federal tax, Social Security, Medicare, state tax, city tax and take-home pay — for income earned in 2027.

```js
const { takeHomePay } = require('take-home-pay-calculator');

const r = takeHomePay(60000, { filingStatus: 'single', state: 'OH', cityRate: 0.025 });
console.log(r.takeHome); // 47752 (exact total; the site's table shows $47,751 — see Rounding)
console.log(r.monthly);  // ~3979
```

In the browser, load `take-home-pay.js` and use `window.TakeHomePay.takeHomePay(...)` the same way. See `docs/index.html` for a working demo.

## Verified figures (single filer, $60,000)

| State / city | Take-home |
|---|---:|
| Texas (no state tax) | $50,458 |
| Ohio | $49,251 |
| Ohio + 2.5% city (Columbus / Cleveland / Canton) | $47,751 |
| North Carolina | $48,943 |
| Virginia | $47,848 |
| Maryland | $47,704 |
| Arizona | $49,373 |
| Michigan | $48,159 |

These are the figures published on takehomepaymath.com. Run `node test.js` to verify them — all 11 checks pass.

## 2027 verification

The 2027 federal figures in this library are verified against **IRS Revenue Procedure 2026-35** (news release IR-2026-133, Nov 5, 2026) and the **Social Security Administration** (2027 wage base $192,300): standard deductions single $16,600 / joint $33,200, the seven single brackets (10% to $12,800 through 37% over $661,375), FICA 6.2% / 1.45% plus the 0.9% additional Medicare tax over $200,000 single / $250,000 joint, and the worked checks ($50,000 → $42,423; $60,000 → $50,458; $85,000 → $68,908, single filer, Texas). Run `node test-2027.js` — 40 checks pass. How every figure is verified is documented at https://takehomepaymath.com/methodology/.

Not yet in this library: the OBBBA no-tax-on-overtime deduction (up to $12,500 single / $25,000 joint, IRS Notice 2025-69) and head-of-household filing status — both are documented TODOs in `test-2027.js`, not passing tests. The full overtime calculator is at https://takehomepaymath.com/no-tax-on-overtime-calculator/.

## States covered

TX, FL (no state income tax), CA, NY, IL, OH, NC, VA, MD, AZ, MI, PA, GA. Any other state returns federal-only with a note. City tax is an optional rate — pass `cityRate: 0.025` for Ohio's 2.5% cities (Columbus, Cleveland, Canton).

## Sources and labels

- **Federal:** IRS Revenue Procedure 2026-35 (news release IR-2026-133, Nov 5, 2026). Standard deduction $16,600 single / $33,200 joint; brackets 10%–37%.
- **FICA:** Social Security 6.2% on wages up to $192,300; Medicare 1.45% on all wages plus 0.9% over $200,000 single / $250,000 joint.
- **Ohio:** ORC §5747.02 as amended by H.B. 96 — $332 plus 2.75% of Ohio taxable income over $26,050, after the personal exemption ($2,400 / $2,150 / $1,900 by income).
- **California:** 2027 brackets are labelled PROJECTED (the FTB publishes 2027 schedules in fall 2027); the 1.4% SDI rate is final (EDD).
- **Maryland / Michigan:** 2026 published amounts are used where the 2027 amount is not yet published (labelled in the code).
- **Flat-rate states** (IL, AZ, PA, GA, NC) are simplified estimates: the flat rate applied after the federal standard deduction.

## Rounding

The library rounds the exact total (e.g. $60,000 in Ohio → $49,252). The tables on takehomepaymath.com subtract rounded lines, so they can show $1 less ($49,251). Same $1 of rounding, not a different answer.

## License

MIT — see [LICENSE](LICENSE). This is general information, not tax advice. For the full calculators (hourly pay, overtime, refunds, minimum wage and more), see [takehomepaymath.com](https://takehomepaymath.com).
