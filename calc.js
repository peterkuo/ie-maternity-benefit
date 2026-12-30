'use strict';

// Single-source-of-truth adapter delegating all Ireland 2025/2026/2027 Maternity Benefit (26w),
// Paternity Benefit (2w), Parent's Benefit (9w/parent), SWCA §47(8) €0.10 sub-week premature rounding,
// PRSI Class A/E/H/S + deemed §61H pathways, Revenue PAYE/RPN vs Self-Assessment, and Employer Top-Up
// exact BigInt calculations to calculator-kit v1.1.0 + calc-descriptor.js.
const IeMaternityCalc = (() => {
const isNodeCjs = typeof module !== 'undefined' && typeof require === 'function';
const CK = isNodeCjs
  ? require('./calc-kit.js')
  : (typeof CalculatorKit !== 'undefined' ? CalculatorKit : null);
const DESCRIPTOR = isNodeCjs
  ? require('./calc-descriptor.js')
  : (typeof CalculatorDescriptor !== 'undefined' ? CalculatorDescriptor : null);

if (!CK || !DESCRIPTOR) {
  throw new Error('CalculatorKit runtime and CalculatorDescriptor must be loaded before calc.js');
}

const kitEngine = CK.createCalculatorEngine(DESCRIPTOR);
const IE_2025 = DESCRIPTOR.params.ie2025;
const IE_2026 = DESCRIPTOR.params.ie2026;
const IE_2027 = DESCRIPTOR.params.ie2027;

const LAW_META = Object.freeze({
  region: 'IE',
  jurisdiction: DESCRIPTOR.LAW_META.jurisdiction,
  taxYear: Number(DESCRIPTOR.LAW_META.taxYear),
  effectiveFrom: DESCRIPTOR.LAW_META.effectiveFrom,
  effectiveTo: DESCRIPTOR.LAW_META.effectiveTo,
  reviewDue: DESCRIPTOR.LAW_META.reviewDue,
  timeZone: DESCRIPTOR.LAW_META.timeZone,
  authority: DESCRIPTOR.LAW_META.authority,
  officialUrl: DESCRIPTOR.LAW_META.officialUrl
});

function isLawReviewDue(now = new Date()) {
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    throw new TypeError('isLawReviewDue requires a valid Date');
  }
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-IE', {
      timeZone: LAW_META.timeZone || 'Europe/Dublin',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(now).map(p => [p.type, p.value])
  );
  const localDay = Number(`${parts.year}${parts.month}${parts.day}`);
  return localDay >= Number(LAW_META.reviewDue.replaceAll('-', ''));
}

const RATE_2025_CENTS = Number(IE_2025.weeklyRateCents); // 28900 (€289.00)
const RATE_2026_CENTS = Number(IE_2026.weeklyRateCents); // 29900 (€299.00)
const RATE_2027_CENTS = Number(IE_2027.weeklyRateCents); // 30900 (€309.00)
const MAX_WEEKLY_GROSS_CENTS = Number(IE_2026.maxWeeklyGrossCents); // 5000000 (€50,000.00/wk)
const SINGLE_SRCOP_2026_CENTS = Number(IE_2026.singleSrcopCents); // 4400000 (€44,000.00)

const VALID_RATE_YEARS = Object.freeze(['2025', '2026', '2027']);
const VALID_SCHEME_MODES = Object.freeze(['maternity', 'paternity', 'parents', 'household']);
const VALID_PRSI_CLASSES = Object.freeze(['A', 'E', 'H', 'S', 'none']);
const VALID_BOOL_FLAGS = Object.freeze(['0', '1']);
const VALID_TAX_RATES = Object.freeze(['0', '20', '40']);
const VALID_PARTNER_PAT_WEEKS = Object.freeze(['0', '2']);

const DEFAULT_EVAL_DATES = Object.freeze({
  '2025': '2025-06-15',
  '2026': '2026-06-15',
  '2027': '2027-06-15'
});

const RUNTIME_STATE_ALLOWED_KEYS = Object.freeze([
  'benefitYear',
  'schemeMode',
  'prsiClass',
  'paidLast12Months',
  'paidSinceStart',
  'paidOrCreditedRTY',
  'paidRTY',
  'paidRTYMinus1',
  'paidClassSRTY',
  'classSFormerEmployee',
  'deemedParentsPrsi',
  'maternityWeeks',
  'isPremature',
  'prematureExtraWeeks',
  'prematureExtraDays',
  'unpaidMaternityWeeks',
  'parentsWeeks',
  'marginalTaxRatePct',
  'normalWeeklyGrossCents',
  'topUpWeeks',
  'topUpTargetPct',
  'partnerPrsiEligible',
  'partnerPaternityWeeks',
  'partnerParentsWeeks',
  'partnerTaxRatePct'
]);
const RUNTIME_STATE_KEY_SET = new Set(RUNTIME_STATE_ALLOWED_KEYS);

const RUNTIME_DRAFT_ALLOWED_KEYS = Object.freeze([
  'paidLast12Months',
  'paidSinceStart',
  'paidOrCreditedRTY',
  'paidRTY',
  'paidRTYMinus1',
  'paidClassSRTY',
  'maternityWeeks',
  'prematureExtraWeeks',
  'prematureExtraDays',
  'unpaidMaternityWeeks',
  'parentsWeeks',
  'normalWeeklyGrossEur',
  'topUpWeeks',
  'topUpTargetPct',
  'partnerParentsWeeks'
]);
const RUNTIME_DRAFT_KEY_SET = new Set(RUNTIME_DRAFT_ALLOWED_KEYS);

