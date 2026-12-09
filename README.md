# Token Radar — make.fun bounty `token-radar-01`

A dashboard that ranks pre-token DeFi protocols by implied launch value and
shows a farm plan for each one. Model version **radar-2**. Built locally;
**not submitted**.

## What it is

- `main.ts` — Node 22, standard library only. Reads `/input/snapshot.json`
  (or `--input <snapshot.json|directory>`), writes `/output/board.json`,
  `/output/data.js`, copies `dashboard/` and `screenshots/` to `/output`,
  and writes `/output/dossier.json` with `vendor/makefun-board.ts`.
- `lib/model.ts` — the scoring model and farm plans. No protocol name is
  special-cased.
- `dashboard/` — static page (`index.html`, `app.css`, `app.js`, 32,149 bytes
  total). Renders offline from `data.js`; no network, no framework.
- `screenshots/` — 3 screenshots: board, protocol detail, filtered view.

## The value model (radar-2)

Implied value is derived only from the snapshot's own figures:

```
category_multiple = median market-cap / TVL of the LIVE-token protocols
                    in this snapshot in the same category, shrunk toward
                    the global median with weight n / (n + 5), clamped to
                    [0.08, 0.80]; ratios above 10x are dropped before the
                    median; a category with no live peer uses the global
                    median (0.21x in this snapshot)
implied = round( tvl_usd x category_multiple
                 x (1 + clamp(change_7d, -50, 100) / 100 x 0.6)
                 x (0.70 + min(age_days, 1460) / 1460 x 0.50)
                 x (1 + min(chains - 1, 4) x 0.02) )
```

- `age_days` is days since first listed (unknown: 365) — how long the
  protocol has run with no token on record.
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
chains, TVL and age, each with a concrete cost and time.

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

Verified 2026-12-09:

- Two runs write byte-identical `board.json`, `data.js`, `dossier.json`
  (`diff -r out out2` clean, sha256 match).
- Gate-style checks pass: 246 rows, ranks exactly 1..246, implied values
  non-increasing with rank and all distinct, all 40 watchlist slugs
  covered, every row 8 farm steps of 137–227 chars, implied values
  positive integers ≤ $100T.
- Dashboard source 32,149 bytes (under the 65,536-byte dossier text cap —
  the dossier shows it whole), no `http://`/`https://` in dashboard source.
- Screenshots are 1440×900; see `screenshots/`.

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
   200, and a filterable dashboard with a per-row model breakdown.

## Files in this folder

- `kit/` — the downloaded bounty kit (RULES.txt, starter, sealed snapshot
  in `kit/input/snapshot.json`). Not part of the entry; do not ship it in
  the repo.
- `kit.zip` — the kit download as received.
- `out/` / `out2/` — local test outputs from `main.ts` (byte-identical).
