// Token Radar model, version radar-26.
//
// One snapshot of the protocol universe in, one ranked board out. The board covers
// every slug in the snapshot's watchlist (the floor, never a ceiling) and adds the
// pre-token protocols the watchlist leaves out: every rankable pre-token protocol
// below the floor, and every pre-token protocol at or above the floor that passes
// the watchlist's own visible exclusions. Wrapped, staked and bridged products of
// tokens that already trade are left out above the floor, because a wrapped token
// is not a launch waiting to happen. A protocol is pre-token when its index entry
// records no token (no market cap, no CoinGecko id, no symbol); the snapshot's
// live-token protocols are kept apart and shown with the market's own values,
// never mixed into the ranked board.
//
// Implied value follows only from the snapshot's own figures, in five steps.
// The formula is UNCHANGED from radar-3: the radar-3 audit found no
// snapshot-derived flaw in it (see the note after the formula), so radar-4,
// radar-5, radar-6, radar-7, radar-8, radar-9, radar-10, radar-11 and
// radar-12 and radar-13 and radar-14 and radar-15 and radar-16 and radar-17 and radar-18 and radar-19 and radar-20 and radar-21 and radar-22 and radar-23 and radar-24 and radar-25 change only the farm plans and the dashboard, not the scoring.
//
//   1. Category multiple. For each category, take the live-token protocols in
//      THIS snapshot, compute each one's market-cap / TVL ratio, and take the
//      median. Shrink it toward the global median (all live protocols) with
//      weight n / (n + 5), so a category with one or two live peers barely moves
//      the multiple, and clamp the result to [0.08, 0.80]. A category with no
//      live peer uses the global median. This is the market's own pricing of
//      that kind of protocol, learned from the snapshot, not a hand-written list.
//   2. base            = tvl_usd x category_multiple
//   3. growthMult      = 1 + clamp(change_7d, -50, 100) / 100 x 0.6
//   4. maturityMult    = 0.70 + min(age_days, 1460) / 1460 x 0.50
//                        (age_days unknown: 365; age is days since first listed,
//                        the record of how long the protocol has run with no token)
//   5. breadthMult     = 1 + min(chains - 1, 4) x 0.02
//   6. stabilityMult   = 1 - 0.10 x clamp((|clamp(change_7d, -50, 100)| - 30) / 70, 0, 1)
//                        A seven-day move is a single week of data: a protocol
//                        whose TVL swung more than 30% in that week — up 4,448%
//                        in one case in this snapshot — has a base the week
//                        cannot vouch for, so the week's swing discounts the
//                        value by up to 10%. Small moves are not discounted.
//   implied            = max(1, round(base x growthMult x maturityMult x breadthMult x stabilityMult))
//
// Why the formula was left alone (radar-3 audit, re-checked for radar-4):
// implied / TVL across the 246 rows runs 0.065 to 0.817, and every extreme is
// explained by the documented multipliers, never by one input running away.
// The low end is Liquid Staking (multiple 0.0993x, maturity 0.72-0.85, growth
// about 0.91); the high end is Derivatives (multiple 0.764x, maturity about
// 1.0, breadth 1.08). The largest growth multiplier in the board is August
// Digital at 1.468 (a +78% week), and it still ranks only #54, because the
// stability discount (0.9315) and a young age (73 days, maturity 0.725) hold
// it back — growth cannot catapult a row. Shift DeFi's +4,448% week is
// clamped to +100% (growth 1.60) and then discounted to 0.90, so it ranks
// #74 on $47.6M of TVL instead of near the top. Only 2 rows have no 7-day
// change and 12 have no listing date, and both use the documented defaults
// (0% growth, 365 days), so under 5% of rows are affected at all. The top
// 10's concentration in Risk Curators (7 of 10) is the snapshot's own
// pricing — live Risk Curator peers trade at 0.67x TVL against a 0.20x
// global median — a market fact, not a hand-written list, and inventing a
// prior to spread the top 10 across categories would be the distortion,
// not the fix.
//
// No protocol name is ever special-cased: the same function scores every row.
// The dashboard recomputes each row with this exact formula and shows every
// multiplier, so the page's code and board.json visibly agree.

/** The snapshot's protocol entry: exactly the ten fields the sealed input carries. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** The model's constants, as the dashboard states them. */
export interface ModelConstants {
  growth_weight: number;
  growth_floor: number;
  growth_cap: number;
  maturity_floor: number;
  maturity_range: number;
  maturity_days: number;
  unknown_age_days: number;
  breadth_per_chain: number;
  breadth_max_chains: number;
  multiple_floor: number;
  multiple_cap: number;
  shrink_prior: number;
  stability_threshold: number;
  stability_span: number;
  stability_max: number;
}

export const MODEL: ModelConstants = {
  growth_weight: 0.6,
  growth_floor: -50,
  growth_cap: 100,
  maturity_floor: 0.7,
  maturity_range: 0.5,
  maturity_days: 1460,
  unknown_age_days: 365,
  breadth_per_chain: 0.02,
  breadth_max_chains: 4,
  multiple_floor: 0.08,
  multiple_cap: 0.8,
  shrink_prior: 5,
  stability_threshold: 30,
  stability_span: 70,
  stability_max: 0.1,
};

/** The model's version label: the dashboard names it and the rules quote it. */
export const MODEL_VERSION = 'radar-26';

/** How many live-token protocols the Live token view carries, by market cap. */
export const LIVE_ROWS = 24;

/** A farm step: the action, what it costs, and how long it takes. */
export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

/** One row of board.json: the ranked board's row. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  age_days: number | null;
  implied_value_usd: number;
  model: {
    category_multiple: number;
    growth_pct: number;
    growth_multiplier: number;
    maturity_multiplier: number;
    breadth_multiplier: number;
    stability_multiplier: number;
    age_days: number | null;
  };
  farm_steps: string[];
}

/** The dashboard's view of one row, farm plan included verbatim from board.json. */
export interface RadarRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  age_days: number | null;
  implied_value_usd: number;
  category_multiple: number;
  growth_multiplier: number;
  maturity_multiplier: number;
  breadth_multiplier: number;
  stability_multiplier: number;
  is_watchlist: boolean;
  farm_steps: string[];
}

/** A live-token protocol: it already trades, so the board shows the market's own value, not a model's. */
export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
}

/** Everything the dashboard needs: the board, the live set, and the model it runs. */
export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model: ModelConstants;
  model_version: string;
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_size: number;
  global_multiple: number;
  category_multiples: Record<string, number>;
  rows: RadarRow[];
  live: LiveRow[];
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;

/** A finite number, else `fallback`. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** A whole day count from `from` to `to`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** Median of a non-empty list of numbers. */
function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

/**
 * The category multiples, learned from the snapshot's own live-token protocols:
 * per-category median market-cap / TVL, shrunk toward the global median with
 * weight n / (n + shrink_prior), clamped to [multiple_floor, multiple_cap].
 * Ratios above 10 are dropped before the median: a token whose market cap is
 * more than ten times its TVL is not a pricing signal for its category.
 */
export function categoryMultiples(snapshot: Snapshot, model: ModelConstants = MODEL): { global: number; byCategory: Record<string, number> } {
  const live = snapshot.protocols.filter(
    (p) => p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0 && p.category !== 'CEX' && p.mcap_usd / p.tvl_usd <= 10,
  );
  const global = median(live.map((p) => p.mcap_usd! / p.tvl_usd));
  const byCat = new Map<string, number[]>();
  for (const p of live) {
    const list = byCat.get(p.category!) ?? [];
    list.push(p.mcap_usd! / p.tvl_usd);
    byCat.set(p.category!, list);
  }
  const byCategory: Record<string, number> = {};
  for (const [cat, ratios] of byCat) {
    const w = ratios.length / (ratios.length + model.shrink_prior);
    const shrunk = w * median(ratios) + (1 - w) * global;
    byCategory[cat] = Math.min(model.multiple_cap, Math.max(model.multiple_floor, shrunk));
  }
  return { global, byCategory };
}

/** The five multipliers and the implied value one protocol gets under `model`. */
export function impliedValue(
  protocol: SnapshotProtocol,
  asOf: string,
  model: ModelConstants,
  multiples: { global: number; byCategory: Record<string, number> },
): { implied: number; categoryMultiple: number; growthPct: number; growthMult: number; maturityMult: number; breadthMult: number; stabilityMult: number; age: number | null } {
  const age = ageDays(asOf, protocol.listed_at);
  const categoryMultiple = protocol.category !== null && multiples.byCategory[protocol.category] !== undefined ? multiples.byCategory[protocol.category]! : multiples.global;
  const rawGrowth = finite(protocol.change_7d, 0);
  const growthPct = Math.min(model.growth_cap, Math.max(model.growth_floor, rawGrowth));
  const growthMult = 1 + (growthPct / 100) * model.growth_weight;
  const ageForModel = age ?? model.unknown_age_days;
  const maturityMult = model.maturity_floor + (Math.min(Math.max(ageForModel, 0), model.maturity_days) / model.maturity_days) * model.maturity_range;
  const breadthMult = 1 + Math.min(Math.max(protocol.chains.length - 1, 0), model.breadth_max_chains) * model.breadth_per_chain;
  const stabilityMult = 1 - model.stability_max * Math.min(Math.max((Math.abs(growthPct) - model.stability_threshold) / model.stability_span, 0), 1);
  const base = protocol.tvl_usd * categoryMultiple;
  const implied = Math.max(1, Math.round(base * growthMult * maturityMult * breadthMult * stabilityMult));
  return { implied, categoryMultiple, growthPct, growthMult, maturityMult, breadthMult, stabilityMult, age };
}

/** DefiLlama's version-marker rule: a name ending in a release is a pool of another protocol. */
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;
/** The watchlist's excluded categories: wrapped, staked and bridged products. */
const EXCLUDED_CATEGORIES = new Set(['Bridge', 'Canonical Bridge', 'Liquid Staking', 'Liquid Restaking', 'Restaked BTC', 'CEX']);
/** Exchange names a protocol name must not begin with. */
const EXCHANGE_PREFIXES = ['Binance', 'Coinbase', 'Bybit', 'Kraken', 'Bitget', 'OKX', 'Bitfinex', 'Gemini'];
/** A whole word wrapped, staked or staking anywhere in the name. */
const WRAPPED_WORD = /\b(wrapped|staked|staking)\b/i;

/** Whether a protocol records no token at all. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/** Whether a protocol passes the watchlist's own visible exclusions (category, name). */
export function passesWatchlistExclusions(p: SnapshotProtocol): boolean {
  if (p.category !== null && EXCLUDED_CATEGORIES.has(p.category)) return false;
  if (VERSIONED.test(p.name)) return false;
  if (WRAPPED_WORD.test(p.name)) return false;
  if (EXCHANGE_PREFIXES.some((x) => p.name.startsWith(x))) return false;
  return true;
}

/** Whether a protocol is one the board may rank below the floor: pre-token, not an exchange, not a versioned pool. */
export function isRankable(p: SnapshotProtocol): boolean {
  return isPreToken(p) && p.category !== 'CEX' && !VERSIONED.test(p.name);
}

/** The snapshot's protocol by slug. */
function bySlug(protocols: SnapshotProtocol[]): Map<string, SnapshotProtocol> {
  return new Map(protocols.map((p) => [p.slug, p]));
}

/** The protocols the board ranks, strongest first, with ranks 1..n. */
export function buildBoard(snapshot: Snapshot, model: ModelConstants = MODEL): BoardRow[] {
  const multiples = categoryMultiples(snapshot, model);
  const index = bySlug(snapshot.protocols);
  const chosen = new Map<string, SnapshotProtocol>();
  // The watchlist is the floor: every slug, whatever its record says.
  for (const slug of snapshot.watchlist) {
    const p = index.get(slug);
    if (p !== undefined) chosen.set(slug, p);
  }
  // Below the floor: every rankable pre-token protocol, by TVL order not needed
  // here — the model ranks them, the floor only decides who is in.
  for (const p of snapshot.protocols) {
    if (!chosen.has(p.slug) && isRankable(p) && p.tvl_usd < snapshot.floor_usd) chosen.set(p.slug, p);
  }
  // At or above the floor but left off the watchlist: only those that pass the
  // watchlist's own visible exclusions. A wrapped or staked product of a token
  // that already trades (WBTC, Binance staked ETH, USDT0) stays out.
  for (const p of snapshot.protocols) {
    if (!chosen.has(p.slug) && isPreToken(p) && p.tvl_usd >= snapshot.floor_usd && passesWatchlistExclusions(p)) chosen.set(p.slug, p);
  }

  const scored = [...chosen.values()].map((p) => {
    const v = impliedValue(p, snapshot.as_of, model, multiples);
    return { p, ...v };
  });
  scored.sort((a, b) => b.implied - a.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  return scored.map((s, i) => ({
    rank: i + 1,
    slug: s.p.slug,
    name: s.p.name,
    category: s.p.category,
    chains: s.p.chains,
    tvl_usd: s.p.tvl_usd,
    change_7d: s.p.change_7d,
    mcap_usd: s.p.mcap_usd,
    listed_at: s.p.listed_at,
    gecko_id: s.p.gecko_id,
    symbol: s.p.symbol,
    token_status: 'pre-token',
    age_days: s.age,
    implied_value_usd: s.implied,
    model: {
      category_multiple: round4(s.categoryMultiple),
      growth_pct: s.growthPct,
      growth_multiplier: round4(s.growthMult),
      maturity_multiplier: round4(s.maturityMult),
      breadth_multiplier: round4(s.breadthMult),
      stability_multiplier: round4(s.stabilityMult),
      age_days: s.age,
    },
    farm_steps: farmSteps(s.p, s.age).map(stepText),
  }));
}

const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;

/** A step as one string: its action, then its cost and time, within the gate's 20..600 characters. */
export function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold the position and check the protocol's own page.`;
  return s;
}