const COMPUTE_INPUT_ALLOWED_KEYS = Object.freeze([
  ...RUNTIME_STATE_ALLOWED_KEYS,
  'normalWeeklyGrossEur',
  'evaluationDate'
]);
const COMPUTE_INPUT_KEY_SET = new Set(COMPUTE_INPUT_ALLOWED_KEYS);

const OPTIONS_ALLOWED_KEYS = Object.freeze(['evaluationDate', 'now']);
const OPTIONS_KEY_SET = new Set(OPTIONS_ALLOWED_KEYS);

const HASH_ALLOWED_KEYS = Object.freeze([
  'by', 'sm', 'pc', 'p12', 'ps', 'prc', 'pr', 'pr1', 'pcs', 'cfe', 'dp',
  'mw', 'ip', 'pew', 'ped', 'umw', 'pw', 'mt', 'ng', 'tw', 'tp',
  'p2e', 'p2pat', 'p2par', 'p2t'
]);
const HASH_KEY_SET = new Set(HASH_ALLOWED_KEYS);

const DEFAULT_STATE = Object.freeze({
  benefitYear: '2026',
  schemeMode: 'maternity',
  prsiClass: 'A',
  paidLast12Months: 52,
  paidSinceStart: 104,
  paidOrCreditedRTY: 52,
  paidRTY: 52,
  paidRTYMinus1: 52,
  paidClassSRTY: 0,
  classSFormerEmployee: '0',
  deemedParentsPrsi: '0',
  maternityWeeks: 26,
  isPremature: '0',
  prematureExtraWeeks: 0,
  prematureExtraDays: 0,
  unpaidMaternityWeeks: 0,
  parentsWeeks: 0,
  marginalTaxRatePct: '20',
  normalWeeklyGrossCents: 90000,
  topUpWeeks: 0,
  topUpTargetPct: 100,
  partnerPrsiEligible: '1',
  partnerPaternityWeeks: '2',
  partnerParentsWeeks: 9,
  partnerTaxRatePct: '20'
});

const SCENARIO_PRESETS = Object.freeze({
  standardMaternity2026: DEFAULT_STATE,
  maternityTopUp40: Object.freeze({
    ...DEFAULT_STATE,
    marginalTaxRatePct: '40',
    normalWeeklyGrossCents: 120000,
    topUpWeeks: 26,
    topUpTargetPct: 100
  }),
  premature6w2d: Object.freeze({
    ...DEFAULT_STATE,
    isPremature: '1',
    prematureExtraWeeks: 6,
    prematureExtraDays: 2
  }),
  fullHousehold46w: Object.freeze({
    ...DEFAULT_STATE,
    schemeMode: 'household',
    parentsWeeks: 9,
    partnerPrsiEligible: '1',
    partnerPaternityWeeks: '2',
    partnerParentsWeeks: 9,
    partnerTaxRatePct: '20'
  })
});

function fmtEurCents(cents) {
  return CK.formatMinorCurrencyBigInt(cents, {
    digits: 2,
    decimal: '.',
    group: ',',
    symbol: '€',
    symbolPosition: 'prefix',
    space: '',
    signed: false
  });
}

function fmtSignedEurCents(cents) {
  return CK.formatMinorCurrencyBigInt(cents, {
    digits: 2,
    decimal: '.',
    group: ',',
    symbol: '€',
    symbolPosition: 'prefix',
    space: '',
    signed: true
  });
}

function fmtEur(major) {
  const minor = CK.roundMajorNumberToMinorBigInt(major, 2, 'HALF_UP');
  return fmtEurCents(minor);
}

function fmtSignedEur(major) {
  const minor = CK.roundMajorNumberToMinorBigInt(major, 2, 'HALF_UP');
  return fmtSignedEurCents(minor);
}

function formatCentsForInput(cents) {
  return CK.formatMinorCurrencyBigInt(cents, {
    digits: 2,
    decimal: '.',
    group: '',
    symbol: '',
    signed: false
  });
}

function parseEurCentsStrict(raw, { min = 0, max = MAX_WEEKLY_GROSS_CENTS } = {}) {
  if (raw === undefined || raw === null || typeof raw !== 'string') return null;
  const parsed = CK.parseStrictInputNumber(raw, {
    digits: 2,
    decimal: '.',
    group: ',',
    allowGrouping: false,
    allowSpaceGrouping: false,
    signed: false,
    min: BigInt(min),
    max: BigInt(max)
  });
  if (parsed.status !== 'ok') return null;
  return Number(parsed.value);
}

function parseIntStrict(raw, { min = 0, max = 2600 } = {}) {
  if (raw === undefined || raw === null) return null;
  const str = typeof raw === 'number' && Number.isSafeInteger(raw) ? String(raw) : raw;
  if (typeof str !== 'string') return null;
  const parsed = CK.parseStrictInputNumber(str, {
    digits: 0,
    decimal: '.',
    group: ',',
    allowGrouping: false,
    allowSpaceGrouping: false,
    signed: false,
    min: BigInt(min),
    max: BigInt(max)
  });
  if (parsed.status !== 'ok') return null;
  return Number(parsed.value);
}

function assertSafeIntInRange(val, min, max, label) {
  if (typeof val !== 'number' || !Number.isSafeInteger(val) || val < min || val > max) {
    throw new RangeError(`${label} must be a safe integer in [${min}, ${max}]`);
  }
  return val;
}

