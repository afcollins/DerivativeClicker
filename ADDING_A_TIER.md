# Adding a new building tier

Worked example: **tier 10** (v0.40) — 10th Derivative, Set Theory,
World University, Innovation Lab, Maryam Mirzakhani (indexes 45–49).
Most of the engine is generic in `numTiers` / `player.buildings.length`;
the list below is every place that still hardcodes tiers and must be
touched (or consciously checked) when appending tier *N*.

## How tiers fit together (do not change these invariants)

- 5 buildings per tier, column-major in effect: index = `5*(tier-1)+col`.
  - col 0: derivative — produces the col-0 building of the tier below.
  - col 1: subject — produces the col-1 building below (tier 1 col 1
    produces proofs instead, special-cased in the tick and `buyBuilding`).
  - col 2: institution — produces **3×** the col-2 building below, costs proofs.
  - col 3: click building — produced by clicks from the col-3 building above
    (`moneyButtonClick`), not by `inventoryAdder`.
  - col 4: famous mathematician — produces the col-4 building below; having
    ≥7e9 owned of tier *T*'s col-4 building is the requirement for a Tier *T* reset.
- `inventoryAdder` and the click loop are generic: they walk
  `buildings.length - 5` / `numTiers - 1` and index
  `mult[floor(i/5)+1]` / `globalMult[...]`. They work for a new tier
  **iff** `mult` and `globalMult` grow with it — that is the most common
  thing to forget.
- **Prestige lags buildings by one tier.** `maxPrestigeTier = numTiers - 1`
  (in `js/data.js`). Adding building tier *N* makes the Tier *N-1* reset
  reachable (tier *N* col-4 buildings feed tier *N-1* mathematicians past
  7e9), so the reset dropdowns top out at *N-1*. Do **not** add a Tier *N*
  dropdown option until tier *N+1* buildings exist. Tier 10 ⇒ dropdowns
  stop at Tier 9; `autoPrestigeCheck` in `js/script.js` is capped at
  `maxPrestigeTier` accordingly (the Auto-Prestige button on the Inventory tab).

## Checklist by file

### `js/data.js`
1. `BUILDING_DEFS`: append 5 `{factor, moneyCost, proofCost}` entries in
   column order. Costs are **strings** (scientific notation is fine).
   `js/building.js` needs no change — `freshBuildings()` maps the table,
   and `DECIMAL_FIELDS` uses `buildings[]` paths, so saving is generic.
2. Index comment above `startPlayer.buildings`: add the 5 names/indexes.
3. Grow every per-tier array in **all three** templates
   (`startPlayer`, `resetPlayer`, `infiniResetPlayer`) to length `numTiers`:
   `tierUpgrades` (+0), `tierUpgradeCosts` (+next ×1000 cost),
   `mult` (+`new Decimal(1)`). `resetPlayer` intentionally omits
   `numResets`/`resetCurr` (tier resets preserve them).
4. `startPlayer` + `infiniResetPlayer` only: `numResets` (+0) and
   `resetCurr` (+`new Decimal(0)`) to length `numTiers`. The new slot stays
   0 until a reset of that tier exists (see prestige lag).
5. `currBuyables` (two copies): every `CurrBuyable` cost array gains one
   trailing `0`. `buyCurrBuyable`/`updateResetCurrBuyables` loop
   `i < numTiers - 1`, i.e. they now also index the new tier's reset
   currency — a missing slot reads as `undefined`. (Spending that currency
   on *new* buyables is a separate feature: buyable DOM tiles,
   `resetCurrDomOrder`, `originalTitles`/`updateResetCurrBuyablesTitles`,
   and the `originalTitles = new Array(28)` sizing in `js/script.js`.)
6. Achievements (optional but customary): append e.g. a "buy the new
   derivative" (`buildings[5*(N-1)].manual.gt(0)`) and a "have the new
   mathematician" (`buildings[5*(N-1)+4].owned.gt(0)`) entry.
7. Globals at the bottom: `globalMult` +1 entry, `numTiers = N`,
   `maxPrestigeTier` follows automatically, bump `versionNum`.

### `js/script.js`
1. `calcMult.factors`: append the new tier's per-manual-building boost
   (tier 10 = `0.12`, shown as "12%" in the upgrade row).
2. Template vars: `var rowNTemplate = _.template($("#rowNTemplate").html())`.
3. `updateInventory`: build the `rowN` object (Owned/Cost/Manual/Power per
   building; col 2 power is `3×mult×globalMult`, col 0 shows **both**
   costs) and render it gated by `ifUnlockedTier(N)` into `#rowN`.
4. `ifUnlockedTier`: give the new tier its unlock rule **before** the
   generic `tier >= 8` branch (tier 10: current *or lifetime* money
   ≥ 1e41000 and proofs ≥ 1e40961 — lifetime totals keep it unlocked after
   spending, and infini-resets wipe the totals like other unlocks).