/** "a" or "an" before a protocol's name, so a plan never says "a Armitage". */
function aAn(name: string): string {
  return /^[aeiou]/i.test(name.trim()) ? 'an' : 'a';
}

/** The first chain a protocol names, or a neutral phrase. A chain literally
 * named "Stable" is skipped: "farm on Theo Network thBill on Stable" reads
 * as an adjective, not a chain, so the plan uses the protocol's next chain
 * instead (Ethereum for thBill) and prices gas for that chain. */
function chainOf(p: SnapshotProtocol): string {
  const usable = p.chains.filter((c) => c !== 'Stable');
  return usable.length > 0 ? usable[0]! : (p.chains.length > 0 ? p.chains[0]! : 'its main chain');
}

/**
 * The chain a Chain-category protocol IS, when the snapshot does not name
 * it: a Chain-category protocol whose name is one word is itself a chain
 * — Abstract, Fraxtal — and the snapshot records it under its settlement
 * chain (Ethereum), so the plan must not locate the position on Ethereum
 * to use the chain's own apps: the apps run on the chain itself, not on
 * its settlement layer. The chain is then the protocol's own name, and
 * the plan's gas follows it (the generic low-fee figure, not Ethereum's
 * $12). A multi-word Chain name (Hive Protocol, Chiliz Governance
 * Staking) names a protocol or app, not a chain, and a recorded chain
 * that appears in the name (Noble, XION, Chiliz) is the chain itself —
 * those rows are unchanged. On this board exactly one row qualifies:
 * Abstract (#119).
 */
function selfChain(p: SnapshotProtocol): string | null {
  if ((p.category ?? '').toLowerCase() !== 'chain') return null;
  if (/\s/.test(p.name.trim())) return null;
  if (p.chains.some((c) => p.name.toLowerCase().includes(c.toLowerCase()))) return null;
  return p.name;
}

/** "Name on Chain", or just the name when the chain IS the protocol. */
function placeFor(name: string, chain: string): string {
  return chain === name ? name : `${name} on ${chain}`;
}

/** A second chain when the protocol runs on more than one, else the first.
 * "Stable" is skipped here too, so a second position never lands "on Stable". */
function secondChainOf(p: SnapshotProtocol): string | null {
  const first = chainOf(p);
  const rest = p.chains.filter((c) => c !== first && c !== 'Stable');
  return rest.length > 0 ? rest[0]! : null;
}

/** How much capital one farm position needs, from the protocol's own TVL. */
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 1_000_000_000) return 250;
  if (p.tvl_usd >= 100_000_000) return 100;
  return 50;
}

/** Gas for one transaction on a named chain, in whole dollars: Ethereum
 * mainnet costs an order of magnitude more than a low-fee chain, so the plan's
 * cost figures say which chain they assume instead of one flat number. The
 * weekly qualifying action is one transaction on the same chain, so it pays
 * the same gas as the setup transactions: before radar-12 it paid half
 * (Ethereum $6 against a $12 deposit), the same action at two prices. */
function gasForChain(chain: string): { setup: number; weekly: number; unwind: number } {
  if (chain === 'Ethereum') return { setup: 12, weekly: 12, unwind: 10 };
  if (chain === 'Solana') return { setup: 1, weekly: 1, unwind: 1 };
  return { setup: 4, weekly: 4, unwind: 4 };
}

/** Gas for one transaction on the protocol's first chain — the chain the
 * plan farms on, which for a self-chain row (Abstract) is the protocol
 * itself, not the settlement chain the snapshot records it under. */
function gasFor(p: SnapshotProtocol): { setup: number; weekly: number; unwind: number } {
  return gasForChain(selfChain(p) ?? chainOf(p));
}

/** How long to hold, from the protocol's age: younger protocols get a longer qualifying window. */
function holdDaysFor(age: number | null): number {
  if (age === null) return 45;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}

/** The asset a staker actually stakes on this chain, named instead of "the chain's staking asset". */
function stakeAsset(chain: string): string {
  if (chain === 'Bitcoin') return 'BTC';
  if (chain === 'Ethereum') return 'ETH';
  if (chain === 'Solana') return 'SOL';
  if (chain === 'BNB Chain') return 'BNB';
  if (chain === 'Avalanche') return 'AVAX';
  if (chain === 'Polygon') return 'POL';
  if (chain === 'Sui') return 'SUI';
  if (chain === 'Aptos') return 'APT';
  if (chain === 'Near') return 'NEAR';
  if (chain === 'Cardano') return 'ADA';
  if (chain === 'TON') return 'TON';
  if (chain === 'Cronos') return 'CRO';
  if (chain === 'Tron') return 'TRX';
  if (chain === 'WEMIX') return 'WEMIX';
  if (chain === 'Algorand') return 'ALGO';
  if (chain === 'Starknet') return 'STRK';
  if (chain === 'Qubic') return 'QUBIC';
  if (chain === 'Flare') return 'FLR';
  if (chain === 'Hyperliquid L1') return 'HYPE';
  if (chain === 'Mixin') return 'XIN';
  if (chain === 'XDC') return 'XDC';
  if (chain === 'Bifrost Network') return 'BNC';
  if (chain === 'Monad') return 'MON';
  if (chain === 'ZIGChain') return 'ZIG';
  return "the chain's native staking asset";
}

/** The asset a staking row stakes: the chain's native asset, except a BTC
 * staking row stakes tokenized BTC, not the chain's token. Starknet's BTC
 * staking locks wrapped BTC (WBTC, tBTC, SolvBTC) and pays the rewards in
 * STRK — the STRK the chain-native rule would pick is the reward, not
 * the stake. Endur, the other Starknet staking row, really does stake
 * STRK, so the override keys on the name, and it catches exactly one
 * row on this board. */
function stakeAssetFor(p: SnapshotProtocol, chain: string): string {
  if (p.name.toLowerCase().includes('btc staking')) return 'wrapped BTC (WBTC or tBTC)';
  return stakeAsset(chain);
}

/** The asset a bridge moves: the asset that lives on its source chain.
 * USDC does not live on Bitcoin (radar-16), and it does not live on a
 * bridge that runs only on Bitcoin and its L2s either: Echo Bridge runs
 * on BSquared and Bitcoin and moves BTC assets (UBTC, FBTC, WBTC)
 * between them. wTAO is the lock-and-mint bridge for TAO itself — TAO
 * locked on Bittensor, wTAO minted on Ethereum — so it moves TAO, not
 * USDC. Every other bridge on this board moves USDC. */
function bridgeAsset(p: SnapshotProtocol, chain: string): string {
  if (chain === 'Bitcoin') return 'BTC';
  if ((p.chains ?? []).length > 0 && (p.chains ?? []).every((c) => c === 'Bitcoin' || c === 'BSquared')) return 'BTC';
  if (p.name.toLowerCase() === 'wtao') return 'TAO';
  return 'USDC';
}

/** The one protocol on this board whose category says Bridge but whose
 * product is restaking: ObeliskBTC is a Bitcoin asset-management protocol
 * that restakes BTC for yield — there is no destination chain to bridge
 * to, so its plan is the staking plan, not the bridge plan. */
function isObelisk(p: SnapshotProtocol): boolean {
  return p.name.toLowerCase() === 'obeliskbtc';
}

/** Pacifica Bridge is a deposit/withdrawal bridge into the Pacifica
 * exchange on Solana: funds move into Pacifica, not out to another chain. */
function isPacifica(p: SnapshotProtocol): boolean {
  return p.name.toLowerCase() === 'pacifica bridge';
}

/** The destination a single-destination bridge actually goes to. Most
 * bridges on this board serve many chains and keep the generic wording;
 * these five serve exactly one, and before radar-25 the second position
 * invented a second destination chain for each of them. */
function bridgeDestinationFor(p: SnapshotProtocol): string | null {
  switch (p.name.toLowerCase()) {
    case 'txflow bridge': return 'TxFlow L1';
    case 'morph bridge': return 'Morph';
    case 'tzbtc': return 'Tezos';
    case 'citrea bridge': return 'Citrea';
    case 'circle bitcoin': return 'Ethereum';
    default: return null;
  }
}

/** The asset a CDP vault actually takes as collateral. Before radar-25
 * every CDP row was told to supply USDC, but none of these seven vaults
 * accepts USDC as collateral. BIMA is the exception in the other
 * direction: its collar loans borrow USDC against BTC. */
function cdpCollateralFor(p: SnapshotProtocol): { asset: string; minted: string; borrow: boolean } | null {
  switch (p.name.toLowerCase()) {
    case 'usdd': return { asset: 'TRX', minted: 'USDD', borrow: false };
    case 'felix cdp': return { asset: 'HYPE', minted: 'feUSD', borrow: false };
    case 'bucket cdp': return { asset: 'SUI', minted: 'USDB', borrow: false };
    case 'bima cdp': return { asset: 'BTC', minted: 'USDC', borrow: true };
    case 'kava mint': return { asset: 'BTC', minted: 'USDX', borrow: false };
    case 'btcfi cdp': return { asset: 'BTC', minted: 'BtcUSD', borrow: false };
    case 'swan dao': return { asset: 'wstETH', minted: 'swanUSD', borrow: false };
    default: return null;
  }
}