function normalizeStateRuntime(input = {}) {
  CK.assertPlainObjectKeys(input, RUNTIME_STATE_KEY_SET, {
    allowUndefinedValues: false,
    rejectAccessors: true,
    label: 'state'
  });
  const m = { ...DEFAULT_STATE, ...input };
  if (!VALID_RATE_YEARS.includes(m.benefitYear)) throw new RangeError(`Invalid benefitYear: ${m.benefitYear}`);
  if (!VALID_SCHEME_MODES.includes(m.schemeMode)) throw new RangeError(`Invalid schemeMode: ${m.schemeMode}`);
  if (!VALID_PRSI_CLASSES.includes(m.prsiClass)) throw new RangeError(`Invalid prsiClass: ${m.prsiClass}`);
  if (!VALID_BOOL_FLAGS.includes(m.classSFormerEmployee)) throw new RangeError(`Invalid classSFormerEmployee: ${m.classSFormerEmployee}`);
  if (!VALID_BOOL_FLAGS.includes(m.deemedParentsPrsi)) throw new RangeError(`Invalid deemedParentsPrsi: ${m.deemedParentsPrsi}`);
  if (!VALID_BOOL_FLAGS.includes(m.isPremature)) throw new RangeError(`Invalid isPremature: ${m.isPremature}`);
  if (!VALID_TAX_RATES.includes(m.marginalTaxRatePct)) throw new RangeError(`Invalid marginalTaxRatePct: ${m.marginalTaxRatePct}`);
  if (!VALID_BOOL_FLAGS.includes(m.partnerPrsiEligible)) throw new RangeError(`Invalid partnerPrsiEligible: ${m.partnerPrsiEligible}`);
  if (!VALID_PARTNER_PAT_WEEKS.includes(m.partnerPaternityWeeks)) throw new RangeError(`Invalid partnerPaternityWeeks: ${m.partnerPaternityWeeks}`);
  if (!VALID_TAX_RATES.includes(m.partnerTaxRatePct)) throw new RangeError(`Invalid partnerTaxRatePct: ${m.partnerTaxRatePct}`);

  assertSafeIntInRange(m.paidLast12Months, 0, 52, 'paidLast12Months');
  assertSafeIntInRange(m.paidSinceStart, 0, 2600, 'paidSinceStart');
  assertSafeIntInRange(m.paidOrCreditedRTY, 0, 52, 'paidOrCreditedRTY');
  assertSafeIntInRange(m.paidRTY, 0, 52, 'paidRTY');
  assertSafeIntInRange(m.paidRTYMinus1, 0, 52, 'paidRTYMinus1');
  assertSafeIntInRange(m.paidClassSRTY, 0, 52, 'paidClassSRTY');
  assertSafeIntInRange(m.maternityWeeks, 1, 26, 'maternityWeeks');
  assertSafeIntInRange(m.prematureExtraWeeks, 0, 20, 'prematureExtraWeeks');
  assertSafeIntInRange(m.prematureExtraDays, 0, 5, 'prematureExtraDays');
  assertSafeIntInRange(m.unpaidMaternityWeeks, 0, 16, 'unpaidMaternityWeeks');
  assertSafeIntInRange(m.parentsWeeks, 0, 9, 'parentsWeeks');
  assertSafeIntInRange(m.normalWeeklyGrossCents, 0, MAX_WEEKLY_GROSS_CENTS, 'normalWeeklyGrossCents');
  assertSafeIntInRange(m.topUpWeeks, 0, 55, 'topUpWeeks');
  assertSafeIntInRange(m.topUpTargetPct, 0, 100, 'topUpTargetPct');
  assertSafeIntInRange(m.partnerParentsWeeks, 0, 9, 'partnerParentsWeeks');

  return Object.freeze({
    benefitYear: m.benefitYear,
    schemeMode: m.schemeMode,
    prsiClass: m.prsiClass,
    paidLast12Months: m.paidLast12Months,
    paidSinceStart: m.paidSinceStart,
    paidOrCreditedRTY: m.paidOrCreditedRTY,
    paidRTY: m.paidRTY,
    paidRTYMinus1: m.paidRTYMinus1,
    paidClassSRTY: m.paidClassSRTY,
    classSFormerEmployee: m.classSFormerEmployee,
    deemedParentsPrsi: m.deemedParentsPrsi,
    maternityWeeks: m.maternityWeeks,
    isPremature: m.isPremature,
    prematureExtraWeeks: m.prematureExtraWeeks,
    prematureExtraDays: m.prematureExtraDays,
    unpaidMaternityWeeks: m.unpaidMaternityWeeks,
    parentsWeeks: m.parentsWeeks,
    marginalTaxRatePct: m.marginalTaxRatePct,
    normalWeeklyGrossCents: m.normalWeeklyGrossCents,
    topUpWeeks: m.topUpWeeks,
    topUpTargetPct: m.topUpTargetPct,
    partnerPrsiEligible: m.partnerPrsiEligible,
    partnerPaternityWeeks: m.partnerPaternityWeeks,
    partnerParentsWeeks: m.partnerParentsWeeks,
    partnerTaxRatePct: m.partnerTaxRatePct
  });
}

