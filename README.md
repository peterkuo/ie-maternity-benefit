# Ireland Maternity, Paternity & Parent's Benefit Calculator (2026)

Offline-first, exact-BigInt calculator for **Ireland Department of Social Protection (DSP)** family leave benefits under **Budget 2026 (`€299.00/wk`, effective `2026-01-05`)**, with historical `2025` (`€289.00/wk`) and enacted `2027` (`€309.00/wk`, effective `2027-01-04`, Social Welfare Bill 2026 signed `2026-12-23`) scenario comparison.

## Features
- **All 3 Statutory DSP Family Schemes + Two-Parent Household Mode**:
  - **Maternity Benefit**: 26 weeks (`156` Mon–Sat benefit days) + premature baby extension (`Social Welfare Act 2017 §15`) with exact **`SWCA 2005 §47(8)` nearest-`€0.10` half-up sub-week rounding** + optional 16 weeks unpaid additional maternity leave.
  - **Paternity Benefit**: 2 consecutive weeks within 26 weeks of birth/placement (*Paternity Leave and Benefit Act 2016*).
  - **Parent's Benefit**: 9 weeks per parent within `104 weeks` of birth/placement (*Social Welfare (Miscellaneous Provisions) Act 2023 §7*, effective `2024-08-01`).
  - **Two-Parent Household Plan**: Up to 46 person-weeks combined (`35w` Parent 1 + `11w` Parent 2).
- **Full PRSI Eligibility Gates**: Class A/E/H employee routes (E1/E2/E3), Class S self-employed (52w + `SWCA §48` former-employee transition), and Parent's Benefit deemed PRSI (`2019 Act §29` / `§61H`).
- **Revenue Taxation Mechanics (`revenue.ie`)**: Explicitly exempt from **USC (`€0.00`)** and **PRSI (`€0.00`)**; estimates marginal Income Tax (`0%` / `20%` / `40%`), displays PAYE Week 1 RPN annualised SRCOP & Tax Credit reductions for employees vs Self-Assessment Form 11 for Class S.
- **Employer Top-Up Policy (Optional · Non-Statutory)**: Calculates gross top-up difference and clearly discloses PAYE-only DSP base vs PAYE + USC + PRSI employer top-up base.
- **100% Client-Side & Privacy-First**: Zero trackers, strict opt-in local storage, clean A4 print, CSV export, and self-contained offline HTML bundle.

## Verification
```bash
node tools/verify.mjs
node tools/smoke.mjs
```

## License
MIT License — see [LICENSE](./LICENSE).
