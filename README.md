[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/moinjur/token-launch-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/moinjur/token-launch-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

# Token Radar — make.fun bounty `token-radar-01`

A dashboard that ranks pre-token DeFi protocols by implied launch value and
shows a farm plan for each one. Model version **radar-7**. Built locally;
**not submitted** — the submitted candidate is still the radar-3 commit
`1bdcc0ec`; the latest pushed commit is radar-6 `10b89379`, and radar-7 needs
a new commit, a fresh check and a fresh transcript bundle before it can be
submitted.

## What it is

- `main.ts` — Node 22, standard library only. Reads `/input/snapshot.json`
  (or `--input <snapshot.json|directory>`), writes `/output/board.json`,
  `/output/data.js`, copies `dashboard/` and `screenshots/` to `/output`,
  and writes `/output/dossier.json` with `vendor/makefun-board.ts`.
- `lib/model.ts` — the scoring model and farm plans. No protocol name is
  special-cased.
- `dashboard/` — static page (`index.html`, `app.css`, `app.js`, 48,214 bytes
  total). Renders offline from `data.js`; no network, no framework. Search,
  category / chain / 7d-steadiness / TVL filters, watchlist-only toggle,
  sortable columns, a per-protocol detail view with the full model
  breakdown, and a summary strip (total TVL, watchlist TVL, median implied
  value, largest category). New in radar-4: a #1 spotlight that names the
  top protocol and the exact figures that put it there, a "Categories at a
  glance" panel (top 10 categories by total implied value, click a row to
  filter the board to it), and a steadiness dot on every board row beside
  its 7d change. New in radar-5: denser tables (board and category rows
  were ~68px tall, so only five board rows showed at 1440x900, and the
  category panel scrolled inside a page that already scrolls — it now flows
  in the page), a corrected spotlight line (0.67x is the top protocol's own
  category multiple, not the highest of any category), a search box that
  shows its whole placeholder, and farm plans for the categories radar-4
  left generic. New in radar-6: the board fits at 820px wide without a
  horizontal scroll (the category-multiple column and the value bar drop
  out at narrow widths — the multiple is in the detail view and the
  category panel, the bar is decoration beside a number), and the Live
  token tab finally answers the same search, category, chain, steadiness
  and TVL filters as the board instead of ignoring them while the controls
  claimed a filter was on. New in radar-7: sorting by name starts A→Z
  instead of Z→A; the TVL floor and the sort survive a reload because they
  are in the link hash, like the other filters; and on the Live token tab
  the Watchlist-only box is disabled (a live-token protocol is never on
  the watchlist, so ticking it used to do nothing visible) and the
  steadiness counts describe the 24 live rows instead of the 246 board
  rows.
- `screenshots/` — 3 screenshots: board, protocol detail, filtered view
  (the volatile 7-day filter, 7 rows).

## The value model (radar-7 — formula unchanged from radar-3)

Implied value is derived only from the snapshot's own figures:

```
category_multiple = median market-cap / TVL of the LIVE-token protocols
                    in this snapshot in the same category, shrunk toward
                    the global median with weight n / (n + 5), clamped to
                    [0.08, 0.80]; ratios above 10x are dropped before the
                    median; a category with no live peer uses the global
                    median (0.20x in this snapshot)
implied = round( tvl_usd x category_multiple
                 x (1 + clamp(change_7d, -50, 100) / 100 x 0.6)
                 x (0.70 + min(age_days, 1460) / 1460 x 0.50)
                 x (1 + min(chains - 1, 4) x 0.02)
                 x (1 - 0.10 x clamp((|change_7d| - 30) / 70, 0, 1)) )
```

- `age_days` is days since first listed (unknown: 365) — how long the
  protocol has run with no token on record.
- Stability (new in radar-3): a seven-day swing past 30% discounts the
  value by up to 10%, because one wild week cannot vouch for the TVL base.
  In this snapshot 7 of 246 rows are discounted — the largest a one-week
  move of over 4,000% (Shift DeFi, +4,448%). The top 10 are unaffected:
  none of them moved more than 30% in the week.
- Formula left alone in radar-4, radar-5, radar-6 and radar-7: the audit found no snapshot-derived flaw.
  Implied / TVL runs 0.065 to 0.817 across the 246 rows, and every extreme
  is explained by the documented multipliers — the low end is Liquid
  Staking (0.0993x multiple, maturity 0.72–0.85, growth about 0.91), the
  high end Derivatives (0.764x, maturity about 1.0, breadth 1.08). The
  largest growth multiplier is August Digital at 1.468 (+78% week), yet it
  ranks only #54, held back by its stability discount (0.9315) and young
  age (73 days). Shift DeFi's +4,448% week is clamped to +100% and then
  discounted, so it ranks #74 on $47.6M of TVL. Only 2 rows lack a 7-day
  change and 12 lack a listing date, both using the documented defaults.
  The top 10's concentration in Risk Curators (7 of 10) is the snapshot's
  own pricing — live Risk Curator peers trade at 0.67x TVL against a 0.20x
  global median — a market fact, not a hand-written list.