function encodeScenarioHash(stateInput) {
  const s = normalizeStateRuntime(stateInput);
  const parts = [
    `by=${encodeURIComponent(s.benefitYear)}`,
    `sm=${encodeURIComponent(s.schemeMode)}`,
    `pc=${encodeURIComponent(s.prsiClass)}`,
    `p12=${encodeURIComponent(String(s.paidLast12Months))}`,
    `ps=${encodeURIComponent(String(s.paidSinceStart))}`,
    `prc=${encodeURIComponent(String(s.paidOrCreditedRTY))}`,
    `pr=${encodeURIComponent(String(s.paidRTY))}`,
    `pr1=${encodeURIComponent(String(s.paidRTYMinus1))}`,
    `pcs=${encodeURIComponent(String(s.paidClassSRTY))}`,
    `cfe=${encodeURIComponent(s.classSFormerEmployee)}`,
    `dp=${encodeURIComponent(s.deemedParentsPrsi)}`,
    `mw=${encodeURIComponent(String(s.maternityWeeks))}`,
    `ip=${encodeURIComponent(s.isPremature)}`,
    `pew=${encodeURIComponent(String(s.prematureExtraWeeks))}`,
    `ped=${encodeURIComponent(String(s.prematureExtraDays))}`,
    `umw=${encodeURIComponent(String(s.unpaidMaternityWeeks))}`,
    `pw=${encodeURIComponent(String(s.parentsWeeks))}`,
    `mt=${encodeURIComponent(s.marginalTaxRatePct)}`,
    `ng=${encodeURIComponent(formatCentsForInput(s.normalWeeklyGrossCents))}`,
    `tw=${encodeURIComponent(String(s.topUpWeeks))}`,
    `tp=${encodeURIComponent(String(s.topUpTargetPct))}`,
    `p2e=${encodeURIComponent(s.partnerPrsiEligible)}`,
    `p2pat=${encodeURIComponent(s.partnerPaternityWeeks)}`,
    `p2par=${encodeURIComponent(String(s.partnerParentsWeeks))}`,
    `p2t=${encodeURIComponent(s.partnerTaxRatePct)}`
  ];
  return '#' + parts.join('&');
}

function parseScenarioHashStatus(rawHash) {
  const parsed = CK.parseStrictScenarioHash(rawHash, HASH_KEY_SET);
  if (parsed.status === 'empty') return { status: 'empty', state: null, reason: null };
  if (parsed.status !== 'valid') return { status: 'invalid', state: null, reason: parsed.reason || 'invalid-hash' };

  const p = parsed.params;
  const has = k => Object.prototype.hasOwnProperty.call(p, k);
  const next = { ...DEFAULT_STATE };

  if (has('by')) {
    if (!VALID_RATE_YEARS.includes(p.by)) return { status: 'invalid', state: null, reason: 'invalid-benefit-year' };
    next.benefitYear = p.by;
  }
  if (has('sm')) {
    if (!VALID_SCHEME_MODES.includes(p.sm)) return { status: 'invalid', state: null, reason: 'invalid-scheme-mode' };
    next.schemeMode = p.sm;
  }
  if (has('pc')) {
    if (!VALID_PRSI_CLASSES.includes(p.pc)) return { status: 'invalid', state: null, reason: 'invalid-prsi-class' };
    next.prsiClass = p.pc;
  }
  const intSpecs = [
    ['p12', 'paidLast12Months', 0, 52],
    ['ps', 'paidSinceStart', 0, 2600],
    ['prc', 'paidOrCreditedRTY', 0, 52],
    ['pr', 'paidRTY', 0, 52],
    ['pr1', 'paidRTYMinus1', 0, 52],
    ['pcs', 'paidClassSRTY', 0, 52],
    ['mw', 'maternityWeeks', 1, 26],
    ['pew', 'prematureExtraWeeks', 0, 20],
    ['ped', 'prematureExtraDays', 0, 5],
    ['umw', 'unpaidMaternityWeeks', 0, 16],
    ['pw', 'parentsWeeks', 0, 9],
    ['tw', 'topUpWeeks', 0, 55],
    ['tp', 'topUpTargetPct', 0, 100],
    ['p2par', 'partnerParentsWeeks', 0, 9]
  ];
  for (const [hk, sk, min, max] of intSpecs) {
    if (has(hk)) {
      const v = parseIntStrict(p[hk], { min, max });
      if (v === null) return { status: 'invalid', state: null, reason: `invalid-${sk}` };
      next[sk] = v;
    }
  }
  if (has('cfe')) {
    if (!VALID_BOOL_FLAGS.includes(p.cfe)) return { status: 'invalid', state: null, reason: 'invalid-classSFormerEmployee' };
    next.classSFormerEmployee = p.cfe;
  }
  if (has('dp')) {
    if (!VALID_BOOL_FLAGS.includes(p.dp)) return { status: 'invalid', state: null, reason: 'invalid-deemedParentsPrsi' };
    next.deemedParentsPrsi = p.dp;
  }
  if (has('ip')) {
    if (!VALID_BOOL_FLAGS.includes(p.ip)) return { status: 'invalid', state: null, reason: 'invalid-isPremature' };
    next.isPremature = p.ip;
  }
  if (has('mt')) {
    if (!VALID_TAX_RATES.includes(p.mt)) return { status: 'invalid', state: null, reason: 'invalid-marginalTaxRatePct' };
    next.marginalTaxRatePct = p.mt;
  }
  if (has('ng')) {
    const v = parseEurCentsStrict(p.ng, { min: 0, max: MAX_WEEKLY_GROSS_CENTS });
    if (v === null) return { status: 'invalid', state: null, reason: 'invalid-normalWeeklyGross' };
    next.normalWeeklyGrossCents = v;
  }
  if (has('p2e')) {
    if (!VALID_BOOL_FLAGS.includes(p.p2e)) return { status: 'invalid', state: null, reason: 'invalid-partnerPrsiEligible' };
    next.partnerPrsiEligible = p.p2e;
  }
  if (has('p2pat')) {
    if (!VALID_PARTNER_PAT_WEEKS.includes(p.p2pat)) return { status: 'invalid', state: null, reason: 'invalid-partnerPaternityWeeks' };
    next.partnerPaternityWeeks = p.p2pat;
  }
  if (has('p2t')) {
    if (!VALID_TAX_RATES.includes(p.p2t)) return { status: 'invalid', state: null, reason: 'invalid-partnerTaxRatePct' };
    next.partnerTaxRatePct = p.p2t;
  }

  return { status: 'valid', state: Object.freeze(next), reason: null };
}