/** The category's one action, in the words a farmer can follow. */
function actionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('risk curator') || c.includes('curator') || c.includes('allocator') || c.includes('onchain capital')) return `Deposit $${capital} of USDC into ${aAn(name)} ${name} vault on ${chain} and keep the vault shares.`;
  // Uncollateralized lending is not collateralized lending: the farmer
  // supplies the pool that funds loans with no collateral behind them, and
  // never borrows against a supply or watches a health factor. Before
  // radar-11 the one uncollateralized row (3Jane Lending) got the
  // collateralized plan — supply, borrow 40% against it, health factor 1.5.
  if (c.includes('uncollateralized')) return `Supply $${capital} of USDC to ${name}'s lending pool on ${chain} to fund uncollateralized loans, and keep the position open.`;
  // A collateral market is not a lending pool: the farmer deposits
  // collateral to secure networks and never borrows against it — before
  // radar-20 the one Collateral Markets row (Symbiotic) got the lending
  // plan (supply, borrow 40% against it, health factor 1.5), but a
  // collateral market has no borrow function and no health factor; its
  // risk is an operator being slashed.
  if (c.includes('collateral market')) return `Deposit $${capital} of USDC as collateral through ${name} on ${chain} to secure networks, and keep the position open.`;
  // A CDP manager is a tool, not a pool: it manages CDPs held elsewhere
  // and takes no deposits — before radar-20 the one CDP Manager row
  // (Defi Saver Asset Management) was told to "supply USDC to Defi
  // Saver", a step the plan never takes. The CDP is opened through it.
  if (c.includes('cdp manager')) return `Supply $${capital} of USDC as collateral and open a CDP through ${name} on ${chain}, borrowing no more than 40% against it, and keep the position open.`;
  // A CDP's collateral is the asset the vault accepts, not USDC: before
  // radar-25 all seven of these rows were told to supply USDC, but none
  // of their vaults takes USDC as collateral — USDD vaults take TRX,
  // Felix takes HYPE, Bucket takes SUI, BIMA takes BTC, Kava Mint takes
  // BTC, BTCFi takes BTC, Swan DAO takes wstETH. BIMA borrows USDC
  // against BTC; the rest mint their own stablecoin.
  if (c.includes('cdp')) {
    const col = cdpCollateralFor(p);
    if (col) {
      if (col.borrow) return `Supply $${capital} of ${col.asset} to ${name} on ${chain}, borrow no more than 40% of it in ${col.minted}, and keep the position open.`;
      return `Supply $${capital} of ${col.asset} to ${name} on ${chain}, mint no more than 40% of it in ${col.minted}, and keep the position open.`;
    }
  }
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Supply $${capital} of USDC to ${name} on ${chain}, borrow no more than 40% against it, and keep the position open.`;
  // "Dex" must match as a word, not a substring: before radar-20 the one
  // Indexes row (Set Protocol) hit this branch because "indexes"
  // contains "dex", so an index protocol was told to provide liquidity
  // in a narrow range, swap and watch fee APR — the DEX plan, not the
  // index plan. The same word-boundary test is used in every helper
  // below, for the same reason.
  if (/\bdex/.test(c) || c.includes('leveraged farm')) return `Provide $${capital} of liquidity to ${name}'s main pool on ${chain} in a narrow range and keep the position open.`;
  if (c.includes('yield aggregator') || c.includes('yield')) return `Deposit $${capital} of USDC into ${name}'s highest-TVL vault on ${chain} and keep the shares.`;
  // A bridge's first chain is where it runs, not where it goes: before
  // radar-11 all 21 bridge rows said "Bridge $X to {first chain}", so a
  // rollup bridge "bridged to Ethereum" — the chain it bridges FROM. The
  // destination is named only as the destination chain, never as the
  // protocol's first chain.
  // A bridge moves the asset that lives on its source chain: USDC does not
  // live on Bitcoin, so a bridge whose first chain is Bitcoin bridges BTC,
  // not USDC. Before radar-16 every bridge row bridged USDC, including the
  // four Bitcoin-first bridges (ObeliskBTC, Circle Bitcoin, tzBTC, Citrea
  // Bridge), where there is no USDC to bridge. Radar-24 extends the same
  // rule: Echo Bridge runs only on Bitcoin and BSquared and moves BTC
  // assets, and wTAO moves TAO itself — see bridgeAsset.
  // A single-destination bridge goes to one chain, named here: before
  // radar-25 the second position invented a different destination chain
  // for each of them. Pacifica Bridge only takes deposits into Pacifica
  // on Solana. ObeliskBTC is not a bridge at all — it restakes BTC — so
  // it falls through to the staking plan below.
  if ((c.includes('bridge') || c.includes('cross chain')) && !isObelisk(p)) {
    if (isPacifica(p)) return `Deposit $${capital} of USDC through ${name} on ${chain} and use the balance on Pacifica the same day.`;
    const dest = bridgeDestinationFor(p);
    if (dest) return `Bridge $${capital} of ${bridgeAsset(p, chain)} through ${name} to ${dest} and use the bridged funds there the same day.`;
    return `Bridge $${capital} of ${bridgeAsset(p, chain)} through ${name} on ${chain} and use the bridged funds on the destination chain the same day.`;
  }
  if (c.includes('staking') || c.includes('restak') || c.includes('staking pool') || isObelisk(p)) return `Stake $${capital} of ${stakeAssetFor(p, chain)} through ${name} on ${chain} and keep the receipt token.`;
  if (c.includes('perpetual') || c.includes('derivative') || c.includes('basis trading')) return `Deposit $${capital} of USDC as margin on ${name} on ${chain} and open one small hedged trade worth under $${capital}.`;
  if (c.includes('prediction')) return `Fund $${capital} of USDC and place one market position on ${name} on ${chain}, then leave it to settle.`;
  // A stablecoin wrapper wraps an existing stablecoin: it does not mint one
  // and nothing is borrowed against it, so the plan deposits the underlying
  // stablecoin and holds the wrapped token. Before radar-17 the two wrapper
  // rows (Saturn, USDCx) got the stablecoin branch — "mint or deposit the
  // stable asset" — and their exit told the farmer to "repay any mint or
  // borrow in full", a step the plan never took. The dual-token stablecoin
  // rows (Hylo, RIF ON CHAIN) really do mint against collateral, so they
  // stay on the 'stable' branches below.
  if (c.includes('wrapper')) return `Deposit $${capital} of the underlying stablecoin through ${name} on ${chain} and hold the wrapped token.`;
  if (c.includes('stable')) return `Mint or deposit $${capital} of the stable asset through ${name} on ${chain} and hold it.`;
  if (c.includes('rwa')) return `Mint $${capital} of ${name}'s yield-bearing asset on ${chain} and hold it for the full term.`;
  if (c.includes('insurance')) return `Buy $${capital} of cover from ${name} on ${chain} and keep the policy active.`;
  if (c.includes('index')) return `Buy $${capital} of the ${name} index on ${chain} and hold the index token.`;
  if (c.includes('governance')) return `Deposit $${capital} of USDC into ${name} on ${chain}, then vote on the active proposal from the same wallet.`;
  if (c.includes('privacy')) return `Deposit $${capital} through ${name}'s private pool on ${chain} and keep the withdrawal note safe.`;
  // A Chain row's chain is named, not possessed: before radar-19 the action
  // said "Bridge $X of USDC to {name}'s chain" — for Abstract, whose chain
  // IS Abstract, that reads as a chain Abstract owns, and for Noble, XION
  // Finance and Chiliz Governance Staking it never said which chain the
  // apps run on. The plan's own chain is named instead: BSquared for Hive
  // Protocol, Abstract for Abstract, Noble for Noble, Chiliz, XION.
  if (c.includes('chain')) return `Bridge $${capital} of USDC to ${chain} and use one of its native apps.`;
  if (c.includes('farm')) return `Deposit $${capital} of USDC into ${name}'s highest-TVL farm on ${chain} and keep the shares.`;
  if (c.includes('liquidity manager')) return `Deposit $${capital} of USDC into ${name}'s managed pool on ${chain} and keep the position open.`;
  if (c.includes('anchor btc') || c.includes('decentralized btc')) return `Mint $${capital} of ${name}'s BTC-pegged asset on ${chain} and hold it.`;
  if (c.includes('cedefi')) return `Deposit $${capital} of USDC into ${name}'s yield account on ${chain} and keep the balance there.`;
  if (c.includes('payments')) return `Open a payment channel worth $${capital} through ${name} on ${chain} and keep it open.`;
  if (c.includes('otc') || c.includes('marketplace')) return `Place a $${capital} OTC order through ${name} on ${chain} and settle it the same day.`;
  if (c.includes('crypto card')) return `Load $${capital} of USDC onto the ${name} card on ${chain} and keep the card active.`;
  return `Deposit $${capital} of USDC into ${name} on ${chain} and keep the position open.`;
}

/** The category's weekly qualifying action. */
function weeklyActionFor(p: SnapshotProtocol): string {
  const c = (p.category ?? '').toLowerCase();
  if (c.includes('uncollateralized')) return 'a supply or a default-rate check';
  if (c.includes('collateral market')) return 'a collateral top-up or a slashing check';
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return 'a deposit, a borrow or a repayment';
  if (/\bdex/.test(c) || c.includes('leveraged farm')) return 'a swap or a liquidity top-up';
  if ((c.includes('bridge') || c.includes('cross chain')) && !isObelisk(p)) return 'a bridge transfer';
  if (c.includes('staking') || c.includes('restak') || isObelisk(p)) return 'a stake, a restake or a claim';
  if (c.includes('perpetual') || c.includes('derivative') || c.includes('basis trading')) return 'a trade or a funding-fee claim';
  if (c.includes('prediction')) return 'a market position';
  if (c.includes('risk curator') || c.includes('curator') || c.includes('allocator')) return 'a vault deposit or a reallocation vote';
  if (c.includes('yield')) return 'a deposit or a harvest';
  if (c.includes('rwa')) return 'a mint or a redemption-window check';
  if (c.includes('governance')) return 'a vote or a delegation';
  if (c.includes('index')) return 'a buy or a rebalance check';
  if (c.includes('insurance')) return 'a cover check or a renewal';
  if (c.includes('privacy')) return 'a private deposit';
  if (c.includes('wrapper')) return 'a wrap or a peg check';
  if (c.includes('stable')) return 'a mint or a peg check';
  if (c.includes('chain')) return 'a native-app transaction';
  if (c.includes('liquidity manager')) return 'a liquidity top-up or a rebalance';
  if (c.includes('farm')) return 'a deposit or a harvest';
  if (c.includes('anchor btc') || c.includes('decentralized btc')) return 'a mint or a redemption check';
  if (c.includes('cedefi')) return 'a deposit or a balance check';
  if (c.includes('payments')) return 'a channel payment or a channel rebalance';
  if (c.includes('otc') || c.includes('marketplace')) return 'an OTC order or a settlement';
  if (c.includes('crypto card')) return 'a card load or a card payment';
  return 'a deposit, a swap or a vote';
}

/** The second position, in the words of the protocol's own kind: a second pool,
 * a second asset, a second vault — never the same action twice. */
function secondPositionFor(p: SnapshotProtocol, capital: number, chain: string, second: string | null): string {
  const c = (p.category ?? '').toLowerCase();
  const half = Math.round(capital / 2);
  const where = second === null ? `on ${chain}` : `on ${second}`;
  if (/\bdex/.test(c) || c.includes('leveraged farm')) return `Open a second, smaller $${half} position in a different ${p.name} pool ${where}, so the wallet shows two distinct pools instead of one doubled deposit.`;
  if (c.includes('collateral market')) return `Deposit a second $${half} of USDC as collateral through ${p.name} ${where} with a different operator, so the wallet shows two collateral deposits instead of one doubled deposit.`;
  if (c.includes('cdp manager')) return `Supply a second asset worth $${half} as collateral to a second CDP through ${p.name} ${where}, so the wallet shows two CDPs instead of one doubled deposit.`;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Supply a second asset worth $${half} to ${p.name} ${where}, so the wallet shows two supplied assets instead of one doubled deposit.`;
  if (c.includes('risk curator') || c.includes('curator') || c.includes('allocator') || c.includes('onchain capital')) return `Deposit $${half} into a second ${p.name} vault ${where} run by a different curator, so the wallet shows two vaults instead of one doubled deposit.`;
  if (c.includes('yield')) return `Deposit $${half} into a second ${p.name} vault ${where} with a different strategy, so the wallet shows two vaults instead of one doubled deposit.`;
  if ((c.includes('bridge') || c.includes('cross chain')) && !isObelisk(p)) {
    if (isPacifica(p)) return `Deposit a second $${half} of USDC through ${p.name} on ${chain}, so the wallet shows two deposits instead of one doubled deposit.`;
    const dest = bridgeDestinationFor(p);
    if (dest) return `Bridge a second $${half} to ${dest} through ${p.name}, so the wallet shows two transfers there instead of one doubled transfer.`;
    return `Bridge a second $${half} from ${chain} to a different destination chain through ${p.name}, so the wallet shows two routes instead of one doubled transfer.`;
  }
  if (c.includes('perpetual') || c.includes('derivative') || c.includes('basis trading')) return `Open a second, smaller hedged trade worth under $${half} on ${p.name} ${where}, so the wallet shows two trades instead of one doubled position.`;
  if (c.includes('prediction')) return `Place a second $${half} position on a different market on ${p.name} ${where}, so the wallet shows two markets instead of one doubled position.`;
  if (c.includes('staking') || c.includes('restak') || isObelisk(p)) {
    // A second stake stays on the first chain: the receipt token is that
    // chain's asset, and a second chain's asset is not this protocol's stake.
    return `Stake a second $${half} of ${stakeAssetFor(p, chain)} through ${p.name} on ${chain} as a separate stake, so the wallet shows two stakes instead of one doubled deposit.`;
  }
  if (c.includes('liquidity manager')) return `Open a second, smaller $${half} position in a different ${p.name} pool ${where}, so the wallet shows two distinct pools instead of one doubled deposit.`;
  if (c.includes('farm')) return `Deposit $${half} into a second ${p.name} vault ${where} with a different strategy, so the wallet shows two vaults instead of one doubled deposit.`;
  if (c.includes('anchor btc') || c.includes('decentralized btc')) return `Mint a second $${half} of ${p.name}'s BTC-pegged asset ${where}, so the wallet shows two mints instead of one doubled deposit.`;
  if (c.includes('rwa')) return `Mint a second $${half} of ${p.name}'s yield-bearing asset ${where} with a different term, so the wallet shows two mints instead of one doubled deposit.`;
  if (c.includes('governance')) return `Vote on a second, different proposal through ${p.name} ${where}, so the wallet shows two votes instead of one doubled deposit.`;
  if (c.includes('index')) return `Buy a second $${half} of the ${p.name} index ${where} at a different weight, so the wallet shows two index buys instead of one doubled deposit.`;
  if (c.includes('insurance')) return `Buy a second $${half} of cover from ${p.name} ${where} for a different risk, so the wallet shows two policies instead of one doubled deposit.`;
  if (c.includes('privacy')) return `Make a second $${half} private deposit through ${p.name} ${where}, so the wallet shows two deposits instead of one doubled one.`;
  if (c.includes('wrapper')) return `Deposit a second $${half} of the underlying stablecoin through ${p.name} ${where} and hold the wrapped token, so the wallet shows two wrapped positions instead of one doubled deposit.`;
  if (c.includes('stable')) return `Mint a second $${half} of the stable asset through ${p.name} ${where}, so the wallet shows two mints instead of one doubled deposit.`;
  // Same fix as the first action: before radar-19 the second position was
  // "on {name}'s chain" on all 5 Chain rows, so Abstract's second app ran
  // on "Abstract's chain" — a chain Abstract owns, which does not exist.
  // It now names the plan's own chain, like the first action.
  if (c.includes('chain')) return `Use a second native app on ${chain} with $${half}, so the wallet shows two apps instead of one doubled deposit.`;
  if (c.includes('cedefi')) return `Deposit a second $${half} into a different ${p.name} yield account ${where}, so the wallet shows two accounts instead of one doubled deposit.`;
  if (c.includes('payments')) return `Open a second $${half} payment channel through ${p.name} to a different peer, so the wallet shows two channels instead of one doubled deposit.`;
  if (c.includes('otc') || c.includes('marketplace')) return `Place a second $${half} OTC order on a different market through ${p.name}, so the wallet shows two orders instead of one doubled deposit.`;
  if (c.includes('crypto card')) return `Load a second $${half} onto a second ${p.name} card ${where}, so the wallet shows two cards instead of one doubled load.`;
  if (second === null) return `Open a second, smaller $${half} position in a different part of ${p.name}, so the wallet shows two distinct actions instead of one doubled deposit.`;
  return `Open a second, smaller $${half} position on ${second} so the wallet shows activity on two chains.`;
}

