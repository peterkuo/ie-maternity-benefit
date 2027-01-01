'use strict';

(() => {
const isNodeCjs = typeof module !== 'undefined' && typeof require === 'function';
const calcMod = isNodeCjs
  ? require('./calc.js')
  : (typeof IeMaternityCalc !== 'undefined' ? IeMaternityCalc : null);
const CK = isNodeCjs
  ? require('./calc-kit.js')
  : (typeof CalculatorKit !== 'undefined' ? CalculatorKit : null);

if (!calcMod || !CK) {
  throw new Error('IeMaternityCalc (calc.js) and CalculatorKit (calc-kit.js) must be loaded before app.js');
}

const {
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
} = calcMod;

if (typeof document !== 'undefined') {
  const el = id => document.getElementById(id);

  const OPTIN_KEY = 'ie-maternity-benefit.storageOptIn';
  const OPTIN_GEN_KEY = 'ie-maternity-benefit.storageOptInGen';
  const STORAGE_V2_KEY = 'ie-maternity-benefit.state.v2';
  const STORAGE_V1_KEY = 'ie-maternity-benefit.state.v1';
  const STORAGE_MIRROR_KEY = 'ie-maternity-benefit.state.v2.mirror';
  const LANG_KEY = 'ie-maternity-benefit.language';

  const DERIVED_OUTPUT_IDS = Object.freeze([
    'heroTotalOut', 'heroSubOut',
    'barGrossVal', 'barTaxVal', 'barNetVal', 'barTopUpVal',
    'weeklyOut', 'weeklySub',
    'weeksOut', 'weeksSub',
    'rpnOut', 'rpnSub',
    'topUpOut', 'topUpSub',
    'prsiRouteOut', 'subWeekOut', 'taxSplitOut', 'yearDeltaOut',
    'traceRuleVal'
  ]);

  // Strict v1.1.0 schema using `options: [...]` for all enum fields
  const stateSchema = CK.createStrictStateSchema({
    benefitYear: { type: 'enum', options: [...VALID_RATE_YEARS], default: DEFAULT_STATE.benefitYear },
    schemeMode: { type: 'enum', options: [...VALID_SCHEME_MODES], default: DEFAULT_STATE.schemeMode },
    prsiClass: { type: 'enum', options: [...VALID_PRSI_CLASSES], default: DEFAULT_STATE.prsiClass },
    paidLast12Months: { type: 'int', min: 0, max: 52, default: DEFAULT_STATE.paidLast12Months },
    paidSinceStart: { type: 'int', min: 0, max: 2600, default: DEFAULT_STATE.paidSinceStart },
    paidOrCreditedRTY: { type: 'int', min: 0, max: 52, default: DEFAULT_STATE.paidOrCreditedRTY },
    paidRTY: { type: 'int', min: 0, max: 52, default: DEFAULT_STATE.paidRTY },
    paidRTYMinus1: { type: 'int', min: 0, max: 52, default: DEFAULT_STATE.paidRTYMinus1 },
    paidClassSRTY: { type: 'int', min: 0, max: 52, default: DEFAULT_STATE.paidClassSRTY },
    classSFormerEmployee: { type: 'enum', options: [...VALID_BOOL_FLAGS], default: DEFAULT_STATE.classSFormerEmployee },
    deemedParentsPrsi: { type: 'enum', options: [...VALID_BOOL_FLAGS], default: DEFAULT_STATE.deemedParentsPrsi },
    maternityWeeks: { type: 'int', min: 1, max: 26, default: DEFAULT_STATE.maternityWeeks },
    isPremature: { type: 'enum', options: [...VALID_BOOL_FLAGS], default: DEFAULT_STATE.isPremature },
    prematureExtraWeeks: { type: 'int', min: 0, max: 20, default: DEFAULT_STATE.prematureExtraWeeks },
    prematureExtraDays: { type: 'int', min: 0, max: 5, default: DEFAULT_STATE.prematureExtraDays },
    unpaidMaternityWeeks: { type: 'int', min: 0, max: 16, default: DEFAULT_STATE.unpaidMaternityWeeks },
    parentsWeeks: { type: 'int', min: 0, max: 9, default: DEFAULT_STATE.parentsWeeks },
    marginalTaxRatePct: { type: 'enum', options: [...VALID_TAX_RATES], default: DEFAULT_STATE.marginalTaxRatePct },
    normalWeeklyGrossCents: { type: 'int', min: 0, max: MAX_WEEKLY_GROSS_CENTS, default: DEFAULT_STATE.normalWeeklyGrossCents, v2String: true },
    topUpWeeks: { type: 'int', min: 0, max: 55, default: DEFAULT_STATE.topUpWeeks },
    topUpTargetPct: { type: 'int', min: 0, max: 100, default: DEFAULT_STATE.topUpTargetPct },
    partnerPrsiEligible: { type: 'enum', options: [...VALID_BOOL_FLAGS], default: DEFAULT_STATE.partnerPrsiEligible },
    partnerPaternityWeeks: { type: 'enum', options: [...VALID_PARTNER_PAT_WEEKS], default: DEFAULT_STATE.partnerPaternityWeeks },
    partnerParentsWeeks: { type: 'int', min: 0, max: 9, default: DEFAULT_STATE.partnerParentsWeeks },
    partnerTaxRatePct: { type: 'enum', options: [...VALID_TAX_RATES], default: DEFAULT_STATE.partnerTaxRatePct }
  });

  let storageOptIn = false;
  let optInGen = null;
  let storageCorruptError = false;
  let corruptSeenGen = null;
  let storageBannerMode = 'none'; // 'none' | 'corrupt' | 'conflict'
  let shareIncludeScenario = false;
  let state = { ...DEFAULT_STATE };
  let drafts = {};
  let editingDomId = null;
  let activeHashError = null;
  let lastValidResult = null;
  let toastUndoSnapshot = null;
  let toastTimer = null;

  function t(key) {
    const dict = (typeof messages !== 'undefined' && messages.en) || {};
    return dict[key] ?? key;
  }

  function newGenToken() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const b = new Uint8Array(16);
      crypto.getRandomValues(b);
      b[6] = (b[6] & 0x0f) | 0x40;
      b[8] = (b[8] & 0x3f) | 0x80;
      const hex = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
      return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    }
    return `gen-${Date.now()}-${Math.random().toString(36).slice(2, 12)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function updateStorageBanner(mode) {
    storageBannerMode = mode;
    const banner = el('storageBanner');
    const txt = el('storageBannerText');
    const btn = el('recoverStorageBtn');
    if (!banner) return;
    if (mode === 'none') {
      banner.hidden = true;
      return;
    }
    if (mode === 'corrupt') {
      if (txt) txt.textContent = t('storageRecoveryMsg');
      if (btn) btn.textContent = t('storageRecoverBtn');
      banner.hidden = false;
    } else if (mode === 'conflict') {
      if (txt) txt.textContent = t('storageConflictMsg');
      if (btn) btn.textContent = t('storageDismissBtn');
      banner.hidden = false;
    }
  }

  // Non-reusable generation-fenced storage adapter: checks live OPTIN_KEY === '1' && OPTIN_GEN_KEY === ctrlGen right before EVERY write
  function createGatedAdapter(ctrlGen) {
    return {
      writeV2(v2Obj) {
        if (!ctrlGen) return { ok: false, reason: 'no-gen' };
        let liveOpt = null;
        let liveGen = null;
        try {
          liveOpt = localStorage.getItem(OPTIN_KEY);
          liveGen = localStorage.getItem(OPTIN_GEN_KEY);
        } catch {
          return { ok: false, reason: 'storage-read-error' };
        }
        if (liveOpt !== '1' || liveGen !== ctrlGen) {
          return { ok: false, reason: 'stale-gen' };
        }
        try {
          localStorage.setItem(STORAGE_V2_KEY, JSON.stringify(v2Obj));
          return { ok: true, reason: null };
        } catch (err) {
          return { ok: false, reason: 'quota-error', err };
        }
      }
    };
  }

  // NEVER delete .state.v2.lock
  function clearAllAppStorage() {
    try {
      for (const k of [OPTIN_KEY, OPTIN_GEN_KEY, STORAGE_V2_KEY, STORAGE_V1_KEY, STORAGE_MIRROR_KEY, LANG_KEY]) {
        localStorage.removeItem(k);
      }
    } catch { /* ignore */ }
  }

  let historyStack = null;

  function syncUndoButtons() {
    if (!historyStack) return;
    if (el('undoStepBtn')) el('undoStepBtn').disabled = !historyStack.canUndo();
    if (el('redoStepBtn')) el('redoStepBtn').disabled = !historyStack.canRedo();
  }

  function clearAllHistory(cleanState = state) {
    toastUndoSnapshot = null;
    if (el('undoBtn')) el('undoBtn').hidden = true;
    if (historyStack) historyStack.clear({ state: { ...cleanState }, drafts: {} });
    syncUndoButtons();
  }

  function handleCrossTabRevoke() {
    storageOptIn = false;
    optInGen = null;
    if (el('saveLocalBtn')) el('saveLocalBtn').setAttribute('aria-pressed', 'false');
    clearAllHistory(state);
    updateStorageBanner('conflict');
  }

  // Strict opt-in persistence: 0 localStorage writes before user opts in!
  function saveStateIfOptIn() {
    if (!storageOptIn || !optInGen || !lastValidResult || !lastValidResult.ok || activeHashError || storageCorruptError || Object.keys(drafts).length > 0) return true;
    const adapter = createGatedAdapter(optInGen);
    const res = adapter.writeV2(stateSchema.runtimeToV2(state));
    if (!res.ok && res.reason === 'stale-gen') {
      handleCrossTabRevoke();
      return false;
    }
    if (!res.ok) {
      // P1-03: Surface subsequent QuotaExceededError / write failures and pause local saving truthfully!
      storageOptIn = false;
      optInGen = null;
      if (el('saveLocalBtn')) el('saveLocalBtn').setAttribute('aria-pressed', 'false');
      showToast(t('toastSaveFailed'));
      return false;
    }
    return true;
  }

  function loadInitialStorageAndHash() {
    try {
      if (localStorage.getItem(OPTIN_KEY) === '1') {
        storageOptIn = true;
        optInGen = localStorage.getItem(OPTIN_GEN_KEY) || newGenToken();
        const raw = localStorage.getItem(STORAGE_V2_KEY);
        if (raw !== null) {
          const parsed = JSON.parse(raw);
          if (stateSchema.isValidV2(parsed)) {
            const candidate = { ...stateSchema.v2ToRuntime(parsed) };
            if (computeIeMaternity(candidate).ok) {
              state = candidate;
            } else {
              storageCorruptError = true;
              corruptSeenGen = localStorage.getItem(OPTIN_GEN_KEY);
              updateStorageBanner('corrupt');
            }
          } else {
            storageCorruptError = true;
            corruptSeenGen = localStorage.getItem(OPTIN_GEN_KEY);
            updateStorageBanner('corrupt');
          }
        }
      }
    } catch {
      storageCorruptError = true;
      try { corruptSeenGen = localStorage.getItem(OPTIN_GEN_KEY); } catch { corruptSeenGen = null; }
      updateStorageBanner('corrupt');
    }

    const initHash = parseScenarioHashStatus(location.hash);
    if (initHash.status === 'invalid') {
      activeHashError = initHash.reason || 'invalid-hash';
    } else if (initHash.status === 'valid' && initHash.state) {
      state = { ...initHash.state };
    }
  }

  loadInitialStorageAndHash();

  historyStack = CK.createHistoryStack({
    limit: 50,
    initial: { state: { ...state }, drafts: {} }
  });

  function showToast(msg, { withUndo = false } = {}) {
    const toast = el('toast');
    const txt = el('toastText');
    const uBtn = el('undoBtn');
    if (!toast || !txt) return;
    txt.textContent = String(msg ?? '');
    if (uBtn) uBtn.hidden = !withUndo;
    if (typeof toast.showPopover === 'function') {
      try { if (!toast.matches(':popover-open')) toast.showPopover(); } catch {}
    }
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
      if (typeof toast.hidePopover === 'function') {
        try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      }
    }, 2800);
  }

  function clearHashErrorOnUserAction() {
    if (activeHashError) {
      activeHashError = null;
      if (typeof history !== 'undefined' && typeof history.replaceState === 'function' && location.hash) {
        try { history.replaceState(history.state, '', location.pathname + location.search); } catch {}
      }
    }
  }

  const PRESET_BTN_MAP = [
    ['standardMaternity2026', 'presetStdBtn'],
    ['maternityTopUp40', 'presetTopUpBtn'],
    ['premature6w2d', 'presetPrematureBtn'],
    ['fullHousehold46w', 'presetHouseholdBtn']
  ];

  function statesMatch(a, b) {
    for (const k of Object.keys(DEFAULT_STATE)) {
      if (a[k] !== b[k]) return false;
    }
    return true;
  }

  function syncControlsFromState() {
    const setSel = (id, v) => { if (el(id)) el(id).value = String(v); };
    setSel('benefitYearIn', state.benefitYear);
    setSel('schemeModeIn', state.schemeMode);
    setSel('prsiClassIn', state.prsiClass);
    setSel('marginalTaxRateIn', state.marginalTaxRatePct);
    setSel('isPrematureIn', state.isPremature);
    setSel('classSFormerEmployeeIn', state.classSFormerEmployee);
    setSel('deemedParentsPrsiIn', state.deemedParentsPrsi);
    setSel('partnerPrsiEligibleIn', state.partnerPrsiEligible);
    setSel('partnerPaternityWeeksIn', state.partnerPaternityWeeks);
    setSel('partnerTaxRateIn', state.partnerTaxRatePct);

    const syncMoney = (domId, draftKey, valCents) => {
      const inp = el(domId);
      if (!inp) return;
      if (editingDomId !== domId && !Object.prototype.hasOwnProperty.call(drafts, draftKey)) {
        inp.value = formatCentsForInput(valCents);
      }
      inp.classList.toggle('is-invalid', Object.prototype.hasOwnProperty.call(drafts, draftKey));
    };
    const syncInt = (domId, draftKey, valInt) => {
      const inp = el(domId);
      if (!inp) return;
      if (editingDomId !== domId && !Object.prototype.hasOwnProperty.call(drafts, draftKey)) {
        inp.value = String(valInt);
      }
      inp.classList.toggle('is-invalid', Object.prototype.hasOwnProperty.call(drafts, draftKey));
    };

    syncInt('maternityWeeksIn', 'maternityWeeks', state.maternityWeeks);
    syncInt('parentsWeeksIn', 'parentsWeeks', state.parentsWeeks);
    syncInt('unpaidMaternityWeeksIn', 'unpaidMaternityWeeks', state.unpaidMaternityWeeks);
    syncInt('prematureExtraWeeksIn', 'prematureExtraWeeks', state.prematureExtraWeeks);
    syncInt('prematureExtraDaysIn', 'prematureExtraDays', state.prematureExtraDays);
    syncMoney('normalWeeklyGrossIn', 'normalWeeklyGrossEur', state.normalWeeklyGrossCents);
    syncInt('topUpWeeksIn', 'topUpWeeks', state.topUpWeeks);
    syncInt('topUpTargetPctIn', 'topUpTargetPct', state.topUpTargetPct);
    syncInt('paidLast12MonthsIn', 'paidLast12Months', state.paidLast12Months);
    syncInt('paidSinceStartIn', 'paidSinceStart', state.paidSinceStart);
    syncInt('paidOrCreditedRTYIn', 'paidOrCreditedRTY', state.paidOrCreditedRTY);
    syncInt('paidRTYIn', 'paidRTY', state.paidRTY);
    syncInt('paidRTYMinus1In', 'paidRTYMinus1', state.paidRTYMinus1);
    syncInt('paidClassSRTYIn', 'paidClassSRTY', state.paidClassSRTY);
    syncInt('partnerParentsWeeksIn', 'partnerParentsWeeks', state.partnerParentsWeeks);

    if (el('saveLocalBtn')) el('saveLocalBtn').setAttribute('aria-pressed', storageOptIn ? 'true' : 'false');
    if (el('shareIncludeScenarioBtn')) el('shareIncludeScenarioBtn').setAttribute('aria-pressed', shareIncludeScenario ? 'true' : 'false');

    const hasDraft = Object.keys(drafts).length > 0;
    for (const [presetKey, btnId] of PRESET_BTN_MAP) {
      el(btnId)?.classList.toggle('is-active', !activeHashError && !hasDraft && statesMatch(state, SCENARIO_PRESETS[presetKey]));
    }
  }

  function setRetracted(message) {
    lastValidResult = null;
    for (const id of DERIVED_OUTPUT_IDS) {
      const node = el(id);
      if (node) node.textContent = '—';
    }
    const pill = el('statusPill');
    if (pill) {
      pill.textContent = t('statusInvalid');
      pill.dataset.status = 'error';
    }
    for (const id of ['barGrossFill', 'barTaxFill', 'barNetFill', 'barTopUpFill']) {
      const bar = el(id);
      if (bar) bar.style.width = '0%';
    }
    const msgEl = el('validationMsg');
    if (msgEl) {
      msgEl.textContent = message;
      msgEl.hidden = false;
    }
    if (el('policyNotice')) el('policyNotice').hidden = true;
    for (const id of ['copySummaryBtn', 'exportCsvBtn', 'printBtn', 'shareBtn']) {
      const btn = el(id);
      if (btn) btn.disabled = true;
    }
  }

  function errorMessageForReason(reason) {
    switch (reason) {
      case 'premature-without-flag': return t('errPrematureWithoutFlag');
      case 'premature-invalid-scheme': return t('errPrematureInvalidScheme');
      case 'premature-zero-duration': return t('errPrematureZeroDuration');
      case 'parents-weeks-zero': return t('errParentsWeeksZero');
      case 'unpaid-maternity-invalid-scheme': return t('errUnpaidInvalidScheme');
      case 'topup-requires-employee': return t('errTopUpRequiresEmp');
      case 'topup-exceeds-paid-weeks': return t('errTopUpExceedsPaid');
      case 'conflicting-benefit-year-and-date': return t('errConflictYearDate');
      default: return t('errInvalidInput');
    }
  }

  function prsiRouteLabel(route) {
    switch (route) {
      case 'EMP_E1_39W_12M': return 'Route E1 (≥39w paid / 12m)';
      case 'EMP_E2_39W_RTY': return 'Route E2 (≥39w career + ≥39w RTY)';
      case 'EMP_E3_26_26': return 'Route E3 (≥26w RTY + ≥26w RTY−1)';
      case 'CLASS_S_52W': return 'Route S1–S3 (≥52w Class S)';
      case 'CLASS_S_FORMER_EMP': return 'Route S4 (Class S former employee §48)';
      case 'DEEMED_61H': return 'Deemed PRSI (§61H same child)';
      default: return 'Ineligible (fails PRSI test)';
    }
  }

  function render() {
    syncControlsFromState();
    syncUndoButtons();

    if (storageCorruptError) {
      setRetracted(t('errCorruptStorage'));
      return { ok: false, actionsAllowed: false, snapshot: null };
    }
    if (activeHashError) {
      setRetracted(t('errInvalidHash'));
      return { ok: false, actionsAllowed: false, snapshot: null };
    }

    const res = evaluateRuntimeWithDrafts(state, drafts);
    if (!res.ok) {
      setRetracted(errorMessageForReason(res.reason));
      return { ok: false, actionsAllowed: false, snapshot: null };
    }

    lastValidResult = res;
    if (el('validationMsg')) {
      el('validationMsg').textContent = '';
      el('validationMsg').hidden = true;
    }
    for (const id of ['copySummaryBtn', 'exportCsvBtn', 'printBtn', 'shareBtn']) {
      const btn = el(id);
      if (btn) btn.disabled = false;
    }

    if (el('traceRuleVal')) el('traceRuleVal').textContent = `${res.snapshot.ruleSetId} · ${res.schemeMode}`;

    const pill = el('statusPill');
    const notice = el('policyNotice');
    const isMixedDeemed = !res.directPrsiEligible && res.parentsPrsiEligible && res.p1ParentsWeeks > 0 && res.schemeMode !== 'parents';

    if (isMixedDeemed) {
      pill.textContent = t('statusPartialDeemed');
      pill.dataset.status = 'info';
      if (notice) {
        notice.textContent = "Primary leave fails direct PRSI (€0.00 DSP), while Parent's Benefit qualifies via §61H deemed PRSI. Employer top-up is calculated per segment.";
        notice.hidden = false;
      }
    } else if (!res.primaryPrsiEligible && res.totalGrossDspCents === 0) {
      pill.textContent = t('statusIneligible');
      pill.dataset.status = 'warn';
      if (notice) {
        notice.textContent = 'PRSI contribution conditions are not met for this class/record (€0.00 DSP). Check Class S former-employee (§48) or Parent’s Benefit deemed PRSI (§61H) pathways.';
        notice.hidden = false;
      }
    } else if (res.prsiRoute === 'DEEMED_61H') {
      pill.textContent = t('statusDeemed');
      pill.dataset.status = 'info';
      if (notice) {
        notice.textContent = 'Qualified for Parent’s Benefit via deemed PRSI under Parent’s Leave & Benefit Act 2019 §29 / §61H (same child as Maternity/Paternity/Adoptive Benefit).';
        notice.hidden = false;
      }
    } else {
      pill.textContent = t('statusEligible');
      pill.dataset.status = 'ok';
      if (notice) {
        if (state.benefitYear === '2027') {
          notice.textContent = '2027 rate (€309/wk) takes effect from Monday 4 January 2027 (Social Welfare Bill 2026 signed 23 Dec 2026). Claims spanning Jan 2027 uprate on that Monday.';
          notice.hidden = false;
        } else if (state.prsiClass === 'S') {
          notice.textContent = 'Class S Self-Employed: Revenue does NOT issue a PAYE RPN. Declare DSP benefit via Self-Assessment (Form 11); USC & PRSI remain €0.00.';
          notice.hidden = false;
        } else {
          notice.textContent = '';
          notice.hidden = true;
        }
      }
    }

    el('heroTotalOut').textContent = fmtEurCents(res.totalNetDspCents);
    const subParts = [
      `${fmtEurCents(res.totalGrossDspCents)} gross DSP − ${fmtEurCents(res.totalIncomeTaxOnDspCents)} est. IT`,
      '€0.00 USC/PRSI'
    ];
    if (res.employerTopUpTotalGrossCents > 0) {
      subParts.push(`+${fmtEurCents(res.employerTopUpTotalGrossCents)} employer top-up (gross)`);
    }
    el('heroSubOut').textContent = subParts.join(' · ');

    const maxBar = Math.max(res.totalGrossDspCents, res.employerTopUpTotalGrossCents, 1);
    const pct = v => (maxBar > 0 ? `${Math.min(100, Math.max(0, (v / maxBar) * 100)).toFixed(1)}%` : '0%');
    el('barGrossVal').textContent = fmtEurCents(res.totalGrossDspCents);
    el('barTaxVal').textContent = fmtEurCents(res.totalIncomeTaxOnDspCents);
    el('barNetVal').textContent = fmtEurCents(res.totalNetDspCents);
    el('barTopUpVal').textContent = fmtEurCents(res.employerTopUpTotalGrossCents);
    el('barGrossFill').style.width = pct(res.totalGrossDspCents);
    el('barTaxFill').style.width = pct(res.totalIncomeTaxOnDspCents);
    el('barNetFill').style.width = pct(res.totalNetDspCents);
    el('barTopUpFill').style.width = pct(res.employerTopUpTotalGrossCents);

    if (isMixedDeemed) {
      const parTax = Number(CK.divRoundBigInt(BigInt(res.p1ParentsWeeklyDspCents) * BigInt(state.marginalTaxRatePct), 100n, 'HALF_UP'));
      const parNet = res.p1ParentsWeeklyDspCents - parTax;
      el('weeklyOut').textContent = `${fmtEurCents(0)} primary · ${fmtEurCents(res.p1ParentsWeeklyDspCents)} → ${fmtEurCents(parNet)} Parent's`;
      el('weeklySub').textContent = `Parent's −${fmtEurCents(parTax)}/wk est. IT (${state.marginalTaxRatePct}%) · €0 USC/PRSI`;
    } else {
      el('weeklyOut').textContent = `${fmtEurCents(res.p1WeeklyDspCents)} → ${fmtEurCents(res.p1WeeklyNetDspCents)}`;
      el('weeklySub').textContent = `−${fmtEurCents(res.p1WeeklyIncomeTaxCents)}/wk est. IT (${state.marginalTaxRatePct}%) · €0 USC/PRSI`;
    }

    const weeksLabel = state.schemeMode === 'household'
      ? `${res.householdPersonWeeks} person-wks${res.p1PrematureDays > 0 ? ` + ${res.p1PrematureDays}d` : ''}`
      : `${res.p1TotalPaidWeeks} wks${res.p1PrematureDays > 0 ? ` + ${res.p1PrematureDays}d` : ''}`;
    el('weeksOut').textContent = weeksLabel;
    const totalBenefitDays = (state.schemeMode === 'household' ? res.householdPersonWeeks : res.p1TotalPaidWeeks) * 6 + res.p1PrematureDays;
    el('weeksSub').textContent = state.schemeMode === 'household'
      ? `P1 ${res.p1TotalPaidWeeks}w · P2 ${res.p2TotalPaidWeeks}w · ${totalBenefitDays} Mon–Sat days`
      : `${totalBenefitDays} Mon–Sat days · ${res.unpaidMaternityWeeks}w unpaid`;

    if (res.taxChannel === 'PAYE_RPN_WEEK1' && res.rpnAnnualSrcopReductionCents > 0) {
      el('rpnOut').textContent = `−${fmtEurCents(res.rpnAnnualTaxCreditReductionCents)}/yr credits`;
      el('rpnSub').textContent = `SRCOP −${fmtEurCents(res.rpnAnnualSrcopReductionCents)}/yr (Week 1 RPN)`;
    } else if (res.taxChannel === 'SELF_ASSESSMENT_FORM11') {
      el('rpnOut').textContent = 'Self-Assessment (Form 11)';
      el('rpnSub').textContent = 'No PAYE RPN · declare annual DSP';
    } else {
      el('rpnOut').textContent = 'No RPN adjustment';
      el('rpnSub').textContent = '€0.00 DSP benefit';
    }

    el('topUpOut').textContent = fmtEurCents(res.employerTopUpTotalGrossCents);
    if (res.topUpPrimaryWeeks > 0 && res.topUpParentsWeeks > 0 && res.topUpPrimaryWeeklyCents !== res.topUpParentsWeeklyCents) {
      el('topUpSub').textContent = `${res.topUpPrimaryWeeks}w × ${fmtEurCents(res.topUpPrimaryWeeklyCents)} + ${res.topUpParentsWeeks}w × ${fmtEurCents(res.topUpParentsWeeklyCents)} = ${fmtEurCents(res.employerTopUpTotalGrossCents)}`;
    } else {
      el('topUpSub').textContent = res.employerTopUpTotalGrossCents > 0
        ? `${state.topUpWeeks}w × ${fmtEurCents(res.employerTopUpWeeklyCents)}/wk (PAYE+USC+PRSI)`
        : 'Optional employer policy';
    }

    el('prsiRouteOut').textContent = isMixedDeemed
      ? `Class ${state.prsiClass} · Primary fails PRSI · Parent's qualified (§61H deemed)`
      : `Class ${state.prsiClass} · ${prsiRouteLabel(res.prsiRoute)}`;
    el('subWeekOut').textContent = res.p1PrematureDays > 0
      ? `${res.p1PrematureDays} Mon–Sat day(s) → ${fmtEurCents(res.p1SubWeekDspCents)} (SWCA §47(8) nearest €0.10)`
      : 'None (€0.00)';
    el('taxSplitOut').textContent = `DSP ${fmtEurCents(res.totalGrossDspCents)} (PAYE only) · Top-Up ${fmtEurCents(res.employerTopUpTotalGrossCents)} (PAYE+USC+PRSI)`;
    el('yearDeltaOut').textContent = `${state.benefitYear} ${fmtEurCents(res.weeklyRateCents)}/wk (2025 €289 · 2026 €299 · 2027 €309)`;

    return { ok: true, actionsAllowed: true, snapshot: res.snapshot, result: res };
  }

  function buildSummaryText() {
    if (!lastValidResult) return '';
    const r = lastValidResult;
    return [
      `Ireland DSP Family Benefit (${r.snapshot.ruleSetId}, ${r.schemeMode})`,
      `PRSI Pathway: Class ${r.prsiClass} — ${prsiRouteLabel(r.prsiRoute)}`,
      `Paid Duration: ${r.schemeMode === 'household' ? `${r.householdPersonWeeks} person-weeks (P1 ${r.p1TotalPaidWeeks}w + P2 ${r.p2TotalPaidWeeks}w)` : `${r.p1TotalPaidWeeks} weeks`}${r.p1PrematureDays > 0 ? ` + ${r.p1PrematureDays} Mon–Sat day(s)` : ''}`,
      `Weekly DSP Rate: ${fmtEurCents(r.p1WeeklyDspCents)}/wk gross → ${fmtEurCents(r.p1WeeklyNetDspCents)}/wk net`,
      `Total Gross DSP: ${fmtEurCents(r.totalGrossDspCents)} (USC €0.00 · PRSI €0.00)`,
      `Est. Income Tax on DSP: ${fmtEurCents(r.totalIncomeTaxOnDspCents)} (${r.taxChannel})`,
      `Total Net DSP Benefit: ${fmtEurCents(r.totalNetDspCents)}`,
      `Employer Top-Up (Policy, Gross): ${fmtEurCents(r.employerTopUpTotalGrossCents)}`,
      `Combined Gross (DSP + Top-Up): ${fmtEurCents(r.combinedGrossWithTopUpCents)}`
    ].join('\n');
  }

  // Clean share URL: strips BOTH search AND hash!
  function buildCleanUrl() {
    if (!/^https?:$/.test(location.protocol)) return '';
    try {
      const u = new URL(location.href);
      u.search = '';
      u.hash = '';
      return u.toString();
    } catch {
      return `${location.origin}${location.pathname}`;
    }
  }

  async function copyTextSafe(text, successMsg) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        showToast(successMsg);
        return true;
      } catch { /* fallback below */ }
    }
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = typeof document.execCommand === 'function' ? document.execCommand('copy') : false;
      area.remove();
      showToast(ok ? successMsg : t('shareFailed'));
      return ok;
    } catch {
      showToast(t('shareFailed'));
      return false;
    }
  }

  function exportCsv() {
    if (!lastValidResult) return;
    const r = lastValidResult;
    const rows = [
      [{ kind: 'text', value: 'Metric' }, { kind: 'text', value: 'Value' }, { kind: 'text', value: 'Unit' }],
      [{ kind: 'text', value: 'Rule Set' }, { kind: 'text', value: r.snapshot.ruleSetId }, { kind: 'text', value: 'code' }],
      [{ kind: 'text', value: 'Scheme Mode' }, { kind: 'text', value: r.schemeMode }, { kind: 'text', value: 'mode' }],
      [{ kind: 'text', value: 'PRSI Pathway' }, { kind: 'text', value: `${r.prsiClass}:${r.prsiRoute}` }, { kind: 'text', value: 'status' }],
      [{ kind: 'text', value: 'Statutory Weekly Rate' }, { kind: 'validated-number', minor: BigInt(r.weeklyRateCents), digits: 2 }, { kind: 'text', value: 'EUR/wk' }],
      [{ kind: 'text', value: 'Premature Sub-Week Payment (SWCA s47(8))' }, { kind: 'validated-number', minor: BigInt(r.p1SubWeekDspCents), digits: 2 }, { kind: 'text', value: 'EUR' }],
      [{ kind: 'text', value: 'Total Gross DSP Benefit' }, { kind: 'validated-number', minor: BigInt(r.totalGrossDspCents), digits: 2 }, { kind: 'text', value: 'EUR' }],
      [{ kind: 'text', value: 'Est. Income Tax on DSP' }, { kind: 'validated-number', minor: BigInt(r.totalIncomeTaxOnDspCents), digits: 2 }, { kind: 'text', value: 'EUR' }],
      [{ kind: 'text', value: 'USC & PRSI on DSP Benefit' }, { kind: 'validated-number', minor: 0n, digits: 2 }, { kind: 'text', value: 'EUR' }],
      [{ kind: 'text', value: 'Total Net DSP Benefit' }, { kind: 'validated-number', minor: BigInt(r.totalNetDspCents), digits: 2 }, { kind: 'text', value: 'EUR' }],
      [{ kind: 'text', value: 'Revenue RPN Annual SRCOP Reduction' }, { kind: 'validated-number', minor: BigInt(r.rpnAnnualSrcopReductionCents), digits: 2 }, { kind: 'text', value: 'EUR/yr' }],
      [{ kind: 'text', value: 'Revenue RPN Annual Tax Credit Reduction' }, { kind: 'validated-number', minor: BigInt(r.rpnAnnualTaxCreditReductionCents), digits: 2 }, { kind: 'text', value: 'EUR/yr' }],
      [{ kind: 'text', value: 'Employer Top-Up Gross (Policy)' }, { kind: 'validated-number', minor: BigInt(r.employerTopUpTotalGrossCents), digits: 2 }, { kind: 'text', value: 'EUR' }],
      [{ kind: 'text', value: 'Combined Gross (DSP + Top-Up)' }, { kind: 'validated-number', minor: BigInt(r.combinedGrossWithTopUpCents), digits: 2 }, { kind: 'text', value: 'EUR' }]
    ];
    const csvText = CK.serializeCsvWithBom(rows);
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ie-maternity-benefit-${r.snapshot.ruleSetId}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(t('csvDownloaded'));
  }

  function commitStatePatch(patch, mergeKey = null) {
    clearHashErrorOnUserAction();
    state = { ...state, ...patch };
    historyStack.push({ state: { ...state }, drafts: { ...drafts } }, 'edit', { mergeKey });
    const out = render();
    if (out.ok && Object.keys(drafts).length === 0) saveStateIfOptIn();
  }

  function wireMoneyInput(domId, draftKey, stateKey, maxCents) {
    const inp = el(domId);
    if (!inp) return;
    inp.addEventListener('focus', () => { editingDomId = domId; });
    inp.addEventListener('input', e => {
      editingDomId = domId;
      clearHashErrorOnUserAction();
      const raw = e.target.value;
      const parsed = parseEurCentsStrict(raw, { min: 0, max: maxCents });
      if (parsed === null) {
        drafts = { ...drafts, [draftKey]: raw };
      } else {
        const nextDrafts = { ...drafts };
        delete nextDrafts[draftKey];
        drafts = nextDrafts;
        state = { ...state, [stateKey]: parsed };
      }
      historyStack.push({ state: { ...state }, drafts: { ...drafts } }, 'edit', { mergeKey: `in-${draftKey}` });
      const out = render();
      if (out.ok && Object.keys(drafts).length === 0) saveStateIfOptIn();
    });
    inp.addEventListener('blur', () => {
      if (editingDomId === domId) editingDomId = null;
      if (!Object.prototype.hasOwnProperty.call(drafts, draftKey)) {
        inp.value = formatCentsForInput(state[stateKey]);
      }
    });
  }

  function wireIntInput(domId, draftKey, stateKey, min, max) {
    const inp = el(domId);
    if (!inp) return;
    inp.addEventListener('focus', () => { editingDomId = domId; });
    inp.addEventListener('input', e => {
      editingDomId = domId;
      clearHashErrorOnUserAction();
      const raw = e.target.value;
      const parsed = parseIntStrict(raw, { min, max });
      if (parsed === null) {
        drafts = { ...drafts, [draftKey]: raw };
      } else {
        const nextDrafts = { ...drafts };
        delete nextDrafts[draftKey];
        drafts = nextDrafts;
        state = { ...state, [stateKey]: parsed };
      }
      historyStack.push({ state: { ...state }, drafts: { ...drafts } }, 'edit', { mergeKey: `in-${draftKey}` });
      const out = render();
      if (out.ok && Object.keys(drafts).length === 0) saveStateIfOptIn();
    });
    inp.addEventListener('blur', () => {
      if (editingDomId === domId) editingDomId = null;
      if (!Object.prototype.hasOwnProperty.call(drafts, draftKey)) {
        inp.value = String(state[stateKey]);
      }
    });
  }

  function wireEvents() {
    el('benefitYearIn')?.addEventListener('change', e => commitStatePatch({ benefitYear: e.target.value }, 'benefitYear'));
    el('schemeModeIn')?.addEventListener('change', e => {
      const nextMode = e.target.value;
      const patch = { schemeMode: nextMode };
      if (nextMode === 'parents' && state.parentsWeeks === 0) patch.parentsWeeks = 9;
      if (nextMode === 'paternity' || nextMode === 'parents') {
        patch.isPremature = '0';
        patch.prematureExtraWeeks = 0;
        patch.prematureExtraDays = 0;
        patch.unpaidMaternityWeeks = 0;
      }
      if (nextMode === 'household' && el('partnerDetails')) el('partnerDetails').open = true;
      commitStatePatch(patch, 'schemeMode');
    });
    el('prsiClassIn')?.addEventListener('change', e => {
      const nextClass = e.target.value;
      const patch = { prsiClass: nextClass };
      if ((nextClass === 'S' || nextClass === 'none') && state.topUpWeeks > 0) patch.topUpWeeks = 0;
      commitStatePatch(patch, 'prsiClass');
    });
    el('marginalTaxRateIn')?.addEventListener('change', e => commitStatePatch({ marginalTaxRatePct: e.target.value }, 'marginalTaxRatePct'));
    el('isPrematureIn')?.addEventListener('change', e => {
      const v = e.target.value;
      const patch = { isPremature: v };
      if (v === '1') {
        if (state.prematureExtraWeeks === 0 && state.prematureExtraDays === 0) patch.prematureExtraWeeks = 4;
        if (el('prematureDetails')) el('prematureDetails').open = true;
      } else {
        patch.prematureExtraWeeks = 0;
        patch.prematureExtraDays = 0;
      }
      commitStatePatch(patch, 'isPremature');
    });
    el('classSFormerEmployeeIn')?.addEventListener('change', e => commitStatePatch({ classSFormerEmployee: e.target.value }, 'classSFormerEmployee'));
    el('deemedParentsPrsiIn')?.addEventListener('change', e => commitStatePatch({ deemedParentsPrsi: e.target.value }, 'deemedParentsPrsi'));
    el('partnerPrsiEligibleIn')?.addEventListener('change', e => commitStatePatch({ partnerPrsiEligible: e.target.value }, 'partnerPrsiEligible'));
    el('partnerPaternityWeeksIn')?.addEventListener('change', e => commitStatePatch({ partnerPaternityWeeks: e.target.value }, 'partnerPaternityWeeks'));
    el('partnerTaxRateIn')?.addEventListener('change', e => commitStatePatch({ partnerTaxRatePct: e.target.value }, 'partnerTaxRatePct'));

    wireIntInput('maternityWeeksIn', 'maternityWeeks', 'maternityWeeks', 1, 26);
    wireIntInput('parentsWeeksIn', 'parentsWeeks', 'parentsWeeks', 0, 9);
    wireIntInput('unpaidMaternityWeeksIn', 'unpaidMaternityWeeks', 'unpaidMaternityWeeks', 0, 16);
    wireIntInput('prematureExtraWeeksIn', 'prematureExtraWeeks', 'prematureExtraWeeks', 0, 20);
    wireIntInput('prematureExtraDaysIn', 'prematureExtraDays', 'prematureExtraDays', 0, 5);
    wireMoneyInput('normalWeeklyGrossIn', 'normalWeeklyGrossEur', 'normalWeeklyGrossCents', MAX_WEEKLY_GROSS_CENTS);
    wireIntInput('topUpWeeksIn', 'topUpWeeks', 'topUpWeeks', 0, 55);
    wireIntInput('topUpTargetPctIn', 'topUpTargetPct', 'topUpTargetPct', 0, 100);
    wireIntInput('paidLast12MonthsIn', 'paidLast12Months', 'paidLast12Months', 0, 52);
    wireIntInput('paidSinceStartIn', 'paidSinceStart', 'paidSinceStart', 0, 2600);
    wireIntInput('paidOrCreditedRTYIn', 'paidOrCreditedRTY', 'paidOrCreditedRTY', 0, 52);
    wireIntInput('paidRTYIn', 'paidRTY', 'paidRTY', 0, 52);
    wireIntInput('paidRTYMinus1In', 'paidRTYMinus1', 'paidRTYMinus1', 0, 52);
    wireIntInput('paidClassSRTYIn', 'paidClassSRTY', 'paidClassSRTY', 0, 52);
    wireIntInput('partnerParentsWeeksIn', 'partnerParentsWeeks', 'partnerParentsWeeks', 0, 9);

    for (const [presetKey, btnId] of PRESET_BTN_MAP) {
      el(btnId)?.addEventListener('click', () => {
        editingDomId = null;
        clearHashErrorOnUserAction();
        drafts = {};
        state = { ...SCENARIO_PRESETS[presetKey] };
        if (state.topUpWeeks > 0 && el('topUpDetails')) el('topUpDetails').open = true;
        if (state.isPremature === '1' && el('prematureDetails')) el('prematureDetails').open = true;
        if (state.schemeMode === 'household' && el('partnerDetails')) el('partnerDetails').open = true;
        historyStack.push({ state: { ...state }, drafts: {} }, presetKey);
        const out = render();
        if (out.ok) saveStateIfOptIn();
      });
    }

    el('undoStepBtn')?.addEventListener('click', () => {
      const prev = historyStack.undo();
      if (!prev) return;
      editingDomId = null;
      state = { ...prev.state };
      drafts = { ...(prev.drafts || {}) };
      clearHashErrorOnUserAction();
      const out = render();
      if (out.ok && Object.keys(drafts).length === 0) saveStateIfOptIn();
    });

    el('redoStepBtn')?.addEventListener('click', () => {
      const next = historyStack.redo();
      if (!next) return;
      editingDomId = null;
      state = { ...next.state };
      drafts = { ...(next.drafts || {}) };
      clearHashErrorOnUserAction();
      const out = render();
      if (out.ok && Object.keys(drafts).length === 0) saveStateIfOptIn();
    });

    el('saveLocalBtn')?.addEventListener('click', () => {
      if (!storageOptIn) {
        const nextGen = newGenToken();
        try {
          localStorage.setItem(OPTIN_KEY, '1');
          localStorage.setItem(OPTIN_GEN_KEY, nextGen);
        } catch {
          // Rollback on initial QuotaExceededError!
          try {
            localStorage.removeItem(OPTIN_KEY);
            localStorage.removeItem(OPTIN_GEN_KEY);
          } catch {}
          storageOptIn = false;
          optInGen = null;
          el('saveLocalBtn').setAttribute('aria-pressed', 'false');
          showToast(t('toastQuotaFail'));
          return;
        }
        storageOptIn = true;
        optInGen = nextGen;
        el('saveLocalBtn').setAttribute('aria-pressed', 'true');
        if (storageBannerMode === 'conflict') updateStorageBanner('none');
        if (lastValidResult && lastValidResult.ok && !activeHashError && !storageCorruptError && Object.keys(drafts).length === 0) {
          const adapter = createGatedAdapter(optInGen);
          const w = adapter.writeV2(stateSchema.runtimeToV2(state));
          if (!w.ok && w.reason === 'quota-error') {
            try {
              localStorage.removeItem(OPTIN_KEY);
              localStorage.removeItem(OPTIN_GEN_KEY);
            } catch {}
            storageOptIn = false;
            optInGen = null;
            el('saveLocalBtn').setAttribute('aria-pressed', 'false');
            showToast(t('toastQuotaFail'));
            return;
          }
        }
      } else {
        // Generation-fenced opt-out: stale tab NEVER deletes newer-generation keys!
        let liveGen = null;
        try { liveGen = localStorage.getItem(OPTIN_GEN_KEY); } catch {}
        const sameGen = !liveGen || liveGen === optInGen;
        storageOptIn = false;
        optInGen = null;
        el('saveLocalBtn').setAttribute('aria-pressed', 'false');
        if (sameGen) {
          clearAllAppStorage();
        } else {
          updateStorageBanner('conflict');
        }
        clearAllHistory(state);
      }
    });

    el('shareIncludeScenarioBtn')?.addEventListener('click', () => {
      shareIncludeScenario = !shareIncludeScenario;
      el('shareIncludeScenarioBtn').setAttribute('aria-pressed', shareIncludeScenario ? 'true' : 'false');
    });

    if (el('shareBtn')) {
      el('shareBtn').onclick = async () => {
        if (!lastValidResult) return;
        const base = buildCleanUrl();
        const url = shareIncludeScenario && base ? `${base}${encodeScenarioHash(state)}` : base;
        const title = document.title;
        const payload = shareIncludeScenario
          ? (url ? { title, text: buildSummaryText(), url } : { title, text: buildSummaryText() })
          : (url ? { title, url } : { title });
        if (typeof navigator.share === 'function') {
          try {
            await navigator.share(payload);
            return;
          } catch (err) {
            if (err && err.name === 'AbortError') return;
          }
        }
        const fallback = shareIncludeScenario
          ? (url ? `${buildSummaryText()}\n${url}` : buildSummaryText())
          : (url || title);
        await copyTextSafe(fallback, t('shareCopied'));
      };
    }

    if (el('share')) {
      el('share').onclick = async () => {
        const cleanUrl = buildCleanUrl();
        const title = document.title;
        if (typeof navigator.share === 'function') {
          try {
            await navigator.share(cleanUrl ? { title, url: cleanUrl } : { title });
            return;
          } catch (err) {
            if (err && err.name === 'AbortError') return;
          }
        }
        await copyTextSafe(cleanUrl || title, t('shareCopied'));
      };
    }

    if (el('copySummaryBtn')) el('copySummaryBtn').onclick = () => copyTextSafe(buildSummaryText(), t('copied'));
    if (el('exportCsvBtn')) el('exportCsvBtn').onclick = () => exportCsv();
    if (el('printBtn')) el('printBtn').onclick = () => window.print();

    // Normal #resetBtn NEVER clears storageCorruptError!
    const doReset = () => {
      editingDomId = null;
      toastUndoSnapshot = { ...state };
      drafts = {};
      clearHashErrorOnUserAction();
      state = { ...DEFAULT_STATE };
      historyStack.push({ state: { ...state }, drafts: {} }, 'reset');
      const out = render();
      if (out.ok) saveStateIfOptIn();
      showToast(t('toastReset'), { withUndo: true });
    };
    el('resetBtn')?.addEventListener('click', doReset);
    el('errorReset')?.addEventListener('click', () => {
      if (el('errorBanner')) el('errorBanner').hidden = true;
      doReset();
    });

    el('undoBtn')?.addEventListener('click', () => {
      if (!toastUndoSnapshot) return;
      editingDomId = null;
      state = { ...toastUndoSnapshot };
      toastUndoSnapshot = null;
      drafts = {};
      historyStack.push({ state: { ...state }, drafts: {} }, 'undo-reset');
      const out = render();
      if (out.ok) saveStateIfOptIn();
    });

    const clearSaved = () => {
      editingDomId = null;
      storageOptIn = false;
      optInGen = null;
      storageCorruptError = false;
      corruptSeenGen = null;
      clearAllAppStorage();
      updateStorageBanner('none');
      drafts = {};
      clearHashErrorOnUserAction();
      state = { ...DEFAULT_STATE };
      clearAllHistory(state);
      render();
      showToast(t('toastSavedClear'));
    };
    el('clearSavedBtn')?.addEventListener('click', clearSaved);
    el('recoverStorageBtn')?.addEventListener('click', () => {
      // In 'conflict' mode, Dismiss hides banner WITHOUT deleting newer tab's keys!
      if (storageBannerMode === 'conflict') {
        updateStorageBanner('none');
        return;
      }
      // P1-02: Generation-fenced corrupt recovery — if another tab established a newer generation, do NOT delete it!
      let liveOpt = null;
      let liveGen = null;
      try {
        liveOpt = localStorage.getItem(OPTIN_KEY);
        liveGen = localStorage.getItem(OPTIN_GEN_KEY);
      } catch {}
      if (liveOpt === '1' && liveGen && liveGen !== corruptSeenGen) {
        editingDomId = null;
        storageOptIn = false;
        optInGen = null;
        storageCorruptError = false;
        corruptSeenGen = null;
        if (el('saveLocalBtn')) el('saveLocalBtn').setAttribute('aria-pressed', 'false');
        updateStorageBanner('none');
        drafts = {};
        clearHashErrorOnUserAction();
        state = { ...DEFAULT_STATE };
        clearAllHistory(state);
        render();
        return;
      }
      clearSaved();
    });

    el('help')?.addEventListener('click', () => {
      const dlg = el('helpDialog');
      if (dlg && typeof dlg.showModal === 'function') dlg.showModal();
    });
    el('closeHelpBtn')?.addEventListener('click', () => {
      const dlg = el('helpDialog');
      if (dlg && dlg.open && typeof dlg.close === 'function') dlg.close();
    });

    const grid = document.querySelector('.workbench-grid');
    for (const btn of document.querySelectorAll('.tab-btn')) {
      btn.addEventListener('click', () => {
        if (grid) grid.dataset.activeTab = btn.dataset.tab;
        for (const b of document.querySelectorAll('.tab-btn')) {
          b.classList.toggle('is-active', b === btn);
        }
      });
    }

    window.addEventListener('hashchange', () => {
      const status = parseScenarioHashStatus(location.hash);
      if (status.status === 'empty') {
        activeHashError = null;
        clearAllHistory(state);
        render();
      } else if (status.status === 'invalid') {
        activeHashError = status.reason || 'invalid-hash';
        clearAllHistory(state);
        render();
      } else if (status.status === 'valid' && status.state) {
        activeHashError = null;
        editingDomId = null;
        drafts = {};
        state = { ...status.state };
        clearAllHistory(state);
        render();
      }
    });

    let printSavedDetails = null;
    window.addEventListener('beforeprint', () => {
      if (printSavedDetails) return;
      const list = [...document.querySelectorAll('main details')];
      printSavedDetails = list.map(d => ({ el: d, open: d.open }));
      for (const d of list) d.open = true;
    });
    window.addEventListener('afterprint', () => {
      if (!printSavedDetails) return;
      for (const item of printSavedDetails) item.el.open = item.open;
      printSavedDetails = null;
    });

    window.addEventListener('error', () => { if (el('errorBanner')) el('errorBanner').hidden = false; });
    window.addEventListener('unhandledrejection', () => { if (el('errorBanner')) el('errorBanner').hidden = false; });
  }

  if (el('version') && typeof RELEASE === 'string') el('version').textContent = RELEASE;
  if (el('activeVersion') && typeof RELEASE === 'string') el('activeVersion').textContent = RELEASE;
  if (el('lawReview')) el('lawReview').hidden = !isLawReviewDue();

  wireEvents();
  render();
  globalThis.webAppCanReload = () => Object.keys(drafts).length === 0;
}

if (isNodeCjs) {
  module.exports = {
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
  };
}
})();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