function parseScenarioHash(rawHash) {
  const res = parseScenarioHashStatus(rawHash);
  return res.status === 'valid' ? res.state : null;
}

function failResult(errorField, reason) {
  return Object.freeze({
    ok: false,
    actionsAllowed: false,
    errorField: errorField || null,
    reason: reason || 'invalid-input'
  });
}

function resolveMoneyField(rawInput, eurKey, centsKey, maxCents, defaultCents) {
  const has = k => Object.prototype.hasOwnProperty.call(rawInput, k);
  if (has(eurKey) && has(centsKey)) {
    return { ok: false, field: eurKey, reason: `conflicting-${eurKey}-fields` };
  }
  if (has(centsKey)) {
    const v = rawInput[centsKey];
    if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0 || v > maxCents) {
      return { ok: false, field: centsKey, reason: `invalid-${centsKey}` };
    }
    return { ok: true, str: formatCentsForInput(v), cents: v };
  }
  if (has(eurKey)) {
    const v = rawInput[eurKey];
    if (typeof v === 'string') {
      const parsed = parseEurCentsStrict(v, { min: 0, max: maxCents });
      if (parsed === null) return { ok: false, field: eurKey, reason: `invalid-${eurKey}` };
      return { ok: true, str: v, cents: parsed };
    }
    if (typeof v === 'number' && Number.isFinite(v)) {
      const minor = CK.roundMajorNumberToMinorBigInt(v, 2, 'HALF_UP');
      if (minor < 0n || minor > BigInt(maxCents)) {
        return { ok: false, field: eurKey, reason: `out-of-range-${eurKey}` };
      }
      return { ok: true, str: formatCentsForInput(minor), cents: Number(minor) };
    }
    return { ok: false, field: eurKey, reason: `invalid-${eurKey}` };
  }
  return { ok: true, str: formatCentsForInput(defaultCents), cents: defaultCents };
}

function resolveIntField(rawInput, key, min, max, defaultVal) {
  if (!Object.prototype.hasOwnProperty.call(rawInput, key)) {
    return { ok: true, str: String(defaultVal), num: defaultVal };
  }
  const v = rawInput[key];
  const parsed = parseIntStrict(v, { min, max });
  if (parsed === null) return { ok: false, field: key, reason: `invalid-${key}` };
  return { ok: true, str: String(parsed), num: parsed };
}

function yearForIsoDate(iso) {
  if (iso >= '2025-01-06' && iso < '2026-01-05') return '2025';
  if (iso >= '2026-01-05' && iso < '2027-01-04') return '2026';
  if (iso >= '2027-01-04' && iso < '2028-01-03') return '2027';
  return null;
}