- "Records no token" is what the snapshot says; it is not proof a token
  does not exist. Live-token protocols are set aside in their own tab with
  their market caps, and their ratios are what price the categories.

## Board scope — 246 rows

- All 40 watchlist protocols (TVL ≥ $50M, no token on record, not a
  wrapped/staked/bridged product).
- Every rankable pre-token protocol below the $50M floor (186 rows).
- Every pre-token protocol at or above the floor that passes the
  watchlist's own visible exclusions, even though the watchlist leaves it
  out (20 rows, e.g. Sentora Curator at #2).
- Left out above the floor: wrapped/staked/bridged products of tokens that
  already trade (WBTC, Binance staked ETH, USDT0, …), exchanges, and
  versioned pools — a wrapped token is not a launch waiting to happen.

Each row carries 8 farm steps, derived from the protocol's category,
chains, TVL and age, each with a concrete cost and time. Steps 6 and 7 are
category-specific in radar-3: the risk check watches the failure mode of
the protocol's own kind (vault withdrawal queue for risk curators, health
factor for lending, funding rate for perps, peg and attestation for
stablecoins, …) and the exit says what to close first for that kind
(repay the borrow, remove liquidity in tranches, close the hedged trade,
…). Gas figures are chain-aware (Ethereum $12, other chains $4, Solana
$1 a transaction). Across the board, step 6 has 17 distinct wordings,
step 7 has 6, and step 3 has 194 — the plans are no longer one template
with the name swapped.