/** The risk check, in the words of the protocol's own kind: each kind of
 * protocol fails in its own way, so each plan watches its own failure. */
function riskStepFor(p: SnapshotProtocol, gas: { unwind: number }): FarmStep {
  const c = (p.category ?? '').toLowerCase();
  if (c.includes('risk curator') || c.includes('curator') || c.includes('allocator') || c.includes('onchain capital')) {
    return { text: `Once a month, check the vault's withdrawal queue and whether the curator moved allocations; if the queue is longer than 7 days, do not add more money.`, cost: 'no fee to check', time: '10 minutes a month' };
  }
  if (c.includes('uncollateralized')) {
    return { text: `Once a month, check the pool's default rate and whether the underwriting changed; if defaults in the last month exceed 2% of the loans outstanding, do not add more money.`, cost: 'no fee to check', time: '10 minutes a month' };
  }
  if (c.includes('collateral market')) {
    return { text: `Once a month, check the operators securing your collateral and whether any of them was slashed; if one was slashed, do not add more money and plan the exit.`, cost: 'no fee to check', time: '10 minutes a month' };
  }
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) {
    return { text: `Once a month, check the borrow rate and your health factor; if the health factor falls below 1.5, repay part of the borrow or add collateral the same day.`, cost: 'no fee to check', time: '10 minutes a month' };
  }
  if (/\bdex/.test(c) || c.includes('leveraged farm')) {
    return { text: `Once a month, check the pool's TVL and fee APR; if TVL has fallen more than 25% in a week, unwind half the position.`, cost: `no fee to check, about $${gas.unwind} of gas to unwind`, time: '10 minutes a month' };
  }
  if (c.includes('perpetual') || c.includes('derivative') || c.includes('basis trading')) {
    return { text: `Once a week, check the funding rate; if funding stays above 0.05% per 8 hours for a week, close the trade and wait for funding to settle.`, cost: 'no fee to check', time: '5 minutes a week' };
  }
  if ((c.includes('bridge') || c.includes('cross chain')) && !isObelisk(p)) {
    return { text: `Before each transfer, check the bridge's TVL and that the destination chain is finalising normally; never bridge more than you can afford to have delayed 48 hours.`, cost: 'no fee to check', time: '5 minutes a transfer' };
  }
  if (c.includes('yield') || c.includes('yield aggregator')) {
    return { text: `Once a month, compare the vault's APY with a month ago; if the APY has halved, move half the position to the protocol's next-best vault.`, cost: `no fee to check, about $${gas.unwind} of gas to move`, time: '10 minutes a month' };
  }
  if (c.includes('stable')) {
    return { text: `Once a month, check the stable asset's peg and the protocol's latest backing attestation; if the peg slips more than 1% for a day, unwind half the position.`, cost: `no fee to check, about $${gas.unwind} of gas to unwind`, time: '10 minutes a month' };
  }
  if (c.includes('staking') || c.includes('restak') || isObelisk(p)) {
    // BTC has no base staking rate to fall below: Bitcoin does not stake,
    // and a wrapped-BTC stake is not the chain's native stake either
    // (Starknet's base rate is STRK's, while the stake is BTC) — so the
    // comparison is other BTC staking options, not the chain's rate.
    // Three rows on this board stake BTC: b14g, ObeliskBTC and Starknet
    // BTC Staking. Before radar-26 all three got the generic check.
    const staked = stakeAssetFor(p, chainOf(p));
    if (staked === 'BTC' || staked.startsWith('wrapped BTC')) {
      return { text: `Once a month, check the BTC staking yield and the unbonding wait; if the yield falls below other BTC staking options, plan the exit before the next window.`, cost: 'no fee to check', time: '10 minutes a month' };
    }
    return { text: `Once a month, check the staking yield and the unbonding wait; if the yield falls below the chain's base staking rate, plan the exit before the next window.`, cost: 'no fee to check', time: '10 minutes a month' };
  }
  if (c.includes('rwa')) {
    return { text: `Once a month, check the backing attestation and the redemption window; if redemptions are paused or the backing report is overdue, do not add more money.`, cost: 'no fee to check', time: '10 minutes a month' };
  }
  if (c.includes('prediction')) {
    return { text: `Before each new position, check when the market resolves; never add money to a market that resolves within 7 days, and check the resolution source before you trust the outcome.`, cost: 'no fee to check', time: '5 minutes a market' };
  }
  if (c.includes('governance')) {
    return { text: `Once a month, check the active proposals and whether quorum is close; if a vote you backed is losing by a wide margin, do not add more money on its outcome.`, cost: 'no fee to check', time: '10 minutes a month' };
  }
  if (c.includes('index')) {
    return { text: `Once a month, check the index against its own benchmark; if it trails by more than 5% over a month, check whether a constituent changed before adding more.`, cost: 'no fee to check', time: '10 minutes a month' };
  }
  if (c.includes('insurance')) {
    return { text: `Once a month, check the claims paid against the cover sold; if claims in the last month exceed half the cover sold, do not buy more cover here.`, cost: 'no fee to check', time: '10 minutes a month' };
  }
  if (c.includes('privacy')) {
    return { text: `Once a month, check that withdrawals from the private pool still clear; if a withdrawal is delayed more than a day, stop adding money until it clears.`, cost: 'no fee to check', time: '10 minutes a month' };
  }
  if (c.includes('chain')) {
    return { text: `Once a month, check the chain's TVL and that its native apps still finalise normally; if TVL has fallen more than 25% in a week, bridge half the position back.`, cost: `no fee to check, about $${gas.unwind} of gas to bridge back`, time: '10 minutes a month' };
  }
  if (c.includes('liquidity manager')) {
    return { text: `Once a month, check the pool's TVL and fee APR; if TVL has fallen more than 25% in a week, unwind half the position.`, cost: `no fee to check, about $${gas.unwind} of gas to unwind`, time: '10 minutes a month' };
  }
  if (c.includes('farm')) {
    return { text: `Once a month, compare the farm's APY with a month ago; if the APY has halved, move half the position to the protocol's next-best vault.`, cost: `no fee to check, about $${gas.unwind} of gas to move`, time: '10 minutes a month' };
  }
  if (c.includes('anchor btc') || c.includes('decentralized btc')) {
    return { text: `Once a month, check the asset still tracks BTC 1:1 and the backing behind it; if it slips more than 1% for a day, unwind half the position.`, cost: `no fee to check, about $${gas.unwind} of gas to unwind`, time: '10 minutes a month' };
  }
  if (c.includes('cedefi')) {
    return { text: `Once a month, check the protocol's proof of reserves and that withdrawals still clear; if a withdrawal is delayed more than a day, do not add more money.`, cost: 'no fee to check', time: '10 minutes a month' };
  }
  if (c.includes('payments')) {
    return { text: `Once a month, check the channel's balance and that payments still route; if a payment fails twice, close the channel and open a fresh one instead of topping it up.`, cost: 'no fee to check', time: '10 minutes a month' };
  }
  if (c.includes('otc') || c.includes('marketplace')) {
    return { text: `Before each trade, check the counterparty's settlement record; never leave more than $${capitalFor(p)} unsettled overnight, and do not add money after a missed settlement.`, cost: 'no fee to check', time: '5 minutes a trade' };
  }
  if (c.includes('crypto card')) {
    return { text: `Once a month, check the card still spends and the issuer's backing; if a payment is declined twice, move the balance off the card before adding more.`, cost: 'no fee to check', time: '10 minutes a month' };
  }
  return { text: `Once a month, check the protocol's TVL and that withdrawals still work; if TVL has fallen more than 25% in a week, unwind half the position.`, cost: `no fee to check, about $${gas.unwind} of gas to unwind`, time: '10 minutes a month' };
}

/** The exit, in the words of the protocol's own kind: what to close first, and
 * what never to pay for. */
