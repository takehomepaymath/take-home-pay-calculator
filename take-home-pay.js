// take-home-pay.js — Open-source 2027 US take-home pay calculator
// No dependencies. Works in Node (require) and in the browser (window.TakeHomePay).
//
// Figures (income earned in 2027, filed early 2028):
// - Federal: IRS Revenue Procedure 2026-35 (news release IR-2026-133, Nov 5, 2026).
//   Standard deduction single $16,600 / joint $33,200. Brackets 10%–37%.
// - FICA: Social Security 6.2% on wages up to $192,300; Medicare 1.45% on all wages
//   plus 0.9% over $200,000 single / $250,000 joint.
// - State tax: Ohio ORC §5747.02 as amended by H.B. 96 ($332 + 2.75% over $26,050,
//   after the personal exemption $2,400 / $2,150 / $1,900 by income); Virginia
//   Va. Code §58.1-320 / §58.1-322.03; Maryland 2027 brackets + 0.45% FAMLI;
//   Michigan flat 4.25%; California 2026 FTB brackets labelled PROJECTED (FTB
//   publishes 2027 schedules in fall 2027) + final 1.4% SDI (EDD); New York
//   enacted 2027 rate cut. Flat-rate states (IL, AZ, PA, GA, NC) are simplified
//   estimates: the flat rate applied after the federal standard deduction.
// - City tax: optional rate (e.g. 2.5% for Columbus, Cleveland and Canton, Ohio).
//
// This is the same math that powers https://takehomepaymath.com — the full
// calculators there cover more states, hourly pay, overtime, refunds and more.
// This library is general information, not tax advice.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TakeHomePay = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var STD = { single: 16600, joint: 33200 };
  var BR = {
    single: [[12800, 0.10], [52025, 0.12], [109125, 0.22], [208325, 0.24], [264550, 0.32], [661375, 0.35], [Infinity, 0.37]],
    joint: [[25600, 0.10], [104050, 0.12], [218250, 0.22], [416650, 0.24], [529100, 0.32], [793650, 0.35], [Infinity, 0.37]]
  };
  var CA_BR = [[11456, 0.01], [27157, 0.02], [42861, 0.04], [59498, 0.06], [75197, 0.08], [384109, 0.093], [460927, 0.103], [768213, 0.113], [Infinity, 0.123]];
  var NY_BR = {
    single: [[8500, 0.038], [11700, 0.043], [13900, 0.0505], [80650, 0.053], [215400, 0.058], [1077550, 0.0685], [5000000, 0.0965], [25000000, 0.103], [Infinity, 0.109]],
    joint: [[17150, 0.038], [23600, 0.043], [27900, 0.0505], [161550, 0.053], [323200, 0.058], [2154100, 0.0685], [5000000, 0.0965], [25000000, 0.103], [Infinity, 0.109]]
  };
  var FLAT = { IL: 0.0495, AZ: 0.025, PA: 0.0307, GA: 0.0499, NC: 0.0349 };
  var FLAT_NAMES = { IL: 'Illinois', AZ: 'Arizona', PA: 'Pennsylvania', GA: 'Georgia', NC: 'North Carolina' };
  var SS_WAGE_BASE = 192300;

  function bracketTax(taxable, brackets) {
    var tax = 0, prev = 0;
    for (var i = 0; i < brackets.length; i++) {
      var top = brackets[i][0], rate = brackets[i][1];
      if (taxable > prev) { tax += (Math.min(taxable, top) - prev) * rate; prev = top; }
      else break;
    }
    return tax;
  }

  // State income tax for one gross salary. Returns { tax, note }.
  // filingStatus: 'single' | 'joint'. state: two-letter code, e.g. 'OH', 'TX'.
  function stateTax(gross, filingStatus, state) {
    var st = filingStatus === 'joint' ? 'joint' : 'single';
    if (state === 'TX' || state === 'FL') {
      return { tax: 0, note: (state === 'TX' ? 'Texas' : 'Florida') + ' has no state income tax.' };
    }
    if (state === 'CA') {
      var caStd = st === 'joint' ? 11800 : 5900;
      var caBr = CA_BR;
      if (st === 'joint') caBr = CA_BR.map(function (b) { return [b[0] === Infinity ? Infinity : b[0] * 2, b[1]]; });
      return { tax: bracketTax(Math.max(0, gross - caStd), caBr) + gross * 0.014,
               note: 'California: 2026 FTB brackets, labelled projected (FTB publishes 2027 schedules in fall 2027), plus the final 1.4% SDI rate (EDD, 2027).' };
    }
    if (state === 'NY') {
      var nyStd = st === 'joint' ? 16050 : 8000;
      return { tax: bracketTax(Math.max(0, gross - nyStd), NY_BR[st]),
               note: 'New York: enacted 2027 rates with the ' + nyStd + ' standard deduction. New York City and Yonkers local taxes are not included.' };
    }
    if (state === 'OH') {
      var ohTier = gross <= 40000 ? 2400 : gross <= 80000 ? 2150 : gross < 500000 ? 1900 : 0;
      var ohEx = ohTier * (st === 'joint' ? 2 : 1);
      var ohTaxable = Math.max(0, gross - ohEx);
      return { tax: ohTaxable <= 26050 ? 0 : 332 + (ohTaxable - 26050) * 0.0275,
               note: 'Ohio: $332 plus 2.75% of Ohio taxable income over $26,050 (ORC \u00A75747.02 as amended by H.B. 96), after the personal exemption ($2,400 / $2,150 / $1,900 by income, current published amounts). City tax is not included.' };
    }
    if (state === 'VA') {
      var vaDed = st === 'joint' ? 18400 : 9200;
      var vaEx = st === 'joint' ? 1860 : 930;
      return { tax: bracketTax(Math.max(0, gross - vaDed - vaEx), [[3000, 0.02], [5000, 0.03], [17000, 0.05], [Infinity, 0.0575]]),
               note: 'Virginia: 2027 standard deduction $9,200 single / $18,400 joint (Va. Code \u00A758.1-322.03) and $930 personal exemption per person; brackets 2%/3%/5%/5.75% (\u00A758.1-320). No local income tax.' };
    }
    if (state === 'MD') {
      var mdBr = st === 'joint'
        ? [[1000, 0.02], [2000, 0.03], [3000, 0.04], [150000, 0.0475], [175000, 0.05], [225000, 0.0525], [300000, 0.055], [600000, 0.0575], [1200000, 0.0625], [Infinity, 0.065]]
        : [[1000, 0.02], [2000, 0.03], [3000, 0.04], [100000, 0.0475], [125000, 0.05], [150000, 0.0525], [250000, 0.055], [500000, 0.0575], [1000000, 0.0625], [Infinity, 0.065]];
      var mdStd = st === 'joint' ? 6800 : 3400;
      var mdEx1 = st === 'joint'
        ? (gross <= 150000 ? 3200 : gross <= 175000 ? 1600 : gross <= 200000 ? 800 : 0)
        : (gross <= 100000 ? 3200 : gross <= 125000 ? 1600 : gross <= 150000 ? 800 : 0);
      var mdEx = mdEx1 * (st === 'joint' ? 2 : 1);
      var mdTax = bracketTax(Math.max(0, gross - mdStd - mdEx), mdBr);
      var famli = Math.min(gross, SS_WAGE_BASE) * 0.0045;
      return { tax: mdTax + famli,
               note: 'Maryland: 2027 brackets with the 2026 standard deduction $3,400 single / $6,800 joint (2027 amount not yet published) and $3,200 personal exemption per person, phased out above $100,000 single / $150,000 joint; includes the 0.45% FAMLI employee contribution on wages up to $192,300. County tax (2.25%\u20133.30%) is not included.' };
    }
    if (state === 'MI') {
      var miEx = st === 'joint' ? 11800 : 5900;
      return { tax: Math.max(0, gross - miEx) * 0.0425,
               note: 'Michigan: flat 4.25% on (gross \u2212 personal exemption $5,900 single / $11,800 joint, 2026 published amount \u2014 2027 indexed amount not yet published). City income tax is not included.' };
    }
    if (FLAT[state]) {
      return { tax: Math.max(0, gross - STD[st]) * FLAT[state],
               note: FLAT_NAMES[state] + ': simplified estimate \u2014 the flat ' + (FLAT[state] * 100).toFixed(2) + '% rate applied after the federal standard deduction; state-specific exemptions and local taxes are not modelled.' };
    }
    return { tax: 0, note: 'Federal taxes only \u2014 this state is not modelled yet.' };
  }

  // Full take-home breakdown for one gross annual salary.
  // opts: { filingStatus: 'single' | 'joint' (default 'single'),
  //         state: two-letter code (default 'TX'),
  //         cityRate: e.g. 0.025 for a 2.5% city tax (default 0) }
  function takeHomePay(gross, opts) {
    opts = opts || {};
    var st = opts.filingStatus === 'joint' ? 'joint' : 'single';
    var state = opts.state || 'TX';
    var cityRate = opts.cityRate || 0;
    gross = Math.max(0, +gross || 0);
    var federal = bracketTax(Math.max(0, gross - STD[st]), BR[st]);
    var socialSecurity = Math.min(gross, SS_WAGE_BASE) * 0.062;
    var medicare = gross * 0.0145 + Math.max(0, gross - (st === 'joint' ? 250000 : 200000)) * 0.009;
    var sc = stateTax(gross, st, state);
    var cityTax = gross * cityRate;
    var takeHome = Math.max(0, gross - federal - socialSecurity - medicare - sc.tax - cityTax);
    return {
      gross: gross,
      federal: federal,
      socialSecurity: socialSecurity,
      medicare: medicare,
      fica: socialSecurity + medicare,
      stateTax: sc.tax,
      stateNote: sc.note,
      cityTax: cityTax,
      takeHome: takeHome,
      monthly: takeHome / 12,
      biweekly: takeHome / 26,
      weekly: takeHome / 52,
      effectiveRate: gross > 0 ? (gross - takeHome) / gross : 0
    };
  }

  return {
    takeHomePay: takeHomePay,
    stateTax: stateTax,
    bracketTax: bracketTax,
    taxYear: 2027,
    ssWageBase: SS_WAGE_BASE,
    version: '1.0.0'
  };
}));