5. `updateUpgrades`: add `tierNUpgradeCost/Owned/Mult` template vars;
   `renderUpgradesInto`: show/hide `#tierNUpgradeRow` via
   `ifUnlockedTier(N)`. Button lighting loops `i < numTiers` and offsets
   extra upgrades by `numTiers`, so the HTML order (tier rows first, then
   `extra1/extra2`) must be preserved.
6. `updatePrestige`: the stats table only goes up to `maxPrestigeTier`;
   when a later tier makes a new prestige tier reachable, add its
   `tierKResets/ResetCurr/GlobalMult/CurrTracker` vars + table row here
   and in `index.html` together (tracker = `resetCurr[K-2]/factor`).
7. `versionControl`: add a `< newVersion` branch padding any per-tier
   arrays a loaded save lacks (buildings from `freshBuildings()`,
   the rest with defaults, buyable costs with `0`, achievements from
   `startPlayer`). `load()`/`importSave()` `$.extend` onto a fresh
   current-version player, which already covers most of this — the branch
   is the safety net for standalone/deserialized saves.
8. Generic — verify, don't edit: `inventoryAdder`, `moneyButtonClick`
   click cascade, `calcGlobalMult`, `buyCheapestAll` (columns +
   `i < numTiers` tier upgrades), `reset()` (uses mathematician index
   `4+5*index` and loops currencies dynamically), `init()`/`infiniReset()`
   `calcMult` loops, achievement checker.

### `index.html`
1. `<div id="rowN"></div>` after `#rowN-1` in `#tableContainer`.
2. `rowNTemplate` script block: five tiles with
   `onmousedown="buyBuilding(5*(N-1)+col)"`, matching the variable names
   used in `updateInventory`; col 0 shows money **and** proof costs,
   col 2 shows proof cost only, others money only.
3. `upgradesTemplate`: `tierNUpgradeRow` (`buyTierUpgrade(N-1)`, class
   `tierN`) after the previous tier's row and **before** `extra1`;
   help text percentage must match `calcMult.factors[N-1] × 100`.
4. Prestige dropdowns (`#resetTierMain`, `#resetTier`): add
   `<option value="N-1">Tier N-1</option>` **only if** the new tier makes
   that prestige tier newly reachable and it isn't already there
   (tier 10 needed no dropdown change — Tier 9 was already present and
   became reachable). Never add the new building tier itself.
5. Prestige stats table: row for the highest prestige tier if absent.
6. Reset-currency buyable tiles: only when adding buyables (see data.js §5).

### `derivative_clicker.css`
Add `#rowN`/`#rowNTable` to the four selector lists near the top
(container widths, `table-layout: fixed`, table width, tile widths) and
a pastel pair: `#rowNTable .buttonLit` + `#upgradesTable tr.tierN .buttonLit`
(base and `:hover`). The `#row5, #row6, #row7` margin group is historical;
newer rows don't need it.

### `README.md` + `changelog.txt`
New version heading (match the `versionNum` bump) describing the tier,
its unlock condition, and any prestige change.

### Optional
- `newplayer.html` guide text (already behind at tier 6; update opportunistically).
- `PLAN.md` follow-up notes.

## Verification harness (node + jsdom-free stubs is enough for logic)

1. `node --check` on `js/data.js`/`js/script.js`; write a small node
   harness stubbing `$`/`document`/`localStorage` that loads
   `break_infinity.js`, `building.js`, `data.js`, `script.js` and asserts:
   - `BUILDING_DEFS.length === 5*numTiers`; all length-`numTiers` arrays in
     `startPlayer`/`resetPlayer`/`infiniResetPlayer`/`globalMult` match;
     every `currBuyables[].cost.length === numTiers-1`.
   - Fresh player: `calcMult(N)`, `calcGlobalMult()`, `updateInventory`-side
     indexes `[5*(N-1) .. 5*N-1]`, `mult[N-1]`/`globalMult[N-1]` all finite.
   - `inventoryAdder(1)` with only tier-N buildings owned increments the
     tier-(N-1) buildings (col 2 by 3×); tier-(N-1) col-3 grows via clicks.
   - `ifUnlockedTier(N)` false below / true at the unlock thresholds.
   - Tier-(N-1) reset: set tier-(N-1) mathematician ≥ 7e9, `reset(N-1, true)`
     (skip the confirm), assert `numResets[N-2]` incremented, `resetCurr[N-2]`
     grew by `resetCurr[N-3]/resetCurrFactor`, buildings array still full length.
2. Import a pre-change save (e.g. the exported `save.b64`): arrays padded,
   tier-(N-1) prestige row/dropdown work, no console errors over a tick.
3. Serve the folder (`python3 -m http.server`) and eyeball: row appears
   only after unlock, tiles light correctly at "Max" buy, upgrade row
   shows/hides with the tier, compact-tiles mode renders.