function exitStepFor(p: SnapshotProtocol): FarmStep {
  const c = (p.category ?? '').toLowerCase();
  if (c.includes('uncollateralized')) {
    return { text: `Before you withdraw, check how much of the pool is currently lent out, then withdraw the supply in two tranches; claim any rewards only from the link the protocol itself publishes, and never pay to claim.`, cost: 'no fee to check, and never pay to claim', time: '15 minutes' };
  }
  if (c.includes('collateral market')) {
    return { text: `Before you withdraw, check whether the collateral has an unbonding wait and start it early if it does, then withdraw the collateral in two tranches; claim any rewards only from the link the protocol itself publishes.`, cost: 'no fee to check, and never pay to claim', time: '15 minutes' };
  }
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) {
    return { text: `Before you withdraw, repay any borrow in full, then withdraw the supply in two tranches; claim any rewards only from the link the protocol itself publishes, and never pay to claim.`, cost: 'no fee to check, and never pay to claim', time: '15 minutes' };
  }
  if (/\bdex/.test(c) || c.includes('leveraged farm')) {
    return { text: `Before you withdraw, remove liquidity in two tranches and swap the receipt token back on the same chain to limit slippage; claim any rewards only from the link the protocol itself publishes.`, cost: 'no fee to check, and never pay to claim', time: '15 minutes' };
  }
  if (c.includes('perpetual') || c.includes('derivative') || c.includes('basis trading')) {
    return { text: `Before you withdraw, close the hedged trade first and wait for the position to settle, then withdraw the margin in two tranches; claim any rewards only from the link the protocol itself publishes.`, cost: 'no fee to check, and never pay to claim', time: '15 minutes' };
  }
  if (c.includes('risk curator') || c.includes('curator') || c.includes('allocator') || c.includes('onchain capital')) {
    return { text: `Before you withdraw, request the withdrawal through the vault's own queue and expect a delay; never pay a third party to speed it up, and claim any rewards only from the link the protocol itself publishes.`, cost: 'no fee to check, and never pay to claim', time: '10 minutes' };
  }
  if ((c.includes('bridge') || c.includes('cross chain')) && !isObelisk(p)) {
    return { text: `Before you bridge back, check the receipt on the destination chain and keep the transaction hash; claim any rewards only from the link the protocol itself publishes, and never pay to claim.`, cost: 'no fee to check, and never pay to claim', time: '10 minutes' };
  }
  if (c.includes('staking') || c.includes('restak') || c.includes('staking pool') || isObelisk(p)) {
    return { text: `Before you withdraw, check the unbonding wait first and start it early, because the receipt token only becomes withdrawable after it ends; claim any rewards only from the link the protocol itself publishes.`, cost: 'no fee to check, and never pay to claim', time: '10 minutes to start the unbonding' };
  }
  if (c.includes('yield') || c.includes('yield aggregator')) {
    return { text: `Before you withdraw, check the vault's withdrawal fee and queue, then withdraw in two tranches; claim any rewards only from the link the protocol itself publishes, and never pay to claim.`, cost: 'no fee to check, and never pay to claim', time: '15 minutes' };
  }
  // A wrapper's exit unwraps: there is no mint or borrow to repay, so the
  // stablecoin branch's "repay any mint or borrow in full" describes a
  // step the wrapper plan never took. Before radar-17 both wrapper rows
  // (Saturn, USDCx) got that exit.
  if (c.includes('wrapper')) {
    return { text: `Before you withdraw, unwrap the wrapped token back into the underlying stablecoin in two tranches while the peg is within 1%; claim any rewards only from the link the protocol itself publishes.`, cost: 'no fee to check, and never pay to claim', time: '15 minutes' };
  }
  if (c.includes('stable') || c.includes('cdp') || c.includes('collateral')) {
    return { text: `Before you withdraw, repay any mint or borrow in full, then redeem in two tranches while the peg is within 1%; claim any rewards only from the link the protocol itself publishes.`, cost: 'no fee to check, and never pay to claim', time: '15 minutes' };
  }
  if (c.includes('rwa')) {
    return { text: `Before you withdraw, check the redemption window and the backing attestation, then redeem in two tranches inside the window; claim any rewards only from the link the protocol itself publishes.`, cost: 'no fee to check, and never pay to claim', time: '15 minutes' };
  }
  if (c.includes('prediction')) {
    return { text: `Before you withdraw, wait for the market to settle and check the resolution source, then withdraw in one go; claim any rewards only from the link the protocol itself publishes.`, cost: 'no fee to check, and never pay to claim', time: '10 minutes' };
  }
  if (c.includes('governance')) {
    return { text: `Before you withdraw, check the vote has closed and the delegation is free to move, then withdraw in one go; claim any rewards only from the link the protocol itself publishes.`, cost: 'no fee to check, and never pay to claim', time: '10 minutes' };
  }
  if (c.includes('index')) {
    return { text: `Before you withdraw, sell the index token back in two tranches and check the price against the benchmark first; claim any rewards only from the link the protocol itself publishes.`, cost: 'no fee to check, and never pay to claim', time: '15 minutes' };
  }
  if (c.includes('insurance')) {
    return { text: `Before you withdraw, check the cover has expired or cancel it first, then claim any unused premium back; claim any rewards only from the link the protocol itself publishes.`, cost: 'no fee to check, and never pay to claim', time: '10 minutes' };
  }
  if (c.includes('privacy')) {
    return { text: `Before you withdraw, keep the withdrawal note safe and withdraw in one go, then check the funds arrived before deleting the note; claim any rewards only from the link the protocol itself publishes.`, cost: 'no fee to check, and never pay to claim', time: '10 minutes' };
  }
  if (c.includes('chain')) {
    return { text: `Before you withdraw, bridge the funds back to the chain you started from and check the receipt there; claim any rewards only from the link the protocol itself publishes, and never pay to claim.`, cost: 'no fee to check, and never pay to claim', time: '15 minutes' };
  }
  if (c.includes('liquidity manager')) {
    return { text: `Before you withdraw, remove liquidity in two tranches and swap the receipt token back on the same chain to limit slippage; claim any rewards only from the link the protocol itself publishes.`, cost: 'no fee to check, and never pay to claim', time: '15 minutes' };
  }
  if (c.includes('farm')) {
    return { text: `Before you withdraw, check the farm's withdrawal fee and queue, then withdraw in two tranches; claim any rewards only from the link the protocol itself publishes, and never pay to claim.`, cost: 'no fee to check, and never pay to claim', time: '15 minutes' };
  }
  if (c.includes('anchor btc') || c.includes('decentralized btc')) {
    return { text: `Before you withdraw, redeem the BTC-pegged asset back in two tranches and check the BTC arrived before you close the wallet; claim any rewards only from the link the protocol itself publishes.`, cost: 'no fee to check, and never pay to claim', time: '15 minutes' };
  }
  if (c.includes('cedefi')) {
    return { text: `Before you withdraw, withdraw in two tranches and check the funds arrived before you close the wallet; claim any rewards only from the link the protocol itself publishes, and never pay to claim.`, cost: 'no fee to check, and never pay to claim', time: '15 minutes' };
  }
  if (c.includes('payments')) {
    return { text: `Before you withdraw, close the payment channel and wait for the on-chain settlement, then check the funds arrived; claim any rewards only from the link the protocol itself publishes.`, cost: 'no fee to check, and never pay to claim', time: '15 minutes' };
  }
  if (c.includes('otc') || c.includes('marketplace')) {
    return { text: `Before you withdraw, settle any open OTC order first and check the funds arrived before you close the wallet; claim any rewards only from the link the protocol itself publishes.`, cost: 'no fee to check, and never pay to claim', time: '15 minutes' };
  }
  if (c.includes('crypto card')) {
    return { text: `Before you withdraw, spend or move the card balance back first, then close the card; claim any rewards only from the link the protocol itself publishes.`, cost: 'no fee to check, and never pay to claim', time: '10 minutes' };
  }
  return { text: `Before you withdraw, open the protocol's own points or rewards page and claim only from the link it publishes; never pay to claim.`, cost: 'no fee to check, and never pay to claim', time: '10 minutes' };
}

/** Whether the protocol's second position pays the first chain's gas: a second
 * stake is the same chain's asset (the receipt token is that chain's asset),
 * so its gas is the first chain's, not the second chain's. Before radar-10
 * a second stake on Ethereum was charged $4 (the second chain's gas) and
 * one on Cronos $1 — both wrong. A second bridge is the same: the bridging
 * transaction is submitted on the source chain, so its gas is the source
 * chain's, not the destination's. Before radar-13 a second bridge from
 * Ethereum to another chain was charged the destination's $4 instead of
 * Ethereum's $12, on the 6 bridge rows with a second chain. */
function secondStaysOnFirstChain(p: SnapshotProtocol): boolean {
  const c = (p.category ?? '').toLowerCase();
  return c.includes('staking') || c.includes('restak') || c.includes('bridge') || c.includes('cross chain');
}

/** Whether the week's TVL swing is wild enough that the base cannot be trusted yet: the model's own 30% stability threshold. */
function isVolatile(p: SnapshotProtocol): boolean {
  return p.change_7d !== null && Math.abs(p.change_7d) > 30;
}

/** Whether the protocol has run longer than the maturity cap with no token: a launch is a low-probability event, not a matter of time. */
function isOld(age: number | null): boolean {
  return age !== null && age > 1460;
}

/** Whether the protocol's TVL is small enough that one trade can move the exit: under $10M. */
function isSmall(p: SnapshotProtocol): boolean {
  return p.tvl_usd < 10_000_000;
}

/** What the closing log records on an ordinary row: the one number this kind
 * of protocol lives or dies by, so the log is a check, not a diary entry. */
function logTailFor(p: SnapshotProtocol): string {
  const c = (p.category ?? '').toLowerCase();
  if (c.includes('perpetual') || c.includes('derivative') || c.includes('basis trading')) return 'log the funding rate each week, so a trade that stops paying is closed before it costs more.';
  if (c.includes('rwa')) return 'log the redemption-window dates, so the exit is planned inside a window, not after it closes.';
  if (c.includes('staking') || c.includes('restak') || isObelisk(p)) return 'log the unbonding dates, so the exit starts before the window you need.';
  if (c.includes('bridge') || c.includes('cross chain')) return 'log the receipt hash of each transfer, so a delayed bridge has its proof ready.';
  if (c.includes('uncollateralized')) return 'log the default rate each month, so a pool whose borrowers stop repaying is left before the losses grow.';
  if (c.includes('collateral market')) return 'log any slashing events, so collateral backing a slashed operator is left before more is lost.';
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return 'log the health factor each month, so a borrow that drifts is repaid before it liquidates.';
  if (c.includes('index')) return 'log the index against its benchmark each month, so a constituent change is caught before more money goes in.';
  if (/\bdex/.test(c) || c.includes('leveraged farm') || c.includes('liquidity manager')) return 'log the fee APR each month, so a pool that stops paying is left before the fees dry up.';
  if (c.includes('prediction')) return 'log each market’s settlement date, so no money goes into a market about to resolve.';
  if (c.includes('governance')) return 'log each vote’s outcome, so the next vote starts from what the last one decided.';
  if (c.includes('yield')) return 'log the APY each month, so a vault that halves is left before the yield dries up.';
  if (c.includes('stable')) return 'log the peg each month, so a slip is caught while the exit is still cheap.';
  if (c.includes('risk curator') || c.includes('curator') || c.includes('allocator')) return 'log the curator’s allocation moves, so a vault that drifts is left before the queue grows.';
  if (c.includes('chain')) return 'log the chain’s TVL each month, so a chain that empties is left before the apps do.';
  if (c.includes('anchor btc') || c.includes('decentralized btc')) return 'log the BTC peg each month, so a depeg is caught while the exit is still cheap.';
  if (c.includes('payments')) return 'log each channel’s balance, so a channel that stops routing is closed before it strands funds.';
  if (c.includes('otc') || c.includes('marketplace')) return 'log each trade’s settlement, so a counterparty that misses one is not trusted with the next.';
  if (c.includes('crypto card')) return 'log each card payment, so a card that starts declining is emptied before it strands the balance.';
  if (c.includes('cedefi')) return 'log the proof-of-reserves dates, so a report that goes overdue is caught before more money goes in.';
  // Radar-26: the log helper had no Farm or Insurance branch, so the 3
  // Farm rows (Stellar DeFi Hub, Zircuit Staking, Katana Pre-Launch) and
  // the 1 Insurance row (Firelight) fell through to the generic tail —
  // the last two kinds with a plan but no closing log of their own. A
  // farm's number is its APY, like a vault's; an insurer's is the claims
  // paid against the cover sold, like the risk check and the hold watch
  // already say. After this every category on the board has its own log.
  if (c.includes('farm')) return 'log the APY each month, so a farm that halves is left before the yield dries up.';
  if (c.includes('insurance')) return 'log the claims paid against the cover sold, so a pool that pays out too much is left.';
  return 'plan the exit in two tranches so one failed withdrawal does not trap the whole position.';
}

/** What to watch while the position is held, in the words of the protocol's
 * own kind: the hold is not idle time, it is when the plan's one number is
 * watched — the same number the closing log records, named here as the job
 * for the holding period instead of as a diary entry. */
function holdTailFor(p: SnapshotProtocol): string {
  const c = (p.category ?? '').toLowerCase();
  if (c.includes('risk curator') || c.includes('curator') || c.includes('allocator') || c.includes('onchain capital')) return 'While you hold, watch the curator’s allocation moves each month and note any vault that changes strategy.';
  if (c.includes('uncollateralized')) return 'While you hold, check the pool’s default rate each month so a pool whose borrowers stop repaying is left early.';
  if (c.includes('collateral market')) return 'While you hold, check the operators securing your collateral each month so a slashed operator is caught early.';
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return 'While you hold, check the borrow rate and your health factor each month so the position never drifts toward liquidation.';
  if (/\bdex/.test(c) || c.includes('leveraged farm') || c.includes('liquidity manager')) return 'While you hold, check the pool’s fee APR each month so a pool that stops paying is left early.';
  if (c.includes('yield')) return 'While you hold, compare the vault’s APY each month so a vault that halves is left before the yield dries up.';
  if ((c.includes('bridge') || c.includes('cross chain')) && !isObelisk(p)) return 'While you hold, check the bridge still finalises normally before each transfer.';
  if (c.includes('staking') || c.includes('restak') || isObelisk(p)) return 'While you hold, note the unbonding wait so the exit can start before the window you need.';
  if (c.includes('perpetual') || c.includes('derivative') || c.includes('basis trading')) return 'While you hold, check the funding rate each week so a trade that stops paying is closed before it costs more.';
  if (c.includes('prediction')) return 'While you hold, note each market’s settlement date so no money goes into a market about to resolve.';
  if (c.includes('stable')) return 'While you hold, check the peg each month so a slip is caught while the exit is still cheap.';
  if (c.includes('rwa')) return 'While you hold, note the redemption-window dates so the exit is planned inside a window, not after it closes.';
  if (c.includes('governance')) return 'While you hold, follow the active proposals so the next vote starts from what the last one decided.';
  if (c.includes('index')) return 'While you hold, check the index against its benchmark each month so a constituent change is caught.';
  if (c.includes('insurance')) return 'While you hold, check the claims paid against the cover sold so a pool that pays out too much is left.';
  if (c.includes('privacy')) return 'While you hold, check that withdrawals from the private pool still clear.';
  if (c.includes('chain')) return 'While you hold, check the chain’s TVL each month so a chain that empties is left before the apps do.';
  if (c.includes('farm')) return 'While you hold, compare the farm’s APY each month so a farm that halves is left before the yield dries up.';
  if (c.includes('anchor btc') || c.includes('decentralized btc')) return 'While you hold, check the asset still tracks BTC 1:1 each month.';
  if (c.includes('cedefi')) return 'While you hold, check the proof-of-reserves dates so an overdue report is caught before more money goes in.';
  if (c.includes('payments')) return 'While you hold, check the channel’s balance so a channel that stops routing is closed.';
  if (c.includes('otc') || c.includes('marketplace')) return 'While you hold, check each trade’s settlement so a counterparty that misses one is not trusted again.';
  if (c.includes('crypto card')) return 'While you hold, check the card still spends so a declining card is emptied.';
  return 'While you hold, check the protocol’s TVL each month so a protocol that empties is left early.';
}