function computeIeMaternity(rawInput = {}, options = {}) {
  try {
    CK.assertPlainObjectKeys(rawInput, COMPUTE_INPUT_KEY_SET, {
      allowUndefinedValues: false,
      rejectAccessors: true,
      label: 'input'
    });
    CK.assertPlainObjectKeys(options, OPTIONS_KEY_SET, {
      allowUndefinedValues: false,
      rejectAccessors: true,
      label: 'options'
    });
  } catch (err) {
    return failResult(null, err.message);
  }

  const has = k => Object.prototype.hasOwnProperty.call(rawInput, k);
  const explicitYear = has('benefitYear');
  const benefitYear = explicitYear ? rawInput.benefitYear : DEFAULT_STATE.benefitYear;
  if (typeof benefitYear !== 'string' || !VALID_RATE_YEARS.includes(benefitYear)) {
    return failResult('benefitYear', 'invalid-benefit-year');
  }

  const fallbackDate = DEFAULT_EVAL_DATES[benefitYear];
  const dateRes = CK.resolveEvaluationDateStrict(rawInput.evaluationDate, options.evaluationDate, fallbackDate);
  if (!dateRes.ok) return failResult('evaluationDate', dateRes.reason);

  const dateYear = yearForIsoDate(dateRes.date);
  if (!dateYear) return failResult('evaluationDate', 'out-of-supported-rate-window');

  const hasExplicitDate = has('evaluationDate') || Object.prototype.hasOwnProperty.call(options, 'evaluationDate');
  if (explicitYear && hasExplicitDate && dateYear !== benefitYear) {
    return failResult('benefitYear', 'conflicting-benefit-year-and-date');
  }

  const schemeMode = has('schemeMode') ? rawInput.schemeMode : DEFAULT_STATE.schemeMode;
  if (!VALID_SCHEME_MODES.includes(schemeMode)) return failResult('schemeMode', 'invalid-scheme-mode');
  const prsiClass = has('prsiClass') ? rawInput.prsiClass : DEFAULT_STATE.prsiClass;
  if (!VALID_PRSI_CLASSES.includes(prsiClass)) return failResult('prsiClass', 'invalid-prsi-class');
  const classSFormerEmployee = has('classSFormerEmployee') ? rawInput.classSFormerEmployee : DEFAULT_STATE.classSFormerEmployee;
  if (!VALID_BOOL_FLAGS.includes(classSFormerEmployee)) return failResult('classSFormerEmployee', 'invalid-classSFormerEmployee');
  const deemedParentsPrsi = has('deemedParentsPrsi') ? rawInput.deemedParentsPrsi : DEFAULT_STATE.deemedParentsPrsi;
  if (!VALID_BOOL_FLAGS.includes(deemedParentsPrsi)) return failResult('deemedParentsPrsi', 'invalid-deemedParentsPrsi');
  const isPremature = has('isPremature') ? rawInput.isPremature : DEFAULT_STATE.isPremature;
  if (!VALID_BOOL_FLAGS.includes(isPremature)) return failResult('isPremature', 'invalid-isPremature');
  const marginalTaxRatePct = has('marginalTaxRatePct') ? rawInput.marginalTaxRatePct : DEFAULT_STATE.marginalTaxRatePct;
  if (!VALID_TAX_RATES.includes(marginalTaxRatePct)) return failResult('marginalTaxRatePct', 'invalid-marginalTaxRatePct');
  const partnerPrsiEligible = has('partnerPrsiEligible') ? rawInput.partnerPrsiEligible : DEFAULT_STATE.partnerPrsiEligible;
  if (!VALID_BOOL_FLAGS.includes(partnerPrsiEligible)) return failResult('partnerPrsiEligible', 'invalid-partnerPrsiEligible');
  const partnerPaternityWeeks = has('partnerPaternityWeeks') ? rawInput.partnerPaternityWeeks : DEFAULT_STATE.partnerPaternityWeeks;
  if (!VALID_PARTNER_PAT_WEEKS.includes(partnerPaternityWeeks)) return failResult('partnerPaternityWeeks', 'invalid-partnerPaternityWeeks');
  const partnerTaxRatePct = has('partnerTaxRatePct') ? rawInput.partnerTaxRatePct : DEFAULT_STATE.partnerTaxRatePct;
  if (!VALID_TAX_RATES.includes(partnerTaxRatePct)) return failResult('partnerTaxRatePct', 'invalid-partnerTaxRatePct');

  const p12 = resolveIntField(rawInput, 'paidLast12Months', 0, 52, DEFAULT_STATE.paidLast12Months);
  if (!p12.ok) return failResult(p12.field, p12.reason);
  const ps = resolveIntField(rawInput, 'paidSinceStart', 0, 2600, DEFAULT_STATE.paidSinceStart);
  if (!ps.ok) return failResult(ps.field, ps.reason);
  const prc = resolveIntField(rawInput, 'paidOrCreditedRTY', 0, 52, DEFAULT_STATE.paidOrCreditedRTY);
  if (!prc.ok) return failResult(prc.field, prc.reason);
  const pr = resolveIntField(rawInput, 'paidRTY', 0, 52, DEFAULT_STATE.paidRTY);
  if (!pr.ok) return failResult(pr.field, pr.reason);
  const pr1 = resolveIntField(rawInput, 'paidRTYMinus1', 0, 52, DEFAULT_STATE.paidRTYMinus1);
  if (!pr1.ok) return failResult(pr1.field, pr1.reason);
  const pcs = resolveIntField(rawInput, 'paidClassSRTY', 0, 52, DEFAULT_STATE.paidClassSRTY);
  if (!pcs.ok) return failResult(pcs.field, pcs.reason);
  const mw = resolveIntField(rawInput, 'maternityWeeks', 1, 26, DEFAULT_STATE.maternityWeeks);
  if (!mw.ok) return failResult(mw.field, mw.reason);
  const pew = resolveIntField(rawInput, 'prematureExtraWeeks', 0, 20, DEFAULT_STATE.prematureExtraWeeks);
  if (!pew.ok) return failResult(pew.field, pew.reason);
  const ped = resolveIntField(rawInput, 'prematureExtraDays', 0, 5, DEFAULT_STATE.prematureExtraDays);
  if (!ped.ok) return failResult(ped.field, ped.reason);
  const umw = resolveIntField(rawInput, 'unpaidMaternityWeeks', 0, 16, DEFAULT_STATE.unpaidMaternityWeeks);
  if (!umw.ok) return failResult(umw.field, umw.reason);
  const pw = resolveIntField(rawInput, 'parentsWeeks', 0, 9, DEFAULT_STATE.parentsWeeks);
  if (!pw.ok) return failResult(pw.field, pw.reason);
  const tw = resolveIntField(rawInput, 'topUpWeeks', 0, 55, DEFAULT_STATE.topUpWeeks);
  if (!tw.ok) return failResult(tw.field, tw.reason);
  const tp = resolveIntField(rawInput, 'topUpTargetPct', 0, 100, DEFAULT_STATE.topUpTargetPct);
  if (!tp.ok) return failResult(tp.field, tp.reason);
  const p2par = resolveIntField(rawInput, 'partnerParentsWeeks', 0, 9, DEFAULT_STATE.partnerParentsWeeks);
  if (!p2par.ok) return failResult(p2par.field, p2par.reason);
  const ng = resolveMoneyField(rawInput, 'normalWeeklyGrossEur', 'normalWeeklyGrossCents', MAX_WEEKLY_GROSS_CENTS, DEFAULT_STATE.normalWeeklyGrossCents);
  if (!ng.ok) return failResult(ng.field, ng.reason);

  // Exact cross-field guards matching descriptor.json (zero silent clamping!)
  const hasMat = schemeMode === 'maternity' || schemeMode === 'household';
  if (isPremature === '0' && (pew.num > 0 || ped.num > 0)) {
    return failResult('prematureExtraWeeks', 'premature-without-flag');
  }
  if (isPremature === '1' && !hasMat) {
    return failResult('isPremature', 'premature-invalid-scheme');
  }
  if (isPremature === '1' && pew.num === 0 && ped.num === 0) {
    return failResult('prematureExtraWeeks', 'premature-zero-duration');
  }
  if (schemeMode === 'parents' && pw.num === 0) {
    return failResult('parentsWeeks', 'parents-weeks-zero');
  }
  if (!hasMat && umw.num > 0) {
    return failResult('unpaidMaternityWeeks', 'unpaid-maternity-invalid-scheme');
  }
  const isEmployee = prsiClass === 'A' || prsiClass === 'E' || prsiClass === 'H';
  if (!isEmployee && tw.num > 0) {
    return failResult('topUpWeeks', 'topup-requires-employee');
  }
  const p1PaidWeeks = (hasMat ? (mw.num + pew.num) : (schemeMode === 'paternity' ? 2 : 0)) + pw.num;
  if (tw.num > p1PaidWeeks) {
    return failResult('topUpWeeks', 'topup-exceeds-paid-weeks');
  }

  const engineInput = {
    schemeMode,
    prsiClass,
    paidLast12Months: p12.str,
    paidSinceStart: ps.str,
    paidOrCreditedRTY: prc.str,
    paidRTY: pr.str,
    paidRTYMinus1: pr1.str,
    paidClassSRTY: pcs.str,
    classSFormerEmployee,
    deemedParentsPrsi,
    maternityWeeks: mw.str,
    isPremature,
    prematureExtraWeeks: pew.str,
    prematureExtraDays: ped.str,
    unpaidMaternityWeeks: umw.str,
    parentsWeeks: pw.str,
    marginalTaxRatePct,
    normalWeeklyGrossEur: ng.str,
    topUpWeeks: tw.str,
    topUpTargetPct: tp.str,
    partnerPrsiEligible,
    partnerPaternityWeeks,
    partnerParentsWeeks: p2par.str,
    partnerTaxRatePct
  };

  const res = kitEngine.evaluate(engineInput, { evaluationDate: dateRes.date });
  if (!res.actionsAllowed) {
    return failResult(res.errorField, res.reason);
  }

  const out = res.snapshot.outputs;
  const toNum = v => {
    if (typeof v === 'bigint') return Number(v);
    if (typeof v === 'number' && Number.isFinite(v)) return v;
    throw new TypeError(`Expected BigInt or finite number output, got ${typeof v}: ${String(v)}`);
  };
  const directPrsiEligible = Boolean(out.directPrsiEligible);
  const parentsPrsiEligible = Boolean(out.parentsPrsiEligible);
  const primaryPrsiEligible = Boolean(out.primaryPrsiEligible);

  const taxChannel = isEmployee ? 'PAYE_RPN_WEEK1' : (prsiClass === 'S' ? 'SELF_ASSESSMENT_FORM11' : 'NONE');
  const prsiRoute = !primaryPrsiEligible
    ? 'INELIGIBLE'
    : (schemeMode === 'parents' && !directPrsiEligible && deemedParentsPrsi === '1'
      ? 'DEEMED_61H'
      : (prsiClass === 'S'
        ? (pcs.num >= 52 ? 'CLASS_S_52W' : 'CLASS_S_FORMER_EMP')
        : (p12.num >= 39 ? 'EMP_E1_39W_12M' : (ps.num >= 39 && prc.num >= 39 ? 'EMP_E2_39W_RTY' : 'EMP_E3_26_26'))));

  return Object.freeze({
    ok: true,
    actionsAllowed: true,
    errorField: null,
    reason: null,
    ruleSetId: res.ruleSetId,
    evaluationDate: dateRes.date,
    effectiveYear: dateYear,
    schemeMode,
    prsiClass,
    taxChannel,
    prsiRoute,
    weeklyRateCents: toNum(out.weeklyRateCents),
    directPrsiEligible,
    parentsPrsiEligible,
    primaryPrsiEligible,
    p1MaternityWeeks: toNum(out.p1MaternityWeeks),
    p1PaternityWeeks: toNum(out.p1PaternityWeeks),
    p1ParentsWeeks: toNum(out.p1ParentsWeeks),
    p1TotalPaidWeeks: toNum(out.p1TotalPaidWeeks),
    p1PrematureDays: toNum(out.p1PrematureDays),
    unpaidMaternityWeeks: umw.num,
    p1SubWeekDspCents: toNum(out.p1SubWeekDspCents),
    p1PrimaryWeeklyDspCents: toNum(out.p1PrimaryWeeklyDspCents),
    p1ParentsWeeklyDspCents: toNum(out.p1ParentsWeeklyDspCents),
    p1WeeklyDspCents: toNum(out.p1WeeklyDspCents),
    p1WeeklyIncomeTaxCents: toNum(out.p1WeeklyIncomeTaxCents),
    p1WeeklyNetDspCents: toNum(out.p1WeeklyNetDspCents),
    p1GrossDspCents: toNum(out.p1GrossDspCents),
    p1IncomeTaxOnDspCents: toNum(out.p1IncomeTaxOnDspCents),
    p1NetDspCents: toNum(out.p1NetDspCents),
    rpnAnnualSrcopReductionCents: toNum(out.rpnAnnualSrcopReductionCents),
    rpnAnnualTaxCreditReductionCents: toNum(out.rpnAnnualTaxCreditReductionCents),
    topUpPrimaryWeeks: toNum(out.topUpPrimaryWeeks),
    topUpParentsWeeks: toNum(out.topUpParentsWeeks),
    topUpPrimaryWeeklyCents: toNum(out.topUpPrimaryWeeklyCents),
    topUpParentsWeeklyCents: toNum(out.topUpParentsWeeklyCents),
    employerTopUpWeeklyCents: toNum(out.employerTopUpWeeklyCents),
    employerTopUpTotalGrossCents: toNum(out.employerTopUpTotalGrossCents),
    p2TotalPaidWeeks: toNum(out.p2TotalPaidWeeks),
    p2GrossDspCents: toNum(out.p2GrossDspCents),
    p2IncomeTaxOnDspCents: toNum(out.p2IncomeTaxOnDspCents),
    p2NetDspCents: toNum(out.p2NetDspCents),
    householdPersonWeeks: toNum(out.householdPersonWeeks),
    totalGrossDspCents: toNum(out.totalGrossDspCents),
    totalIncomeTaxOnDspCents: toNum(out.totalIncomeTaxOnDspCents),
    totalNetDspCents: toNum(out.totalNetDspCents),
    combinedGrossWithTopUpCents: toNum(out.combinedGrossWithTopUpCents),
    uscPrsiOnDspCents: toNum(out.uscPrsiOnDspCents),
    snapshot: res.snapshot
  });
}

