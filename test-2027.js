// test-2027.js — 2027 verification suite for the Take Home Pay library.
//
// Asserts the library against the figures verified for income earned in 2027
// (returns filed early 2028), from the project's data sheet:
// - IRS Revenue Procedure 2026-35 (news release IR-2026-133, Nov 5, 2026):
//   standard deduction single $16,600 / joint $33,200 / head of household
//   $24,925; single brackets 10% to $12,800 / 12% to $52,025 / 22% to
//   $109,125 / 24% to $208,325 / 32% to $264,550 / 35% to $661,375 / 37%
//   above; joint 10% to $25,600 / 12% to $104,050 / 37% over $793,650.
// - SSA: Social Security wage base $192,300 (max employee tax $11,922.60);
//   FICA 6.2% / 1.45% plus 0.9% additional Medicare over $200,000 single /
//   $250,000 joint.
// - Worked checks from the data sheet (single filer, Texas, no state tax).
//
// Every expected value below comes from that data sheet — nothing is invented.
// Money is compared to the cent (tolerance $0.01); whole-dollar take-home
// figures are exact here (no $1 rounding split — see test.js for that note).
// Run: node test-2027.js  (also wired into `npm test` via package.json)
var lib = require('./take-home-pay.js');

var fails = 0, passes = 0, skips = 0;
function eq(actual, expected, label) {
  var ok = Math.abs(actual - expected) < 0.01;
  if (ok) passes++; else fails++;
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + label + ': got ' + actual + ', expected ' + expected);
}
function skip(label, reason) {
  skips++;
  console.log('SKIP  ' + label + ' — ' + reason);
}

// --- 1. Standard deductions (via federal tax on a Texas salary) ---
// Single $16,600: $16,600 gross -> $0 taxable -> $0 federal.
// $20,000 gross -> $3,400 taxable -> $340 federal.
eq(lib.takeHomePay(16600, { filingStatus: 'single', state: 'TX' }).federal, 0, 'std ded single $16,600: $16,600 gross -> $0 federal');
eq(lib.takeHomePay(20000, { filingStatus: 'single', state: 'TX' }).federal, 340, 'std ded single $16,600: $20,000 gross -> $340 federal');
// Joint $33,200: $33,200 gross -> $0 federal; $40,000 -> $6,800 taxable -> $680.
eq(lib.takeHomePay(33200, { filingStatus: 'joint', state: 'TX' }).federal, 0, 'std ded joint $33,200: $33,200 gross -> $0 federal');
eq(lib.takeHomePay(40000, { filingStatus: 'joint', state: 'TX' }).federal, 680, 'std ded joint $33,200: $40,000 gross -> $680 federal');
// Head of household $24,925 is verified in the data sheet but the library has
// no 'hoh' filing status (single / joint only).
skip('std ded head of household $24,925', 'library does not model HoH filing status yet');

// --- 2. Single brackets, direct (bracketTax with the data-sheet table) ---
var SINGLE_BR = [[12800, 0.10], [52025, 0.12], [109125, 0.22], [208325, 0.24], [264550, 0.32], [661375, 0.35], [Infinity, 0.37]];
eq(lib.bracketTax(0, SINGLE_BR), 0, 'single bracket: $0 taxable -> $0');
eq(lib.bracketTax(12800, SINGLE_BR), 1280, 'single bracket: $12,800 taxable -> $1,280');
eq(lib.bracketTax(52025, SINGLE_BR), 5987, 'single bracket: $52,025 taxable -> $5,987');
eq(lib.bracketTax(109125, SINGLE_BR), 18549, 'single bracket: $109,125 taxable -> $18,549');
eq(lib.bracketTax(208325, SINGLE_BR), 42357, 'single bracket: $208,325 taxable -> $42,357');
eq(lib.bracketTax(264550, SINGLE_BR), 60349, 'single bracket: $264,550 taxable -> $60,349');
eq(lib.bracketTax(661375, SINGLE_BR), 199237.75, 'single bracket: $661,375 taxable -> $199,237.75');
eq(lib.bracketTax(1000000, SINGLE_BR), 324529, 'single bracket: $1,000,000 taxable -> $324,529');
eq(lib.bracketTax(12801, SINGLE_BR), 1280.12, 'single bracket boundary: $12,801 taxable -> $1,280.12');
eq(lib.bracketTax(52026, SINGLE_BR), 5987.22, 'single bracket boundary: $52,026 taxable -> $5,987.22');