/** What "unwind in one trade" means for this kind of protocol, when its TVL
 * is under $10M: a DEX position unwinds in a trade, a stake by unbonding,
 * a bridge by bridging back, an RWA by redeeming inside a window, and a
 * vault or lending position by withdrawing in one go. Before radar-11 the
 * small-TVL warning said "unwound in one trade" for every kind, including
 * bridges, stakes and RWA mints, whose exits are not trades. */
function smallUnwindFor(p: SnapshotProtocol): string {
  const c = (p.category ?? '').toLowerCase();
  // Radar-23: the last small-TVL check that contradicted its own exit —
  // the same class radar-21 and radar-22 fixed for the other kinds. A DEX
  // (or leveraged-farm / liquidity-manager) position exits by removing
  // liquidity in two tranches to limit slippage, so "unwound in one
  // trade" tested the one thing the plan never does — and in a thin pool
  // one trade is exactly what would move the price. The check is now the
  // two-tranche unwind itself (10 small Dexs rows; no small leveraged-farm
  // or liquidity-manager row exists on this board, but the branch covers
  // them the same way, since their exits remove liquidity in two tranches
  // too). After this no small-TVL check names an action its own exit does
  // not perform.
  if (/\bdex/.test(c) || c.includes('leveraged farm') || c.includes('liquidity manager')) return 'check the pool can clear the position in two tranches without moving the price';
  // A curator vault exits through a withdrawal queue with an expected
  // delay, so "withdrawn in one go" contradicts the plan's own exit: the
  // small-TVL check for the 8 small curator rows is the queue, not one
  // transaction. Before radar-21 they got the default wording.
  if (c.includes('risk curator') || c.includes('curator') || c.includes('allocator') || c.includes('onchain capital')) return 'check the vault withdrawal queue is short enough to exit';
  if (c.includes('staking') || c.includes('restak')) return 'check the stake can be unbonded and withdrawn';
  if (c.includes('bridge') || c.includes('cross chain') || c === 'chain') return 'check the funds can be bridged back';
  if (c.includes('rwa')) return 'check the position can be redeemed in one window';
  // Radar-22: the default "withdrawn in one go" contradicted the plan's
  // own exit on 22 small rows, the same class radar-21 fixed for the 8
  // small curator rows — it just wore a different verb in each kind. A
  // perps row's position is a hedged trade its exit closes first and
  // then withdraws the margin in two tranches, so "withdrawn in one go"
  // misnames the action and the tranches (6 rows: 5 Derivatives, 1
  // Interest Rate Derivatives; Basis Trading rows exit the same way).
  // A yield vault's exit runs through a withdrawal queue, like a
  // curator vault's, so the check is the queue, not one transaction
  // (6 rows: 4 Yield, 2 Yield Aggregator). A lending or CDP position
  // must repay the borrow in full before the supply is withdrawn, in
  // two tranches, so the check names the repayment (8 rows: 4 Lending,
  // 4 CDP). A BTC-pegged asset is redeemed, not withdrawn (1 row:
  // SUBFROST; Anchor BTC rows redeem the same way). After this the
  // default fires on no row of this board.
  if (c.includes('perpetual') || c.includes('derivative') || c.includes('basis trading')) return 'check the hedged trade can be closed';
  if (c.includes('yield')) return 'check the vault withdrawal queue is short enough to exit';
  if ((c.includes('lend') || c.includes('cdp')) && !c.includes('uncollateralized')) return 'check the borrow can be repaid and the supply withdrawn in full';
  if (c.includes('anchor btc') || c.includes('decentralized btc')) return 'check the BTC-pegged asset can be redeemed in full';
  return 'check the position can be withdrawn in one go';
}

/** What a small TVL's closing log records: slippage is the exit risk only
 * where the exit is a trade — a DEX pool or a managed pool. Before radar-11
 * all 53 small rows logged slippage, and 46 of them logged the wrong number
 * for their kind: a bridge's log is its receipt hash, an RWA's its
 * redemption window, a stake's its unbonding dates, a curator vault's its
 * allocation moves. Those rows now log their kind's own number, and only
 * the 10 small DEX rows keep the slippage log. */
function smallLogTailFor(p: SnapshotProtocol): string {
  const c = (p.category ?? '').toLowerCase();
  if (/\bdex/.test(c) || c.includes('leveraged farm') || c.includes('liquidity manager')) return 'log the slippage on each exit, so the next trade sizes to what the pool can clear.';
  return logTailFor(p);
}

