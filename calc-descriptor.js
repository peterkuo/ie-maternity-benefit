'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "ie-maternity-benefit",
  "revision": "1.1.0",
  "mode": "production",
  "templates": [
    "A",
    "D",
    "E"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "IE",
    "jurisdiction": "Ireland",
    "taxYear": 2026,
    "effectiveFrom": "2026-01-05",
    "effectiveTo": "2027-01-03",
    "reviewDue": "2027-01-04",
    "authority": "Oireachtas / Department of Social Protection (DSP) / Revenue Commissioners — SWCA 2005 Part 2 Ch. 9/11A/11B (§47(8), §48, §61H), Social Welfare Act 2017 §15, Social Welfare (Misc. Prov.) Act 2023 §7, Social Welfare Act 2025, Social Welfare Bill 2026 (signed 2026-12-23)",
    "officialUrl": "https://www.gov.ie/en/service/maternity-benefit/",
    "checkedAt": "2026-12-30",
    "timeZone": "Europe/Dublin",
    "sources": [
      "irishstatutebook.ie — Social Welfare Consolidation Act 2005 (No. 26 of 2005), Part 2 Ch. 9 Maternity Benefit (§47(8) nearest €0.10 sub-week rounding, §48 PRSI), Ch. 11A Paternity Benefit, Ch. 11B Parent's Benefit.",
      "irishstatutebook.ie — Paternity Leave and Benefit Act 2016 (No. 11 of 2016, §6 & §31), Social Welfare Act 2017 (No. 38 of 2017, §15 premature baseline), Parent's Leave and Benefit Act 2019 (No. 35 of 2019, §29 / §61H deemed PRSI), Family Leave and Misc. Provisions Act 2021 (§15 104-week window), Social Welfare (Misc. Provisions) Act 2023 (§7 9-week Parent's Benefit eff. 2024-08-01).",
      "irishstatutebook.ie / gov.ie — Social Welfare Act 2024 (No. 36, €289/wk eff. 2025-01-06), Social Welfare Act 2025 (No. 19) & SW19 2026 (€299/wk eff. 2026-01-05), Social Welfare Bill 2026 signed 2026-12-23 (€309/wk eff. 2027-01-04; review horizon 2028-01-02).",
      "revenue.ie — Taxation of Maternity, Paternity and Parent's Benefit (Income Tax taxable, USC & PRSI exempt; Week 1 RPN annualised ×52 reduction to SRCOP & Tax Credits for PAYE employees; Self-Assessment Form 11 for Class S; 2026 single SRCOP €44,000 @ 20%/40%)."
    ],
    "exclusions": [
      "Standard personal DSP rate only (€299/wk in 2026) — excludes dependant-adjusted Illness Benefit comparison (€254/wk + IQA + Child Support Payment €58/€78 where higher).",
      "Fixed-rate-year scenario estimator (2025 €289, 2026 €299, 2027 €309); claims crossing the first Monday of January automatically uprate in live DSP payroll.",
      "Excludes Adoptive Benefit, Health & Safety Benefit, EU/bilateral PRSI aggregation, full employer payroll USC/PRSI/pension deductions on top-ups, and year-end Revenue myAccount cumulative tax refund reconciliation."
    ],
    "assumptions": [
      "All arithmetic uses exact BigInt euro cents (no floats). Sub-week premature benefit days (1–5 Mon–Sat days) use SWCA 2005 §47(8) single-step rounding to nearest €0.10 (€0.05 up).",
      "PAYE RPN annualised SRCOP and Tax Credit reductions apply to PAYE employees (Classes A/E/H) on a Week 1 basis in Year 1 (Year 2 switches to cumulative); Class S self-employed claimants settle Income Tax via Self-Assessment.",
      "Employer top-up is a non-statutory, user-editable policy estimate; DSP benefit is PAYE-only (USC & PRSI exempt) while employer top-up is liable to PAYE + USC + PRSI."
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "ruleSets": [
    {
      "id": "ie-dsp-family-2025",
      "from": "2025-01-06",
      "toExclusive": "2026-01-05",
      "paramsRef": "ie2025"
    },
    {
      "id": "ie-dsp-family-2026",
      "from": "2026-01-05",
      "toExclusive": "2027-01-04",
      "paramsRef": "ie2026"
    },
    {
      "id": "ie-dsp-family-2027",
      "from": "2027-01-04",
      "toExclusive": "2028-01-03",
      "paramsRef": "ie2027"
    }
  ],
  "format": {
    "currency": "EUR",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "schemeMode",
      "type": "enum",
      "options": [
        "maternity",
        "paternity",
        "parents",
        "household"
      ],
      "default": "maternity",
      "privacy": "public",
      "required": true
    },
    {
      "id": "prsiClass",
      "type": "enum",
      "options": [
        "A",
        "E",
        "H",
        "S",
        "none"
      ],
      "default": "A",
      "privacy": "private",
      "required": true
    },
    {
      "id": "paidLast12Months",
      "type": "integer",
      "min": "0",
      "max": "52",
      "default": "52",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "paidSinceStart",
      "type": "integer",
      "min": "0",
      "max": "2600",
      "default": "104",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "paidOrCreditedRTY",
      "type": "integer",
      "min": "0",
      "max": "52",
      "default": "52",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "paidRTY",
      "type": "integer",
      "min": "0",
      "max": "52",
      "default": "52",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "paidRTYMinus1",
      "type": "integer",
      "min": "0",
      "max": "52",
      "default": "52",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "paidClassSRTY",
      "type": "integer",
      "min": "0",
      "max": "52",
      "default": "0",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "classSFormerEmployee",
      "type": "enum",
      "options": [
        "0",
        "1"
      ],
      "default": "0",
      "privacy": "private",
      "required": true
    },
    {
      "id": "deemedParentsPrsi",
      "type": "enum",
      "options": [
        "0",
        "1"
      ],
      "default": "0",
      "privacy": "private",
      "required": true
    },
    {
      "id": "maternityWeeks",
      "type": "integer",
      "min": "1",
      "max": "26",
      "default": "26",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "isPremature",
      "type": "enum",
      "options": [
        "0",
        "1"
      ],
      "default": "0",
      "privacy": "private",
      "required": true
    },
    {
      "id": "prematureExtraWeeks",
      "type": "integer",
      "min": "0",
      "max": "20",
      "default": "0",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "prematureExtraDays",
      "type": "integer",
      "min": "0",
      "max": "5",
      "default": "0",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "unpaidMaternityWeeks",
      "type": "integer",
      "min": "0",
      "max": "16",
      "default": "0",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "parentsWeeks",
      "type": "integer",
      "min": "0",
      "max": "9",
      "default": "0",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "marginalTaxRatePct",
      "type": "enum",
      "options": [
        "0",
        "20",
        "40"
      ],
      "default": "20",
      "privacy": "private",
      "required": true
    },
    {
      "id": "normalWeeklyGrossEur",
      "type": "money",
      "min": "0",
      "max": "5000000",
      "default": "900.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "topUpWeeks",
      "type": "integer",
      "min": "0",
      "max": "55",
      "default": "0",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "topUpTargetPct",
      "type": "integer",
      "min": "0",
      "max": "100",
      "default": "100",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "partnerPrsiEligible",
      "type": "enum",
      "options": [
        "1",
        "0"
      ],
      "default": "1",
      "privacy": "private",
      "required": true
    },
    {
      "id": "partnerPaternityWeeks",
      "type": "enum",
      "options": [
        "0",
        "2"
      ],
      "default": "2",
      "privacy": "private",
      "required": true
    },
    {
      "id": "partnerParentsWeeks",
      "type": "integer",
      "min": "0",
      "max": "9",
      "default": "9",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "partnerTaxRatePct",
      "type": "enum",
      "options": [
        "0",
        "20",
        "40"
      ],
      "default": "20",
      "privacy": "private",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "standardMaternity2026",
      "kind": "official",
      "values": {
        "schemeMode": "maternity",
        "prsiClass": "A",
        "paidLast12Months": "52",
        "paidSinceStart": "104",
        "paidOrCreditedRTY": "52",
        "paidRTY": "52",
        "paidRTYMinus1": "52",
        "paidClassSRTY": "0",
        "classSFormerEmployee": "0",
        "deemedParentsPrsi": "0",
        "maternityWeeks": "26",
        "isPremature": "0",
        "prematureExtraWeeks": "0",
        "prematureExtraDays": "0",
        "unpaidMaternityWeeks": "0",
        "parentsWeeks": "0",
        "marginalTaxRatePct": "20",
        "normalWeeklyGrossEur": "900.00",
        "topUpWeeks": "0",
        "topUpTargetPct": "100",
        "partnerPrsiEligible": "1",
        "partnerPaternityWeeks": "2",
        "partnerParentsWeeks": "9",
        "partnerTaxRatePct": "20"
      }
    },
    {
      "id": "maternityTopUp40",
      "kind": "official",
      "values": {
        "schemeMode": "maternity",
        "prsiClass": "A",
        "paidLast12Months": "52",
        "paidSinceStart": "104",
        "paidOrCreditedRTY": "52",
        "paidRTY": "52",
        "paidRTYMinus1": "52",
        "paidClassSRTY": "0",
        "classSFormerEmployee": "0",
        "deemedParentsPrsi": "0",
        "maternityWeeks": "26",
        "isPremature": "0",
        "prematureExtraWeeks": "0",
        "prematureExtraDays": "0",
        "unpaidMaternityWeeks": "0",
        "parentsWeeks": "0",
        "marginalTaxRatePct": "40",
        "normalWeeklyGrossEur": "1200.00",
        "topUpWeeks": "26",
        "topUpTargetPct": "100",
        "partnerPrsiEligible": "1",
        "partnerPaternityWeeks": "2",
        "partnerParentsWeeks": "9",
        "partnerTaxRatePct": "20"
      }
    },
    {
      "id": "premature6w2d",
      "kind": "official",
      "values": {
        "schemeMode": "maternity",
        "prsiClass": "A",
        "paidLast12Months": "52",
        "paidSinceStart": "104",
        "paidOrCreditedRTY": "52",
        "paidRTY": "52",
        "paidRTYMinus1": "52",
        "paidClassSRTY": "0",
        "classSFormerEmployee": "0",
        "deemedParentsPrsi": "0",
        "maternityWeeks": "26",
        "isPremature": "1",
        "prematureExtraWeeks": "6",
        "prematureExtraDays": "2",
        "unpaidMaternityWeeks": "0",
        "parentsWeeks": "0",
        "marginalTaxRatePct": "20",
        "normalWeeklyGrossEur": "900.00",
        "topUpWeeks": "0",
        "topUpTargetPct": "100",
        "partnerPrsiEligible": "1",
        "partnerPaternityWeeks": "2",
        "partnerParentsWeeks": "9",
        "partnerTaxRatePct": "20"
      }
    },
    {
      "id": "fullHousehold46w",
      "kind": "official",
      "values": {
        "schemeMode": "household",
        "prsiClass": "A",
        "paidLast12Months": "52",
        "paidSinceStart": "104",
        "paidOrCreditedRTY": "52",
        "paidRTY": "52",
        "paidRTYMinus1": "52",
        "paidClassSRTY": "0",
        "classSFormerEmployee": "0",
        "deemedParentsPrsi": "0",
        "maternityWeeks": "26",
        "isPremature": "0",
        "prematureExtraWeeks": "0",
        "prematureExtraDays": "0",
        "unpaidMaternityWeeks": "0",
        "parentsWeeks": "9",
        "marginalTaxRatePct": "20",
        "normalWeeklyGrossEur": "900.00",
        "topUpWeeks": "0",
        "topUpTargetPct": "100",
        "partnerPrsiEligible": "1",
        "partnerPaternityWeeks": "2",
        "partnerParentsWeeks": "9",
        "partnerTaxRatePct": "20"
      }
    }
  ],
  "params": {
    "ie2025": {
      "weeklyRateCents": "28900",
      "singleSrcopCents": "4400000",
      "maxWeeklyGrossCents": "5000000"
    },
    "ie2026": {
      "weeklyRateCents": "29900",
      "singleSrcopCents": "4400000",
      "maxWeeklyGrossCents": "5000000"
    },
    "ie2027": {
      "weeklyRateCents": "30900",
      "singleSrcopCents": "4400000",
      "maxWeeklyGrossCents": "5000000"
    }
  },
  "nodes": [
    {
      "id": "zero",
      "op": "const",
      "value": {
        "int": "0"
      }
    },
    {
      "id": "one",
      "op": "const",
      "value": {
        "int": "1"
      }
    },
    {
      "id": "two",
      "op": "const",
      "value": {
        "int": "2"
      }
    },
    {
      "id": "twenty",
      "op": "const",
      "value": {
        "int": "20"
      }
    },
    {
      "id": "forty",
      "op": "const",
      "value": {
        "int": "40"
      }
    },
    {
      "id": "isMaternity",
      "op": "logic.eq",
      "args": [
        "$in.schemeMode",
        "maternity"
      ]
    },
    {
      "id": "isPaternity",
      "op": "logic.eq",
      "args": [
        "$in.schemeMode",
        "paternity"
      ]
    },
    {
      "id": "isParents",
      "op": "logic.eq",
      "args": [
        "$in.schemeMode",
        "parents"
      ]
    },
    {
      "id": "isHousehold",
      "op": "logic.eq",
      "args": [
        "$in.schemeMode",
        "household"
      ]
    },
    {
      "id": "hasMaternityScheme",
      "op": "logic.or",
      "args": [
        "$n.isMaternity",
        "$n.isHousehold"
      ]
    },
    {
      "id": "isPrematureFlag",
      "op": "logic.eq",
      "args": [
        "$in.isPremature",
        "1"
      ]
    },
    {
      "id": "prematureTotalUnits",
      "op": "math.add",
      "args": [
        "$in.prematureExtraWeeks",
        "$in.prematureExtraDays"
      ]
    },
    {
      "id": "hasPrematureUnits",
      "op": "logic.gt",
      "args": [
        "$n.prematureTotalUnits",
        "0"
      ]
    },
    {
      "id": "notPrematureFlag",
      "op": "logic.not",
      "args": [
        "$n.isPrematureFlag"
      ]
    },
    {
      "id": "noPrematureUnits",
      "op": "logic.eq",
      "args": [
        "$n.prematureTotalUnits",
        "0"
      ]
    },
    {
      "id": "guardPrematureWithoutFlagBool",
      "op": "logic.or",
      "args": [
        "$n.isPrematureFlag",
        "$n.noPrematureUnits"
      ]
    },
    {
      "id": "guardPrematureWithoutFlagNum",
      "op": "logic.if",
      "args": [
        "$n.guardPrematureWithoutFlagBool",
        "$n.one",
        "$n.zero"
      ]
    },
    {
      "id": "guardPrematureWithoutFlag",
      "op": "round.clamp",
      "args": [
        "$n.guardPrematureWithoutFlagNum"
      ],
      "hardMin": "1",
      "hardMax": "1",
      "errorField": "prematureExtraWeeks"
    },
    {
      "id": "guardPrematureSchemeBool",
      "op": "logic.or",
      "args": [
        "$n.notPrematureFlag",
        "$n.hasMaternityScheme"
      ]
    },
    {
      "id": "guardPrematureSchemeNum",
      "op": "logic.if",
      "args": [
        "$n.guardPrematureSchemeBool",
        "$n.one",
        "$n.zero"
      ]
    },
    {
      "id": "guardPrematureScheme",
      "op": "round.clamp",
      "args": [
        "$n.guardPrematureSchemeNum"
      ],
      "hardMin": "1",
      "hardMax": "1",
      "errorField": "isPremature"
    },
    {
      "id": "guardPrematureDurationBool",
      "op": "logic.or",
      "args": [
        "$n.notPrematureFlag",
        "$n.hasPrematureUnits"
      ]
    },
    {
      "id": "guardPrematureDurationNum",
      "op": "logic.if",
      "args": [
        "$n.guardPrematureDurationBool",
        "$n.one",
        "$n.zero"
      ]
    },
    {
      "id": "guardPrematureDuration",
      "op": "round.clamp",
      "args": [
        "$n.guardPrematureDurationNum"
      ],
      "hardMin": "1",
      "hardMax": "1",
      "errorField": "prematureExtraWeeks"
    },
    {
      "id": "notParentsOnly",
      "op": "logic.not",
      "args": [
        "$n.isParents"
      ]
    },
    {
      "id": "parentsWeeksGt0",
      "op": "logic.gt",
      "args": [
        "$in.parentsWeeks",
        "0"
      ]
    },
    {
      "id": "guardParentsWeeksBool",
      "op": "logic.or",
      "args": [
        "$n.notParentsOnly",
        "$n.parentsWeeksGt0"
      ]
    },
    {
      "id": "guardParentsWeeksNum",
      "op": "logic.if",
      "args": [
        "$n.guardParentsWeeksBool",
        "$n.one",
        "$n.zero"
      ]
    },
    {
      "id": "guardParentsWeeks",
      "op": "round.clamp",
      "args": [
        "$n.guardParentsWeeksNum"
      ],
      "hardMin": "1",
      "hardMax": "1",
      "errorField": "parentsWeeks"
    },
    {
      "id": "unpaidZero",
      "op": "logic.eq",
      "args": [
        "$in.unpaidMaternityWeeks",
        "0"
      ]
    },
    {
      "id": "guardUnpaidSchemeBool",
      "op": "logic.or",
      "args": [
        "$n.hasMaternityScheme",
        "$n.unpaidZero"
      ]
    },
    {
      "id": "guardUnpaidSchemeNum",
      "op": "logic.if",
      "args": [
        "$n.guardUnpaidSchemeBool",
        "$n.one",
        "$n.zero"
      ]
    },
    {
      "id": "guardUnpaidScheme",
      "op": "round.clamp",
      "args": [
        "$n.guardUnpaidSchemeNum"
      ],
      "hardMin": "1",
      "hardMax": "1",
      "errorField": "unpaidMaternityWeeks"
    },
    {
      "id": "isClassA",
      "op": "logic.eq",
      "args": [
        "$in.prsiClass",
        "A"
      ]
    },
    {
      "id": "isClassE",
      "op": "logic.eq",
      "args": [
        "$in.prsiClass",
        "E"
      ]
    },
    {
      "id": "isClassH",
      "op": "logic.eq",
      "args": [
        "$in.prsiClass",
        "H"
      ]
    },
    {
      "id": "isClassS",
      "op": "logic.eq",
      "args": [
        "$in.prsiClass",
        "S"
      ]
    },
    {
      "id": "isEmployeeClassAE",
      "op": "logic.or",
      "args": [
        "$n.isClassA",
        "$n.isClassE"
      ]
    },
    {
      "id": "isEmployeeClass",
      "op": "logic.or",
      "args": [
        "$n.isEmployeeClassAE",
        "$n.isClassH"
      ]
    },
    {
      "id": "topUpZero",
      "op": "logic.eq",
      "args": [
        "$in.topUpWeeks",
        "0"
      ]
    },
    {
      "id": "guardTopUpEmpBool",
      "op": "logic.or",
      "args": [
        "$n.isEmployeeClass",
        "$n.topUpZero"
      ]
    },
    {
      "id": "guardTopUpEmpNum",
      "op": "logic.if",
      "args": [
        "$n.guardTopUpEmpBool",
        "$n.one",
        "$n.zero"
      ]
    },
    {
      "id": "guardTopUpEmp",
      "op": "round.clamp",
      "args": [
        "$n.guardTopUpEmpNum"
      ],
      "hardMin": "1",
      "hardMax": "1",
      "errorField": "topUpWeeks"
    },
    {
      "id": "routeE1",
      "op": "logic.gte",
      "args": [
        "$in.paidLast12Months",
        "39"
      ]
    },
    {
      "id": "e2Career",
      "op": "logic.gte",
      "args": [
        "$in.paidSinceStart",
        "39"
      ]
    },
    {
      "id": "e2Rty",
      "op": "logic.gte",
      "args": [
        "$in.paidOrCreditedRTY",
        "39"
      ]
    },
    {
      "id": "routeE2",
      "op": "logic.and",
      "args": [
        "$n.e2Career",
        "$n.e2Rty"
      ]
    },
    {
      "id": "e3Rty",
      "op": "logic.gte",
      "args": [
        "$in.paidRTY",
        "26"
      ]
    },
    {
      "id": "e3Prev",
      "op": "logic.gte",
      "args": [
        "$in.paidRTYMinus1",
        "26"
      ]
    },
    {
      "id": "routeE3",
      "op": "logic.and",
      "args": [
        "$n.e3Rty",
        "$n.e3Prev"
      ]
    },
    {
      "id": "empRoute12",
      "op": "logic.or",
      "args": [
        "$n.routeE1",
        "$n.routeE2"
      ]
    },
    {
      "id": "employeeRecordSatisfied",
      "op": "logic.or",
      "args": [
        "$n.empRoute12",
        "$n.routeE3"
      ]
    },
    {
      "id": "classSDirect",
      "op": "logic.gte",
      "args": [
        "$in.paidClassSRTY",
        "52"
      ]
    },
    {
      "id": "isFormerEmpFlag",
      "op": "logic.eq",
      "args": [
        "$in.classSFormerEmployee",
        "1"
      ]
    },
    {
      "id": "routeS4FormerEmp",
      "op": "logic.and",
      "args": [
        "$n.isFormerEmpFlag",
        "$n.employeeRecordSatisfied"
      ]
    },
    {
      "id": "classSRecordSatisfied",
      "op": "logic.or",
      "args": [
        "$n.classSDirect",
        "$n.routeS4FormerEmp"
      ]
    },
    {
      "id": "empQualified",
      "op": "logic.and",
      "args": [
        "$n.isEmployeeClass",
        "$n.employeeRecordSatisfied"
      ]
    },
    {
      "id": "selfEmpQualified",
      "op": "logic.and",
      "args": [
        "$n.isClassS",
        "$n.classSRecordSatisfied"
      ]
    },
    {
      "id": "directPrsiEligible",
      "op": "logic.or",
      "args": [
        "$n.empQualified",
        "$n.selfEmpQualified"
      ]
    },
    {
      "id": "deemedParentsFlag",
      "op": "logic.eq",
      "args": [
        "$in.deemedParentsPrsi",
        "1"
      ]
    },
    {
      "id": "parentsPrsiEligible",
      "op": "logic.or",
      "args": [
        "$n.directPrsiEligible",
        "$n.deemedParentsFlag"
      ]
    },
    {
      "id": "primaryPrsiEligible",
      "op": "logic.if",
      "args": [
        "$n.isParents",
        "$n.parentsPrsiEligible",
        "$n.directPrsiEligible"
      ]
    },
    {
      "id": "matBaseAndPremWeeks",
      "op": "math.add",
      "args": [
        "$in.maternityWeeks",
        "$in.prematureExtraWeeks"
      ]
    },
    {
      "id": "p1MaternityWeeks",
      "op": "logic.if",
      "args": [
        "$n.hasMaternityScheme",
        "$n.matBaseAndPremWeeks",
        "$n.zero"
      ]
    },
    {
      "id": "p1PaternityWeeks",
      "op": "logic.if",
      "args": [
        "$n.isPaternity",
        "$n.two",
        "$n.zero"
      ]
    },
    {
      "id": "p1ParentsWeeks",
      "op": "math.add",
      "args": [
        "$in.parentsWeeks",
        "0"
      ]
    },
    {
      "id": "p1PrimaryWeeksSum",
      "op": "math.add",
      "args": [
        "$n.p1MaternityWeeks",
        "$n.p1PaternityWeeks"
      ]
    },
    {
      "id": "p1TotalPaidWeeks",
      "op": "math.add",
      "args": [
        "$n.p1PrimaryWeeksSum",
        "$n.p1ParentsWeeks"
      ]
    },
    {
      "id": "guardTopUpCapBool",
      "op": "logic.lte",
      "args": [
        "$in.topUpWeeks",
        "$n.p1TotalPaidWeeks"
      ]
    },
    {
      "id": "guardTopUpCapNum",
      "op": "logic.if",
      "args": [
        "$n.guardTopUpCapBool",
        "$n.one",
        "$n.zero"
      ]
    },
    {
      "id": "guardTopUpCap",
      "op": "round.clamp",
      "args": [
        "$n.guardTopUpCapNum"
      ],
      "hardMin": "1",
      "hardMax": "1",
      "errorField": "topUpWeeks"
    },
    {
      "id": "p1PrematureDays",
      "op": "logic.if",
      "args": [
        "$n.hasMaternityScheme",
        "$in.prematureExtraDays",
        "$n.zero"
      ]
    },
    {
      "id": "subWeekTenths",
      "op": "math.mulDivRound",
      "args": [
        "$p.weeklyRateCents",
        "$n.p1PrematureDays",
        "60"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "subWeekRawCents",
      "op": "math.mul",
      "args": [
        "$n.subWeekTenths",
        "10"
      ]
    },
    {
      "id": "p1SubWeekDspCents",
      "op": "logic.if",
      "args": [
        "$n.directPrsiEligible",
        "$n.subWeekRawCents",
        "$n.zero"
      ]
    },
    {
      "id": "p1PrimaryFullWeekRaw",
      "op": "math.mul",
      "args": [
        "$n.p1PrimaryWeeksSum",
        "$p.weeklyRateCents"
      ]
    },
    {
      "id": "p1PrimaryDspCents",
      "op": "logic.if",
      "args": [
        "$n.directPrsiEligible",
        "$n.p1PrimaryFullWeekRaw",
        "$n.zero"
      ]
    },
    {
      "id": "p1ParentsRawCents",
      "op": "math.mul",
      "args": [
        "$n.p1ParentsWeeks",
        "$p.weeklyRateCents"
      ]
    },
    {
      "id": "p1ParentsDspCents",
      "op": "logic.if",
      "args": [
        "$n.parentsPrsiEligible",
        "$n.p1ParentsRawCents",
        "$n.zero"
      ]
    },
    {
      "id": "p1GrossStep1",
      "op": "math.add",
      "args": [
        "$n.p1PrimaryDspCents",
        "$n.p1SubWeekDspCents"
      ]
    },
    {
      "id": "p1GrossDspCents",
      "op": "math.add",
      "args": [
        "$n.p1GrossStep1",
        "$n.p1ParentsDspCents"
      ],
      "requires": [
        "$n.guardPrematureWithoutFlag",
        "$n.guardPrematureScheme",
        "$n.guardPrematureDuration",
        "$n.guardParentsWeeks",
        "$n.guardUnpaidScheme",
        "$n.guardTopUpEmp",
        "$n.guardTopUpCap"
      ]
    },
    {
      "id": "isTax40",
      "op": "logic.eq",
      "args": [
        "$in.marginalTaxRatePct",
        "40"
      ]
    },
    {
      "id": "isTax20",
      "op": "logic.eq",
      "args": [
        "$in.marginalTaxRatePct",
        "20"
      ]
    },
    {
      "id": "p1TaxPct20Or0",
      "op": "logic.if",
      "args": [
        "$n.isTax20",
        "$n.twenty",
        "$n.zero"
      ]
    },
    {
      "id": "p1TaxPctInt",
      "op": "logic.if",
      "args": [
        "$n.isTax40",
        "$n.forty",
        "$n.p1TaxPct20Or0"
      ]
    },
    {
      "id": "p1IncomeTaxOnDspCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.p1GrossDspCents",
        "$n.p1TaxPctInt",
        "100"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "p1NetDspCents",
      "op": "math.sub",
      "args": [
        "$n.p1GrossDspCents",
        "$n.p1IncomeTaxOnDspCents"
      ]
    },
    {
      "id": "weeklyRateOut",
      "op": "math.add",
      "args": [
        "$p.weeklyRateCents",
        "0"
      ]
    },
    {
      "id": "p1PrimaryWeeklyDspCents",
      "op": "logic.if",
      "args": [
        "$n.directPrsiEligible",
        "$n.weeklyRateOut",
        "$n.zero"
      ]
    },
    {
      "id": "p1ParentsWeeklyDspCents",
      "op": "logic.if",
      "args": [
        "$n.parentsPrsiEligible",
        "$n.weeklyRateOut",
        "$n.zero"
      ]
    },
    {
      "id": "p1WeeklyDspCents",
      "op": "logic.if",
      "args": [
        "$n.primaryPrsiEligible",
        "$n.weeklyRateOut",
        "$n.zero"
      ]
    },
    {
      "id": "p1WeeklyIncomeTaxCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.p1WeeklyDspCents",
        "$n.p1TaxPctInt",
        "100"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "p1WeeklyNetDspCents",
      "op": "math.sub",
      "args": [
        "$n.p1WeeklyDspCents",
        "$n.p1WeeklyIncomeTaxCents"
      ]
    },
    {
      "id": "anyP1DspPaid",
      "op": "logic.gt",
      "args": [
        "$n.p1GrossDspCents",
        "$n.zero"
      ]
    },
    {
      "id": "rpnApplies",
      "op": "logic.and",
      "args": [
        "$n.isEmployeeClass",
        "$n.anyP1DspPaid"
      ]
    },
    {
      "id": "annualisedRawCents",
      "op": "math.mul",
      "args": [
        "$p.weeklyRateCents",
        "52"
      ]
    },
    {
      "id": "rpnAnnualSrcopReductionCents",
      "op": "logic.if",
      "args": [
        "$n.rpnApplies",
        "$n.annualisedRawCents",
        "$n.zero"
      ]
    },
    {
      "id": "rpnAnnualCreditRawCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.annualisedRawCents",
        "20",
        "100"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "rpnAnnualTaxCreditReductionCents",
      "op": "logic.if",
      "args": [
        "$n.rpnApplies",
        "$n.rpnAnnualCreditRawCents",
        "$n.zero"
      ]
    },
    {
      "id": "targetWeeklyGrossCents",
      "op": "math.mulDivRound",
      "args": [
        "$in.normalWeeklyGrossEur",
        "$in.topUpTargetPct",
        "100"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "topUpPrimaryWeeks",
      "op": "math.min",
      "args": [
        "$in.topUpWeeks",
        "$n.p1PrimaryWeeksSum"
      ]
    },
    {
      "id": "topUpParentsWeeks",
      "op": "math.sub",
      "args": [
        "$in.topUpWeeks",
        "$n.topUpPrimaryWeeks"
      ]
    },
    {
      "id": "topUpPrimaryDiffRaw",
      "op": "math.sub",
      "args": [
        "$n.targetWeeklyGrossCents",
        "$n.p1PrimaryWeeklyDspCents"
      ]
    },
    {
      "id": "topUpPrimaryWeeklyCents",
      "op": "math.max",
      "args": [
        "$n.zero",
        "$n.topUpPrimaryDiffRaw"
      ]
    },
    {
      "id": "topUpParentsDiffRaw",
      "op": "math.sub",
      "args": [
        "$n.targetWeeklyGrossCents",
        "$n.p1ParentsWeeklyDspCents"
      ]
    },
    {
      "id": "topUpParentsWeeklyCents",
      "op": "math.max",
      "args": [
        "$n.zero",
        "$n.topUpParentsDiffRaw"
      ]
    },
    {
      "id": "topUpPrimaryTotalCents",
      "op": "math.mul",
      "args": [
        "$n.topUpPrimaryWeeks",
        "$n.topUpPrimaryWeeklyCents"
      ]
    },
    {
      "id": "topUpParentsTotalCents",
      "op": "math.mul",
      "args": [
        "$n.topUpParentsWeeks",
        "$n.topUpParentsWeeklyCents"
      ]
    },
    {
      "id": "employerTopUpTotalGrossCents",
      "op": "math.add",
      "args": [
        "$n.topUpPrimaryTotalCents",
        "$n.topUpParentsTotalCents"
      ]
    },
    {
      "id": "topUpSafeDenom",
      "op": "math.max",
      "args": [
        "$n.one",
        "$in.topUpWeeks"
      ]
    },
    {
      "id": "employerTopUpBlendedWeeklyCents",
      "op": "math.divRound",
      "args": [
        "$n.employerTopUpTotalGrossCents",
        "$n.topUpSafeDenom"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "hasTopUpWeeks",
      "op": "logic.gt",
      "args": [
        "$in.topUpWeeks",
        "$n.zero"
      ]
    },
    {
      "id": "employerTopUpWeeklyCents",
      "op": "logic.if",
      "args": [
        "$n.hasTopUpWeeks",
        "$n.employerTopUpBlendedWeeklyCents",
        "$n.topUpPrimaryWeeklyCents"
      ]
    },
    {
      "id": "p2EligFlag",
      "op": "logic.eq",
      "args": [
        "$in.partnerPrsiEligible",
        "1"
      ]
    },
    {
      "id": "p2Active",
      "op": "logic.and",
      "args": [
        "$n.isHousehold",
        "$n.p2EligFlag"
      ]
    },
    {
      "id": "p2PatIs2",
      "op": "logic.eq",
      "args": [
        "$in.partnerPaternityWeeks",
        "2"
      ]
    },
    {
      "id": "p2PatWeeksRaw",
      "op": "logic.if",
      "args": [
        "$n.p2PatIs2",
        "$n.two",
        "$n.zero"
      ]
    },
    {
      "id": "p2WeeksRaw",
      "op": "math.add",
      "args": [
        "$n.p2PatWeeksRaw",
        "$in.partnerParentsWeeks"
      ]
    },
    {
      "id": "p2TotalPaidWeeks",
      "op": "logic.if",
      "args": [
        "$n.isHousehold",
        "$n.p2WeeksRaw",
        "$n.zero"
      ]
    },
    {
      "id": "p2GrossRawCents",
      "op": "math.mul",
      "args": [
        "$n.p2TotalPaidWeeks",
        "$p.weeklyRateCents"
      ]
    },
    {
      "id": "p2GrossDspCents",
      "op": "logic.if",
      "args": [
        "$n.p2Active",
        "$n.p2GrossRawCents",
        "$n.zero"
      ]
    },
    {
      "id": "p2Tax40",
      "op": "logic.eq",
      "args": [
        "$in.partnerTaxRatePct",
        "40"
      ]
    },
    {
      "id": "p2Tax20",
      "op": "logic.eq",
      "args": [
        "$in.partnerTaxRatePct",
        "20"
      ]
    },
    {
      "id": "p2TaxPct20Or0",
      "op": "logic.if",
      "args": [
        "$n.p2Tax20",
        "$n.twenty",
        "$n.zero"
      ]
    },
    {
      "id": "p2TaxPctInt",
      "op": "logic.if",
      "args": [
        "$n.p2Tax40",
        "$n.forty",
        "$n.p2TaxPct20Or0"
      ]
    },
    {
      "id": "p2IncomeTaxOnDspCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.p2GrossDspCents",
        "$n.p2TaxPctInt",
        "100"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "p2NetDspCents",
      "op": "math.sub",
      "args": [
        "$n.p2GrossDspCents",
        "$n.p2IncomeTaxOnDspCents"
      ]
    },
    {
      "id": "householdPersonWeeks",
      "op": "math.add",
      "args": [
        "$n.p1TotalPaidWeeks",
        "$n.p2TotalPaidWeeks"
      ]
    },
    {
      "id": "totalGrossDspCents",
      "op": "math.add",
      "args": [
        "$n.p1GrossDspCents",
        "$n.p2GrossDspCents"
      ]
    },
    {
      "id": "totalIncomeTaxOnDspCents",
      "op": "math.add",
      "args": [
        "$n.p1IncomeTaxOnDspCents",
        "$n.p2IncomeTaxOnDspCents"
      ]
    },
    {
      "id": "totalNetDspCents",
      "op": "math.add",
      "args": [
        "$n.p1NetDspCents",
        "$n.p2NetDspCents"
      ]
    },
    {
      "id": "combinedGrossWithTopUpCents",
      "op": "math.add",
      "args": [
        "$n.totalGrossDspCents",
        "$n.employerTopUpTotalGrossCents"
      ]
    },
    {
      "id": "uscPrsiOnDspCents",
      "op": "const",
      "value": {
        "int": "0"
      }
    }
  ],
  "outputs": [
    {
      "id": "weeklyRateCents",
      "ref": "$n.weeklyRateOut",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "directPrsiEligible",
      "ref": "$n.directPrsiEligible",
      "type": "boolean",
      "role": "secondary"
    },
    {
      "id": "parentsPrsiEligible",
      "ref": "$n.parentsPrsiEligible",
      "type": "boolean",
      "role": "secondary"
    },
    {
      "id": "primaryPrsiEligible",
      "ref": "$n.primaryPrsiEligible",
      "type": "boolean",
      "role": "secondary"
    },
    {
      "id": "p1MaternityWeeks",
      "ref": "$n.p1MaternityWeeks",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "p1PaternityWeeks",
      "ref": "$n.p1PaternityWeeks",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "p1ParentsWeeks",
      "ref": "$n.p1ParentsWeeks",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "p1TotalPaidWeeks",
      "ref": "$n.p1TotalPaidWeeks",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "p1PrematureDays",
      "ref": "$n.p1PrematureDays",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "p1SubWeekDspCents",
      "ref": "$n.p1SubWeekDspCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "p1WeeklyDspCents",
      "ref": "$n.p1WeeklyDspCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "p1WeeklyIncomeTaxCents",
      "ref": "$n.p1WeeklyIncomeTaxCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "p1WeeklyNetDspCents",
      "ref": "$n.p1WeeklyNetDspCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "p1GrossDspCents",
      "ref": "$n.p1GrossDspCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "p1IncomeTaxOnDspCents",
      "ref": "$n.p1IncomeTaxOnDspCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "p1NetDspCents",
      "ref": "$n.p1NetDspCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "rpnAnnualSrcopReductionCents",
      "ref": "$n.rpnAnnualSrcopReductionCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "rpnAnnualTaxCreditReductionCents",
      "ref": "$n.rpnAnnualTaxCreditReductionCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "employerTopUpWeeklyCents",
      "ref": "$n.employerTopUpWeeklyCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "employerTopUpTotalGrossCents",
      "ref": "$n.employerTopUpTotalGrossCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "p2TotalPaidWeeks",
      "ref": "$n.p2TotalPaidWeeks",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "p2GrossDspCents",
      "ref": "$n.p2GrossDspCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "p2IncomeTaxOnDspCents",
      "ref": "$n.p2IncomeTaxOnDspCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "p2NetDspCents",
      "ref": "$n.p2NetDspCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "householdPersonWeeks",
      "ref": "$n.householdPersonWeeks",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "totalGrossDspCents",
      "ref": "$n.totalGrossDspCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "totalIncomeTaxOnDspCents",
      "ref": "$n.totalIncomeTaxOnDspCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "totalNetDspCents",
      "ref": "$n.totalNetDspCents",
      "type": "money",
      "role": "primary"
    },
    {
      "id": "combinedGrossWithTopUpCents",
      "ref": "$n.combinedGrossWithTopUpCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "uscPrsiOnDspCents",
      "ref": "$n.uscPrsiOnDspCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "p1PrimaryWeeklyDspCents",
      "ref": "$n.p1PrimaryWeeklyDspCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "p1ParentsWeeklyDspCents",
      "ref": "$n.p1ParentsWeeklyDspCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "topUpPrimaryWeeks",
      "ref": "$n.topUpPrimaryWeeks",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "topUpParentsWeeks",
      "ref": "$n.topUpParentsWeeks",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "topUpPrimaryWeeklyCents",
      "ref": "$n.topUpPrimaryWeeklyCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "topUpParentsWeeklyCents",
      "ref": "$n.topUpParentsWeeklyCents",
      "type": "money",
      "role": "secondary"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "kpi",
        "refs": [
          "totalNetDspCents",
          "totalGrossDspCents",
          "totalIncomeTaxOnDspCents",
          "employerTopUpTotalGrossCents"
        ]
      },
      {
        "type": "compare"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "result",
      "input",
      "detail"
    ]
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "ie-01-std-mat-2026-20pct",
      "ie-02-std-mat-2026-0pct",
      "ie-03-mat-40pct-topup-100",
      "ie-04-premature-6w-2d-2026",
      "ie-05-subweek-1d-2026",
      "ie-06-subweek-3d-2026",
      "ie-07-subweek-4d-2026",
      "ie-08-subweek-5d-2026",
      "ie-09-subweek-1d-2025",
      "ie-10-subweek-4d-2025",
      "ie-11-subweek-1d-2027",
      "ie-12-subweek-5d-2027",
      "ie-13-paternity-parents-class-s-40pct",
      "ie-14-paternity-only-2w-2026",
      "ie-15-parents-only-9w-2026",
      "ie-16-parents-deemed-61h",
      "ie-17-class-s-former-employee-s48",
      "ie-18-household-46w-2026",
      "ie-19-household-mixed-tax-20-40",
      "ie-20-household-partner-ineligible",
      "ie-21-prsi-emp-route-e2",
      "ie-22-prsi-emp-route-e3",
      "ie-23-prsi-emp-ineligible",
      "ie-24-prsi-class-s-51-fail",
      "ie-25-prsi-non-qualifying-class",
      "ie-26-rate-2025-historical",
      "ie-27-rate-2026-exact-monday",
      "ie-28-rate-2027-exact-monday",
      "ie-29-topup-80pct-partial-12w",
      "ie-30-topup-below-dsp-floor-zero",
      "ie-31-mixed-direct-fail-deemed-parents-topup"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