// --- 3. Single brackets via the library's own table (takeHomePay federal) ---
// Gross is chosen so taxable income lands exactly on each threshold
// (gross = threshold + $16,600 standard deduction).
eq(lib.takeHomePay(29400, { filingStatus: 'single', state: 'TX' }).federal, 1280, 'library table: $29,400 gross -> $1,280 federal');
eq(lib.takeHomePay(68625, { filingStatus: 'single', state: 'TX' }).federal, 5987, 'library table: $68,625 gross -> $5,987 federal');
eq(lib.takeHomePay(125725, { filingStatus: 'single', state: 'TX' }).federal, 18549, 'library table: $125,725 gross -> $18,549 federal');
eq(lib.takeHomePay(224925, { filingStatus: 'single', state: 'TX' }).federal, 42357, 'library table: $224,925 gross -> $42,357 federal');
eq(lib.takeHomePay(281150, { filingStatus: 'single', state: 'TX' }).federal, 60349, 'library table: $281,150 gross -> $60,349 federal');
eq(lib.takeHomePay(677975, { filingStatus: 'single', state: 'TX' }).federal, 199237.75, 'library table: $677,975 gross -> $199,237.75 federal');
eq(lib.takeHomePay(1000000, { filingStatus: 'single', state: 'TX' }).federal, 318387, 'library table: $1,000,000 gross -> $318,387 federal (37% top)');

// --- 4. Joint brackets (data-sheet-confirmed points only) ---
// Joint 10% to $25,600, 12% to $104,050 (gross = threshold + $33,200).
eq(lib.takeHomePay(58800, { filingStatus: 'joint', state: 'TX' }).federal, 2560, 'joint bracket: $58,800 gross -> $2,560 federal');
eq(lib.takeHomePay(137250, { filingStatus: 'joint', state: 'TX' }).federal, 11974, 'joint bracket: $137,250 gross -> $11,974 federal');

// --- 5. Social Security wage base $192,300 (max employee tax $11,922.60) ---
eq(lib.ssWageBase, 192300, 'ssWageBase export is $192,300');
eq(lib.takeHomePay(192300, { filingStatus: 'single', state: 'TX' }).socialSecurity, 11922.60, 'SS wage base: $192,300 gross -> $11,922.60 Social Security');
eq(lib.takeHomePay(300000, { filingStatus: 'single', state: 'TX' }).socialSecurity, 11922.60, 'SS wage base: $300,000 gross -> Social Security still $11,922.60 (capped)');
eq(lib.takeHomePay(192301, { filingStatus: 'single', state: 'TX' }).socialSecurity, 11922.60, 'SS wage base: $192,301 gross -> Social Security still $11,922.60');

// --- 6. FICA: 0.9% additional Medicare over $200,000 single / $250,000 joint ---
eq(lib.takeHomePay(200000, { filingStatus: 'single', state: 'TX' }).medicare, 2900, 'Medicare: $200,000 single -> $2,900 (at threshold, no additional tax)');
eq(lib.takeHomePay(250000, { filingStatus: 'single', state: 'TX' }).medicare, 4075, 'Medicare: $250,000 single -> $4,075 ($3,625 + $450 additional)');
eq(lib.takeHomePay(250000, { filingStatus: 'joint', state: 'TX' }).medicare, 3625, 'Medicare: $250,000 joint -> $3,625 (at joint threshold, no additional tax)');
eq(lib.takeHomePay(300000, { filingStatus: 'joint', state: 'TX' }).medicare, 4800, 'Medicare: $300,000 joint -> $4,800 ($4,350 + $450 additional)');

// --- 7. Worked checks (data sheet, single filer, Texas, no state tax) ---
// $50,000: federal $3,752, FICA $3,825, take-home $42,423.
var r50 = lib.takeHomePay(50000, { filingStatus: 'single', state: 'TX' });
eq(r50.federal, 3752, 'worked check $50k TX: federal $3,752');
eq(r50.fica, 3825, 'worked check $50k TX: FICA $3,825');
eq(r50.takeHome, 42423, 'worked check $50k TX: take-home $42,423');
// $60,000: federal $4,952, FICA $4,590, take-home $50,458.
var r60 = lib.takeHomePay(60000, { filingStatus: 'single', state: 'TX' });
eq(r60.federal, 4952, 'worked check $60k TX: federal $4,952');
eq(r60.fica, 4590, 'worked check $60k TX: FICA $4,590');
eq(r60.takeHome, 50458, 'worked check $60k TX: take-home $50,458');
// $85,000: federal $9,589.50, FICA $6,502.50, take-home $68,908.
var r85 = lib.takeHomePay(85000, { filingStatus: 'single', state: 'TX' });
eq(r85.federal, 9589.50, 'worked check $85k TX: federal $9,589.50');
eq(r85.fica, 6502.50, 'worked check $85k TX: FICA $6,502.50');
eq(r85.takeHome, 68908, 'worked check $85k TX: take-home $68,908');

// --- 8. Overtime deduction (OBBBA) — not implemented, documented, not faked ---
// The deduction (up to $12,500 single / $25,000 joint of qualified overtime
// premium; phase-out $100 per $1,000 of MAGI over $150,000 single / $300,000
// joint; tax years 2025-2028; W-2 Box 12 Code TT; IRS Notice 2025-69) is
// verified in the data sheet, but this library does not apply it — take-home
// pay here is computed without any overtime deduction. This is a TODO, not a
// passing test.
skip('OBBBA no-tax-on-overtime deduction (up to $12,500 single)', 'not implemented in the library yet — no overtime input or deduction applied');

console.log('\n' + passes + ' passed, ' + fails + ' failed, ' + skips + ' skipped.');
if (fails === 0) console.log('All 2027 verification checks passed.');
process.exit(fails === 0 ? 0 : 1);