function evaluateRuntimeWithDrafts(stateInput = {}, drafts = {}, options = {}) {
  try {
    CK.assertPlainObjectKeys(stateInput, RUNTIME_STATE_KEY_SET, {
      allowUndefinedValues: false,
      rejectAccessors: true,
      label: 'state'
    });
    CK.assertPlainObjectKeys(drafts, RUNTIME_DRAFT_KEY_SET, {
      allowUndefinedValues: false,
      rejectAccessors: true,
      label: 'drafts'
    });
    CK.assertPlainObjectKeys(options, OPTIONS_KEY_SET, {
      allowUndefinedValues: false,
      rejectAccessors: true,
      label: 'options'
    });
  } catch (err) {
    return failResult(null, err.message);
  }

  let norm;
  try {
    norm = normalizeStateRuntime(stateInput);
  } catch (err) {
    return failResult(null, err.message);
  }

  const has = k => Object.prototype.hasOwnProperty.call(drafts, k);
  const ci = {
    benefitYear: norm.benefitYear,
    schemeMode: norm.schemeMode,
    prsiClass: norm.prsiClass,
    paidLast12Months: has('paidLast12Months') ? drafts.paidLast12Months : norm.paidLast12Months,
    paidSinceStart: has('paidSinceStart') ? drafts.paidSinceStart : norm.paidSinceStart,
    paidOrCreditedRTY: has('paidOrCreditedRTY') ? drafts.paidOrCreditedRTY : norm.paidOrCreditedRTY,
    paidRTY: has('paidRTY') ? drafts.paidRTY : norm.paidRTY,
    paidRTYMinus1: has('paidRTYMinus1') ? drafts.paidRTYMinus1 : norm.paidRTYMinus1,
    paidClassSRTY: has('paidClassSRTY') ? drafts.paidClassSRTY : norm.paidClassSRTY,
    classSFormerEmployee: norm.classSFormerEmployee,
    deemedParentsPrsi: norm.deemedParentsPrsi,
    maternityWeeks: has('maternityWeeks') ? drafts.maternityWeeks : norm.maternityWeeks,
    isPremature: norm.isPremature,
    prematureExtraWeeks: has('prematureExtraWeeks') ? drafts.prematureExtraWeeks : norm.prematureExtraWeeks,
    prematureExtraDays: has('prematureExtraDays') ? drafts.prematureExtraDays : norm.prematureExtraDays,
    unpaidMaternityWeeks: has('unpaidMaternityWeeks') ? drafts.unpaidMaternityWeeks : norm.unpaidMaternityWeeks,
    parentsWeeks: has('parentsWeeks') ? drafts.parentsWeeks : norm.parentsWeeks,
    marginalTaxRatePct: norm.marginalTaxRatePct,
    topUpWeeks: has('topUpWeeks') ? drafts.topUpWeeks : norm.topUpWeeks,
    topUpTargetPct: has('topUpTargetPct') ? drafts.topUpTargetPct : norm.topUpTargetPct,
    partnerPrsiEligible: norm.partnerPrsiEligible,
    partnerPaternityWeeks: norm.partnerPaternityWeeks,
    partnerParentsWeeks: has('partnerParentsWeeks') ? drafts.partnerParentsWeeks : norm.partnerParentsWeeks,
    partnerTaxRatePct: norm.partnerTaxRatePct
  };

  if (has('normalWeeklyGrossEur')) ci.normalWeeklyGrossEur = drafts.normalWeeklyGrossEur;
  else ci.normalWeeklyGrossCents = norm.normalWeeklyGrossCents;

  return computeIeMaternity(ci, options);
}

return Object.freeze({
  LAW_META,
  isLawReviewDue,
  RATE_2025_CENTS,
  RATE_2026_CENTS,
  RATE_2027_CENTS,
  MAX_WEEKLY_GROSS_CENTS,
  SINGLE_SRCOP_2026_CENTS,
  VALID_RATE_YEARS,
  VALID_SCHEME_MODES,
  VALID_PRSI_CLASSES,
  VALID_BOOL_FLAGS,
  VALID_TAX_RATES,
  VALID_PARTNER_PAT_WEEKS,
  DEFAULT_STATE,
  SCENARIO_PRESETS,
  fmtEur,
  fmtSignedEur,
  fmtEurCents,
  fmtSignedEurCents,
  formatCentsForInput,
  parseEurCentsStrict,
  parseIntStrict,
  normalizeStateRuntime,
  encodeScenarioHash,
  parseScenarioHash,
  parseScenarioHashStatus,
  computeIeMaternity,
  evaluateRuntimeWithDrafts
});
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = IeMaternityCalc;
}
