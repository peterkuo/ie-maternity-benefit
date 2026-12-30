import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fixedHTML } from './history.mjs';
import { offlineHTML } from './offline.mjs';
import { isAllowedPreviewFile } from './preview.mjs';
import { validateDirectoryNames } from './directory-names.mjs';
import { loadProfile } from './test-profile.mjs';

const require = createRequire(import.meta.url);
const CK = require('../calc-kit.js');
const DESCRIPTOR = require('../calc-descriptor.js');
const { messages, detectLanguage, matchLanguage } = require('../locales.js');
const {
  LAW_META,
  isLawReviewDue,
  fmtEur,
  fmtSignedEur,
  fmtEurCents,
  fmtSignedEurCents,
  formatCentsForInput,
  parseEurCentsStrict,
  parseIntStrict,
  normalizeStateRuntime,
  parseScenarioHash,
  parseScenarioHashStatus,
  encodeScenarioHash,
  evaluateRuntimeWithDrafts,
  computeIeMaternity
} = require('../app.js');

const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');

test('R219 test scope is versioned, linked and confirmed', t => {
  const plan = loadProfile(process.cwd());
  assert.ok(!plan.reasons.includes('missing'), 'Restore tools/test-profile.json');
  assert.match(read('docs/HANDOFF.md'), /\]\(\.\.\/tools\/test-profile\.json\)/);
  if (plan.status !== 'planned') t.diagnostic('R219 scope pending.');
});

test('manual update instructions, static traceRuleVal = —, and offline bundle invariants', () => {
  const page = read('index.html');
  assert.match(page, /<html\b[^>]*\blang="en"[^>]*\bdata-region="IE"/);
  assert.match(page, /<code id="traceRuleVal"[^>]*>—<\/code>/);
  assert.match(page, /id="update"[^>]*hidden[^>]*>[^<]*<\/button>\s*<p data-text="browserUpdates"/);
  assert.match(read('style.css'), /#update\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(page, /id="offline"[\s\S]*?<\/a>\s*<p data-text="downloadHelp"/);
  assert.doesNotMatch(read('offline.html'), /data-text="(?:updates|browserUpdates|downloadHelp)"/);
});

test('Ireland English dictionary completeness and safe fallback', () => {
  assert.deepEqual(Object.keys(messages), ['en']);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]), lang);
    for (const field of Object.keys(messages.en)) assert.ok(t[field]?.trim(), lang + ' ' + field);
    for (const [, field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field], field);
  }
  assert.equal(matchLanguage('en-IE'), 'en');
  assert.equal(detectLanguage(['en-IE']), 'en');
  assert.equal(detectLanguage(['ga-IE']), 'en');
});

test('all 31 independent-hand-calculation Oracles in tools/oracles/index.json match computeIeMaternity exactly', () => {
  const oracleDoc = JSON.parse(read('tools/oracles/index.json'));
  assert.equal(oracleDoc.cases.length, 31);
  for (const c of oracleDoc.cases) {
    assert.equal(c.origin, 'independent-hand-calculation', c.id);
    const res = computeIeMaternity(c.input, { evaluationDate: c.evaluationDate });
    assert.equal(res.ok, true, `${c.id} should evaluate ok (got ${res.reason})`);
    assert.equal(res.ruleSetId, c.ruleVersion, `${c.id}.ruleSetId`);
    for (const [k, exp] of Object.entries(c.expected)) {
      const actual = res[k];
      if (typeof exp === 'boolean') {
        assert.equal(actual, exp, `${c.id}.${k}`);
      } else {
        assert.equal(String(actual), String(exp), `${c.id}.${k}`);
      }
    }
  }
});

