# `ie-maternity-benefit` — Project Rules

- Primary statutory specification: [docs/LAW-SPEC.md](docs/LAW-SPEC.md) (`R0-VERIFIED`).
- Single source of truth for calculation rules: `tools/calculator-kit/descriptor.json` (mirrored to `calc-descriptor.js`) + `calc.js` adapter + `calculator-kit v1.1.0` (`calc-kit.js`).
- Strict `privacy.storage: "optIn"` (0 `localStorage` writes before user opt-in; UUID `OPTIN_GEN_KEY` cross-tab fence; QuotaExceededError rollback; never delete `.state.v2.lock`).
- Always verify before commit:
  - `node tools/verify.mjs`
  - `node tools/smoke.mjs`
  - `node C:\projects\webApp\webapp-kit\tools\verify-calc-app.mjs ie-maternity-benefit --smoke --require-law-spec`
  - `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs C:\projects\webApp\ie-maternity-benefit --strict`
