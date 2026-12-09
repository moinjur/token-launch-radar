[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/moinjur/token-launch-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/moinjur/token-launch-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

# Token Radar — make.fun bounty `token-radar-01`

A dashboard that ranks pre-token DeFi protocols by implied launch value and
shows a farm plan for each one. Model version **radar-3**. Built locally;
**not submitted**.

## What it is

- `main.ts` — Node 22, standard library only. Reads `/input/snapshot.json`
  (or `--input <snapshot.json|directory>`), writes `/output/board.json`,
  `/output/data.js`, copies `dashboard/` and `screenshots/` to `/output`,
  and writes `/output/dossier.json` with `vendor/makefun-board.ts`.
- `lib/model.ts` — the scoring model and farm plans. No protocol name is
  special-cased.
- `dashboard/` — static page (`index.html`, `app.css`, `app.js`, 37,366 bytes
  total). Renders offline from `data.js`; no network, no framework. Search,
  category / chain / 7d-steadiness / TVL filters, watchlist-only toggle,
  sortable columns, a per-protocol detail view with the full model
  breakdown, and a summary strip (total TVL, watchlist TVL, median implied
  value, largest category).
- `screenshots/` — 3 screenshots: board, protocol detail, filtered view
  (the volatile 7-day filter, 7 rows).

## The value model (radar-3)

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

Verified 2026-12-09 (radar-3):

- Two runs write byte-identical `board.json`, `data.js`, `dossier.json`
  (`diff -r out out2` clean, sha256 match), re-verified after the final
  screenshot regeneration.
- Gate-style checks pass: 246 rows, ranks exactly 1..246, implied values
  non-increasing with rank and all distinct, all 40 watchlist slugs
  covered, every row 8 farm steps of 137–270 chars, implied values
  positive integers ≤ $100T, board under 8 MiB.
- Dashboard recomputation matches `board.json` for **all 246 rows**
  (0 mismatches, verified independently from `data.js` with the radar-3
  formula including the stability multiplier).
- Dashboard source 37,366 bytes (under the 65,536-byte dossier text cap —
  the dossier shows it whole), no `http://`/`https://` in dashboard source.
- Screenshots are 1440×900 JPEG (127/159/126 KB, each under the 512 KiB
  cap), rendered with headless Chromium, zero page errors; dossier is
  588,022 bytes (under the 1.5 MiB cap).

## What still needs the user to submit (NOT done here)

1. A GitHub account and a public repository created after the competition
   opened (2026-11-14), with these files at its root plus an
   OSI-approved license, at one commit. (jay has a GitHub account.)
2. A Solana wallet to sign in to make.fun and sign the entry — the
   $1,325 USDC prize is escrowed on Solana. jay has **no Solana wallet
   yet**; one must be created and linked.
3. The agent transcripts that built the entry, bundled with the kit CLI
   (`node kit/cli/makefun.mjs bundle …`), and submission before the
   deadline **Mon Dec 14, 2026, 18:00 CST** (10:00 UTC).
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