/**
 * A protocol's farm plan: eight steps, each an action with a cost and a time.
 * The plan is derived from the protocol's own record (category, chains, TVL,
 * age, seven-day change), never from a hand-written list of names. Radar-4
 * makes the plan situation-aware: a wild week halves the first deposit and
 * waits for the TVL to settle before the second position; a protocol that
 * has run over four years with no token caps exposure instead of chasing a
 * launch; a sub-$10M TVL warns that the exit may not clear in one trade;
 * and a missing listing date or seven-day change says so instead of
 * assuming a long, steady history. Radar-5 fills the categories radar-4
 * left generic (RWA, governance, index, insurance, privacy, stablecoin and
 * chain rows now get their own weekly action, second position, risk check
 * and exit), fixes the first step's gas figure to the chain's own gas
 * instead of a flat "under $3", uses "a"/"an" before protocol names, names
 * the staked asset per chain, and gives the closing log step a
 * situation-specific tail. Radar-6 fixes the second position's gas to the
 * second chain's gas (radar-5 priced every second position at the first
 * chain's gas, so a second vault on Ethereum cost $4 and one on Ink cost
 * $12), gives prediction and staking rows their own second position
 * (28 staking rows fell back to "a different part of" the protocol),
 * names the plan's capital in the first step instead of repeating one
 * identical sentence on all 246 rows, and gives the Farm, Liquidity
 * Manager, Anchor BTC / Decentralized BTC and CeDeFi rows their own
 * weekly action, risk check and exit instead of the generic ones.
 * Radar-7 finishes that job: the Farm, Liquidity Manager, Anchor BTC /
 * Decentralized BTC and CeDeFi rows also get their own first action
 * (radar-6 left 15 rows on the generic "deposit USDC and keep it open"),
 * and the last three rows with no branch anywhere — Payments (Lightning
 * Network), OTC Marketplace and Crypto Card Issuer — get their own
 * action, weekly action, second position, risk check and exit, so no row
 * falls through to the generic plan at any step. The first step names the
 * chain the wallet is for, and the closing log records the one number
 * each kind of protocol lives or dies by (funding on a perp, the
 * redemption window on an RWA, the unbonding date on a stake) instead of
 * the same sentence on 38 of 40 sampled rows.
 * Radar-8 fixes the last template sentence the radar-8 audit found in a
 * fresh sample (ranks 61-71, 73-83, 85-95, 97-103, never audited before):
 * the hold step was one plain sentence on 226 of 246 rows ("hold for 30
 * days so the activity is counted in more than one snapshot"), so it now
 * carries the same per-kind watch as the closing log — what to check while
 * the position is held — and the weekly step names the protocol it
 * belongs to instead of reading as a standing instruction. It also fixes
 * a cost contradiction on the 7 volatile rows: the weekly step tells the
 * farmer to skip the week's action while the TVL swings, but its cost
 * still charged a week's gas; a skipped week now costs no gas.
 * Radar-9 fixes the last copy-paste the radar-9 audit found in a fresh
 * sample (ranks 104-143, never audited before): steps 1, 5, 6, 7 and 8
 * never named the protocol, so two rows of the same kind got byte-identical
 * risk checks (only 27 distinct wordings across 246 rows), exits (19) and
 * closing logs (21) — the plan read as its category's template with the
 * name swapped in steps 2-4 only. Every step now names the protocol it
 * belongs to (and its chain where the position sits), so no two rows share
 * a step unless they truly are the same protocol.
 * Radar-10 fixes what the radar-10 audit found in a fresh sample (ranks
 * 184-226 excluding the radar-5 every-12th rows, never audited before):
 * the RWA first action never named its protocol, so two pairs of RWA rows
 * got byte-identical step 2s, and the volatile wait step never named its
 * protocol either, so two groups of three volatile rows shared step 3
 * byte-for-byte — both now name the protocol (and the wait step its
 * chain). A chain literally named "Stable" made five of Theo Network
 * thBill's steps read "on Stable", so the plan now uses the protocol's
 * next chain instead. A second stake stays on the first chain, but its
 * cost was charged at the second chain's gas (an Ethereum stake cost $4,
 * a Cronos stake $1) — it now pays the first chain's gas. The staked
 * asset is now named on fourteen more chains (TON, CRO, TRX, WEMIX,
 * ALGO, STRK, QUBIC, FLR, HYPE, XIN, XDC, BNC, MON, ZIG), so no staking
 * row falls back to "the chain's native staking asset". The prediction
 * second position names the chain it sits on, so its text agrees with
 * the second chain's gas it is charged.
 * Radar-11 fixes what the radar-11 audit found in a fresh sample (ranks
 * 144-183, never audited before): all 21 bridge rows said "Bridge $X to
 * {first chain}", so a rollup bridge "bridged to Ethereum" — the chain it
 * bridges FROM — the action now names the destination only as the
 * destination chain; the one Uncollateralized Lending row (3Jane Lending)
 * got the collateralized plan (supply, borrow 40% against it, health
 * factor 1.5), so it now gets its own action, weekly action, risk check,
 * exit, hold watch and log (supply the pool, watch the default rate);
 * and the small-TVL warnings were written for trades: all 53 small rows
 * logged "slippage on each exit" and were told to "unwind in one trade",
 * but 46 of them are bridges, stakes, RWA mints, vaults and lending pools
 * whose exits are not trades — only the 7 small DEX rows keep the
 * slippage log, the rest log their kind's own number, and the unwind
 * warning now names the kind's own exit (unbond, bridge back, redeem in
 * one window, withdraw in one go).
 * Radar-12 fixes what the radar-12 audit found in a fresh sample (ranks
 * 227-246 plus the never-audited gaps 72, 84 and 96): the plan's own
 * arithmetic did not add up. Step 1 said the wallet "holds only the $X
 * you plan to farm", but step 2 then deposited $X and step 3 added
 * another $X/2 — a $250 plan deployed $375 out of a wallet holding $250,
 * on 176 of 246 rows. The wallet now holds the plan's total (first
 * position plus second position: $375/$150/$75 by tier; a volatile row
 * halves the first position, so its total is exactly the tier capital),
 * the hold step's "the $X stays" is the same total, and an old row's
 * "cap total exposure at $X" is the total too — before, the cap was
 * already broken by the plan's own second deposit. The weekly action
 * also paid half a transaction's gas (Ethereum $6 against a $12
 * deposit); a weekly action is one transaction on the same chain, so it
 * now pays the setup gas ($12/$4/$1).
 * Radar-13 fixes what the radar-13 audit found across all 246 rows, in the
 * same arithmetic class: the plan's gas was charged twice or never.
 * Step 1 charged the first transaction's gas ($12 on Ethereum) for
 * creating the wallet, and step 2 charged the same $12 again for the
 * deposit — but creating a wallet costs no gas, and the deposit IS the
 * first transaction, so the same $12 was counted twice on every row.
 * Step 1 now costs nothing to set up. The exit step never priced the
 * withdrawal it describes (246 of 246 rows): withdrawing in two tranches
 * is two transactions, withdrawing in one go is one, and the cost field
 * said only "no fee to check" while step 8 waved at "withdrawal gas"
 * that no step ever priced. The exit now costs the withdrawal itself
 * (one or two transactions at the unwind gas: $10 on Ethereum, $4 on
 * other chains, $1 on Solana), and step 8 costs nothing but the log.
 * And a second bridge was charged the destination chain's gas (the 6
 * bridge rows with a second chain paid $4 to bridge from Ethereum
 * instead of $12): the bridging transaction is submitted on the source
 * chain, so it now pays the first chain's gas and the step names the
 * source chain it bridges from.
 * Radar-16 fixes what the radar-16 audit found in a fresh sample (the 40
 * smallest-TVL rows, never audited as a sample before) plus the whole-board
 * gas audit re-run: a bridge moves the asset that lives on its source
 * chain, and USDC does not live on Bitcoin, so the four Bitcoin-first
 * bridges (ObeliskBTC, Circle Bitcoin, tzBTC, Citrea Bridge) told the
 * farmer to bridge USDC on Bitcoin, where there is no USDC to bridge;
 * they now bridge BTC. The whole-board audit re-run found 0 mismatches
 * in every other class (wallet total, step-2 capital and gas, step-3
 * capital and gas, hold cost, exit cost, weekly gas), so nothing else in
 * the plans was rewritten. Every step still has 246 distinct wordings;
 * every step stays within 131–396 chars.
 * Radar-17 fixes what the radar-17 audit found in a fresh sample (ranks
 * 11–20 read in full) plus the whole-board gas and chain-name audit
 * re-run: the two Stablecoin Wrapper rows (Saturn, USDCx) got the
 * stablecoin plan — "mint or deposit the stable asset" — and their exit
 * told the farmer to "repay any mint or borrow in full", a step the plan
 * never took, because a wrapper wraps an existing stablecoin and nothing
 * is minted or borrowed. They now get their own action, weekly action,
 * second position and exit (deposit the underlying stablecoin, hold the
 * wrapped token, unwrap it back in two tranches). The two Dual-Token
 * Stablecoin rows (Hylo, RIF ON CHAIN) really do mint against collateral,
 * so they stay on the 'stable' branches. The whole-board audit re-run
 * found 0 mismatches in every gas and capital class and 0 chain names a
 * plan puts a position on that the protocol does not run on, so nothing
 * else in the plans was rewritten. Every step still has 246 distinct
 * wordings; every step stays within 131–396 chars.
 * Radar-18 fixes what the radar-18 audit found in a fresh sample (the 20
 * lowest and 20 highest implied / TVL rows, never audited as a sample
 * before) plus the whole-board audit re-run: one Chain row, Abstract
 * (#119), was farmed on the wrong chain. Its category is Chain and its
 * name is one word, so it IS a chain — but the snapshot records it under
 * its settlement chain, Ethereum, and the plan located the position
 * there ("farm on Abstract on Ethereum", $12 of Ethereum gas) to use
 * the chain's own apps, which run on Abstract, not on Ethereum. A
 * Chain-category protocol whose name is one word and whose recorded
 * chains never name it is now farmed on its own chain, named by the
 * protocol itself, with the generic low-fee gas and no duplicated
 * "on Abstract on Abstract" in any step. The rule catches exactly one
 * board row: Hive Protocol is two words (a protocol on BSquared, kept
 * bridging there), and Noble, XION and Chiliz name their own chain in
 * the record. The whole-board audit re-run found 0 mismatches in every
 * gas and capital class and 0 chain names a plan puts a position on that
 * the protocol does not run on. Every step still has 246 distinct
 * wordings; every step stays within 131–396 chars.
 * Radar-19 fixes what the radar-19 audit found in a fresh sample (the 153
 * single-chain rows, never audited as a sample before) plus the
 * whole-board audit re-run: the 5 Chain rows' first action and second
 * position both said "{name}'s chain" — "Bridge $X of USDC to Abstract's
 * chain", "a second native app on Abstract's chain" — which radar-18
 * left behind when it moved Abstract's plan onto Abstract itself: a
 * chain cannot own a chain, and for Hive Protocol, Noble, XION Finance
 * and Chiliz Governance Staking it never said which chain the apps run
 * on. Both steps now name the plan's own chain (Abstract, BSquared,
 * Noble, Chiliz, XION). The dashboard's model formula is fixed in the
 * same round: it wrote the stability term with the raw 7-day change,
 * `clamp((|change_7d| - 30) / 70, 0, 1)`, but the model clamps the
 * change to [-50, 100] first, so for the one row past -50% — Anemoy
 * Capital at -72.71% — the displayed formula gives a 0.939 stability
 * multiplier while the model, the detail drawer and the recomputation
 * all give 0.9714. The formula now writes the clamped change, like the
 * code and the header comment already did. The whole-board audit re-run
 * found 0 mismatches in every gas and capital class and 0 chain names a
 * plan puts a position on that the protocol does not run on (the 13
 * single-chain step-3 flags were the chain literally named Mint, the
 * substring Canto inside Canton, and Bifrost inside Bifrost Network).
 * Every step still has 246 distinct wordings; every step stays within
 * 128–396 chars: the 128-char floor is the Chain rows' short first action
 * ("Bridge $50 of USDC to XION and use one of its native apps"), not a
 * truncated step.
 * Radar-20 fixes what the radar-20 audit found in a fresh sample (the
 * singleton categories, never audited as a sample before) plus the
 * whole-board audit re-run: "dex" was matched as a substring, so the one
 * Indexes row (Set Protocol) got the DEX plan in every helper — provide
 * liquidity in a narrow range, swap, fee APR, remove liquidity — instead
 * of the index plan that already existed further down each helper ("Buy
 * $50 of the index and hold the index token"). Every `includes('dex')`
 * is now the word-boundary test `/\bdex/`, which matches "Dexs" and
 * "Leveraged Farming" but not "Indexes", and the log helper gains the
 * index branch it never had (an index row logged fee APR). The same
 * sample found two more category-level mismatches: the one Collateral
 * Markets row (Symbiotic) got the lending plan (supply, borrow 40%
 * against it, health factor), but a collateral market has no borrow
 * function — it deposits collateral to secure networks, and its risk is
 * an operator being slashed — so it now gets its own action, weekly
 * action, second position, risk check, exit, hold watch and log; and
 * the one CDP Manager row (Defi Saver Asset Management) was told to
 * "supply USDC to Defi Saver", but a CDP manager is a tool that takes
 * no deposits — its action and second position now open the CDP through
 * it. The whole-board audit re-run found 0 mismatches in every gas and
 * capital class and 0 chain names a plan puts a position on that the
 * protocol does not run on. Every step still has 246 distinct wordings;
 * every step stays within 128–396 chars.
 * Radar-23 fixes what the radar-23 audit found in a fresh sample (the 40
 * lowest rows, ranks 207–246, never audited as a sample before — radar-19
 * audited the 153 single-chain rows, radar-21 the 49 rows with 4 or more
 * chains, radar-22 the 44 rows with 2 or 3 chains) plus the whole-board
 * audit re-run: the small-TVL check's DEX wording, "check the position
 * can be unwound in one trade", contradicted the plan's own exit on the
 * 10 small Dexs rows — the last of the class radar-21 and radar-22 fixed
 * for the other kinds. Their exits remove liquidity in two tranches to
 * limit slippage, so one trade is the one thing the plan never does, and
 * in a thin pool it is exactly what would move the price; the check is
 * now "check the pool can clear the position in two tranches without
 * moving the price". The same branch covers Leveraged Farming and
 * Liquidity Manager rows, whose exits remove liquidity in two tranches
 * too, though no small row of either kind exists on this board. The
 * dashboard fix is small: the page made one failed request, the
 * browser's automatic favicon fetch (404, no favicon is linked), so
 * index.html now links an empty data-URI icon and the page loads with
 * zero failed requests. The whole-board audit re-run found 0 mismatches
 * in every gas and capital class and 0 chain names a plan puts a
 * position on that the protocol does not run on. Every step still has
 * 246 distinct wordings; every step stays within 128–396 chars.
 * Radar-24 fixes what the radar-24 audit found in a fresh sample (ranks
 * 100–160, never audited as a sample before — radar-19 audited the 153
 * single-chain rows, radar-21 the 49 rows with 4 or more chains,
 * radar-22 the 44 rows with 2 or 3 chains, radar-23 the 40 lowest rows)
 * plus the whole-board audit re-run: three first actions named the wrong
 * asset, the same defect class radar-16 fixed for the Bitcoin-first
 * bridges. Starknet BTC Staking was told to stake STRK, but Starknet's
 * BTC staking locks tokenized BTC (WBTC, tBTC, SolvBTC) and pays the
 * rewards in STRK — STRK is the reward, not the stake — so its action
 * and second position now stake wrapped BTC (1 row; Endur, the other
 * Starknet staking row, really does stake STRK). Echo Bridge was told
 * to bridge USDC, but it runs only on BSquared and Bitcoin and moves
 * BTC assets (UBTC, FBTC, WBTC) between them, so it now bridges BTC
 * (1 row). wTAO was told to bridge USDC, but it is the lock-and-mint
 * bridge for TAO itself — TAO locked on Bittensor, wTAO minted on
 * Ethereum — so it now bridges TAO (1 row). No dashboard change: the
 * 1440x900 and 820px renders were clean (zero errors, zero failed
 * requests, no overflow) and every click-through worked, so nothing
 * visual was rewritten. The whole-board audit re-run found 0 mismatches
 * in every gas and capital class and 0 chain names a plan puts a
 * position on that the protocol does not run on. Every step still has
 * 246 distinct wordings; every step stays within 128–425 chars.
 * Radar-25 fixes what the radar-25 audit found in a fresh sample (ranks
 * 161–206, never audited as a sample before — radar-24 audited ranks
 * 100–160, radar-23 the 40 lowest rows, radar-22 the 44 rows with 2 or 3
 * chains, radar-21 the 49 rows with 4 or more chains, radar-19 the 153
 * single-chain rows) plus the whole-board audit re-run: two defect
 * classes. Seven CDP rows were told to supply USDC as collateral, but
 * none of their vaults takes USDC — USDD vaults take TRX, Felix CDP
 * takes HYPE, Bucket CDP takes SUI, BIMA CDP takes BTC, Kava Mint takes
 * BTC, BTCFi CDP takes BTC, Swan DAO takes wstETH — so each first action
 * now supplies its vault's asset and mints (or, for BIMA's collar loans,
 * borrows USDC against) its own stablecoin. Seven bridge rows invented a
 * second destination chain: five single-destination bridges (TxFlow,
 * Morph, tzBTC, Citrea, Circle Bitcoin) now name the one chain they go
 * to, Pacifica Bridge now deposits into Pacifica on Solana instead of
 * bridging out, and ObeliskBTC is not a bridge at all — it restakes BTC —
 * so it now gets the staking plan (stake, second stake, weekly stake,
 * unbonding hold, yield risk, unbonding exit, unbonding log). The
 * dashboard fix is small: both medians on the page took
 * sorted[floor(n/2)], so a two-row category showed its largest row as its
 * median — Prediction Market read $78.2M for rows of $78.2M and $2.3M —
 * and the page now takes the true median ($40.3M; RWA $19.6M to $12.1M).
 * The whole-board audit re-run found 0 mismatches in every gas and
 * capital class and 0 chain names a plan puts a position on that the
 * protocol does not run on. Every step still has 246 distinct wordings;
 * every step stays within 128–425 chars.
 * Radar-22 fixes what the radar-22 audit found in a fresh sample (the 44
 * rows with 2 or 3 chains, never audited as a sample before — radar-19
 * audited the 153 single-chain rows, radar-21 the 49 rows with 4 or more
 * chains) plus the whole-board audit re-run: the small-TVL check's
 * default wording, "check the position can be withdrawn in one go",
 * contradicted the plan's own exit on 22 small rows — the same defect
 * radar-21 fixed for the 8 small curator rows, in four more kinds. A
 * perps row's position is a hedged trade its exit closes first and then
 * withdraws the margin in two tranches, so the check is now "check the
 * hedged trade can be closed" (6 rows: 5 Derivatives, 1 Interest Rate
 * Derivatives). A yield vault's exit runs through a withdrawal queue,
 * like a curator vault's, so the check is now the queue (6 rows: 4
 * Yield, 2 Yield Aggregator). A lending or CDP position repays the
 * borrow in full before the supply is withdrawn in two tranches, so the
 * check now names the repayment (8 rows: 4 Lending, 4 CDP). A
 * BTC-pegged asset is redeemed, not withdrawn (1 row: SUBFROST). The
 * one Chain row's exit bridges the funds back, so its check is now
 * "check the funds can be bridged back" (Abstract). After this the
 * default wording fires on no row of this board. The dashboard's model
 * table broke its own tie silently: CDP and Yield Aggregator both hold
 * 9 rows, so one of them takes the 10th slot, and the table showed
 * Yield Aggregator ($73.8M total implied) while leaving out CDP
 * ($201.8M) — the table now breaks row-count ties by total implied
 * value, then by name, so the 10th slot goes to CDP and RWA ($335.9M)
 * sits above Lending ($107.0M) and Derivatives ($235.8M) above Bridge
 * ($77.4M) among the other tied pairs. The whole-board audit re-run
 * found 0 mismatches in every gas and capital class and 0 chain names a
 * plan puts a position on that the protocol does not run on. Every step
 * still has 246 distinct wordings; every step stays within 128–396
 * chars.
 * Radar-21 fixes what the radar-21 audit found in a fresh sample (the 49
 * multi-chain rows with 4 or more chains, never audited as a sample
 * before — radar-19 audited the 153 single-chain rows) plus the
 * whole-board audit re-run: the first action never named the chain on 21
 * rows — every Perpetual / Derivatives / Basis Trading row (19) and both
 * Prediction Market rows: "Deposit $50 of USDC as margin on Axis and
 * open one small hedged trade" never said the margin goes on Ethereum,
 * and "Fund $100 and place one market position on Polymarket
 * International" never said the market is on Polygon, while every other
 * category's first action names its chain. Both actions now name the
 * chain (the prediction one names the USDC it funds with, too), and the
 * one CDP Manager row's first action now names the collateral it
 * supplies ("Supply $100 of USDC as collateral and open a CDP through
 * Defi Saver Asset Management") instead of borrowing "against the
 * collateral" without ever saying how much collateral there is. The
 * same sample found the small-TVL warning contradicting the exit on the
 * 8 small curator rows: they were told to check the position "can be
 * withdrawn in one go" while their own exit runs through a withdrawal
 * queue and expects a delay — the check is now the queue ("check the
 * vault withdrawal queue is short enough to exit"). The whole-board
 * audit re-run found 0 mismatches in every gas and capital class and 0
 * chain names a plan puts a position on that the protocol does not run
 * on. Every step still has 246 distinct wordings; every step stays
 * within 128–396 chars.
 * Radar-26 fixes what the radar-26 audit found in a fresh sample (ranks
 * 21–60, never audited as a sample before — radar-17 read ranks 11–20
 * in full, radar-24 ranks 100–160, radar-25 ranks 161–206, radar-23
 * the 40 lowest rows) plus the whole-board audit re-run: two missing
 * branches in the per-kind helpers, the last two kinds with a plan but
 * no wording of their own. The closing-log helper had no Farm or
 * Insurance branch, so the 3 Farm rows (Stellar DeFi Hub, Zircuit
 * Staking, Katana Pre-Launch) and the 1 Insurance row (Firelight) fell
 * through to the generic tail — a farm now logs its APY, an insurer
 * the claims paid against the cover sold, the same numbers their risk
 * checks and hold watches already name. And the staking risk check
 * told the 3 BTC-staking rows to watch "the chain's base staking rate",
 * a rate that does not exist: Bitcoin does not stake, and a wrapped-BTC
 * stake is not the chain's native stake (Starknet's base rate is STRK's
 * while the stake is BTC) — b14g, ObeliskBTC and Starknet BTC Staking
 * now compare the BTC staking yield with other BTC staking options.
 * No dashboard change: the 1440x900 and 820px renders were clean (zero
 * errors, zero failed requests, no overflow) and every click-through
 * worked (sort, filter, detail, search, hashchange, live tab), so
 * nothing visual was rewritten. The whole-board audit re-run found 0
 * mismatches in every gas and capital class and 0 chain names a plan
 * puts a position on that the protocol does not run on. Every step
 * still has 246 distinct wordings; every step stays within 128–425
 * chars.
 */
