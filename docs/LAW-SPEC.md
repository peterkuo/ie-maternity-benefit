# LAW-SPEC — `ie-maternity-benefit` (`Ireland` `2026`)

> **Truth-First Constitution (R274 r3 #3431 生效)**：
> 1. **沒有經過查核的真實知識規格，不開發。**（寫任何 `descriptor.json`、`calc.js`、`app.js` 或 Oracle 之前，必須先完成本文件並通過 R0 獨立雙核。）
> 2. **沒有確認真實依據的變動，不修改既有計算規則。**（凡例行巡檢或外界回報異動，必先走「變更核實閘門」確認是否為已生效修法；只要確認本文件不合現況，即使舊自動化測試全綠，App 也必須連動修改。）
> 3. **Oracle 必須獨立推導自一次官方法源**，禁止從 `descriptor.json` 或程式執行結果反推標準答案。

---

## 1. Metadata & Effective Window

- **App Slug**: `ie-maternity-benefit`
- **Primary Model / Region**: `M05` (L2) · `IE` (`timeZone`: `Europe/Dublin`)
- **Active Law Window**: `2026-01-05` to `2027-01-03` (`reviewDue`: `2027-01-04`)
  - *Fixed-Rate-Year Scenario Estimator*: Supports selectable fixed-rate-year scenarios for **`2026`** (Default Active: `€299.00/wk`, `2026-01-05`–`2027-01-03`), **`2025`** (Historical: `€289.00/wk`, `2025-01-06`–`2026-01-04`), and **`2027`** (Enacted Future-Scheduled: `€309.00/wk`, effective `2027-01-04` per Social Welfare Bill 2026 signed by the President on `2026-12-23`; review horizon `2028-01-02`). Claims spanning the first Monday of January automatically transition to the new weekly rate from that Monday in live DSP payroll; v1.0 evaluates a single selected rate year cleanly and explicitly discloses cross-year Monday rate transitions.
- **R0 Status**: `R0-VERIFIED` · Checked At: `2026-12-30`
- **Rule pin**:
  - `ie-dsp-family-2026` (`v2026.01.05`, in-force `2026-01-05`–`2027-01-03`, SWCA 2005 Part 2 Ch. 9/11A/11B + Social Welfare Act 2025 + SW19 2026): Standard personal weekly rate **`€299.00/wk`** across Maternity Benefit (**26 weeks / 156 Mon–Sat benefit days**), Paternity Benefit (**2 weeks / 12 days**), and Parent's Benefit (**9 weeks / 54 days** per parent, effective `2024-08-01` under Social Welfare (Miscellaneous Provisions) Act 2023 §7).
  - `ie-dsp-family-2025` (`v2025.01.06`, historical `2025-01-06`–`2026-01-04`, Social Welfare Act 2024): Standard personal weekly rate **`€289.00/wk`**.
  - `ie-dsp-family-2027` (`v2027.01.04`, enacted-future-scheduled `2027-01-04`–`2028-01-02`, Social Welfare Bill 2026 signed `2026-12-23`): Standard personal weekly rate **`€309.00/wk`**.
  - Exact sub-week rounding (`SWCA 2005 §47(8)`): Daily rate = `weeklyRate / 6` (Mon–Sat 6-day benefit week, Sundays excluded); total sub-week payment for `1..5` extra days rounds **once** to the **nearest `€0.10` (`€0.05` rounds UP)** — e.g., at `€299/wk`: `1d = €49.80`, `2d = €99.70`, `3d = €149.50`, `4d = €199.30`, `5d = €249.20`.
  - Premature baby extension (`Social Welfare Act 2017 §15`): Statutory baseline is **the end of the week in which EDD falls minus 2 weeks** (NOT `EDD - 14 days` or a 37-week heuristic), extending paid Maternity Benefit by the exact weeks and Mon–Sat benefit days (`extraPrematureWeeks` + `extraPrematureDays: 0..5`) between actual date of birth and that statutory baseline.
  - PRSI pathways (`SWCA 2005 §48`, `2016 Act §31`, `2019 Act §29` / `§61H(1)(b)(ii)` & `§61H(2)`): Includes Class A/E/H employee routes (E1/E2/E3), Class S self-employed routes (S1/S2/S3), **Class S former-employee prior Class A/E/H record pathway**, and **deemed Parent's Benefit PRSI qualification** where the parent already qualified for Maternity, Paternity, or Adoptive Benefit for the same child.
  - Revenue taxation (`revenue.ie`): Maternity, Paternity, and Parent's Benefit are **EXEMPT from USC and PRSI (`0%`)** and **SUBJECT to Income Tax** (`20%` standard / `40%` higher; 2026 single SRCOP `€44,000`). For PAYE employees, Revenue collects Income Tax via an annualised (`× 52`) reduction to annual Tax Credits (`20% × annualised`; note Revenue's `€3,109` rounded display vs exact `€3,109.60` for `€299/wk`) and SRCOP (`€15,548/yr`) on a **Week 1 RPN basis** during Year 1 (claims continuing into Year 2 switch to cumulative basis). Pure Class S self-employed claimants declare and pay Income Tax via Self-Assessment (Form 11), NOT via PAYE RPN.
  - Scope exclusions: Dependant-adjusted Illness Benefit comparison rate (`€254/wk` personal + IQA + Child Support Payment `€58/wk` under 12 / `€78/wk` 12+ where higher than `€299/wk`), Adoptive Benefit, Health and Safety Benefit, EU/bilateral PRSI contribution aggregation, cross-year automatic Monday rate splitting across January upratings, full payroll USC/PRSI/pension net-pay deductions on employer top-ups (only the USC/PRSI-liable top-up base vs USC/PRSI-exempt DSP base and estimated Income Tax on DSP benefit are computed), and tax-year-end cumulative refund reconciliation via Revenue `myAccount` are explicitly out of scope with official DSP / Revenue referrals.
  - Refuse calculation and retract outputs on negative/non-numeric inputs, unsupported benefit years, invalid PRSI class, or cross-field contradictions (e.g., `prematureExtraWeeks > 0` or `prematureExtraDays > 0` when `isPremature === false` or on Paternity/Parent's-only mode, `topUpWeeks > totalPaidWeeks`, or `leaveWeeks` exceeding statutory scheme cap).
- **Review**: Independently audited against Irish primary legislation (`irishstatutebook.ie`), Department of Social Protection (`gov.ie` & SW19 2026), Revenue Commissioners (`revenue.ie`), and Citizens Information (`citizensinformation.ie`) + Codex R0 dual-audit (`01a2c757-3e97-7723-9ab5-db4da0ca5f8d`). Employer contractual top-up is explicitly separated as a user-configurable employer policy assumption, not a statutory entitlement.

---

## 2. Official Primary Sources（一次官方法源）

| # | Authority / Statute / Gazette | Effective Window | Status | Official URL |
|---|---|---|---|---|
| S1 | Oireachtas — *Social Welfare Consolidation Act 2005* (No. 26 of 2005), Part 2 s. 39 & Chapter 9 (Maternity Benefit, ss. 47–53, incl. §47(8) nearest `€0.10` rounding & §48 PRSI / former-employee Class S), Chapter 11A (Paternity Benefit), Chapter 11B (Parent's Benefit) | `2005-12-01` – `2027-01-03` | `in-force` | https://www.irishstatutebook.ie/eli/2005/act/26/enacted/en/html |
| S2 | Oireachtas — *Paternity Leave and Benefit Act 2016* (No. 11 of 2016), §6 & §31 — inserts Chapter 11A Paternity Benefit (2 weeks within 26-week start window; 28-week completion cap for self-employed; Class S former-employee PRSI pathway) | `2016-09-01` – `2027-01-03` | `in-force` | https://www.irishstatutebook.ie/eli/2016/act/11/enacted/en/html |
| S3 | Oireachtas — *Social Welfare Act 2017* (No. 38 of 2017), §15 — premature baby extension baseline defined as **end of the week in which EDD falls minus 2 weeks** | `2017-10-01` – `2027-01-03` | `in-force` | https://www.irishstatutebook.ie/eli/2017/act/38/section/15/enacted/en/html |
| S4 | Oireachtas — *Parent's Leave and Benefit Act 2019* (No. 35 of 2019), §29 — inserts Chapter 11B Parent's Benefit, incl. `§61H(1)(b)(ii)` & `§61H(2)` deemed PRSI satisfaction from Maternity/Paternity/Adoptive Benefit for the same child | `2019-11-01` – `2027-01-03` | `in-force` | https://www.irishstatutebook.ie/eli/2019/act/35/section/29/enacted/en/html |
| S5 | Oireachtas — *Family Leave and Miscellaneous Provisions Act 2021* (No. 4 of 2021), §15 — sets Parent's Benefit statutory eligibility window to **`104 weeks`** (2 years) from birth/placement | `2021-04-01` – `2027-01-03` | `in-force` | https://www.irishstatutebook.ie/eli/2021/act/4/section/15/enacted/en/html |
| S6 | Oireachtas — *Social Welfare (Miscellaneous Provisions) Act 2023* (No. 37 of 2023), §7 — extends Parent's Benefit from 7 weeks to **9 weeks** per parent effective `2024-08-01` | `2024-08-01` – `2027-01-03` | `in-force` | https://www.irishstatutebook.ie/eli/2023/act/37/section/7/enacted/en/html |
| S7 | Oireachtas — *Social Welfare Act 2024* (No. 36 of 2024: `https://www.irishstatutebook.ie/eli/2024/act/36/enacted/en/pdf`, `€289/wk` eff. `2025-01-06`), *Social Welfare Act 2025* (No. 19 of 2025: `€299/wk` eff. `2026-01-05`), & *Social Welfare Bill 2026* (signed by President `2026-12-23`, `€309/wk` eff. `2027-01-04`; review horizon `2028-01-02`) | `2025-01-06` – `2028-01-02` | `in-force` | https://www.irishstatutebook.ie/eli/2025/act/19/enacted/en/pdf |
| S8 | Department of Social Protection (`gov.ie`) — *Maternity Benefit*, *Paternity Benefit*, *Parent's Benefit*, and *SW19 Social Welfare Rates of Payment 2026* (`€299/wk` from `2026-01-05`, 26w/156d Mon–Sat week, PRSI Class A/E/H/S conditions, premature extension) | `2026-01-05` – `2027-01-03` | `in-force` | https://www.gov.ie/en/service/maternity-benefit/ |
| S9 | Department of Social Protection (`gov.ie`) — *Paternity Benefit* & *Parent's Benefit* (`€299/wk` from `2026-01-05`, 2w Paternity / 9w Parent's per parent) | `2026-01-05` – `2027-01-03` | `in-force` | https://www.gov.ie/en/service/parents-benefit/ |
| S10 | Revenue Commissioners (`revenue.ie`) — *Taxation of Maternity Benefit, Paternity Benefit, Parent's Benefit, Adoptive Benefit and Health and Safety Benefit* & *Calculating your Income Tax* (PAYE Income Tax taxable, USC & PRSI exempt; Week 1 RPN annualised `× 52` adjustment for PAYE employees; Year 2 cumulative basis; Self-Assessment for Class S; 2026 single SRCOP `€44,000` @ `20%` / `40%`) | `2026-01-01` – `2026-12-31` | `in-force` | https://www.revenue.ie/en/jobs-and-pensions/taxation-of-maternity-benefit.aspx |
| S11 | Citizens Information (`citizensinformation.ie`) — *Maternity Benefit* (Budget 2026 `€299/wk` eff. `2026-01-05`, Budget 2025 `€289/wk`, Budget 2027 `€309/wk` eff. `2027-01-04`, Illness Benefit dependant comparison rule, 16w unpaid additional maternity leave) | `2026-01-05` – `2027-01-03` | `in-force` | https://www.citizensinformation.ie/en/social-welfare/families-and-children/maternity-benefit/ |

---

## 3. Statutory Parameters, Tables & Calculation Semantics

### 3.1 Parameters & Thresholds

| Parameter | `2025` (Historical) | `2026` (Default Active) | `2027` (Enacted Future-Scheduled) | Statutory Basis |
|---|---|---|---|---|
| **Effective Window** | `2025-01-06` to `2026-01-04` | `2026-01-05` to `2027-01-03` | `2027-01-04` to `2028-01-02` *(review horizon)* | S7, S8, S11 |
| **Standard Weekly Rate (Maternity / Paternity / Parent's)** | `€289.00/wk` | **`€299.00/wk`** | `€309.00/wk` | S1, S7, S8, S9, S11 |
| **DSP Benefit Week & Sub-Week Rounding** | `6 days/wk` (Mon–Sat); total sub-week payment rounded once to nearest `€0.10` (`€0.05` up) | `6 days/wk` (Mon–Sat); total sub-week payment rounded once to nearest `€0.10` (`€0.05` up) | `6 days/wk` (Mon–Sat); total sub-week payment rounded once to nearest `€0.10` (`€0.05` up) | S1 (`§47(8)`), S8 |
| **Sub-Week Payment Table (`1d..5d`)** | `€48.20 / €96.30 / €144.50 / €192.70 / €240.80` | **`€49.80 / €99.70 / €149.50 / €199.30 / €249.20`** | `€51.50 / €103.00 / €154.50 / €206.00 / €257.50` | S1 (`§47(8)`) |
| **Maternity Benefit Standard Duration** | `26 weeks` (`156 days`) | `26 weeks` (`156 days`) | `26 weeks` (`156 days`) | S1 (Ch. 9), S8 |
| **Unpaid Additional Maternity Leave** | Up to `16 weeks` (`€0.00/wk`) | Up to `16 weeks` (`€0.00/wk`) | Up to `16 weeks` (`€0.00/wk`) | S11 |
| **Premature Baby Extension Baseline** | Gap from actual DOB to **end of the week in which EDD falls minus 2 weeks** (`extraPrematureWeeks` + `extraPrematureDays: 0..5`) | Gap from actual DOB to **end of the week in which EDD falls minus 2 weeks** (`extraPrematureWeeks` + `extraPrematureDays: 0..5`) | Gap from actual DOB to **end of the week in which EDD falls minus 2 weeks** (`extraPrematureWeeks` + `extraPrematureDays: 0..5`) | S3 (`2017 Act §15`), S8 |
| **Paternity Benefit Duration & Window** | `2 weeks` (`12 days`); start within `26 weeks` of birth/placement (`28-week` completion cap for self-employed) | `2 weeks` (`12 days`); start within `26 weeks` of birth/placement (`28-week` completion cap for self-employed) | `2 weeks` (`12 days`); start within `26 weeks` of birth/placement (`28-week` completion cap for self-employed) | S1 (Ch. 11A), S2 (`§6`), S9 |
| **Parent's Benefit Duration & Window** | `9 weeks` (`54 days`) per parent within **`104 weeks`** of birth/placement | `9 weeks` (`54 days`) per parent within **`104 weeks`** of birth/placement | `9 weeks` (`54 days`) per parent within **`104 weeks`** of birth/placement | S1 (Ch. 11B), S4, S5 (`§15`), S6 (`§7`), S9 |
| **Income Tax on DSP Benefit** | Taxable (`20%` standard / `40%` higher) | Taxable (`20%` standard / `40%` higher; single SRCOP `€44,000`) | Taxable (`20%` / `40%`) | S10 |
| **USC & PRSI on DSP Benefit** | **Exempt (`0%`)** | **Exempt (`0%`)** | **Exempt (`0%`)** | S10 |
| **PAYE RPN Annualised SRCOP Reduction** *(PAYE employees only; Week 1 Year 1)* | `€289 × 52 = €15,028.00/yr` | `€299 × 52 = €15,548.00/yr` | `€309 × 52 = €16,068.00/yr` | S10 |
| **PAYE RPN Annualised Tax Credit Reduction (20%)** *(Revenue's official page displays `€3,109` vs exact `€3,109.60`)* | `€3,005.60/yr` (`€57.80/wk`) | `€3,109.60/yr` (`€59.80/wk`; Revenue display `€3,109`) | `€3,213.60/yr` (`€61.80/wk`) | S10 |

### 3.2 Formula, Calculation Order & Exact BigInt Rational Rounding

All monetary arithmetic is performed in **exact `BigInt` integer euro cents** (`€1.00 = 100n`; zero IEEE-754 floats).

1. **Exact Rounding Primitives**:
   - **Nearest-Cent Half-Up** (for PAYE percentages & employer top-up percentages):
     - `roundHalfUpCents(num, den) = (num * 2n + den) / (den * 2n)` (for `num >= 0n, den > 0n`).
   - **Statutory Nearest-`€0.10` Half-Up (`SWCA 2005 §47(8)`)** (for DSP sub-week `1..5` Mon–Sat benefit days):
     - For `days ∈ {0, 1, 2, 3, 4, 5}`: exact unrounded sub-week cents = `weeklyRateCents * BigInt(days) / 6n`.
     - Round **once** to nearest `10n` cents (`€0.10`), with `5n` cents (`€0.05`) rounding **UP**:
       - `subWeekDspCents(weeklyRateCents, days) = ((weeklyRateCents * BigInt(days) + 30n) / 60n) * 10n`
       - *Algebraic proof*: Dividing `weeklyRateCents * days` by `6` gives exact cents; dividing by `60` gives exact `€0.10` units; adding half the denominator (`30n`) before integer division rounds exact `0.5` (`€0.05`) UP, then multiplying by `10n` converts back to integer cents!
       - *Verification at `€299.00` (`29900n`)*:
         - `1d`: `(29900 + 30) / 60 * 10 = 498 * 10 = 4980n` (**`€49.80`**; raw `€49.8333...`)
         - `2d`: `(59800 + 30) / 60 * 10 = 997 * 10 = 9970n` (**`€99.70`**; raw `€99.6666...`)
         - `3d`: `(89700 + 30) / 60 * 10 = 1495 * 10 = 14950n` (**`€149.50`**; raw `€149.5000`)
         - `4d`: `(119600 + 30) / 60 * 10 = 1993 * 10 = 19930n` (**`€199.30`**; raw `€199.3333...`)
         - `5d`: `(149500 + 30) / 60 * 10 = 2492 * 10 = 24920n` (**`€249.20`**; raw `€249.1666...`)
2. **PRSI Contribution Eligibility Gate (`S1 §48, S2 §31, S4 §29 / §61H, S8, S9`)**:
   - Let `relevantTaxYear = benefitYear - 2` (e.g., `2024` for `2026` leave).
   - **Employee PRSI Test (`employeeRecordSatisfied`)**:
     - **Route E1 (Recent 12 months)**: `paidLast12Months >= 39`; OR
     - **Route E2 (Career + Best of RTY or RTY+1)**: `paidSinceStart >= 39` AND `paidOrCreditedRTY >= 39` (modeled via single input `paidOrCreditedRTY` representing the claimant's highest paid/credited weeks in either the Relevant Tax Year `RTY` or the following tax year `RTY + 1`, never summed across years); OR
     - **Route E3 (26 + 26 Consecutive Years)**: `paidRTY >= 26` AND `paidRTYMinus1 >= 26`.
   - **Self-Employed Class S Test (`classSRecordSatisfied`)**:
     - **Routes S1–S3 (Best Single Qualifying Year)**: Modeled via single input `paidClassSRTY` representing the claimant's highest Class S paid weeks in any **one** qualifying tax year among the Relevant Tax Year (`RTY`), `RTY - 1`, or `RTY + 1` (never summed across years): `paidClassSRTY >= 52`; OR
     - **Route S4 (Former Employee Transition — `SWCA §48` / `2016 Act §31`)**: `classSFormerEmployee === true` AND `employeeRecordSatisfied === true`.
   - **Scheme-Level Eligibility**:
     - For **Maternity** / **Paternity**:
       - `prsiClass ∈ {'A', 'E', 'H'}` → `employeeRecordSatisfied`
       - `prsiClass === 'S'` → `classSRecordSatisfied`
       - Other (`'none'`) → `false`
     - For **Parent's Benefit** (`2019 Act §29` / `§61H(1)(b)(ii)` & `§61H(2)`):
       - Eligible if standard `prsiClass` test passes **OR** `deemedParentsPrsi === true` (already qualified for Maternity, Paternity, or Adoptive Benefit for the same child — automatically true in combined family/individual mode when Maternity or Paternity is qualified for the same parent!).
3. **Paid Benefit Weeks & Premature Baby Extension (`S3, S8, S9`)**:
   - **Maternity Benefit**:
     - `basePaidWeeks`: `1..26` (default `26`).
     - If `isPremature === true`:
       - Statutory baseline (`Social Welfare Act 2017 §15`) is **the end of the week in which EDD falls minus 2 weeks**.
       - `prematureExtraWeeks` (`0..20`) + `prematureExtraDays` (`0..5` Mon–Sat benefit days), with at least one `> 0` when `isPremature === true` (if both `0`, reject contradiction!).
     - Else (`isPremature === false`): `prematureExtraWeeks` and `prematureExtraDays` MUST both be `0` (otherwise reject contradiction!).
     - `totalMaternityPaidWeeks = basePaidWeeks + prematureExtraWeeks`, plus `prematureExtraDays` (`0..5`).
     - `unpaidAdditionalMaternityWeeks`: `0..16` (`€0.00` DSP benefit; tracked for leave duration).
   - **Paternity Benefit**:
     - `paternityPaidWeeks = 2` (2 consecutive weeks; start within 26 weeks of birth/placement; 28-week completion cap for self-employed; premature extension does NOT apply).
   - **Parent's Benefit**:
     - `parentsPaidWeeks`: `1..9` per parent (whole-week blocks within **`104 weeks`** of birth/placement; non-transferable between parents).
   - **Household / Individual Schemes (`schemeMode`)**:
     - `'maternity'`: Maternity Benefit (`basePaidWeeks + prematureExtraWeeks` + `prematureExtraDays`) + optional same-parent `parentsPaidWeeks` (`0..9`).
     - `'paternity'`: Paternity Benefit (`2` weeks) + optional same-parent `parentsPaidWeeks` (`0..9`).
     - `'parents'`: Standalone Parent's Benefit (`1..9` weeks, with explicit `deemedParentsPrsi` toggle if already qualified via Maternity/Paternity/Adoptive Benefit for the same child).
     - `'household'`: Two-parent family plan — Parent 1 (Maternity `26w + premature` + Parent's `0..9w`) + Parent 2 (Paternity `0` or `2w` + Parent's `0..9w`), each with independent PRSI eligibility & marginal tax rate (`0%` / `20%` / `40%`).
4. **Gross Statutory DSP Benefit**:
   - If `!prsiEligible`: `grossDspWeeklyCents = 0n`, `grossDspSubWeekCents = 0n`, `grossDspTotalCents = 0n`.
   - If `prsiEligible`:
     - `grossDspWeeklyCents = weeklyRateCents`.
     - `grossDspSubWeekCents = subWeekDspCents(weeklyRateCents, prematureExtraDays)`.
     - `grossDspTotalCents = BigInt(totalPaidWeeks) * weeklyRateCents + grossDspSubWeekCents`.
5. **Estimated Income Tax Impact & Revenue RPN / Self-Assessment Mechanics (`S10`)**:
   - DSP benefit is **EXEMPT from USC (`€0.00`) and PRSI (`€0.00`)**.
   - **Tax Collection Channel**:
     - `prsiClass ∈ {'A', 'E', 'H'}` (PAYE Employee): Revenue adjusts annual **SRCOP** (`-weeklyRate × 52`) and annual **Tax Credits** (`-20% × weeklyRate × 52`, where Revenue's official page displays `€3,109` vs exact `€3,109.60`) on a **Week 1 RPN basis** during Year 1 (switches to cumulative basis if leave continues into Year 2).
     - `prsiClass === 'S'` (Pure Self-Employed): No PAYE RPN adjustment; claimant declares DSP benefit and pays Income Tax via **Self-Assessment (Form 11)**.
   - **Estimated Marginal Income Tax on DSP Benefit** (`marginalTaxRatePct ∈ {0, 20, 40}`):
     - `weeklyIncomeTaxOnDspCents = roundHalfUpCents(grossDspWeeklyCents * BigInt(marginalTaxRatePct), 100n)`.
     - `totalIncomeTaxOnDspCents = roundHalfUpCents(grossDspTotalCents * BigInt(marginalTaxRatePct), 100n)`.
     - `netDspWeeklyCents = grossDspWeeklyCents - weeklyIncomeTaxOnDspCents`.
     - `netDspTotalCents = grossDspTotalCents - totalIncomeTaxOnDspCents`.
6. **Employer Top-Up Policy Interaction (User-Configurable — Non-Statutory)**:
   - Clearly separated as **Employer Policy (User-Editable; Not Statutory)**; applies to employees (`prsiClass ∈ {'A', 'E', 'H'}`). If `prsiClass === 'S'` and `topUpWeeks > 0`, reject contradiction cleanly!
   - `topUpWeeks` (`0..totalPaidWeeks`) and `topUpTargetPct` (`0..100`, e.g., `100%` of `normalWeeklyGrossCents`).
   - `targetWeeklyGrossCents = roundHalfUpCents(normalWeeklyGrossCents * BigInt(topUpTargetPct), 100n)`.
   - **Segment-Aware Top-Up Allocation (Mixed Direct / Deemed PRSI)**: Top-up weeks are applied first across primary leave weeks (`Maternity` or `Paternity`, using `p1PrimaryWeeklyDspCents` = `€299` if direct PRSI passed, `€0` if direct PRSI failed), and any remaining top-up weeks are applied across `Parent's Benefit` weeks (using `p1ParentsWeeklyDspCents` = `€299` if direct OR deemed `§61H` PRSI passed, `€0` otherwise).
     - `employerTopUpTotalGrossCents = topUpPrimaryWeeks × max(0, targetWeeklyGrossCents - p1PrimaryWeeklyDspCents) + topUpParentsWeeks × max(0, targetWeeklyGrossCents - p1ParentsWeeklyDspCents)`.
     - `combinedTotalGrossCents = totalGrossDspCents + employerTopUpTotalGrossCents`.
   - **Taxable Base Disclosure**: `grossDspTotalCents` is liable to **Income Tax only** (USC & PRSI exempt), whereas `totalEmployerTopUpGrossCents` is liable to **PAYE + USC + PRSI** under normal employer payroll.

### 3.3 Eligibility, Exceptions & Exclusions

- **Qualifying Conditions**: Insurable employment/self-employment under PRSI Class `A`, `E`, `H`, or `S` satisfying Section 3.2(2) (including Class S former-employee pathway and Parent's Benefit deemed PRSI pathway), plus leave certification (MB2/PB2) and medical/birth certification.
- **Illness Benefit Dependant Comparison Rule (`S11`)**: Where a claimant has a qualified adult dependant and/or child dependants and their equivalent Illness Benefit (`€254/wk` personal + IQA + Child Support Payment `€58/wk` under 12 / `€78/wk` 12+ in 2026) exceeds `€299/wk`, DSP automatically pays the higher Illness Benefit rate. This calculator computes the standard personal rate only and flags this DSP comparison rule.
- **Exclusions**: Dependant-adjusted Illness Benefit comparison, Adoptive Benefit, Health and Safety Benefit, EU/bilateral PRSI aggregation, cross-year automatic Monday rate splitting across January upratings, full payroll USC/PRSI/pension deductions on employer top-ups, and end-of-year Revenue `myAccount` cumulative tax refund calculations.

---

## 4. Independent Ground-Truth Spot Checks（8 筆獨立手算官方算例）

> Derived directly from Section 2–3 primary statutory text BEFORE coding:

1. **Case 1 (2026 Standard Maternity Benefit — 26 Weeks, Standard-Rate 20% PAYE Taxpayer, No Employer Top-Up)**: `benefitYear = 2026` (`€299.00/wk`), `schemeMode = maternity`, `prsiClass = A` (`paidLast12Months = 52 >= 39`, Route E1), `maternityWeeks = 26`, `isPremature = false`, `marginalTaxRatePct = 20`, `topUpWeeks = 0` → Gross DSP = `26 × €299.00` = **`€7,774.00`**; PAYE RPN annualised SRCOP reduction = `52 × €299.00 = €15,548.00/yr`, annualised Tax Credit reduction = `€3,109.60/yr` (Revenue rounded display `€3,109`); Estimated PAYE = `20% × €7,774.00` = **`€1,554.80`** (`€59.80/wk`); USC = **`€0.00`**; PRSI = **`€0.00`**; Net DSP after Income Tax = **`€6,219.20`** (`€239.20/wk`).
2. **Case 2 (2026 Standard Maternity Benefit — 26 Weeks, Higher-Rate 40% PAYE Taxpayer, Employer Top-Up to 100% for 26 Weeks)**: `benefitYear = 2026` (`€299.00/wk`), `schemeMode = maternity`, `prsiClass = A`, `maternityWeeks = 26`, `normalWeeklyGross = €1,200.00`, `topUpWeeks = 26`, `topUpTargetPct = 100`, `marginalTaxRatePct = 40` → Gross DSP = `26 × €299.00` = **`€7,774.00`** (PAYE-only; USC/PRSI exempt); Estimated PAYE on DSP = `40% × €7,774.00` = **`€3,109.60`** (`€119.60/wk`); Net DSP = **`€4,664.40`** (`€179.40/wk`); Employer Top-Up Weekly = `€1,200.00 - €299.00 = €901.00/wk` (liable to PAYE + USC + PRSI); Total Employer Top-Up Gross = `26 × €901.00` = **`€23,426.00`**; Combined 26-Week Gross = **`€31,200.00`**.
3. **Case 3 (2026 Premature Baby Extension with Sub-Week `€0.10` Rounding — `SWCA §47(8)` & `2017 Act §15`)**: `benefitYear = 2026` (`€299.00/wk`), `schemeMode = maternity`, `prsiClass = A`, `maternityWeeks = 26`, `isPremature = true`, `prematureExtraWeeks = 6`, `prematureExtraDays = 2` (gap from actual DOB to end of EDD week minus 2 weeks = 6 weeks + 2 Mon–Sat benefit days), `marginalTaxRatePct = 20` → Full-week DSP = `(26 + 6) × €299.00 = 32 × €299.00 = €9,568.00`; Sub-week 2-day DSP (`SWCA §47(8)` nearest `€0.10` half-up) = `roundNearest10c(2 × €299.00 / 6) = roundNearest10c(€99.6667)` = **`€99.70`** (NOT `2 × €49.80 = €99.60`!); Total Gross DSP = `€9,568.00 + €99.70` = **`€9,667.70`**; Estimated PAYE (20%) = `roundHalfUp(€9,667.70 × 20%)` = **`€1,933.54`**; Net DSP = **`€7,734.16`**.
4. **Case 4 (2026 Paternity + Parent's Benefit — Pure Class S Self-Employed, 40% Estimated Income Tax via Self-Assessment)**: `benefitYear = 2026` (`€299.00/wk`), `schemeMode = paternity`, `prsiClass = S` (`paidClassSRTY = 52 >= 52`, Route S1), `paternityWeeks = 2`, `parentsWeeks = 9` (also satisfies `§61H` deemed PRSI), `marginalTaxRatePct = 40` → Paternity Gross DSP = `2 × €299.00` = **`€598.00`**; Parent's Gross DSP = `9 × €299.00` = **`€2,691.00`**; Combined 11-Week Gross DSP = **`€3,289.00`**; Estimated Income Tax (40% via Self-Assessment Form 11, NOT PAYE RPN) = **`€1,315.60`**; USC & PRSI = **`€0.00`**; Net DSP = **`€1,973.40`**.
5. **Case 5 (2026 Full Two-Parent Household Plan — 46 Person-Weeks Combined, Both 20% Taxpayers)**: `benefitYear = 2026` (`€299.00/wk`), `schemeMode = household`, both eligible → Parent 1 (Maternity 26w + Parent's 9w = `35 weeks`): Gross `€10,465.00`, Est. Income Tax `€2,093.00`, Net `€8,372.00`; Parent 2 (Paternity 2w + Parent's 9w = `11 weeks`): Gross `€3,289.00`, Est. Income Tax `€657.80`, Net `€2,631.20`; Combined Household = **`46 person-weeks`**, Gross DSP = `46 × €299.00` = **`€13,754.00`**, Est. Income Tax = **`€2,750.80`**, Net DSP = **`€11,003.20`**.
6. **Case 6 (Deemed Parent's Benefit PRSI Qualification — `2019 Act §29` / `§61H(1)(b)(ii)`)**: `benefitYear = 2026` (`€299.00/wk`), `schemeMode = parents`, `prsiClass = A`, `paidLast12Months = 10`, `paidSinceStart = 10`, `paidRTY = 0`, `deemedParentsPrsi = true` (already qualified for Maternity/Paternity Benefit for the same child), `parentsWeeks = 9`, `marginalTaxRatePct = 20` → Fails direct E1/E2/E3 but qualifies via **Deemed PRSI (`§61H`)**; Gross DSP = `9 × €299.00` = **`€2,691.00`**; Est. PAYE (20%) = **`€538.20`**; Net DSP = **`€2,152.80`**.
7. **Case 7 (Class S Former-Employee PRSI Pathway — `SWCA §48` / `2016 Act §31`)**: `benefitYear = 2026` (`€299.00/wk`), `schemeMode = maternity`, `prsiClass = S`, `paidClassSRTY = 20` (best single qualifying year among RTY / RTY−1 / RTY+1 < 52), `classSFormerEmployee = true`, `paidRTY = 30`, `paidRTYMinus1 = 30` (satisfies Employee Route E3: `26 + 26`), `maternityWeeks = 26`, `marginalTaxRatePct = 0` → Qualifies via **Route S4 (Class S Former-Employee Transition)**; Gross DSP = **`€7,774.00`**; Est. Income Tax (`0%`) = **`€0.00`**; Net DSP = **`€7,774.00`**.
8. **Case 8 (PRSI Ineligibility Gate + Multi-Year Fixed-Rate Comparison — 2025 vs 2026 vs 2027)**: (a) Employee `prsiClass = A` with `paidLast12Months = 20`, `paidSinceStart = 20`, `paidRTY = 20`, `paidRTYMinus1 = 0`, `deemedParentsPrsi = false` → Fails E1/E2/E3 → `prsiEligible = false`, Gross DSP = **`€0.00`**; (b) Eligible 26-week Maternity Benefit comparison: `2025` (`€289.00/wk`) = **`€7,514.00`**, `2026` (`€299.00/wk`) = **`€7,774.00`** (`+€260.00` vs 2025), `2027` enacted future-scheduled (`€309.00/wk`) = **`€8,034.00`** (`+€260.00` vs 2026); sub-week `1d..5d` at `€299/wk` = **`€49.80 / €99.70 / €149.50 / €199.30 / €249.20`**.

---

## 5. Uncertainties & Open Questions

- None.

---

## 6. Change Verification Gate Log（既有 App 變更核實紀錄）

| Date | Reported Change | Classification | Primary Evidence | Action Taken |
|---|---|---|---|---|
| `2026-12-30` | Initial R0 statutory research + Codex R0 dual-audit (`01a2c757-3e97-7723-9ab5-db4da0ca5f8d`) fixes: `2017 Act §15` premature baseline, `SWCA §47(8)` exact nearest-`€0.10` sub-week rounding, `2019 Act §29`/`§61H` deemed Parent's PRSI, Class S former-employee pathway, Self-Assessment vs PAYE RPN Week 1/Year 2 cumulative distinction, `2021 Act §15` 104-week window, and `Social Welfare Bill 2026` signed `2026-12-23` (`€309` eff. `2027-01-04`) | `verified-enacted-in-force` | S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11 | Updated `docs/LAW-SPEC.md`, closed Q1, marked `R0-VERIFIED`; cleared for build |