test('strict API validation, cross-field contradiction rejection in BOTH calc.js AND native descriptor engine, and EUR formatters', () => {
  for (const badVal of ['90000', '900.00', ['90000'], 90.5, null, true, NaN, -1, 5000001]) {
    const r = computeIeMaternity({ normalWeeklyGrossCents: badVal });
    assert.equal(r.ok, false, `should reject normalWeeklyGrossCents=${JSON.stringify(badVal)}`);
    assert.equal(r.actionsAllowed, false);
    assert.equal(r.errorField, 'normalWeeklyGrossCents');
  }

  // Conflicting Eur + Cents rejected
  assert.equal(computeIeMaternity({ normalWeeklyGrossEur: '900.00', normalWeeklyGrossCents: 90000 }).ok, false);

  // Conflicting evaluationDate & benefitYear rejected
  assert.equal(computeIeMaternity({ evaluationDate: '2026-06-15' }, { evaluationDate: '2025-06-15' }).ok, false);
  assert.equal(computeIeMaternity({ benefitYear: '2025' }, { evaluationDate: '2026-06-15' }).reason, 'conflicting-benefit-year-and-date');
  assert.equal(computeIeMaternity({ benefitYear: '2026' }, { evaluationDate: '2026-06-15' }).ok, true);

  // Unknown, undefined, non-enumerable, Symbol keys rejected
  for (const badObj of [{ foo: 1 }, { taxYear: 2026 }]) {
    assert.equal(computeIeMaternity(badObj).ok, false);
    assert.equal(evaluateRuntimeWithDrafts(badObj, {}).ok, false);
    assert.equal(evaluateRuntimeWithDrafts({}, badObj).ok, false);
    assert.throws(() => normalizeStateRuntime(badObj), TypeError);
    assert.throws(() => encodeScenarioHash(badObj), TypeError);
  }
  assert.equal(computeIeMaternity({ maternityWeeks: undefined }).ok, false);
  const nonEnum = {};
  Object.defineProperty(nonEnum, 'maternityWeeks', { value: 26, enumerable: false });
  assert.equal(computeIeMaternity(nonEnum).ok, false);
  assert.equal(computeIeMaternity({ [Symbol('x')]: 1 }).ok, false);

  // Cross-field contradictions strictly rejected identically in calc.js AND native CalculatorKit engine!
  const nativeEngine = CK.createCalculatorEngine(DESCRIPTOR);
  const nativeDefaults = Object.fromEntries(DESCRIPTOR.inputs.map(i => [i.id, i.default]));
  const contradictions = [
    [{ isPremature: '0', prematureExtraWeeks: 2 }, 'premature-without-flag'],
    [{ isPremature: '0', prematureExtraDays: 1 }, 'premature-without-flag'],
    [{ schemeMode: 'paternity', isPremature: '1', prematureExtraWeeks: 2 }, 'premature-invalid-scheme'],
    [{ schemeMode: 'maternity', isPremature: '1', prematureExtraWeeks: 0, prematureExtraDays: 0 }, 'premature-zero-duration'],
    [{ schemeMode: 'parents', parentsWeeks: 0 }, 'parents-weeks-zero'],
    [{ schemeMode: 'paternity', unpaidMaternityWeeks: 4 }, 'unpaid-maternity-invalid-scheme'],
    [{ prsiClass: 'S', paidClassSRTY: 52, topUpWeeks: 4 }, 'topup-requires-employee'],
    [{ schemeMode: 'maternity', maternityWeeks: 26, topUpWeeks: 27 }, 'topup-exceeds-paid-weeks']
  ];
  for (const [patch, expectedReason] of contradictions) {
    const adapterRes = computeIeMaternity(patch);
    assert.equal(adapterRes.ok, false, `adapter should reject ${expectedReason}`);
    assert.equal(adapterRes.reason, expectedReason);
    const nativePatch = Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, String(v)]));
    const nativeRes = nativeEngine.evaluate({ ...nativeDefaults, ...nativePatch }, { evaluationDate: '2026-06-15' });
    assert.equal(nativeRes.actionsAllowed, false, `native descriptor engine must ALSO reject ${expectedReason}`);
  }

  // Exact BigInt EUR formatters
  assert.equal(fmtEurCents(777400), '€7,774.00');
  assert.equal(fmtSignedEurCents(26000), '+€260.00');
  assert.equal(fmtSignedEurCents(-5980), '−€59.80');
  assert.equal(fmtEur(99.665), '€99.67');
  assert.equal(fmtSignedEur(-10.0), '−€10.00');
  assert.equal(formatCentsForInput(90000), '900.00');
  assert.equal(parseEurCentsStrict('900.00'), 90000);
  assert.equal(parseEurCentsStrict('1,200.00'), null);
  assert.equal(parseIntStrict('26', { min: 1, max: 26 }), 26);
  assert.equal(parseIntStrict('26.5', { min: 1, max: 26 }), null);
});

