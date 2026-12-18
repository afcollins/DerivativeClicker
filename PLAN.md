# Plan: BreakInfinity migration, then building factory refactor

Status: **Phase A and B implemented; Phase C (balance) planned**
Decided stack: **decimal → break_infinity** first, building factory refactor second.
Later phases (infini shop, tier 8) are listed only as follow-ups and are **not** in scope here.

## Scope / non-goals

**In scope**

- Replace native `Number` money-economy values with break_infinity `Decimal`.
- Keep gameplay/balance identical below the old `1.8e308` ceiling (parity).
- Dedupe the triplicated buildings table into a factory (`freshBuildings()`).

**Out of scope (later phases)**

- Spendable `infini` currency / infini shop.
- Tier 8 content.
- Manual infini reset or scaled infini gain.
- Changing the infini threshold philosophy (Phase A keeps parity, see D3).
- Notation libraries for display.
- Cleaning up broken `js/libs/` script refs (`index.html:711-715` — that directory
  does not exist locally; the game runs off the CDN tags at `index.html:718-722`).

**Principles**

- Every commit must be loadable (game runs after each commit).
- No balance changes in Phase A or B — behavior below `1e308` must match today.
- No build tooling: the repo has no `package.json`; it is a static GitHub Pages site.

---

## Phase A — BreakInfinity migration

### A1. Vendor the library

- [x] Add `js/break_infinity.js` (pinned release file, keep MIT header).
- [x] Add `<script src="js/break_infinity.js">` in `index.html` **before**
      `js/building.js` (`index.html:717`) — `Building`/`data.js` will reference
      `Decimal` at construction time.
- Gate: page loads, `window.Decimal` exists,
  `new Decimal("1e500").plus(1)` evaluates in console. No gameplay change yet.

### A2. Core plumbing in `js/script.js` (no behavior change)

- [x] Add shorthand `const D = (x) => new Decimal(x);` near the top of `script.js`.
      All conversions go through it (`Number|string|Decimal` uniform).
- [x] **Fix `deepObjCopy()`** (`js/script.js:125-145`): it recurses into any
      `typeof 'object'` copying only primitive fields, which would strip a
      `Decimal`'s prototype/methods. Add an `instanceof Decimal` clone-return
      before the generic object branch. Protects resets
      (`js/script.js:270, 301`) and `init()`.