/** The first letter lowercased, so a step can be prefixed with its protocol
 * ("The TAU Labs position on Ethereum: once a month, check …") and still
 * read as one sentence. */
function lowerFirst(s: string): string {
  return s.length === 0 ? s : s[0]!.toLowerCase() + s.slice(1);
}

export function farmSteps(p: SnapshotProtocol, age: number | null): FarmStep[] {
  // The chain the plan farms on: the protocol's own chain when it is one
  // (Abstract), else its first recorded chain. See selfChain.
  const chain = selfChain(p) ?? chainOf(p);
  const second = secondChainOf(p);
  const capital = capitalFor(p);
  const gas = gasFor(p);
  const hold = holdDaysFor(age);
  const volatile = isVolatile(p);
  const old = isOld(age);
  const small = isSmall(p);
  const unknownAge = age === null;
  const unknownWeek = p.change_7d === null;
  const firstCapital = volatile ? Math.round(capital / 2) : capital;
  // The wallet in step 1 must hold everything the plan deploys: the first
  // position plus the second position (capital / 2). Before radar-12 step 1
  // named only the first position's capital, so a $250 plan deployed $375
  // out of a wallet that "holds only $250" — and the hold step's "the $250
  // stays" understated the position by the same half, and an old row's
  // "cap total exposure at $250" was already broken by its own plan. A
  // volatile row halves the first position, so its total is exactly the
  // tier capital; every other row's total is 1.5x the tier.
  const totalCapital = firstCapital + Math.round(capital / 2);
  const action = actionFor(p, firstCapital, chain);
  const weekly = weeklyActionFor(p);
  // The second position's gas is the second chain's gas, not the first
  // chain's: a second vault on Ethereum costs $12 of gas, one on Ink $4.
  // The volatile wait step names no second chain, so it keeps the first.
  const secondGas = gasForChain(second ?? chain).setup;
  // A second stake stays on the first chain, so it pays the first chain's
  // gas; every other second position pays the second chain's gas.
  const secondCostGas = secondStaysOnFirstChain(p) ? gas.setup : secondGas;
  // The volatile wait replaces the second position wholesale, so it must
  // carry the small-TVL warning the ordinary second position carries:
  // before radar-14 the 2 rows that are both volatile and small (Manifest
  // Trade, Monolith Market) added the second position after the wait with
  // no check that it can unwind, while the other 57 small rows got one.
  const secondStep = volatile
    ? `Wait 7 days and check ${p.name}'s TVL has settled within 15% of today's level before opening the second $${Math.round(capital / 2)} position on ${chain}; if it is still swinging more than 30% in a week, wait another 7 days instead of adding.` + (small ? ` With TVL under $10M, ${smallUnwindFor(p)} before adding more.` : '')
    : secondPositionFor(p, capital, chain, second) + (small ? ` With TVL under $10M, ${smallUnwindFor(p)} before adding more.` : '');
  const holdStep = old
    ? `Hold the ${p.name} position for at least ${hold} days, but this protocol has run over 4 years with no token, so treat a launch as low-probability: cap total exposure at $${totalCapital} and do not add beyond this plan.`
    : unknownAge
      ? `Hold the ${p.name} position for at least 45 days; the snapshot records no listing date, so do not assume a long history — check the protocol is still active before adding more.`
      : `Hold the ${p.name} position for at least ${hold} days so the activity is counted in more than one snapshot. ${holdTailFor(p)}`;
  const weeklyStep = volatile
    ? `Each week, check the TVL first and skip the week's qualifying action on ${p.name}, such as ${weekly}, if TVL moved more than 30% in the last 7 days.`
    : unknownWeek
      ? `Make one qualifying action each week on ${p.name}, such as ${weekly}, and never let two weeks pass with no activity; the snapshot reports no seven-day change for this protocol, so watch its TVL yourself before adding more.`
      : `Make one qualifying action each week on ${p.name}, such as ${weekly}, and never let two weeks pass with no activity.`;
  // The closing step is the same job on every row — keep the log — but what
  // it records is the row's own risk: the week's TVL on a volatile row, the
  // dates on an old one, the exit slippage on a small row whose exit is a
  // trade (and otherwise the kind's own number — a bridge's receipt hash,
  // an RWA's redemption window, a stake's unbonding dates), and otherwise
  // the one number this kind of protocol lives or dies by (funding on a
  // perp, the redemption window on an RWA, the unbonding date on a stake).
  // The log is kept for this protocol, on this chain, not for a category
  // in general.
  const logTail = logTailFor(p);
  const logStep = volatile
    ? `Write the wallet, the dates and every transaction hash in a farm log for ${placeFor(p.name, chain)}, and log the TVL each week, so the next plan starts from the settled level, not the spike.`
    : old
      ? `Write the wallet, the dates and every transaction hash in a farm log for ${placeFor(p.name, chain)}, and log the dates, so a launch that never comes does not turn into more exposure.`
      : small
        ? `Write the wallet, the dates and every transaction hash in a farm log for ${placeFor(p.name, chain)}, and ${smallLogTailFor(p)}`
        : `Write the wallet, the dates and every transaction hash in a farm log for ${placeFor(p.name, chain)}, and ${logTail}`;
  // The risk check and the exit are the last two steps that never named
  // their protocol: two rows of one kind got byte-identical instructions.
  // Each now opens with the position it belongs to — the protocol, its
  // chain — and then the same per-kind check or exit as before.
  const risk = riskStepFor(p, gas);
  const riskStep: FarmStep = {
    text: `The ${placeFor(p.name, chain)} position: ${lowerFirst(risk.text)}`,
    cost: risk.cost,
    time: risk.time,
  };
  const exit = exitStepFor(p);
  // The exit's cost is the withdrawal itself, not the check: withdrawing in
  // two tranches is two transactions, any other exit is one, each at the
  // unwind gas. Before radar-13 every exit cost "no fee to check" while
  // step 8 waved at "withdrawal gas" that no step priced — the withdrawal
  // was the one transaction in the plan with no price at all.
  const exitTxs = exit.text.includes('two tranches') ? 2 : 1;
  const exitStep: FarmStep = {
    text: `When you exit ${placeFor(p.name, chain)}: ${lowerFirst(exit.text)}`,
    cost: `about $${exitTxs * gas.unwind} of gas to withdraw, and never pay to claim`,
    time: exit.time,
  };
  return [
    {
      text: `Use a fresh wallet that holds only the $${totalCapital} you plan to farm on ${placeFor(p.name, chain)}, and keep its seed phrase offline on paper.`,
      // Creating the wallet costs no gas: the deposit in step 2 IS the first
      // transaction, and it already pays the setup gas. Before radar-13
      // this step charged that same gas again, on all 246 rows.
      cost: 'nothing to set up — creating the wallet costs no gas',
      time: '5 minutes',
    },
    {
      text: volatile ? `${action} Start with half the usual size because the week's TVL swing is over 30%, and add the rest only after it settles.` : action,
      cost: `$${firstCapital} of capital and about $${gas.setup} of gas`,
      time: '15 minutes to set up',
    },
    {
      text: secondStep,
      cost: `$${Math.round(capital / 2)} of capital and about $${volatile ? gas.setup : secondCostGas} of gas`,
      // The wait step IS a 7-day wait: before radar-14 its time said
      // "10 minutes", the time of an ordinary second deposit, while the
      // step itself tells the farmer to wait 7 days (and another 7 if the
      // TVL is still swinging) before adding.
      time: volatile ? '7 days to wait, 10 minutes to check' : '10 minutes',
    },
    {
      text: weeklyStep,
      // A skipped week costs no gas: the volatile step tells the farmer to
      // check TVL and skip the action, so charging a week's gas for it
      // contradicted the step's own instruction.
      cost: volatile ? `no gas in a skipped week, about $${gas.weekly} of gas when you act` : `about $${gas.weekly} of gas a week`,
      time: '10 minutes a week',
    },
    {
      text: holdStep,
      cost: `the $${totalCapital} stays in the position`,
      time: unknownAge ? '45 days' : `${hold} days`,
    },
    riskStep,
    exitStep,
    {
      text: logStep,
      // The withdrawal gas lives in step 7 now, where the withdrawal is;
      // the log itself costs nothing.
      cost: 'nothing but the log',
      time: '5 minutes',
    },
  ];
}

/** The live-token protocols, by market cap, for the dashboard's Live token view. */
export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols
    .filter((p) => !isPreToken(p) && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd)
    .slice(0, LIVE_ROWS)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd,
      change_7d: p.change_7d,
    }));
}

/** A board row's compact form for data.js, with the farm plan carried verbatim.
 * `category_multiple` here is the exact multiple the model used (full
 * precision, not the board's rounded display value), so the page's
 * recomputation of the row matches board.json to the dollar. */
export function radarRow(row: BoardRow, isWatchlist: boolean, exactMultiple: number): RadarRow {
  return {
    rank: row.rank,
    slug: row.slug,
    name: row.name,
    category: row.category,
    chains: row.chains,
    tvl_usd: row.tvl_usd,
    change_7d: row.change_7d,
    mcap_usd: row.mcap_usd,
    listed_at: row.listed_at,
    age_days: row.age_days,
    implied_value_usd: row.implied_value_usd,
    category_multiple: exactMultiple,
    growth_multiplier: row.model.growth_multiplier,
    maturity_multiplier: row.model.maturity_multiplier,
    breadth_multiplier: row.model.breadth_multiplier,
    stability_multiplier: row.model.stability_multiplier,
    is_watchlist: isWatchlist,
    farm_steps: row.farm_steps,
  };
}

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(snapshot: Snapshot, model: ModelConstants = MODEL): { board: BoardRow[]; radar: RadarData } {
  const multiples = categoryMultiples(snapshot, model);
  const board = buildBoard(snapshot, model);
  const live = liveRows(snapshot);
  const watchlist = new Set(snapshot.watchlist);
  const early = board.filter((r) => !watchlist.has(r.slug)).length;
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model,
    model_version: MODEL_VERSION,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: early,
    live_size: live.length,
    global_multiple: round4(multiples.global),
    category_multiples: Object.fromEntries(Object.entries(multiples.byCategory).map(([k, v]) => [k, round4(v)])),
    rows: board.map((r) => radarRow(r, watchlist.has(r.slug), r.category !== null && multiples.byCategory[r.category] !== undefined ? multiples.byCategory[r.category]! : multiples.global)),
    live,
  };
  return { board, radar };
}

/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

/** Why a board is not one the gate will take, or null: coverage, ranks, order, one shared implied value, and farm steps. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  const slugs = new Set(board.map((r) => r.slug));
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++) if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) if (s.length < 20 || s.length > 600) return `${r.slug} has a farm step of ${s.length} characters`;
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0) return `${r.slug} has implied value ${r.implied_value_usd}`;
  }
  return null;
}

/** A compact data.js: the dashboard's whole dataset as one script, no fetch and no network. */
export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