test('strict scenario hash round-trip, malformed hash rejection, and empty-# recovery', () => {
  const hash = encodeScenarioHash({
    benefitYear: '2027',
    schemeMode: 'household',
    prsiClass: 'A',
    paidLast12Months: 52,
    paidSinceStart: 120,
    paidOrCreditedRTY: 52,
    paidRTY: 52,
    paidRTYMinus1: 52,
    paidClassSRTY: 0,
    classSFormerEmployee: '0',
    deemedParentsPrsi: '0',
    maternityWeeks: 26,
    isPremature: '1',
    prematureExtraWeeks: 4,
    prematureExtraDays: 3,
    unpaidMaternityWeeks: 8,
    parentsWeeks: 9,
    marginalTaxRatePct: '40',
    normalWeeklyGrossCents: 125000,
    topUpWeeks: 26,
    topUpTargetPct: 100,
    partnerPrsiEligible: '1',
    partnerPaternityWeeks: '2',
    partnerParentsWeeks: 9,
    partnerTaxRatePct: '20'
  });
  const parsed = parseScenarioHashStatus(hash);
  assert.equal(parsed.status, 'valid');
  assert.equal(parsed.state.benefitYear, '2027');
  assert.equal(parsed.state.prematureExtraDays, 3);
  assert.deepEqual(parseScenarioHash(hash), parsed.state);

  assert.equal(parseScenarioHashStatus('').status, 'empty');
  assert.equal(parseScenarioHashStatus('#').status, 'empty');

  for (const bad of ['#?by=2026', '#by=2026&&mw=26', '#by=2026&by=2025', '#bogus=1', '#ng=1,200.00', '#mw=27', '#ped=6']) {
    assert.equal(parseScenarioHashStatus(bad).status, 'invalid', `should reject ${bad}`);
    assert.equal(parseScenarioHash(bad), null);
  }
});

test('LAW_META & Europe/Dublin reviewDue boundary + directory/preview/offline/sw checks', () => {
  assert.equal(LAW_META.region, 'IE');
  assert.equal(LAW_META.timeZone, 'Europe/Dublin');
  assert.equal(LAW_META.reviewDue, '2027-01-04');
  assert.equal(isLawReviewDue(new Date('2027-01-03T23:59:00Z')), false);
  assert.equal(isLawReviewDue(new Date('2027-01-04T00:01:00Z')), true);

  validateDirectoryNames(JSON.parse(read('tools/directory-names.json')));
  assert.equal(isAllowedPreviewFile('index.html'), true);
  assert.equal(isAllowedPreviewFile('calc.js'), true);
  assert.equal(isAllowedPreviewFile('../secret'), false);

  const off = read('offline.html');
  assert.equal(off, offlineHTML(), 'Rebuild offline.html with node tools/offline.mjs');
  assert.ok(fixedHTML(off, 'v001', read('LICENSE')).includes('ie-maternity-benefit'));

  const files = new Set();
  const selfObj = { registration: { scope: 'https://example.org/ie-maternity-benefit/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self: selfObj, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) {
    if (url === './offline.html' || url === './history/' || url === './LICENSE') continue;
    assert.ok(files.has(url), url);
  }
});

test('interactive controls with ids in index.html are wired in scripts', () => {
  const html = read('index.html');
  const scripts = readdirSync('.').filter(f => f.endsWith('.js') && f !== 'sw.js').map(read).join('\n');
  for (const [, tag, id] of html.matchAll(/<(button|select|input)\b[^>]*\bid="([^"]+)"/gi)) {
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    assert.ok(new RegExp(`(['"\`#])${escaped}\\b`).test(scripts), `Orphan <${tag} id="${id}"> in index.html`);
  }
});

