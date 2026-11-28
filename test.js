// test.js — verifies the library against the figures published on
// https://takehomepaymath.com (same math, same rounding: whole dollars).
// Run: node test.js
var lib = require('./take-home-pay.js');
var round = function (n) { return Math.round(n); };
var cases = [
  // [gross, opts, expected take-home, label]
  [50000, { filingStatus: 'single', state: 'TX' }, 42423, '$50k single TX'],
  [60000, { filingStatus: 'single', state: 'TX' }, 50458, '$60k single TX'],
  [85000, { filingStatus: 'single', state: 'TX' }, 68908, '$85k single TX'],
  [60000, { filingStatus: 'single', state: 'OH' }, 49251, '$60k single OH (table, rounded lines)'],
  [60000, { filingStatus: 'single', state: 'OH', cityRate: 0.025 }, 47751, '$60k single OH + 2.5% city (Columbus/Cleveland/Canton)'],
  [70000, { filingStatus: 'single', state: 'OH', cityRate: 0.025 }, 55123, '$70k single OH + 2.5% city (table)'],
  [60000, { filingStatus: 'single', state: 'NC' }, 48943, '$60k single NC'],
  [60000, { filingStatus: 'single', state: 'VA' }, 47848, '$60k single VA'],
  [60000, { filingStatus: 'single', state: 'MD' }, 47704, '$60k single MD'],
  [60000, { filingStatus: 'single', state: 'AZ' }, 49373, '$60k single AZ'],
  [60000, { filingStatus: 'single', state: 'MI' }, 48159, '$60k single MI']
];
var fails = 0;
cases.forEach(function (c) {
  var r = lib.takeHomePay(c[0], c[1]);
  // The library rounds the exact total; the site's tables subtract rounded
  // lines, so they can differ by $1. Allow that $1 split here.
  var diff = Math.abs(round(r.takeHome) - c[2]);
  var ok = diff <= 1;
  if (!ok) fails++;
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + c[3] + ': got $' + round(r.takeHome) + ', expected $' + c[2] + (diff === 1 ? ' ($1 rounding split, same as the site)' : ''));
});
console.log(fails === 0 ? '\nAll ' + cases.length + ' checks passed.' : '\n' + fails + ' FAILURES.');
process.exit(fails === 0 ? 0 : 1);
