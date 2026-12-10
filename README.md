[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/moinjur/token-launch-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/moinjur/token-launch-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

# Token Radar — make.fun bounty `token-radar-01`

A dashboard that ranks pre-token DeFi protocols by implied launch value and
shows a farm plan for each one. Model version **radar-26**. Built locally;
**not submitted** — the submitted candidate is still the radar-3 commit
`1bdcc0ec`; the latest pushed commit is radar-25
`c3df8f9417b163709e9fa43f104406ce7cbbfdda` (all 8 files including
README.md), and
radar-26 needs a new commit, a fresh check and a fresh transcript bundle
before it can be submitted.

## What it is

- `main.ts` — Node 22, standard library only. Reads `/input/snapshot.json`
  (or `--input <snapshot.json|directory>`), writes `/output/board.json`,
  `/output/data.js`, copies `dashboard/` and `screenshots/` to `/output`,
  and writes `/output/dossier.json` with `vendor/makefun-board.ts`.
- `lib/model.ts` — the scoring model and farm plans. No protocol name is
  special-cased.
- `dashboard/` — static page (`index.html`, `app.css`, `app.js`, 65,014 bytes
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
  rows. New in radar-8: no new layout — keyboard use is now consistent
  (Space activates a category row and a top-5 card, like a board row; the
  sorted column carries `aria-sort` and every sort button names its column,
  so the sort state is no longer visible-only; closing the detail drawer
  returns focus to the row or card that opened it instead of dropping it on
  the page). New in radar-9: the search box keeps the caret — typing
  rebuilt the whole page and destroyed the box on the first keystroke, so
  typing "Rain" left only "R" in the box and the rest of the word never
  reached the filter; the box is now refocused with the caret put back
  after the rebuild. New in radar-10: the board itself moves up — the
  controls and the table now follow the summary strip instead of sitting
  below the category panel and the top-5 cards, so the first screen shows
  the ranking (the old "board" screenshot showed no board row at all),
  and the detail drawer gains previous / next rank buttons, so the
  ranking can be walked without closing it (the buttons are disabled at
  rank 1 and rank 246, and the link hash follows the walk). New in
  radar-11: no new layout — the drawer used to list every chain a
  protocol runs on (45 for Steer Protocol, six lines of names before the
  model), so its chain line is now the first six plus a count of the
  rest ("and 39 more chains"). New in radar-12: no new layout — the Rank
  and Implied value headers shared one sort key, so both showed the sort
  mark and both carried `aria-sort="descending"` at once; Rank now has
  its own key (rank 1 first), and missing values sort the way the model
  scores them (a missing 7d change as 0%, a missing age as 365 days)
  instead of as infinities, so sorting by Age no longer puts the 12
  rows with no listing date first as "unknown". New in radar-13: no new
  layout — the spotlight used to claim #1 held the largest TVL, which
  Sentora Curator beats by $3.6M, so the line now names the TVL rank #1
  actually holds (#2) and the multipliers where it actually beats #2
  (age 1.5y, breadth 11 chains), computed from the rows, not asserted.
  New in radar-14: no new layout — the Live token tab had no sort buttons
  at all, so its list ignored the sort state the board carries; its headers
  are now the same sort buttons as the board's (Protocol, TVL, 7d, Market
  cap), and a board-only sort key falls back to market cap, the order the
  tab arrives in. New in radar-15: no new layout — the Live tab's sort was
  invisible: its list falls back to market cap when the sort key is a
  board-only one, but no header showed the mark or carried `aria-sort`
  (with the default sort the list was ordered by market cap descending
  while every header looked unsorted); the headers now show the tab's
  effective sort, shared with the sort itself through one `liveSort()`
  helper, so the default view reads "Market cap v" with
  `aria-sort="descending"`. New in radar-16: no new layout — the board
  caption now names the order the table is actually in (before, it always
  read "strongest implied value first", even after a name sort put 3F at
  #104 on top), and the Live tab's first column, which read "live" on all
  24 rows, now carries each row's rank by market cap, like the board's
  Rank column. New in radar-18: no new layout — a shared link pasted
  into a tab that is already open did nothing: changing only the hash
  does not reload the page, so the detail drawer stayed shut and the
  filters stayed where they were even though the address bar now named
  a different view. A `hashchange` listener now resets the view, re-reads
  the hash and re-renders, so pasting `#p=veda` into an open tab opens
  Veda's detail and pasting `#category=Dexs` filters to 21 rows. New in
  radar-19: the model panel's formula now writes the stability term with
  the clamped 7-day change, like the code already did — the raw change
  gave Anemoy Capital (-72.71%) a 0.939 stability multiplier on paper
  while the model gives 0.9714 — and the 5 Chain rows' first action and
  second position now name the chain itself ("Bridge $50 of USDC to
  Abstract", "a second native app on BSquared") instead of "{name}'s
  chain". New in radar-20: no new layout — the model panel's multiple
  table lists 10 of 37 categories but nothing said so; it now reads
  "Top 10 categories by rows on the board." New in radar-21: the sort
  button in each table header now fills the whole header cell — it used
  to be only as wide as its label (76px inside a 196px Market cap cell),
  so clicking the rest of the header did nothing. New in radar-22: no
  new layout — the small-TVL check's default wording contradicted the
  plan's own exit on 22 rows (a perps trade is closed, a yield vault
  exits through a queue, a lending position repays first, a BTC-pegged
  asset is redeemed), so each kind now gets its own check, and the
  model table's top-10-by-rows now breaks its tie by total implied
  value, so CDP takes the 10th slot over Yield Aggregator. New in
  radar-23: no new layout — the small-TVL check's DEX wording
  ("unwound in one trade") contradicted the plan's own exit, which
  removes liquidity in two tranches, so the check now names the
  two-tranche unwind, and the page no longer makes a failed request
  (its only one was the browser's automatic favicon fetch, 404). New in
  radar-24: no new layout — three first actions named the wrong asset:
  Starknet BTC Staking staked STRK, but BTC staking locks wrapped BTC
  and pays rewards in STRK; Echo Bridge bridged USDC, but it runs only
  on BSquared and Bitcoin and moves BTC assets; wTAO bridged USDC, but
  it is the lock-and-mint bridge for TAO itself. All three now name the
  asset they actually move. New in
  radar-25: two farm-plan defect classes fixed — seven CDP rows now
  supply their vault's real collateral instead of USDC (USDD takes TRX,
  Felix CDP HYPE, Bucket CDP SUI, BIMA CDP, Kava Mint and BTCFi CDP BTC,
  Swan DAO wstETH), and seven bridge rows no longer invent a second
  destination chain (five name their one destination, Pacifica Bridge
  deposits into Pacifica on Solana, ObeliskBTC gets the staking plan);
  and the page's two medians are now true medians (Prediction Market
  $78.2M to $40.3M). New in
  radar-26: two missing branches in the per-kind helpers, the last two
  kinds with a plan but no wording of their own — the closing-log helper
  had no Farm or Insurance branch, so the 3 Farm rows (Stellar DeFi Hub,
  Zircuit Staking, Katana Pre-Launch) and the 1 Insurance row (Firelight)
  fell through to the generic tail, and the staking risk check told the
  3 BTC-staking rows (b14g, ObeliskBTC, Starknet BTC Staking) to watch
  "the chain's base staking rate", a rate that does not exist for BTC.
  No dashboard change: the 1440×900 and 820px renders were clean and
  every click-through worked, so nothing visual was rewritten.
- `screenshots/` — 3 screenshots: board, protocol detail, filtered view
  (the volatile 7-day filter, 7 rows).

## The value model (radar-26 — formula unchanged from radar-3)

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
                 x (1 - 0.10 x clamp((|clamp(change_7d, -50, 100)| - 30) / 70, 0, 1)) )
```

- `age_days` is days since first listed (unknown: 365) — how long the
  protocol has run with no token on record.
- Stability (new in radar-3): a seven-day swing past 30% discounts the
  value by up to 10%, because one wild week cannot vouch for the TVL base.
  In this snapshot 7 of 246 rows are discounted — the largest a one-week
  move of over 4,000% (Shift DeFi, +4,448%). The top 10 are unaffected:
  none of them moved more than 30% in the week.
- Formula left alone in radar-4, radar-5, radar-6, radar-7, radar-8,
  radar-9, radar-10, radar-11, radar-12, radar-13, radar-14, radar-15,
  radar-16, radar-17, radar-18, radar-19, radar-20, radar-21,
  radar-22, radar-23, radar-24, radar-25 and radar-26: the audit found no snapshot-derived flaw.
  Re-checked for radar-26: implied / TVL still runs 0.065 to 0.817, August
  Digital's 1.4679 growth multiplier still ranks only #54, and Shift DeFi's
  +4,448% week is still clamped then discounted to rank #74.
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

Radar-8 fixes the last template sentence the radar-8 audit found in a
fresh sample (ranks 61–71, 73–83, 85–95, 97–103, never audited before):
the hold step was one plain sentence on 226 of 246 rows, so it now carries
the same per-kind watch as the closing log (what to check while the
position is held — the curator's allocations, the health factor, the
funding rate, the redemption window, …), and the weekly step names the
protocol it belongs to instead of reading as a standing instruction. It
also fixes a cost contradiction on the 7 volatile rows: the weekly step
tells the farmer to skip the week's action while the TVL swings, but its
cost still charged a week's gas; a skipped week now costs no gas. Across
the board, step 4 now has 246 distinct wordings (was 48) and step 5 has 56
(was 11); step 1 has 77, step 2 has 244, step 3 has 242, step 6 has 27,
step 7 has 19 and step 8 has 21; every step stays within 131–338 chars.

Radar-9 fixes the last copy-paste the radar-9 audit found in a fresh
sample (ranks 104–143, never audited before): steps 1, 5, 6, 7 and 8 never
named the protocol, so two rows of the same kind got byte-identical risk
checks (only 27 distinct wordings across 246 rows), exits (19) and closing
logs (21) — the plan read as its category's template with the name swapped
in steps 2–4 only. Every step now names the protocol it belongs to (and
its chain where the position sits): the wallet step farms on the named
protocol, the hold step holds the named position, the risk check opens
"The {name} position on {chain}: …", the exit opens "When you exit {name}
on {chain}: …", and the log is kept for the named protocol. Across the
board, every step now has 242–246 distinct wordings (step 1: 77→246,
step 5: 56→246, step 6: 27→246, step 7: 19→246, step 8: 21→246; steps 2
and 3 stay at 244 and 242 — two rows share a name there); every step
stays within 131–355 chars.

Radar-10 fixes what the radar-10 audit found in a fresh sample (ranks
184–226 excluding the radar-5 every-12th rows, never audited before): the
RWA first action never named its protocol, so two pairs of RWA rows got
byte-identical step 2s, and the volatile wait step never named its
protocol either, so two groups of three volatile rows shared step 3
byte-for-byte — both now name the protocol (and the wait step its
chain). A chain literally named "Stable" made five of Theo Network
thBill's steps read "on Stable", so the plan now uses the protocol's
next chain (Ethereum) instead. A second stake stays on the first chain,
but its cost was charged at the second chain's gas (a second stake on
Ethereum cost $4, one on Cronos $1) — it now pays the first chain's
gas. The staked asset is now named on fourteen more chains (TON, CRO,
TRX, WEMIX, ALGO, STRK, QUBIC, FLR, HYPE, XIN, XDC, BNC, MON, ZIG), so
no staking row falls back to "the chain's native staking asset". The
prediction second position names the chain it sits on, so its text
agrees with the second chain's gas it is charged. Across the board,
**every step now has 246 distinct wordings** (steps 2 and 3 were 244
and 242 — no two rows share any step); every step stays within
131–355 chars.

Radar-12 fixes what the radar-12 audit found in a fresh sample (ranks
227–246 plus the never-audited gaps 72, 84 and 96): the plan's own
arithmetic did not add up. Step 1 said the wallet "holds only the $X you
plan to farm", but step 2 then deposited $X and step 3 added another
$X/2 — a $250 plan deployed $375 out of a wallet holding $250, on 176
of 246 rows. The wallet now holds the plan's total (first position plus
second position: $375/$150/$75 by tier; a volatile row halves the first
position, so its total is exactly the tier capital), the hold step's
"the $X stays" is the same total, and an old row's "cap total exposure
at $X" is the total too — before, the cap was already broken by the
plan's own second deposit. The weekly action also paid half a
transaction's gas (Ethereum $6 against a $12 deposit); a weekly action
is one transaction on the same chain, so it now pays the setup gas
($12/$4/$1). Every step still has 246 distinct wordings; every step
stays within 131–355 chars.

Radar-13 fixes what the radar-13 audit found across all 246 rows, in
the same arithmetic class: the plan's gas was charged twice or never.
Step 1 charged the first transaction's gas ($12 on Ethereum) for
creating the wallet, and step 2 charged the same $12 again for the
deposit — but creating a wallet costs no gas, and the deposit IS the
first transaction, so the same $12 was counted twice on every row;
step 1 now costs nothing to set up. The exit step never priced the
withdrawal it describes (246 of 246 rows): withdrawing in two tranches
is two transactions, withdrawing in one go is one, and the cost field
said only "no fee to check" while step 8 waved at "withdrawal gas"
that no step ever priced; the exit now costs the withdrawal itself
(one or two transactions at the unwind gas: $10 on Ethereum, $4 on
other chains, $1 on Solana), and step 8 costs nothing but the log.
And a second bridge was charged the destination chain's gas (the 6
bridge rows with a second chain paid $4 to bridge from Ethereum
instead of $12): the bridging transaction is submitted on the source
chain, so it now pays the first chain's gas and the step names the
source chain it bridges from. Every step still has 246 distinct
wordings; every step stays within 131–368 chars.

Radar-14 fixes what the radar-14 audit found across all 246 rows, in the
same arithmetic class, plus the two rows two situation flags share. The
volatile wait step replaced the second position wholesale, so the small-TVL
warning the other 57 small rows get was dropped on the 2 rows that are both
volatile and small (Manifest Trade, Monolith Market): they added the second
position after the wait with no check that it can unwind. The wait step now
carries the same warning as every other small row. And the wait step's own
time said "10 minutes" — the time of an ordinary second deposit — but the
step IS a 7-day wait (another 7 if the TVL is still swinging), so its time
now says so. Every step still has 246 distinct wordings; every step stays
within 131–396 chars.

Radar-15 fixes what the radar-15 audit found, and found nothing to rewrite
in the farm plans. The audit read ranks 227–246 in full plus the 11 rows in
the smallest categories (both Prediction Market rows, Payments, OTC
Marketplace, Crypto Card Issuer, both Stablecoin Wrappers, Governance
Incentives, both Dual-Token Stablecoins, Interest Rate Derivatives) and
re-ran the whole-board arithmetic: wallet equals first plus second deposit
on all 246 rows, step-2 gas equals the first chain's setup gas, the weekly
gas equals the first chain's setup gas, the step-5 hold equals the wallet,
the exit gas is one or two transactions at the unwind gas, and the step-6
unwind/move/bridge-back gas matches the unwind table on all 67 rows that
charge one — 0 mismatches in every class. Step-6 times are category-true
(weekly for derivatives, per-transfer for bridges, per-market for
prediction, per-trade for the OTC row) and the hold time tracks age (young
protocols hold 60 days, protocols over a year hold 30). The one real
change is the dashboard: the Live tab's sort was invisible (see above),
so its headers now show the tab's effective sort. The stale
`radar-13` header comment in `lib/model.ts` is corrected to radar-15.
Every step still has 246 distinct wordings; every step stays within
131–396 chars.

Radar-16 fixes what the radar-16 audit found in a fresh sample (the 40
smallest-TVL rows, never audited as a sample before) plus the whole-board
gas audit re-run: a bridge moves the asset that lives on its source chain,
and USDC does not live on Bitcoin, so the four Bitcoin-first bridges
(ObeliskBTC, Circle Bitcoin, tzBTC, Citrea Bridge) told the farmer to
bridge USDC on Bitcoin, where there is no USDC to bridge — they now
bridge BTC. The whole-board audit re-run found 0 mismatches in every
other class (wallet total, step-2 capital and gas, step-3 capital and gas,
hold cost, exit cost, weekly gas), so nothing else in the plans was
rewritten. Every step still has 246 distinct wordings; every step stays
within 131–396 chars.

Radar-17 fixes what the radar-17 audit found in a fresh sample (ranks
11–20 read in full) plus the whole-board gas and chain-name audit
re-run: the two Stablecoin Wrapper rows (Saturn, USDCx) got the
stablecoin plan — "mint or deposit the stable asset" — and their exit
told the farmer to "repay any mint or borrow in full", a step the plan
never took, because a wrapper wraps an existing stablecoin and nothing
is minted or borrowed. They now get their own action, weekly action,
second position and exit (deposit the underlying stablecoin, hold the
wrapped token, unwrap it back in two tranches). The two Dual-Token
Stablecoin rows (Hylo, RIF ON CHAIN) really do mint against collateral,
so they stay on the 'stable' branches. The whole-board audit re-run
found 0 mismatches in every gas and capital class and 0 chain names a
plan puts a position on that the protocol does not run on, so nothing
else in the plans was rewritten. Every step still has 246 distinct
wordings; every step stays within 131–396 chars.

Radar-18 fixes what the radar-18 audit found in a fresh sample (the 20
lowest and the 20 highest implied / TVL rows, never audited as a sample
before) plus the whole-board audit re-run: one Chain row, Abstract
(#119), had its farm plan located on Ethereum — "farm on Abstract on
Ethereum", $12 Ethereum gas — to use the chain's own apps, but Abstract
is itself a chain and its apps run on Abstract, not Ethereum; the
snapshot records it under its settlement chain. A `selfChain` helper
now treats a Chain-category protocol whose name is a single word and
contains none of its recorded chains as the chain itself, so Abstract's
plan now farms on Abstract, bridges to Abstract's chain, and pays the
generic $4 gas. Hive Protocol (#9) was checked the same way and left
unchanged: Hive is B² Hive, a staking protocol on the B² chain, not a
chain itself, so its plan (bridge USDC to BSquared, use native apps)
stays. The whole-board audit re-run found 0 mismatches in every class
(wallet total, step-2 gas, weekly gas, hold cost, exit cost, foreign
chains) and no "on Abstract on Abstract" duplication, so nothing else
in the plans was rewritten. Every step still has 246 distinct
wordings; every step stays within 131–396 chars.

Radar-19 fixes what the radar-19 audit found in a fresh sample (the 153
single-chain rows, never audited as a sample before) plus the whole-board
audit re-run: the 5 Chain rows' first action and second position both said
"{name}'s chain" — "Bridge $50 of USDC to Abstract's chain", "a second
native app on Abstract's chain" — which radar-18 left behind when it moved
Abstract's plan onto Abstract itself: a chain cannot own a chain, and for
Hive Protocol, Noble, XION Finance and Chiliz Governance Staking it never
said which chain the apps run on. Both steps now name the plan's own chain
(Abstract, BSquared, Noble, Chiliz, XION). The dashboard's model formula
is fixed in the same round: it wrote the stability term with the raw 7-day
change, `clamp((|change_7d| - 30) / 70, 0, 1)`, but the model clamps the
change to [-50, 100] first, so for the one row past -50% — Anemoy Capital
at -72.71% — the displayed formula gave a 0.939 stability multiplier
while the model, the detail drawer and the recomputation all give 0.9714.
The formula now writes the clamped change, in the dashboard and in this
README, like the code and the model header comment already did. The
whole-board audit re-run found 0 mismatches in every gas and capital
class and 0 chain names a plan puts a position on that the protocol does
not run on (the 13 single-chain step-3 flags were the chain literally
named Mint, the substring Canto inside Canton, and Bifrost inside
Bifrost Network). Every step still has 246 distinct wordings; every step
stays within 131–396 chars.

Radar-20 fixes what the radar-20 audit found in a fresh sample (the
singleton categories, never audited as a sample before) plus the
whole-board audit re-run: "dex" was matched as a substring, so the one
Indexes row (Set Protocol) got the DEX plan in every helper — provide
liquidity in a narrow range, swap, fee APR, remove liquidity — instead
of the index plan that already existed further down each helper ("Buy
$50 of the index and hold the index token"). Every `includes('dex')`
is now the word-boundary test `/\bdex/`, which matches "Dexs" and
"Leveraged Farming" but not "Indexes", and the log helper gains the
index branch it never had (an index row logged fee APR). The same
sample found two more category-level mismatches: the one Collateral
Markets row (Symbiotic) got the lending plan (supply, borrow 40%
against it, health factor), but a collateral market has no borrow
function — it deposits collateral to secure networks, and its risk is
an operator being slashed — so it now gets its own action, weekly
action, second position, risk check, exit, hold watch and log; and
the one CDP Manager row (Defi Saver Asset Management) was told to
"supply USDC to Defi Saver", but a CDP manager is a tool that takes
no deposits — its action and second position now open the CDP through
it. The dashboard's model table now says it is the top 10 categories
by rows on the board. The whole-board audit re-run found 0 mismatches
in every gas and capital class and 0 chain names a plan puts a
position on that the protocol does not run on. Every step still has
246 distinct wordings; every step stays within 128–396 chars (the
128-char floor is the Chain rows' short first action, not a truncated
step).

Radar-23 fixes what the radar-23 audit found in a fresh sample (the 40
lowest rows, ranks 207–246, never audited as a sample before — radar-19
audited the 153 single-chain rows, radar-21 the 49 rows with 4 or more
chains, radar-22 the 44 rows with 2 or 3 chains) plus the whole-board
audit re-run: the small-TVL check's DEX wording, "check the position
can be unwound in one trade", contradicted the plan's own exit on the
10 small Dexs rows — the last of the class radar-21 and radar-22 fixed
for the other kinds. Their exits remove liquidity in two tranches to
limit slippage, so one trade is the one thing the plan never does, and
in a thin pool it is exactly what would move the price; the check is
now "check the pool can clear the position in two tranches without
moving the price". The same branch covers Leveraged Farming and
Liquidity Manager rows, whose exits remove liquidity in two tranches
too, though no small row of either kind exists on this board. The
dashboard fix is small: the page made one failed request, the
browser's automatic favicon fetch (404, no favicon is linked), so
index.html now links an empty data-URI icon and the page loads with
zero failed requests. The whole-board audit re-run found 0 mismatches
in every gas and capital class and 0 chain names a plan puts a
position on that the protocol does not run on. Every step still has
246 distinct wordings; every step stays within 128–425 chars.
Radar-24 fixes what the radar-24 audit found in a fresh sample (ranks
100–160, never audited as a sample before — radar-19 audited the 153
single-chain rows, radar-21 the 49 rows with 4 or more chains,
radar-22 the 44 rows with 2 or 3 chains, radar-23 the 40 lowest rows)
plus the whole-board audit re-run: three first actions named the wrong
asset, the same defect class radar-16 fixed for the Bitcoin-first
bridges. Starknet BTC Staking was told to stake STRK, but Starknet's
BTC staking locks tokenized BTC (WBTC, tBTC, SolvBTC) and pays the
rewards in STRK — STRK is the reward, not the stake — so its action
and second position now stake wrapped BTC (1 row; Endur, the other
Starknet staking row, really does stake STRK). Echo Bridge was told
to bridge USDC, but it runs only on BSquared and Bitcoin and moves
BTC assets (UBTC, FBTC, WBTC) between them, so it now bridges BTC
(1 row). wTAO was told to bridge USDC, but it is the lock-and-mint
bridge for TAO itself — TAO locked on Bittensor, wTAO minted on
Ethereum — so it now bridges TAO (1 row). No dashboard change: the
1440x900 and 820px renders were clean (zero errors, zero failed
requests, no overflow) and every click-through worked, so nothing
visual was rewritten. The whole-board audit re-run found 0 mismatches
in every gas and capital class and 0 chain names a plan puts a
position on that the protocol does not run on. Every step still has
246 distinct wordings; every step stays within 128–425 chars.
Radar-25 fixes what the radar-25 audit found in a fresh sample (ranks
161–206, never audited as a sample before — radar-24 audited ranks
100–160, radar-23 the 40 lowest rows, radar-22 the 44 rows with 2 or 3
chains, radar-21 the 49 rows with 4 or more chains, radar-19 the 153
single-chain rows) plus the whole-board audit re-run: two defect
classes. Seven CDP rows were told to supply USDC as collateral, but
none of their vaults takes USDC — USDD vaults take TRX, Felix CDP takes
HYPE, Bucket CDP takes SUI, BIMA CDP takes BTC, Kava Mint takes BTC,
BTCFi CDP takes BTC, Swan DAO takes wstETH — so each first action now
supplies its vault's asset and mints (or, for BIMA's collar loans,
borrows USDC against) its own stablecoin. Seven bridge rows invented a
second destination chain: five single-destination bridges (TxFlow,
Morph, tzBTC, Citrea, Circle Bitcoin) now name the one chain they go
to, Pacifica Bridge now deposits into Pacifica on Solana instead of
bridging out, and ObeliskBTC is not a bridge at all — it restakes BTC —
so it now gets the staking plan (stake, second stake, weekly stake,
unbonding hold, yield risk, unbonding exit, unbonding log). The
dashboard fix is small: both medians on the page took
sorted[floor(n/2)], so a two-row category showed its largest row as its
median — Prediction Market read $78.2M for rows of $78.2M and $2.3M —
and the page now takes the true median ($40.3M; RWA $19.6M to $12.1M).
The whole-board audit re-run found 0 mismatches in every gas and
capital class and 0 chain names a plan puts a position on that the
protocol does not run on. Every step still has 246 distinct wordings;
every step stays within 128–425 chars.
Radar-22 fixes what the radar-22 audit found in a fresh sample (the 44
rows with 2 or 3 chains, never audited as a sample before — radar-19
audited the 153 single-chain rows, radar-21 the 49 rows with 4 or more
chains) plus the whole-board audit re-run: the small-TVL check's default
wording, "check the position can be withdrawn in one go", contradicted
the plan's own exit on 22 small rows — the same defect radar-21 fixed
for the 8 small curator rows, in four more kinds. A perps row's position
is a hedged trade its exit closes first and then withdraws the margin in
two tranches, so the check is now "check the hedged trade can be closed"
(6 rows: 5 Derivatives, 1 Interest Rate Derivatives). A yield vault's
exit runs through a withdrawal queue, like a curator vault's, so the check
is now the queue (6 rows: 4 Yield, 2 Yield Aggregator). A lending or CDP
position repays the borrow in full before the supply is withdrawn in two
tranches, so the check now names the repayment (8 rows: 4 Lending, 4
CDP). A BTC-pegged asset is redeemed, not withdrawn (1 row: SUBFROST).
The one Chain row's exit bridges the funds back, so its check is now
"check the funds can be bridged back" (Abstract). After this the default
wording fires on no row of this board. The dashboard's model table broke
its own tie silently: CDP and Yield Aggregator both hold 9 rows, so one
of them takes the 10th slot, and the table showed Yield Aggregator
($73.8M total implied) while leaving out CDP ($201.8M) — the table now
breaks row-count ties by total implied value, then by name, so the 10th
slot goes to CDP and RWA ($335.9M) sits above Lending ($107.0M) and
Derivatives ($235.8M) above Bridge ($77.4M) among the other tied pairs.
The whole-board audit re-run found 0 mismatches in every gas and capital
class and 0 chain names a plan puts a position on that the protocol does
not run on. Every step still has 246 distinct wordings; every step stays
within 128–396 chars.

Radar-21 fixes what the radar-21 audit found in a fresh sample (the 49
multi-chain rows with 4 or more chains, never audited as a sample
before — radar-19 audited the 153 single-chain rows) plus the
whole-board audit re-run: the first action never named the chain on 21
rows — every Perpetual / Derivatives / Basis Trading row (19) and both
Prediction Market rows: "Deposit $50 of USDC as margin on Axis and open
one small hedged trade" never said the margin goes on Ethereum, and
"Fund $100 and place one market position on Polymarket International"
never said the market is on Polygon, while every other category's first
action names its chain. Both actions now name the chain (the prediction
one names the USDC it funds with, too), and the one CDP Manager row's
first action now names the collateral it supplies ("Supply $100 of USDC
as collateral and open a CDP through Defi Saver Asset Management")
instead of borrowing "against the collateral" without ever saying how
much collateral there is. The same sample found the small-TVL warning
contradicting the exit on the 8 small curator rows: they were told to
check the position "can be withdrawn in one go" while their own exit
runs through a withdrawal queue and expects a delay — the check is now
the queue ("check the vault withdrawal queue is short enough to exit").
The dashboard's sort buttons now fill their whole header cell: the
button was only as wide as its label (76px inside a 196px Market cap
cell at 1440px), so a reader clicking the column head to sort it hit
dead space more often than the button — verified live, a click on the
centre of the header cell now sorts at 1440px and at 820px, where the
button's margins are matched to the narrower cell padding. The
whole-board audit re-run found 0 mismatches in every gas and capital
class and 0 chain names a plan puts a position on that the protocol does
not run on (the 17 substring flags were Plume inside Plume Mainnet and
Bifrost inside Bifrost Network). Every step still has 246 distinct
wordings; every step stays within 128–396 chars.

Radar-11 fixes what the radar-11 audit found in a fresh sample (ranks
144–183, never audited before): all 21 bridge rows said "Bridge $X to
{first chain}", so a rollup bridge "bridged to Ethereum" — the chain it
bridges FROM — the action now names the destination only as the
destination chain; the one Uncollateralized Lending row (3Jane Lending)
got the collateralized plan (supply, borrow 40% against it, health
factor 1.5), so it now gets its own action, weekly action, risk check,
exit, hold watch and log (supply the pool, watch the default rate); and
the small-TVL warnings were written for trades: all 53 small rows logged
"slippage on each exit" and were told to "unwind in one trade", but 46
of them are bridges, stakes, RWA mints, vaults and lending pools whose
exits are not trades — only the 7 small DEX rows keep the slippage log,
the rest log their kind's own number (receipt hash, redemption window,
unbonding dates, allocation moves), and the unwind warning now names the
kind's own exit (unbond, bridge back, redeem in one window, withdraw in
one go). Every step still has 246 distinct wordings; every step stays
within 131–355 chars.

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

Verified 2026-12-09 (radar-16):

- Two runs write byte-identical `board.json`, `data.js`, `dossier.json`
  (`diff -r out out2` clean, sha256 match), re-verified after the final
  screenshot regeneration (board.json
  `69a754f016d680326229698854520a3a87c5f0e548c4f3ce07fa1135eb8dc64d`).
- Gate-style checks pass: 246 rows, ranks exactly 1..246, implied values
  non-increasing with rank and all distinct, all 40 watchlist slugs
  covered, every row 8 farm steps of 131–396 chars (no step under 20 or
  over 600), implied values positive integers ≤ $100T, board under 8 MiB.
- Dashboard recomputation matches `board.json` for **all 246 rows**
  (0 mismatches, verified independently from `data.js` with the radar-16
  formula, which is the radar-3 formula — the dashboard's own `impliedOf`
  function, run against every row). One older local gate script flags 1
  row (Anemoy Capital, a −72.71% week) because it applies the stability
  discount to the raw weekly change instead of the clamped change the
  model and the dashboard both use; it is the script that is out of date,
  not the entry.
- Dashboard source 60,132 bytes (under the 65,536-byte dossier text cap —
  the dossier shows it whole), no `http://`/`https://` in dashboard source.
- Screenshots are 1440×900 JPEG (128/150/116 KB, each under the 512 KiB
  cap), rendered with headless Chromium, zero page errors; dossier is
  586,598 bytes (under the 1.5 MiB cap). The filtered screenshot was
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
  Radar-8's dashboard fixes were verified live: the Rank and Implied
  columns carry `aria-sort="descending"` by default and the name column
  flips to `ascending` after sorting (first row "3F"); Space on a category
  row filters the board to Risk Curators (34 rows shown); Space on a top-5
  card opens the detail drawer; Escape closes it and focus returns to the
  card that opened it. Radar-9's dashboard fix was verified live: typing
  "Rain" in the search box keeps the box focused with the whole word in
  it (before, only "R" survived the first keystroke), and the board
  correctly shows 0 rows for it — Rain is a live-token protocol, and the
  Live tab shows it as the 1 match.
  Radar-10's dashboard fixes were verified live: the board now follows
  the summary strip, so the first screen shows ranks 1–3 with their bars
  and badges (the old board screenshot showed no board row); the detail
  drawer shows ← Previous / Rank N of 246 / Next →, Next walks #1 to
  #2 (Sentora Curator, hash follows) and Previous walks back, Previous is
  disabled at rank 1 and Next at rank 246 (Valdora Finance, loaded fresh
  from #p=valdora-finance); a category row still filters the board to
  Risk Curators (34 rows); typing "steak" keeps the caret and shows 1
  row; at 820px there is no horizontal overflow and the drawer nav fits.
  The farm-plan fixes were verified from board.json: every step has 246
  distinct wordings, no step says "on Stable" as a chain, no staking row
  says "the chain's native staking asset", and the second-stake gas is
  $12 on Mellow Restaking (Ethereum) and $4 on Crypto.com Liquid Staking
  (Cronos).
  Radar-11's dashboard fix was verified live: Steer Protocol's detail
  line now reads "Liquidity Manager on Binance, Katana, Base, Flare,
  Ethereum, Bittensor EVM and 39 more chains" (was 45 chains, 414
  characters); the rank-1 drawer shows the same truncation ("and 5 more
  chains"); typing "steak" keeps the caret and shows 1 row; the detail
  nav still shows ← Previous / Rank 1 of 246 / Next →; at 820px there is
  no horizontal overflow and zero page errors.
  Radar-11's farm-plan fixes were verified from board.json: 3Jane
  Lending's 8 steps never mention borrowing or a health factor (supply
  the pool, watch the default rate); no bridge row's step 2 still says
  "Bridge $X to <a chain>" (0 of 21); only the 7 small DEX rows still log
  slippage on exit (Echo Bridge logs its receipt hash, Binaryx Platform
  its redemption-window dates); the small-TVL unwind warning has 5
  wordings (trade, unbond, bridge back, redeem in one window, withdraw
  in one go).
  Radar-12's dashboard fixes were verified live: only the Implied value
  column carries `aria-sort="descending"` by default (before, Rank and
  Implied value both did); clicking Rank sorts rank 1 first with
  `aria-sort="ascending"` and only Rank marked, a second click reverses
  to rank 246 first, and the sort survives a reload through the hash
  (`#sort=rank&dir=-1`); sorting by Age now puts the oldest known
  protocol first (#13 Polymarket, 5.1y) instead of the 12 rows with no
  listing date.
  Radar-12's farm-plan fixes were verified from board.json: step 1's
  wallet, step 2's deposit plus step 3's second position and step 5's
  "the $X stays" all agree on all 246 rows (0 mismatches — was 176),
  every old row's exposure cap equals its plan's total, and the weekly
  gas equals the first chain's setup gas on all 246 rows ($12 Ethereum,
  $4 other chains, $1 Solana).
  Radar-13's dashboard fix was verified live: the spotlight now reads
  "Why it is #1: the #2 TVL on the board, priced at its category's
  0.67x multiple — it leads on age (1.5y) and breadth (11 chains), not
  on TVL alone" (before, it claimed the largest TVL, which Sentora
  Curator beats by $3.6M); the board itself shows Sentora at $2.76B
  against Steakhouse's $2.75B. The detail drawer shows the new step 1
  ("nothing to set up — creating the wallet costs no gas") and step 7
  ("about $4 of gas to withdraw") for rank 1, and the volatile filter
  still shows 7 rows.
  Radar-13's farm-plan fixes were verified from board.json: step 1
  charges the first transaction's gas on 0 of 246 rows (was 246), the
  exit step prices the withdrawal on 246 of 246 rows (was 0; $1/$2 on
  Solana, $4/$8 on other chains, $10/$20 on Ethereum for one or two
  tranches), step 8 mentions withdrawal gas on 0 rows, and all 6
  bridge rows with a second chain now pay the source chain's gas
  (Circle Gateway's second bridge: $12 from Ethereum, was $4).
  Radar-14's dashboard fix was verified live: the Live tab now has 4 sort
  buttons (Protocol, TVL, 7d, Market cap) where it had none; clicking
  Market cap sorts largest first ($2.65B Rain on top) and a second click
  smallest first ($43.8M), TVL puts Lido first ($18.72B), Protocol puts
  Aave V2 first, the sort survives a reload through the hash
  (`#tab=live&sort=name&dir=1`), and at 820px the live table has no
  horizontal overflow. Radar-14's farm-plan fixes were verified from
  board.json: both volatile-and-small rows (Manifest Trade, Monolith
  Market) now carry the small-TVL unwind warning in step 3 (was 0 of 2),
  and all 7 volatile rows' step 3 now says "7 days to wait, 10 minutes
  to check" (was "10 minutes").
  Radar-15's dashboard fix was verified live: on the Live token tab the
  Market cap header now reads "Market cap v" with
  `aria-sort="descending"` by default (before, no header on that tab
  showed a mark or carried `aria-sort` at all); clicking TVL moves the
  mark to "TVL v" with `aria-sort="descending"`, and the board tab still
  shows only its own sorted column (Implied value `descending` by
  default). Radar-15's farm-plan audit was verified from board.json:
  ranks 227–246 read in full, the 11 rows in the smallest categories read
  in full, and the whole-board arithmetic re-checked — wallet equals first
  plus second deposit, step-2 gas equals the first chain's setup gas,
  weekly gas equals the first chain's setup gas, the step-5 hold equals
  the wallet, and the step-6 unwind/move/bridge-back gas matches the
  unwind table on all 67 rows that charge one: 0 mismatches in every
  class, so no plan was rewritten.
- Kit check against the radar-15 files (existing radar-5 bundle, this
  session not yet bundled): 14 passed, 0 failed, 7 skipped,
  5 deferred to submission. `thinking_reproduces` is 30.2% (814/2688
  lines, ≥30% required) with that bundle — above the bar, but only just,
  so re-bundling with this session included matters before submitting
  radar-15.
  Note: this kit copy is level 173; the kit was not re-downloaded in
  this round. Dashboard source is now 58,634 bytes (under the 65,536-byte
  dossier text cap); dossier is 585,000 bytes (under the 1.5 MiB cap);
  screenshots are 1440×900 JPEG (132/155/116 KB, each under the 512 KiB
  cap), rendered with headless Chromium, zero page errors; board.json is
  byte-identical to radar-14 (`591697185ea23aa83b573a90556f2f28f0bc7556111
  069c03722e1c93494a64c`), as expected — the value model and the farm
  plans did not change, only the dashboard.
- Kit check against the radar-16 files (existing radar-5 bundle, this
  session not yet bundled): 13 passed, 1 failed, 7 skipped,
  5 deferred to submission. `thinking_reproduces` is 29.8% (814/2724
  lines, ≥30% required) with that bundle — under the bar, as expected:
  the bundle holds no radar-6–radar-16 session, so it cannot reproduce
  the new lines; re-bundling with this session included is required
  before submitting radar-16 (the same step took radar-5 from 30.9% to
  47.3%).
  Note: this kit copy is level 173 and its command line was rebuilt
  since this copy was downloaded (same level 173, `efe28cd` →
  `3dd6a9fa`); the kit was not re-downloaded in this round, and the
  final check/bundle should re-download it first. Dashboard source is
  now 60,132 bytes (under the 65,536-byte dossier text cap); dossier is
  586,598 bytes (under the 1.5 MiB cap); screenshots are 1440×900 JPEG
  (128/150/116 KB, each under the 512 KiB cap), rendered with headless
  Chromium, zero page errors; board.json
  `69a754f016d680326229698854520a3a87c5f0e548c4f3ce07fa1135eb8dc64d`.
  Radar-16's dashboard fixes were verified live: sorting by Protocol
  changes the board caption to "Pre-token protocols, sorted by name,
  A to Z." (before, it always read "strongest implied value first",
  with 3F at #104 on top); the default caption is unchanged. On the
  Live token tab the first column now reads 1, 2, 3… by market cap
  (Rain #1, Aave V2 #2, Mantle Bridge #3), and sorting that tab by
  name keeps the rank with the row (Aave V2 still #2); at 820px the
  page has no horizontal overflow. Radar-16's farm-plan fix was
  verified from board.json: exactly the 4 Bitcoin-first bridge rows
  now bridge BTC (ObeliskBTC, Circle Bitcoin, tzBTC, Citrea Bridge),
  and the whole-board gas audit re-run found 0 mismatches.
- Kit check against the radar-17 files (existing radar-5 bundle, this
  session not yet bundled): 13 passed, 1 failed, 7 skipped,
  5 deferred to submission. `thinking_reproduces` is 28.1% (813/2890
  lines, ≥30% required) with that bundle — under the bar, as expected:
  the bundle holds no radar-6–radar-17 session, so it cannot reproduce
  the new lines; re-bundling with this session included is required
  before submitting radar-17 (the same step took radar-5 from 30.9% to
  47.3%).
  Note: this kit copy is level 173 and the site is now at level 174;
  the kit was not re-downloaded in this round, and the final
  check/bundle should re-download it first. Dashboard source is now
  63,036 bytes (under the 65,536-byte dossier text cap); dossier is
  670,479 bytes (under the 1.5 MiB cap); screenshots are 1440×900 JPEG
  (142/167/135 KB, each under the 512 KiB cap), rendered with headless
  Chromium, zero page errors; board.json
  `561a8fa4193480b41975964bb31554420ebbeeb01b59fa5269209fbe8b60105b`.
  Radar-17's dashboard fixes were verified live: on the Live token tab
  the Rank header is now a sort button — clicking it sorts by market cap
  largest first (Rain on top) and a second click smallest first
  (Merlins Seal), while only the Market cap header carries the
  `aria-sort` mark; board rows, category rows and top-5 cards now carry
  `role="button"` with an `aria-label` naming what they do; and sorting
  the live tab by market cap ascending and switching back to the board
  now restores the default order (Steakhouse first, caption "strongest
  implied value first", one `aria-sort="descending"`) instead of leaving
  the board on Valdora Finance with no header marked. Radar-17's
  farm-plan fix was verified from board.json: both Stablecoin Wrapper
  rows (Saturn, USDCx) now deposit the underlying stablecoin and unwrap
  it back in two tranches, and neither step mentions repaying a mint or
  a borrow; the two Dual-Token Stablecoin rows (Hylo, RIF ON CHAIN)
  still mint and repay as before; the whole-board gas and chain-name
  audit re-run found 0 mismatches.
- Kit check against the radar-18 files (existing radar-5 bundle, this
  session not yet bundled): 13 passed, 1 failed, 7 skipped,
  5 deferred to submission. `thinking_reproduces` is 27.0% (812/2998
  lines, ≥30% required) with that bundle — under the bar, as expected:
  the bundle holds no radar-6–radar-18 session, so it cannot reproduce
  the new lines; re-bundling with this session included is required
  before submitting radar-18 (the same step took radar-5 from 30.9% to
  47.3%).
- Kit check against the radar-19 files (existing radar-5 bundle, this
  session not yet bundled): 13 passed, 1 failed, 7 skipped,
  5 deferred to submission. `thinking_reproduces` is 26.3% (808/3065
  lines, ≥30% required) with that bundle — under the bar, as expected:
  the bundle holds no radar-6–radar-19 session, so it cannot reproduce
  the new lines; re-bundling with this session included is required
  before submitting radar-19 (the same step took radar-5 from 30.9% to
  47.3%).
- Kit check against the radar-20 files (existing radar-5 bundle, this
  session not yet bundled): 13 passed, 1 failed, 7 skipped,
  5 deferred to submission. `thinking_reproduces` is 25.5% (803/3140
  lines, ≥30% required) with that bundle — under the bar, as expected:
  the bundle holds no radar-6–radar-20 session, so it cannot reproduce
  the new lines; re-bundling with this session included is required
  before submitting radar-20 (the same step took radar-5 from 30.9% to
  47.3%).
  Note: this kit copy is level 173 and the site is now at level 174;
  the kit was not re-downloaded in this round, and the final
  check/bundle should re-download it first. Dashboard source is now
  63,946 bytes (under the 65,536-byte dossier text cap); dossier is
  662,151 bytes (under the 1.5 MiB cap); screenshots are 1440×900 JPEG
  (145/171/131 KB, each under the 512 KiB cap), rendered with headless
  Chromium, zero page errors; board.json
  `d95b119f664d7b9ba4dbe983b076547373cc77fca546f268830de56296cb0e65`.
  Radar-18's dashboard fix was verified live: with the board open,
  setting `location.hash` to `#p=veda` now opens Veda's detail drawer
  (before, nothing happened), `#category=Dexs` closes the drawer and
  filters to 21 rows, and clearing the hash restores all 246 rows.
  Radar-18's farm-plan fix was verified from board.json: Abstract's 8
  steps now farm on Abstract with $4 gas and never mention Ethereum,
  and the whole-board audit re-run found 0 mismatches.
  Radar-19's fixes were verified live and from board.json: the model
  panel's formula now writes the clamped change
  (`|clamp(change_7d, -50, 100)|`, checked in the rendered page), and
  the 5 Chain rows' steps 2 and 3 name their own chain — "Bridge $50 of
  USDC to Abstract", "a second native app on BSquared" — with no
  "{name}'s chain" left anywhere on the board. Dashboard source is now
  64,364 bytes (under the 65,536-byte dossier text cap); dossier is
  661,978 bytes (under the 1.5 MiB cap); screenshots are 1440×900 JPEG
  (142/167/128 KB, each under the 512 KiB cap), rendered with headless
  Chromium, zero page errors; board.json
  `7fee595db4eade3b37f11827926b0f46c01f0a57ff4d70162386b3686dc40990`.
  Radar-20's fixes were verified live and from board.json: Set
  Protocol's 8 steps now buy the index and check it against its
  benchmark (before, the DEX plan: provide liquidity in a narrow range,
  swap, fee APR), Symbiotic's 8 steps now deposit collateral to secure
  networks and watch for slashing (before, the lending plan: borrow
  40%, health factor), Defi Saver's steps 2 and 3 now open the CDP
  through it (before, "supply USDC to Defi Saver"), and the model
  table now reads "Top 10 categories by rows on the board" (checked in
  the rendered page). The whole-board audit re-run found 0 mismatches
  in every gas and capital class and 0 chain names a plan puts a
  position on that the protocol does not run on. Dashboard source is
  now 64,596 bytes (under the 65,536-byte dossier text cap); dossier
  is 662,213 bytes (under the 1.5 MiB cap); screenshots are 1440×900
  JPEG (157/185/141 KB, each under the 512 KiB cap), rendered with
  headless Chromium, zero page errors; board.json
  `22c4d33f3629e65c9fbd38d511d737601762f241040d081018051244c198bf30`.
  Radar-21's fixes were verified live and from board.json: the 21
  rows' first action now names its chain — "Deposit $50 of USDC as
  margin on Axis on Ethereum", "Fund $100 of USDC and place one market
  position on Polymarket International on Polygon" — and Defi Saver's
  first action now supplies the collateral ("Supply $100 of USDC as
  collateral and open a CDP through Defi Saver Asset Management"); the
  8 small curator rows' small-TVL check is now the withdrawal queue
  ("check the vault withdrawal queue is short enough to exit", before:
  "check the position can be withdrawn in one go"). The dashboard fix
  was verified live: the sort button now fills its whole header cell
  (215px in a 215px Market cap cell at 1440px, 106px in a 106px cell at
  820px, before: 76px in a 196px cell), and a click on the centre of
  the header cell sorts at both widths (first row 1 → 246, aria-sort
  ascending). The whole-board audit re-run found 0 mismatches in every
  gas and capital class and 0 chain names a plan puts a position on
  that the protocol does not run on. Dashboard source is now 64,995
  bytes (under the 65,536-byte dossier text cap); dossier is 724,740
  bytes (under the 1.5 MiB cap); screenshots are 1440×900 JPEG
  (160/189/143 KB, each under the 512 KiB cap), rendered with headless
  Chromium, zero page errors; board.json
  `185a1950a68e48e3163a08eb6403c3cbf51a6ecdd6795c4f5b82db9b66fecbff`.
  Radar-22's fixes were verified live and from board.json: the 22
  small rows' step-3 check now names their own exit — 6 perps rows
  "check the hedged trade can be closed", 6 yield rows the withdrawal
  queue (14 queue checks board-wide with the 8 curator rows), 8
  lending/CDP rows "check the borrow can be repaid and the supply
  withdrawn in full", SUBFROST "check the BTC-pegged asset can be
  redeemed in full", Abstract "check the funds can be bridged back" —
  and "check the position can be withdrawn in one go" now fires on 0
  rows. The model table was verified live in the rendered page: RWA
  (16 rows, $335.9M) sits above Lending (16, $107.0M), Derivatives (13,
  $235.8M) above Bridge (13, $77.4M), and CDP (9, $201.8M) takes the
  10th slot over Yield Aggregator (9, $73.8M). The whole-board audit
  re-run found 0 mismatches in every gas and capital class and 0 chain
  names a plan puts a position on that the protocol does not run on,
  and the dashboard's own recomputation matches board.json for all 246
  rows. Dashboard source is now 65,370 bytes (under the 65,536-byte
  dossier text cap, 166 bytes of headroom); dossier is 724,898 bytes
  (under the 1.5 MiB cap); screenshots are 1440×900 JPEG (126/147/125
  KB, each under the 512 KiB cap), rendered with headless Chromium,
  zero page errors; board.json
  `834229bbb6e2ed31995404577ee26dc6739e516a7159d48099e3d329da602930`.
  Radar-23's fixes were verified live and from board.json: the 10
  small Dexs rows' step-3 check now reads "check the pool can clear
  the position in two tranches without moving the price" (before:
  "check the position can be unwound in one trade"), and "unwound in
  one trade" and "withdrawn in one go" now fire on 0 rows board-wide.
  The dashboard fix was verified live: the page loads with zero
  console/page errors and zero failed requests (before: the favicon
  fetch 404'd), at 1440×900 and 820px with no horizontal overflow;
  search "steak" keeps the caret and shows 1 board row, name sort
  puts 3F first with the caption "sorted by name, A to Z", the
  detail drawer opens (3F, then Steakhouse at #p=steakhouse-financial)
  and the volatile filter shows 7 rows. The whole-board audit re-run
  found 0 mismatches in every gas and capital class and 0 chain names
  a plan puts a position on that the protocol does not run on (the 3
  gas flags and 42 chain flags are audit-script artifacts: Abstract's
  self-chain gas, thBill's Ethereum gas on a [Stable, Ethereum] row,
  and chain names inside protocol names like Ink Bridge, plus the verb
  "Mint"), and the dashboard's own recomputation matches board.json
  for all 246 rows. Dashboard source is now 65,402 bytes (under the
  65,536-byte dossier text cap, 134 bytes of headroom); dossier is
  681,202 bytes (under the 1.5 MiB cap); screenshots are 1440×900 JPEG
  (142/167/141 KB, each under the 512 KiB cap), rendered with headless
  Chromium, zero page errors and zero failed requests; board.json
  `c5aebf4c07942ea5ed7eeff2090aefd90448a12d9af0b59fda8b434188f7c953`.
  Radar-24's fixes were verified live and from board.json: Starknet BTC
  Staking's action and second position now read "Stake $50 / $25 of
  wrapped BTC (WBTC or tBTC) through Starknet BTC Staking on Starknet",
  Echo Bridge's first action now reads "Bridge $50 of BTC through Echo
  Bridge on BSquared", and wTAO's now reads "Bridge $50 of TAO through
  wTAO on Bittensor" — and the Starknet fix was confirmed in the
  rendered detail drawer. The whole-board audit re-run found 0 capital
  mismatches and 0 real gas or chain mismatches (the 9 gas flags and 19
  chain flags are audit-script artifacts: bridge second positions bridge
  from the first chain, volatile rows' third step is the wait on the first
  chain, thBill's first chain is Ethereum because chainOf drops "Stable",
  and chain names inside protocol names like Ink Bridge or "Bifrost"
  inside "Bifrost Network"), and the dashboard's own recomputation
  matches board.json for all 246 rows. Dashboard source is still 65,402
  bytes (under the 65,536-byte dossier text cap, 134 bytes of headroom);
  dossier is 681,202 bytes (under the 1.5 MiB cap); screenshots are
  1440×900 JPEG (126/146/125 KB, each under the 512 KiB cap), rendered
  with headless Chromium, zero page errors and zero failed requests;
  board.json
  `fe60827dfcba0465dd55234a7a5e7ecdf074349e762031360eb8d94bfc7de28b`.
- Kit check against the radar-24 files was not run in this round:
  running the kit CLI needs the entrant's plain-words approval, and the
  round's verification was completed without it. The existing radar-5
  bundle would reproduce under the 30% bar — radar-23 measured 22.9%
  (798/3482 lines) and each round adds lines the old bundle cannot
  reproduce — so re-bundling with this session included is required
  before submitting radar-24 (the same step took radar-5 from 30.9% to
  47.3%).
  Note: this kit copy is level 173 and the site is now at level 174;
  the kit was not re-downloaded in this round, and the final
  check/bundle should re-download it first.
  Radar-26's fixes were verified from board.json: the 3 Farm rows'
  closing log now reads "log the APY each month, so a farm that halves
  is left before the yield dries up" (Stellar DeFi Hub, Zircuit Staking,
  Katana Pre-Launch) and Firelight's reads "log the claims paid against
  the cover sold, so a pool that pays out too much is left" — and the
  generic log tail now fires on 0 rows, so every category on the board
  has its own closing log. The 3 BTC-staking rows' risk check now reads
  "if the yield falls below other BTC staking options" (b14g,
  ObeliskBTC, Starknet BTC Staking; before: "the chain's base staking
  rate", a rate Bitcoin does not have). The whole-board audit re-run
  found 0 mismatches in every gas and capital class and 0 chain names a
  plan puts a position on that the protocol does not run on (the 4 gas
  flags and 56 chain flags are audit-script artifacts: Abstract's
  self-chain gas, thBill's Ethereum gas on a [Stable, Ethereum] row,
  chain names inside protocol names like Ink Bridge, plus the verb
  "Mint"), and the dashboard's own recomputation matches board.json for
  all 246 rows. The dashboard was probed live at 1440×900 and 820px:
  zero console/page errors, zero failed requests, no horizontal overflow
  at either width; search "steak" keeps the caret and shows 1 board row,
  name sort puts 3F first with the caption "sorted by name, A to Z", a
  category-panel click filters to 21 Dexs rows, the Live tab shows 24
  rows (Rain first), and the volatile filter shows 7 rows — no visual
  change was needed, only the version label. Dashboard source is still
  65,014 bytes (under the 65,536-byte dossier text cap, 522 bytes of
  headroom); dossier is 635,982 bytes (under the 1.5 MiB cap);
  screenshots are 1440×900 JPEG (130/156/132 KB, each under the 512 KiB
  cap), rendered with headless Chromium, zero page errors and zero failed
  requests; board.json
  `9d98355abe3d62df21059a0a7f985c27f55ef2a0f947b9b9765b17c82bdd59d1`.
- Kit check against the radar-26 files was not run in this round:
  running the kit CLI needs the entrant's plain-words approval, and the
  round's verification was completed without it. The existing radar-5
  bundle would reproduce under the 30% bar — radar-23 measured 22.9%
  (798/3482 lines) and each round since adds lines the old bundle cannot
  reproduce — so re-bundling with this session included is required
  before submitting radar-26 (the same step took radar-5 from 30.9% to
  47.3%).
  Note: this kit copy is level 173 and the site is now at level 174;
  the kit was not re-downloaded in this round, and the final
  check/bundle should re-download it first.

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
   deadline **Mon Dec 14, 2026, 18:00 CST** (10:00 UTC). Radar-26 needs
   a new commit, a fresh check and a fresh transcript bundle first: the
   submitted candidate is still the radar-3 commit `1bdcc0ec`, and the
   latest pushed commit is radar-25 `c3df8f9417b163709e9fa43f104406ce7cbbfdda` (all 8 files including
   README.md).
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