test('real app.js lifecycle: 0 writes pre-opt-in, QuotaExceededError rollback, 2-tab OPTIN_GEN_KEY fence + conflict Dismiss, normal Reset preserving storageCorruptError, mid-typing preservation, clean share + AbortError', async () => {
  const html = read('index.html');
  const makeEnv = (initialStorage = [], { failQuotaOnKey = null } = {}) => {
    const nodes = new Map();
    for (const [, tag, id] of html.matchAll(/<([a-z0-9-]+)\b[^>]*\bid="([^"]+)"/gi)) {
      if (nodes.has(id)) continue;
      const listeners = new Map();
      const classes = new Set();
      const attrs = new Map();
      const node = {
        id,
        tagName: tag.toUpperCase(),
        value: '',
        textContent: '',
        innerHTML: '',
        hidden: id === 'storageBanner' || id === 'errorBanner' || id === 'validationMsg' || id === 'policyNotice',
        disabled: false,
        open: false,
        dataset: {},
        style: {},
        classList: {
          add: c => classes.add(c),
          remove: c => classes.delete(c),
          toggle: (c, force) => (force === undefined ? (classes.has(c) ? classes.delete(c) : classes.add(c)) : (force ? classes.add(c) : classes.delete(c))),
          contains: c => classes.has(c)
        },
        setAttribute: (k, v) => attrs.set(k, String(v)),
        getAttribute: k => attrs.get(k) ?? null,
        removeAttribute: k => attrs.delete(k),
        addEventListener: (ev, fn) => {
          if (!listeners.has(ev)) listeners.set(ev, []);
          listeners.get(ev).push(fn);
        },
        dispatch(ev) {
          if (typeof node['on' + ev] === 'function') node['on' + ev]({ target: node, preventDefault() {} });
          for (const fn of listeners.get(ev) || []) fn({ target: node, preventDefault() {} });
        },
        showModal() { node.open = true; },
        close() { node.open = false; },
        querySelector: () => null
      };
      nodes.set(id, node);
    }

    const winListeners = new Map();
    const storageMap = new Map(initialStorage);
    let storageWriteCount = 0;
    const clipboardWrites = [];
    const shareCalls = [];
    let shareThrowAbort = false;
    const csvDownloads = [];
    let printCount = 0;
    const loc = {
      href: 'https://peterkuo.github.io/ie-maternity-benefit/?utm=1#old=1',
      hash: '',
      search: '?utm=1',
      pathname: '/ie-maternity-benefit/',
      protocol: 'https:',
      origin: 'https://peterkuo.github.io'
    };

    const ctx = {
      RELEASE: 'v001',
      console,
      crypto: globalThis.crypto,
      setTimeout,
      clearTimeout,
      Blob,
      URL: Object.assign(URL, {
        createObjectURL: blob => { csvDownloads.push(blob); return 'blob:mock-csv'; },
        revokeObjectURL: () => {}
      }),
      URLSearchParams,
      location: loc,
      history: { state: null, replaceState(_s, _t, u) { if (typeof u === 'string' && !u.includes('#')) loc.hash = ''; } },
      navigator: {
        languages: ['en-IE'],
        language: 'en-IE',
        clipboard: { writeText: async txt => { clipboardWrites.push(txt); } },
        share: async payload => {
          shareCalls.push(payload);
          if (shareThrowAbort) {
            const e = new Error('Cancelled');
            e.name = 'AbortError';
            throw e;
          }
        }
      },
      localStorage: {
        getItem: k => (storageMap.has(k) ? storageMap.get(k) : null),
        setItem: (k, v) => {
          if (failQuotaOnKey && k === failQuotaOnKey) {
            const err = new Error('QuotaExceededError');
            err.name = 'QuotaExceededError';
            throw err;
          }
          storageWriteCount += 1;
          storageMap.set(k, String(v));
        },
        removeItem: k => storageMap.delete(k)
      },
      document: {
        title: 'Ireland Maternity, Paternity & Parent’s Benefit',
        documentElement: { lang: 'en', dir: 'ltr' },
        body: { append: () => {}, appendChild: () => {} },
        getElementById: id => nodes.get(id) || null,
        querySelector: () => null,
        querySelectorAll: () => [],
        createElement: tag => ({ tagName: tag.toUpperCase(), href: '', download: '', style: {}, setAttribute(k, v) { this[k] = v; }, click() { csvDownloads.push(this.download); }, remove() {} }),
        addEventListener: () => {}
      },
      window: null
    };
    ctx.window = {
      location: loc,
      addEventListener(ev, fn) {
        if (!winListeners.has(ev)) winListeners.set(ev, []);
        winListeners.get(ev).push(fn);
      },
      dispatch(ev) { for (const fn of winListeners.get(ev) || []) fn({ target: ctx.window }); },
      print() { printCount += 1; }
    };
    ctx.print = () => { printCount += 1; };
    ctx.globalThis = ctx;
    ctx.self = ctx;

    for (const file of ['locales.js', 'calc-kit.js', 'calc-descriptor.js', 'calc.js', 'app.js']) {
      runInNewContext(read(file), ctx, { filename: file });
    }
    return {
      nodes, ctx, loc, storageMap, clipboardWrites, shareCalls, csvDownloads,
      getStorageWriteCount: () => storageWriteCount,
      setShareAbort: v => { shareThrowAbort = v; },
      getPrintCount: () => printCount
    };
  };

  const env = makeEnv();
  const { nodes, ctx, loc, storageMap, clipboardWrites, shareCalls, csvDownloads } = env;

  // 1. 0 localStorage writes before opt-in + exact numeric Mon-Sat day counts (P0-01: 156d, 12d, 54d, 66d — NEVER '120'/'540'/'660'!)
  assert.equal(env.getStorageWriteCount(), 0);
  assert.equal(nodes.get('heroTotalOut').textContent, '€6,219.20');
  assert.equal(nodes.get('traceRuleVal').textContent, 'ie-dsp-family-2026 · maternity');
  assert.match(nodes.get('weeksSub').textContent, /\b156 Mon–Sat days\b/);

  nodes.get('schemeModeIn').value = 'paternity';
  nodes.get('schemeModeIn').dispatch('change');
  assert.match(nodes.get('weeksSub').textContent, /\b12 Mon–Sat days\b/, 'Paternity 2w must be 12 days, NOT 120');

  nodes.get('parentsWeeksIn').value = '9';
  nodes.get('parentsWeeksIn').dispatch('input');
  assert.match(nodes.get('weeksSub').textContent, /\b66 Mon–Sat days\b/, 'Paternity 2w + Parents 9w must be 66 days, NOT 660');

  nodes.get('schemeModeIn').value = 'parents';
  nodes.get('schemeModeIn').dispatch('change');
  assert.match(nodes.get('weeksSub').textContent, /\b54 Mon–Sat days\b/, 'Parents 9w must be 54 days, NOT 540');

  // P1-01: Switching to Class S MUST NOT silently overwrite user's 0 Class S weeks to 52!
  nodes.get('presetStdBtn').dispatch('click');
  assert.equal(nodes.get('paidClassSRTYIn').value, '0');
  nodes.get('prsiClassIn').value = 'S';
  nodes.get('prsiClassIn').dispatch('change');
  assert.equal(nodes.get('paidClassSRTYIn').value, '0', 'Switching to Class S must preserve user raw 0');
  assert.equal(nodes.get('heroTotalOut').textContent, '€0.00');

  // R2 P1-01 & P2-01: Mixed-PRSI ie-31 DOM display (Primary fails PRSI + Parent's qualified via §61H + exact segment top-up)
  nodes.get('presetStdBtn').dispatch('click');
  nodes.get('schemeModeIn').value = 'paternity';
  nodes.get('schemeModeIn').dispatch('change');
  nodes.get('paidLast12MonthsIn').value = '10';
  nodes.get('paidLast12MonthsIn').dispatch('input');
  nodes.get('paidSinceStartIn').value = '10';
  nodes.get('paidSinceStartIn').dispatch('input');
  nodes.get('paidOrCreditedRTYIn').value = '0';
  nodes.get('paidOrCreditedRTYIn').dispatch('input');
  nodes.get('paidRTYIn').value = '0';
  nodes.get('paidRTYIn').dispatch('input');
  nodes.get('paidRTYMinus1In').value = '0';
  nodes.get('paidRTYMinus1In').dispatch('input');
  nodes.get('deemedParentsPrsiIn').value = '1';
  nodes.get('deemedParentsPrsiIn').dispatch('change');
  nodes.get('parentsWeeksIn').value = '9';
  nodes.get('parentsWeeksIn').dispatch('input');
  nodes.get('topUpWeeksIn').value = '11';
  nodes.get('topUpWeeksIn').dispatch('input');
  assert.equal(nodes.get('statusPill').textContent, "Partial PRSI · Parent's Benefit Eligible (§61H)");
  assert.equal(nodes.get('weeklyOut').textContent, "€0.00 primary · €299.00 → €239.20 Parent's");
  assert.equal(nodes.get('prsiRouteOut').textContent, "Class A · Primary fails PRSI · Parent's qualified (§61H deemed)");
  assert.equal(nodes.get('topUpSub').textContent, '2w × €900.00 + 9w × €601.00 = €7,209.00');
  assert.equal(nodes.get('topUpOut').textContent, '€7,209.00');

  nodes.get('presetStdBtn').dispatch('click');
  assert.equal(env.getStorageWriteCount(), 0);

  nodes.get('presetPrematureBtn').dispatch('click');
  assert.equal(nodes.get('heroTotalOut').textContent, '€7,734.16');
  assert.equal(env.getStorageWriteCount(), 0);

  nodes.get('presetHouseholdBtn').dispatch('click');
  assert.equal(nodes.get('heroTotalOut').textContent, '€11,003.20');
  assert.equal(env.getStorageWriteCount(), 0);

  nodes.get('presetStdBtn').dispatch('click');
  assert.equal(nodes.get('heroTotalOut').textContent, '€6,219.20');

  // 2. Active money input mid-typing preservation (no reformat mid-typing!)
  const grossEl = nodes.get('normalWeeklyGrossIn');
  grossEl.dispatch('focus');
  for (const step of ['1', '12', '123', '1234', '1234.', '1234.5', '1234.56']) {
    grossEl.value = step;
    grossEl.dispatch('input');
    assert.equal(grossEl.value, step);
  }
  grossEl.dispatch('blur');
  assert.equal(grossEl.value, '1234.56');

  // 3. Invalid draft retracts outputs & stays preserved across select change
  grossEl.value = 'abc';
  grossEl.dispatch('input');
  assert.equal(nodes.get('heroTotalOut').textContent, '—');
  assert.equal(nodes.get('traceRuleVal').textContent, '—');
  assert.equal(nodes.get('exportCsvBtn').disabled, true);
  nodes.get('benefitYearIn').value = '2027';
  nodes.get('benefitYearIn').dispatch('change');
  assert.equal(nodes.get('heroTotalOut').textContent, '—');
  assert.equal(grossEl.value, 'abc');

  // Restore valid
  grossEl.value = '900.00';
  grossEl.dispatch('input');
  nodes.get('benefitYearIn').value = '2026';
  nodes.get('benefitYearIn').dispatch('change');
  assert.equal(nodes.get('heroTotalOut').textContent, '€6,219.20');

  // 4. Invalid hash retracts & empty-# recovers
  loc.hash = '#bad=1';
  ctx.window.dispatch('hashchange');
  assert.equal(nodes.get('heroTotalOut').textContent, '—');
  loc.hash = '';
  ctx.window.dispatch('hashchange');
  assert.equal(nodes.get('heroTotalOut').textContent, '€6,219.20');

  // 5. Clean share strips BOTH search (?utm=1) and hash (#old=1) + AbortError returns silently
  await nodes.get('shareBtn').onclick();
  assert.equal(shareCalls.length, 1);
  assert.equal(shareCalls[0].url, 'https://peterkuo.github.io/ie-maternity-benefit/');
  assert.equal(shareCalls[0].text, undefined);

  env.setShareAbort(true);
  const clipBefore = clipboardWrites.length;
  await nodes.get('shareBtn').onclick();
  assert.equal(clipboardWrites.length, clipBefore);
  env.setShareAbort(false);

  // Copy, CSV, Print
  await nodes.get('copySummaryBtn').onclick();
  assert.match(clipboardWrites[0], /ie-dsp-family-2026/);
  nodes.get('exportCsvBtn').onclick();
  assert.ok(csvDownloads.includes('ie-maternity-benefit-ie-dsp-family-2026.csv'));
  nodes.get('printBtn').onclick();
  assert.equal(env.getPrintCount(), 1);

  // 6. 2-tab OPTIN_GEN_KEY fence + conflict banner Dismiss MUST NOT delete newer tab's keys & MUST preserve .state.v2.lock!
  storageMap.set('ie-maternity-benefit.state.v2.lock', 'lock-owner');
  nodes.get('saveLocalBtn').dispatch('click');
  assert.equal(storageMap.get('ie-maternity-benefit.storageOptIn'), '1');
  const tab1Gen = storageMap.get('ie-maternity-benefit.storageOptInGen');
  assert.ok(tab1Gen);
  assert.ok(storageMap.has('ie-maternity-benefit.state.v2'));

  // Simulate Tab 2 overwriting with newer generation
  storageMap.set('ie-maternity-benefit.storageOptIn', '1');
  storageMap.set('ie-maternity-benefit.storageOptInGen', 'tab2-newer-uuid');
  const tab2Data = storageMap.get('ie-maternity-benefit.state.v2');

  // Stale Tab 1 clicks opt-out -> MUST NOT delete Tab 2's keys, shows conflict banner, clears Undo
  nodes.get('saveLocalBtn').dispatch('click');
  assert.equal(storageMap.get('ie-maternity-benefit.storageOptInGen'), 'tab2-newer-uuid');
  assert.equal(storageMap.get('ie-maternity-benefit.state.v2'), tab2Data);
  assert.equal(nodes.get('storageBanner').hidden, false);
  assert.equal(nodes.get('undoStepBtn').disabled, true);

  // Clicking Dismiss in conflict mode hides banner WITHOUT deleting Tab 2's keys!
  nodes.get('recoverStorageBtn').dispatch('click');
  assert.equal(nodes.get('storageBanner').hidden, true);
  assert.equal(storageMap.get('ie-maternity-benefit.storageOptInGen'), 'tab2-newer-uuid');
  assert.equal(storageMap.get('ie-maternity-benefit.state.v2'), tab2Data);

  // Normal same-gen opt-in -> opt-out deletes app keys while preserving .state.v2.lock
  nodes.get('saveLocalBtn').dispatch('click');
  nodes.get('saveLocalBtn').dispatch('click');
  assert.equal(storageMap.has('ie-maternity-benefit.state.v2'), false);
  assert.equal(storageMap.get('ie-maternity-benefit.state.v2.lock'), 'lock-owner');

  // 7. QuotaExceededError rollback on initial opt-in AND subsequent edit failure handling (P1-03)!
  const quotaEnv = makeEnv([], { failQuotaOnKey: 'ie-maternity-benefit.state.v2' });
  quotaEnv.nodes.get('saveLocalBtn').dispatch('click');
  assert.equal(quotaEnv.storageMap.has('ie-maternity-benefit.storageOptIn'), false, 'QuotaExceededError must roll back OPTIN_KEY');
  assert.equal(quotaEnv.storageMap.has('ie-maternity-benefit.storageOptInGen'), false, 'QuotaExceededError must roll back OPTIN_GEN_KEY');
  assert.equal(quotaEnv.nodes.get('saveLocalBtn').getAttribute('aria-pressed'), 'false');

  // P1-03: Subsequent edit hitting QuotaExceededError pauses saving & notifies user truthfully
  const subQuotaEnv = makeEnv();
  subQuotaEnv.nodes.get('saveLocalBtn').dispatch('click');
  assert.equal(subQuotaEnv.nodes.get('saveLocalBtn').getAttribute('aria-pressed'), 'true');
  const origSetItem = subQuotaEnv.ctx.localStorage.setItem;
  subQuotaEnv.ctx.localStorage.setItem = (k, v) => {
    if (k === 'ie-maternity-benefit.state.v2') {
      const e = new Error('QuotaExceededError');
      e.name = 'QuotaExceededError';
      throw e;
    }
    return origSetItem(k, v);
  };
  subQuotaEnv.nodes.get('benefitYearIn').value = '2027';
  subQuotaEnv.nodes.get('benefitYearIn').dispatch('change');
  assert.equal(subQuotaEnv.nodes.get('saveLocalBtn').getAttribute('aria-pressed'), 'false', 'Subsequent QuotaExceededError must pause local saving');
  assert.match(subQuotaEnv.nodes.get('toastText').textContent, /storage full/i);

  // 8. Corrupt V2 snapshot -> normal #resetBtn MUST NOT clear storageCorruptError; #recoverStorageBtn clears & recovers!
  const corruptEnv = makeEnv([
    ['ie-maternity-benefit.storageOptIn', '1'],
    ['ie-maternity-benefit.storageOptInGen', 'g1'],
    ['ie-maternity-benefit.state.v2', JSON.stringify({ schemaVersion: 2, maternityWeeks: 999 })]
  ]);
  assert.equal(corruptEnv.nodes.get('storageBanner').hidden, false);
  assert.equal(corruptEnv.nodes.get('heroTotalOut').textContent, '—');
  corruptEnv.nodes.get('resetBtn').dispatch('click');
  assert.equal(corruptEnv.nodes.get('heroTotalOut').textContent, '—', 'Normal Reset MUST NOT clear storageCorruptError');
  corruptEnv.nodes.get('recoverStorageBtn').dispatch('click');
  assert.equal(corruptEnv.nodes.get('storageBanner').hidden, true);
  assert.equal(corruptEnv.nodes.get('heroTotalOut').textContent, '€6,219.20');

  // P1-02: Generation-fenced corrupt recovery — if Tab 2 already wrote newer gen, Tab 1 recover MUST NOT delete Tab 2's keys!
  const corrupt2TabEnv = makeEnv([
    ['ie-maternity-benefit.storageOptIn', '1'],
    ['ie-maternity-benefit.storageOptInGen', 'corrupt-gen-1'],
    ['ie-maternity-benefit.state.v2', JSON.stringify({ schemaVersion: 2, maternityWeeks: 999 })]
  ]);
  assert.equal(corrupt2TabEnv.nodes.get('storageBanner').hidden, false);
  corrupt2TabEnv.storageMap.set('ie-maternity-benefit.storageOptIn', '1');
  corrupt2TabEnv.storageMap.set('ie-maternity-benefit.storageOptInGen', 'healthy-tab2-gen');
  corrupt2TabEnv.storageMap.set('ie-maternity-benefit.state.v2', '{"schemaVersion":2,"fresh":true}');
  corrupt2TabEnv.nodes.get('recoverStorageBtn').dispatch('click');
  assert.equal(corrupt2TabEnv.nodes.get('storageBanner').hidden, true);
  assert.equal(corrupt2TabEnv.storageMap.get('ie-maternity-benefit.storageOptInGen'), 'healthy-tab2-gen', 'Corrupt recovery MUST NOT delete newer tab generation');
  assert.equal(corrupt2TabEnv.storageMap.get('ie-maternity-benefit.state.v2'), '{"schemaVersion":2,"fresh":true}', 'Corrupt recovery MUST NOT delete newer tab state');
  assert.equal(corrupt2TabEnv.nodes.get('heroTotalOut').textContent, '€6,219.20');
});