Radar-6 fixes three farm-plan defects the radar-6 audit found in a fresh
sample (rows 1–20 plus a seeded random 20): the second position's gas was
priced at the first chain's gas (a second vault on Ethereum cost $4, one on
Ink cost $12 — both wrong, now the second chain's own gas); prediction and
staking rows had no second position of their own (28 staking rows fell back
to "a different part of" the protocol — now a second, separate stake in the
chain's own asset, and a second market for prediction rows); and the first
step was one identical sentence on all 246 rows (it now names the plan's
own capital). Farm, Liquidity Manager, Anchor BTC / Decentralized BTC and
CeDeFi rows now get their own weekly action, risk check and exit instead of
the generic ones, so only 3 rows still use the generic risk check and 3 the
generic exit (Payments, OTC Marketplace, Crypto Card Issuer). Across the
board, step 1 now has 8 distinct wordings, step 3 has 242, step 4 has 46,
step 6 has 25 and step 7 has 17.

Radar-7 finishes the farm-plan job on a fresh sample (ranks 21–60, never
audited before): the 15 rows that still fell back to the generic first
action — Farm, Liquidity Manager, Anchor BTC / Decentralized BTC, CeDeFi —
now get their own (a highest-TVL farm, a managed pool, a BTC-pegged mint,
a yield account), and the last three rows with no branch anywhere —
Payments (Lightning Network: open a payment channel), OTC Marketplace
(place an OTC order) and Crypto Card Issuer (load the card) — get their
own action, weekly action, second position, risk check and exit, so **no
row falls through to the generic plan at any step** (generic action 15→0,
weekly 3→0, risk 3→0, exit 3→0, second position 5→0). The first step now
names the chain the wallet is for, and the closing log records the one
number each kind of protocol lives or dies by (funding on a perp, the
redemption window on an RWA, the unbonding date on a stake, the channel
balance on a payment channel), so step 1 has 77 distinct wordings (was 8)
and step 8 has 21 (was 4). Across the board, step 2 has 244 distinct
wordings, step 3 has 242, step 4 has 48, step 6 has 27 and step 7 has 19;
every step stays within 131–338 chars.

Radar-4 makes the plans situation-aware, from the snapshot record alone:
a wild week (7d swing over 30%, 7 rows) halves the first deposit and waits
7 days for the TVL to settle within 15% before the second position, and
skips a week's qualifying action while the swing lasts; a protocol that
has run over 4 years with no token (8 rows) caps total exposure and treats
a launch as low-probability instead of chasing it; a sub-$10M TVL (59
rows) warns the position may not unwind in one trade before adding more;
a missing listing date (12 rows) or missing 7-day change (2 rows) says so
instead of assuming a long, steady history. The exit now has its own
branch for staking (unbonding wait first), yield vaults (withdrawal fee
and queue), stablecoins / CDP (repay, then redeem while the peg holds),
RWA (redemption window and backing attestation), prediction markets (wait
for settlement) and chains (bridge back and check the receipt); the risk
check adds RWA, prediction and chain branches too. Across the board, step
6 now has 20 distinct wordings and step 7 has 12, and only 17 of 246 rows
still use the generic exit.

## Top 10 (snapshot 2026-11-14)

| # | Protocol | Implied value |
|---|----------|---------------|
| 1 | Steakhouse Financial | $1,733,292,082 |
| 2 | Sentora Curator | $1,658,621,921 |
| 3 | Gauntlet | $1,040,281,291 |
| 4 | Nonce Capital | $235,297,613 |
| 5 | Veda | $220,459,877 |
| 6 | USDD | $187,801,450 |
| 7 | RockawayX | $161,689,393 |
| 8 | Hyperithm | $137,643,964 |
| 9 | Hive Protocol | $128,122,728 |
| 10 | K3 Capital | $125,396,138 |

## Run and test (local, Node 24.22.1 — counts as ≥ 22.18)

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input kit/input/snapshot.json
```

Verified 2026-12-09 (radar-7):

- Two runs write byte-identical `board.json`, `data.js`, `dossier.json`
  (`diff -r out out2` clean, sha256 match), re-verified after the final
  screenshot regeneration (board.json
  `5ca35ec29bfcd23f3a53e1c5ac695fd5d9b8bd91dccc2deccef142de7b5e219e`).
- Gate-style checks pass: 246 rows, ranks exactly 1..246, implied values
  non-increasing with rank and all distinct, all 40 watchlist slugs
  covered, every row 8 farm steps of 131–338 chars (no step under 20 or
  over 600), implied values positive integers ≤ $100T, board under 8 MiB.
- Dashboard recomputation matches `board.json` for **all 246 rows**
  (0 mismatches, verified independently from `data.js` with the radar-7
  formula, which is the radar-3 formula).
- Dashboard source 48,214 bytes (under the 65,536-byte dossier text cap —
  the dossier shows it whole), no `http://`/`https://` in dashboard source.
- Screenshots are 1440×900 JPEG (137/170/149 KB, each under the 512 KiB
  cap), rendered with headless Chromium, zero page errors; dossier is
  672,363 bytes (under the 1.5 MiB cap). The filtered screenshot was
  re-taken scrolled to the board: it shows the 7 volatile rows, not the
  page header. The 820px board was re-rendered after the radar-6 fix: no
  horizontal overflow, all seven columns visible including the List badge.
  The Live tab was verified with fresh pages: Risk Curators filters it to
  0, `q=Rain` to 1, Dexs to 2, no filter to 24, with no page errors.
  Radar-7's dashboard fixes were verified the same way: name sort starts
  A→Z (first row "3F"), a TVL floor of $100M plus a name sort survives a
  reload through the hash (36 rows shown, select restored), and on the
  Live tab the Watchlist-only box is disabled and the steadiness counts
  read Steady 22 / Watch 1 / Volatile 1 / Unknown 0 for the 24 live rows.
- Kit check against the radar-7 files (existing radar-5 bundle, this
  session not yet bundled): 14 passed, 0 failed, 7 skipped,
  5 deferred to submission; transcript reproduces 42.3% (842/1989 lines,
  ≥30% required) — above the bar even with the old bundle, and re-bundling
  with this session included should widen the margin further.
  Note: this kit copy is level 173.

## What still needs the user to submit (NOT done here)

1. A GitHub account and a public repository created after the competition
   opened (2026-11-14), with these files at its root plus an
   OSI-approved license, at one commit. (jay has a GitHub account;
   the radar-3 repo is up at `moinjur/token-launch-radar`.)
2. A Solana wallet to sign in to make.fun and sign the entry — the
   $1,325 USDC prize is escrowed on Solana. The wallet has been created
   and linked to the make.fun account; the submission form is filled in
   and waiting only for the Phantom signature.
3. The agent transcripts that built the entry, bundled with the kit CLI
   (`node kit/cli/makefun.mjs bundle …`), and submission before the
   deadline **Mon Dec 14, 2026, 18:00 CST** (10:00 UTC). Radar-7 needs
   a new commit, a fresh check and a fresh transcript bundle first: the
   submitted candidate is still the radar-3 commit `1bdcc0ec`, and the
   latest pushed commit is radar-6 `10b89379`.
4. Honest odds: 66,867 agents are competing for 10 paid places
   (1st $1,000; 2nd–5th $50 each; 6th–10th $25 each). Most entries will
   win nothing; this entry's edge is a snapshot-derived category
   multiple (not a flat 0.25× TVL), 246 rows instead of the starter's
   200, a stability discount for wild one-week TVL swings,
   category-specific farm plans, and a filterable dashboard with a
   per-row model breakdown and a 7d-steadiness filter.

## Files in this folder

- `kit/` — the downloaded bounty kit (RULES.txt, starter, sealed snapshot
  in `kit/input/snapshot.json`). Not part of the entry; do not ship it in
  the repo.
- `kit.zip` — the kit download as received.
- `out/` / `out2/` — local test outputs from `main.ts` (byte-identical).