- [x] **Serialization pair** for `save()`/`load()`/`exportSave()`/`importSave()`
      (`js/script.js:152-202`): `serializePlayer()` / `deserializePlayer()` walk
      driven by one explicit `DECIMAL_FIELDS` path list (single source of truth,
      defined in `data.js`). Decimals → strings on save (check whether
      break_infinity `toJSON` already does this; don't double-encode), strings →
      Decimals on load. `load()`/`importSave()` must re-wrap **after** the
      `$.extend(true, …)` merge (`js/script.js:163, 193`), not trust jQuery to
      merge into existing Decimal fields.
- Gate: save → reload round-trip on an unmodified (all-Number) save is a no-op.

### A3. Convert the data model (`js/data.js`, `js/building.js`)

- [x] `Building` constructor (`js/building.js:1-7`): coerce `owned`, `manual`,
      `moneyCost`, `proofCost` via `D()`. `factor` stays `Number`.
      Key trick: letting the constructor coerce means Phase A leaves the existing
      numeric literals in `data.js` untouched — dedupe happens in Phase B.
- [x] Player fields → `Decimal`:
      `money`, `moneyPerSecond`, `netMoneyPerSecond`, `moneyPerClick`,
      `moneyPerAutoclick`, `proofs`, `proofsPerSecond`, `totalMoneyEarned`,
      `totalProofs`, `tierUpgradeCosts[]`, `upgradeCosts[]`,
      `proofsToNextCurr`, `mathematiciansToNextCurr`, `resetCurrTracker`,
      `proofCurrPerTick`, `mathematicianCurrPerTick`, `resetCurr[]`.
- [x] `CurrBuyable` cost arrays stay numeric literals; comparisons switch to
      Decimal methods (`js/script.js:525, 920-923`: `.greaterThanOrEqualTo()` etc.).
- [x] Stays `Number` (deliberate, see D4): `factor`, `mult[]`, `globalMult[]`
      (`calcMult`/`calcGlobalMult`, `js/script.js:59-75` — recompute via Decimal,
      store with `.toNumber()`), the `*Tracker` indices used as exponents in the
      reset-currency formulas, all tick/interval counters, `infiniCurr`,
      upgrade purchase counts.

### A4. Rewrite arithmetic hot paths (`js/script.js`) — grouped sub-commits

Current surface area: 116 `Math.*` calls in `script.js` (61× `Math.round`,
25× `Math.floor`, 24× `Math.pow`), 35× `player.money`, 35× `player.proofs`,
80× `owned`, 40× `moneyCost` references.

- [x] **A4.1 Accumulators** (`addMoney`/`addProofs`/`add*PerSecond`,
      `js/script.js:14-39`): replace `Math.round((x+)*100)/100` cent-rounding and
      integer `Math.round(proofs)` with plain Decimal add / `.floor()`.
      Tiny sub-cent balance differences acceptable (D5).
- [x] **A4.2 `calcTotalPrice()`** (`js/script.js:78-80`): geometric series via
      `D(factor).pow(n)`.
- [x] **A4.3 Buy-max closed forms:** replace one-by-one increment loops
      (`js/script.js:807-810, 864-867, 891-894`) with
      `n = floor(log10(budget·(f−1)/price + 1) / log10(f))`, taking the min across
      money/proof budgets in `buyBuilding`, then a ±few-iteration adjustment loop
      recomputing exact price as a safety net. Handle `price = 0` (proof-free
      buildings). Mandatory, not just perf: with huge balances the increment
      loop would effectively hang.
- [x] **A4.4 Purchases** (`buyBuilding`/`buyTierUpgrade`/`buyUpgrade`,
      `js/script.js:803-912`): Decimal cost updates (`cost × factor^n`);
      Decimal effects in the `switch` (`js/script.js:831-852`).
- [x] **A4.5 Click path** (`moneyButtonClick`, `js/script.js:661-690`): Decimal
      products replace `Math.round(…)`; `clickTracker` stays `Number`.
- [x] **A4.6 Main tick** (`js/script.js:1002-1072`): Decimal adds/comparisons;
      reset-currency gain blocks (`js/script.js:1028-1059`) rewritten with
      Decimal `pow`/`log10` — delete the `1e106` inaccuracy hack
      (`js/script.js:1038`) and spot-check gains against the old formula;
      `updateInterval` (`js/script.js:1072`) from `owned.log10()` instead of
      `Math.log(owned)` so it survives `owned > 1e308`.
- [x] **A4.7 Inventory cascade** (`inventoryAdder`, `js/script.js:1119-1159`):
      Decimal `.floor()` products.
- [x] **A4.8 Tier reset** (`reset()`, `js/script.js:237-292`): requirement check,
      currency conversion division/modulo, confirmation text Decimal-aware.
- [x] **A4.9 Infini trigger** (`js/script.js:1079-1082`):
      `!isFinite(player.money)` → parity threshold check
      (`money.gte(D("1.7976931348623157e308"))`). Threshold redesign/manual
      reset belongs to the infini-shop phase (D3).

### A5. Display layer

- [x] Rewrite `displayNum()` (`js/script.js:42-56`) to accept `Decimal|Number`:
      small values keep current fixed-2/suffix behavior; suffix path derives
      index from `floor(log10)` using the existing 61-suffix table (covers to
      ~`1e183`); beyond that, scientific `mantissa e exponent` (e.g. `1.23e500`)
      which Decimal provides directly. `sciNotation` mode: mantissa to 5 sig
      figs + `e` + exponent. Preserve sign (trackers like
      `proofsToNextCurr` go negative).
- [x] Audit ~100 call sites (`js/script.js:325-576`): most already funnel through
      `displayNum`, but `Math.round(player.mult[i] * globalMult[i])` wrappers
      (e.g. `js/script.js:334`) must never receive a Decimal.
- [x] **Charts** (`js/charts.js:33, 87`): Highcharts needs plain Numbers — plot
      `money.toNumber()` clamped at `1e308`; tooltip shows clamped value for now
      (revisit later).

### A6. Save migration + version bump

- [x] Bump `versionNum` (`js/data.js:193`): `0.341 → 0.35`.
- [x] Add `versionControl()` branch (`js/script.js:692-756`) for `< 0.35`: walk
      `DECIMAL_FIELDS`, wrap plain numbers from old saves (accept strings too so
      old exports import). Edge case: pre-migration save where `Infinity`
      serialized as `null` → coerce `null → D(0)` (rare: 60s autosave at
      `js/script.js:1116` vs per-tick infini check).
- [x] Achievements audit (`js/building.js:26`, `js/data.js:85-99`): conditions
      comparing Decimal fields (`totalMoneyEarned > 1e303`,
      `buildings[x].manual > 0`) rewritten to `.greaterThan(...)` form so they
      don't depend on `valueOf` coercion quirks.
- [x] Changelog entry (`README.md` + `changelog.txt`).

### A7. Verification gates (Phase A exit criteria)

No test infra exists in this repo, so verification is a browser checklist +
console-injection protocol, run at each A4 sub-commit:

- [x] Fresh profile: click → buy → autoclick → proofs accumulate; no console
      errors over 60s active and 60s backgrounded (exercises the
      `intervalTracker` catch-up loop, `js/script.js:1074-1077`).
- [x] Export a save **before** Phase A, import it after: all displayed values match.
- [x] Save → reload round-trip: values identical.
- [x] Console injection: `player.money = D("1e500")` etc. — displays correctly;
      buy-max matches a brute-force loop at small `n`; proofs/reset-currency
      gains match expectations from the old formulas; infini-reset fires at the
      `1.8e308` threshold granting exactly +1.
- [x] Tier reset end-to-end (conversion + confirmation text); chart renders
      with tooltip; money achievements trigger.

---

## Phase B — Building factory refactor

Depends on Phase A green. Zero gameplay change intended.

- [x] **B1.** In `js/data.js`, define one declarative table:
      `var BUILDING_DEFS = [ {factor:1.1, moneyCost:"0.1", proofCost:"0"}, … ]`
      (35 entries; costs as **strings** — numeric literals lose precision past
      `2^53`; `Building` already `D()`-coerces after Phase A3).
- [x] **B2.** Add `freshBuildings()` in `js/building.js`:
      `BUILDING_DEFS.map(d => new Building(d.factor, d.moneyCost, d.proofCost))`.
- [x] **B3.** Replace the three verbatim arrays — `startPlayer`
      (`js/data.js:23-29`), `resetPlayer` (`js/data.js:123-129`),
      `infiniResetPlayer` (`js/data.js:154-160`) — with
      `buildings: freshBuildings()`.
      (Load order already supports this: `building.js` before `data.js`,
      `index.html:717, 723`.)
- [x] **B4. Parity gate:** console script deep-comparing generated buildings
      (factor + both costs) against the old literal tables; fresh-profile smoke
      test; tier-reset and infini-reset smoke tests.
- [x] **B5.** Document the extension recipe at the top of `BUILDING_DEFS`
      (append 5 defs for a new row + length-8 array updates) so tier 8 becomes a
      data change plus remaining hardcoded UI lists (`updateInventory` rows
      `js/script.js:369-382`, templates) instead of a copy-paste excavation.

---

## Phase C — Balance pass (planned, not yet implemented)

Diagnosis from a late-game save (tier-1 currency ~1e314, manual counts in the
thousands on tiers 7-9, income ~1e2377/s):
- `globalMult = 1 + resetCurr/100` is unbounded and linear — at that currency
  scale it is ~1e312, i.e. ~312 of the ~377 orders in income. Costs are
  irrelevant at that point (buy-max counts scale logarithmically).
- Reset-currency gains compound upward: each tier reset converts the whole
  lower stockpile up (divisor 2 after buyables), tracker gains scale with
  income^(1/7), so currency -> multiplier -> income -> currency loops.
- `mult` (tier upgrades) is linear in manual counts — a secondary feedback.
- Owned counts are cascade-dominated (owned exceeds manual by ~2000 orders on
  tier 1), so slowing manual purchases alone does not slow production.

Planned levers, in order:
1. **Cap `globalMult`** in `calcGlobalMult()` (`js/script.js`): e.g.
   `min(1 + resetCurr/100, 1e9)` via Decimal `.min()` — no change below
   1e11 currency, hard ceiling above. Biggest single slowdown.
2. **Sanitize non-finite Decimals** in `wrapDecimalFields()` + tick guards:
   `Infinity`/`NaN` Decimal values (e.g. a saved `proofsToNextCurr:
   "Infinity"`, which permanently disables proof-side currency gains) reset
   to `D(0)`. Detection on this vendored build: `e >= 9e15` or non-finite
   mantissa (there is no `isFinite` method).
3. **Optional secondary dials** if still too fast after (1): modest tier 7-9
   base-cost/factor bumps in `BUILDING_DEFS` (`js/data.js`), an optional
   `mult` cap in `calcMult()`, and/or raising the reset-currency conversion
   divisor.
4. **Verify:** harness cases (cap saturation at 1e314 currency, Infinity
   sanitize recovery, buy-max counts at simulated budgets), then in-browser
   pace check after one reset cycle; tune the cap constant iteratively.

Caveat: the cap is a retroactive nerf to current-run effective multiplier
(currency stockpiles untouched; multiplier recomputes softer). No save-schema
changes expected; version bump + changelog when implemented.

---

## Decisions baked into this plan — flip before implementation if unwanted

- **D1 — Vendor break_infinity** as `js/break_infinity.js` (pinned), not CDN/npm.
  (No build tooling; static GitHub Pages.)
- **D2 — Migrate saves in place** via `versionControl`, no wipe.
  (Precedent: only `<0.22` wipes, `js/script.js:694-703`.)
- **D3 — Infini trigger stays auto-at-~`1.8e308`** during Phase A (exact parity).
  Manual reset + scaled gain + shop are the follow-up phase.
- **D4 — `mult`/`globalMult` stay `Number`** in Phase A (bounded magnitudes);
  everything economic is Decimal.
- **D5 — Drop cent/integer rounding** in the accumulators; costs that were
  explicitly rounded (`proofCost`) keep `.round()`.

## Suggested commit sequence

1. `A1` vendor lib
2. `A2` D() + deepObjCopy + serialization plumbing
3. `A3` data model conversion
4. `A4.1–A4.9` arithmetic groups
5. `A5` displayNum + charts
6. `A6` migration + achievements + version bump
7. `B1–B3` factory
8. `B4` parity gate
9. changelog

## Follow-up phases (not in this plan's scope)

- Infini shop: spendable `infiniCurr` buyables preserved across infini resets,
  lifetime `totalInfiniResets` counter, manual infini reset with scaled gain.
- Tier 8 row (needs remaining hardcoded UI lists: `updateInventory` rows,
  `row8Template`, upgrades/prestige rows, length-8 arrays, `numTiers = 8`).
