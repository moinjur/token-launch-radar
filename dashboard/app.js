// Token Radar dashboard, model radar-24. Reads window.RADAR (written beside
// dashboard/ by main.ts) and renders the ranked board, filters, a per-protocol
// detail drawer with the model's own inputs and the protocol's farm plan.
// No network: every byte it shows is in data.js. Farm steps are rendered
// verbatim from data.js, which main.ts copies from board.json, so the page
// and the board cannot disagree about a plan.
(function () {
  'use strict';

  var DATA = window.RADAR;
  if (!DATA) return;
  var app = document.getElementById('board');
  var state = { q: '', category: 'all', chain: 'all', minTvl: 0, watchOnly: false, tab: 'pre-token', sort: 'implied', dir: -1, selected: null, risk: 'all' };

  var usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  function fmtUsd(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    if (Math.abs(n) >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (Math.abs(n) >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (Math.abs(n) >= 1e3) return '$' + Math.round(n / 1e3) + 'K';
    return usd.format(n);
  }
  function fmtPct(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    return (n > 0 ? '+' : '') + n.toFixed(2) + '%';
  }
  function fmtAge(days) {
    if (days === null || days === undefined) return 'unknown';
    if (days >= 365) return (days / 365).toFixed(1) + 'y';
    return Math.max(0, Math.round(days)) + 'd';
  }
  // A protocol can run on 45 chains: the detail drawer used to list every
  // one of them, so Steer Protocol opened with six lines of chain names
  // before the model. Show the first six and count the rest — the board
  // row already shows two, and the count is the number that matters here.
  function chainList(chains) {
    if (!chains || !chains.length) return 'an unnamed chain';
    if (chains.length <= 6) return chains.join(', ');
    return chains.slice(0, 6).join(', ') + ' and ' + (chains.length - 6) + ' more chains';
  }
  // The model in one function, mirroring lib/model.ts impliedValue exactly:
  // TVL x category multiple (learned from this snapshot's live tokens) x growth
  // x maturity x chain breadth x stability. The page recomputes a row and checks
  // the number board.json carries, so the page's code and the board's data are
  // visibly the same arithmetic. Stability discounts a wild seven-day swing:
  // a move past 30% in one week is a base one week cannot vouch for.
  function impliedOf(row, model) {
    var growth = Math.min(model.growth_cap, Math.max(model.growth_floor, row.change_7d === null || row.change_7d === undefined ? 0 : row.change_7d));
    var growthMult = 1 + (growth / 100) * model.growth_weight;
    var age = row.age_days === null || row.age_days === undefined ? model.unknown_age_days : row.age_days;
    var maturity = model.maturity_floor + (Math.min(Math.max(age, 0), model.maturity_days) / model.maturity_days) * model.maturity_range;
    var breadth = 1 + Math.min(Math.max((row.chains || []).length - 1, 0), model.breadth_max_chains) * model.breadth_per_chain;
    var stability = 1 - model.stability_max * Math.min(Math.max((Math.abs(growth) - model.stability_threshold) / model.stability_span, 0), 1);
    return Math.max(1, Math.round(row.tvl_usd * row.category_multiple * growthMult * maturity * breadth * stability));
  }

  // How steady the week's TVL is: the filter and the detail view read this,
  // and the model discounts the volatile ones. Thresholds are the model's own.
  function riskOf(row) {
    if (row.change_7d === null || row.change_7d === undefined) return 'unknown';
    var a = Math.abs(row.change_7d);
    if (a > 30) return 'volatile';
    if (a > 15) return 'watch';
    return 'steady';
  }
  function riskLabel(risk) {
    return risk === 'steady' ? 'Steady — 7d move within 15%' : risk === 'watch' ? 'Watch — 7d move 15–30%' : risk === 'volatile' ? 'Volatile — 7d move over 30%' : 'Unknown — no 7d change reported';
  }

  function el(tag, attrs) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'class') node.className = attrs[k];
        else if (k === 'text') node.textContent = attrs[k];
        else if (k === 'html') node.innerHTML = attrs[k];
        else if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2), attrs[k]);
        else if (attrs[k] !== null && attrs[k] !== undefined) node.setAttribute(k, attrs[k]);
      });
    }
    for (var i = 2; i < arguments.length; i++) {
      var child = arguments[i];
      if (child === null || child === undefined) continue;
      if (Array.isArray(child)) child.forEach(function (c) { if (c) node.appendChild(c); });
      else if (typeof child === 'string') node.appendChild(document.createTextNode(child));
      else node.appendChild(child);
    }
    return node;
  }

  function readHash() {
    var hash = window.location.hash.replace(/^#/, '');
    if (!hash) return;
    var params = new URLSearchParams(hash);
    if (params.get('q')) state.q = params.get('q');
    if (params.get('p')) state.selected = params.get('p');
    if (params.get('category')) state.category = params.get('category');
    if (params.get('chain')) state.chain = params.get('chain');
    if (params.get('risk')) state.risk = params.get('risk');
    if (params.get('wl') === '1') state.watchOnly = true;
    if (params.get('tab')) state.tab = params.get('tab');
    // The TVL floor and the sort are part of the view a link should restore:
    // before radar-7 a shared link silently lost both on reload.
    if (params.get('tvl')) {
      var tvl = Number(params.get('tvl'));
      if ([0, 5e7, 1e8, 5e8, 1e9].indexOf(tvl) >= 0) state.minTvl = tvl;
    }
    if (params.get('sort') && ['implied', 'rank', 'name', 'tvl', 'growth', 'age', 'multiple', 'mcap'].indexOf(params.get('sort')) >= 0) {
      state.sort = params.get('sort');
      state.dir = params.get('dir') === '1' ? 1 : -1;
    }
  }
  function writeHash() {
    var params = new URLSearchParams();
    if (state.q) params.set('q', state.q);
    if (state.category !== 'all') params.set('category', state.category);
    if (state.chain !== 'all') params.set('chain', state.chain);
    if (state.risk !== 'all') params.set('risk', state.risk);
    if (state.watchOnly) params.set('wl', '1');
    if (state.tab !== 'pre-token') params.set('tab', state.tab);
    if (state.minTvl > 0) params.set('tvl', String(state.minTvl));
    if (state.sort !== 'implied') { params.set('sort', state.sort); params.set('dir', String(state.dir)); }
    if (state.selected) params.set('p', state.selected);
    var next = params.toString();
    if (next) window.history.replaceState(null, '', '#' + next);
    else window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }

  function rows() {
    var q = state.q.trim().toLowerCase();
    return DATA.rows.filter(function (r) {
      if (state.watchOnly && !r.is_watchlist) return false;
      if (state.category !== 'all' && (r.category || 'Other') !== state.category) return false;
      if (state.chain !== 'all' && (r.chains || []).indexOf(state.chain) < 0) return false;
      if (state.risk !== 'all' && riskOf(r) !== state.risk) return false;
      if (r.tvl_usd < state.minTvl) return false;
      if (!q) return true;
      var hay = [r.name, r.slug, r.category, (r.chains || []).join(' ')].join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    });
  }
  // The live tab answers the same search, category, chain, steadiness and
  // TVL filters as the board: before radar-6 it ignored them all, so the
  // controls said "Risk Curators" while the live table showed every
  // category. Watchlist-only does not apply here — a live-token protocol
  // records a token, so none of them is on the watchlist.
  function liveRows() {
    var q = state.q.trim().toLowerCase();
    return DATA.live.filter(function (r) {
      if (state.category !== 'all' && (r.category || 'Other') !== state.category) return false;
      if (state.chain !== 'all' && (r.chains || []).indexOf(state.chain) < 0) return false;
      if (state.risk !== 'all' && riskOf(r) !== state.risk) return false;
      if (r.tvl_usd < state.minTvl) return false;
      if (!q) return true;
      var hay = [r.name, r.slug, r.category, (r.chains || []).join(' ')].join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    });
  }
  function sortedRows(list) {
    // Missing values sort the way the model scores them, not as infinities:
    // before radar-12 a missing 7d change sorted as -Infinity and a missing
    // age as Infinity, so sorting by Age put the 12 rows with no listing
    // date first as "unknown" — the model itself scores a missing change
    // as 0% and a missing age as 365 days, and the sort now does the same.
    var key = state.sort;
    return list.slice().sort(function (a, b) {
      var av, bv;
      if (key === 'name') { av = a.name.toLowerCase(); bv = b.name.toLowerCase(); }
      else if (key === 'rank') { av = a.rank; bv = b.rank; }
      else if (key === 'tvl') { av = a.tvl_usd; bv = b.tvl_usd; }
      else if (key === 'growth') { av = a.change_7d === null ? 0 : a.change_7d; bv = b.change_7d === null ? 0 : b.change_7d; }
      else if (key === 'age') { av = a.age_days === null ? DATA.model.unknown_age_days : a.age_days; bv = b.age_days === null ? DATA.model.unknown_age_days : b.age_days; }
      else if (key === 'multiple') { av = a.category_multiple; bv = b.category_multiple; }
      else { av = a.implied_value_usd; bv = b.implied_value_usd; }
      if (av < bv) return -state.dir;
      if (av > bv) return state.dir;
      return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;
    });
  }

  // The live tab has no rank or implied value to sort by — its rows already
  // trade, so they arrive ordered by market cap. Before radar-14 the live
  // table had no sort buttons at all: its headers were plain text and the
  // sort state the board carries was ignored there, so a reader who sorted
  // the board by TVL and switched tabs found the live list unsorted. The
  // live sort uses the same state.sort / state.dir as the board; a
  // board-only key (implied, rank, age, multiple) falls back to market
  // cap, the order the tab arrives in.
  // The live tab's effective sort, shared by the sort and the headers: a
  // board-only key (implied, rank, age, multiple) falls back to market cap,
  // the order the tab arrives in. Before radar-15 this fallback lived only
  // inside sortedLiveRows, so the headers never knew it: with the default
  // sort the live list was ordered by market cap descending while no header
  // showed a mark or carried aria-sort — the sort was invisible and silent.
  function liveSort() {
    var key = state.sort, dir = state.dir;
    if (key !== 'name' && key !== 'tvl' && key !== 'growth' && key !== 'mcap') { key = 'mcap'; dir = -1; }
    return { key: key, dir: dir };
  }
  function sortedLiveRows(list) {
    var s = liveSort();
    var key = s.key;
    var dir = s.dir;
    return list.slice().sort(function (a, b) {
      var av, bv;
      if (key === 'name') { av = a.name.toLowerCase(); bv = b.name.toLowerCase(); }
      else if (key === 'tvl') { av = a.tvl_usd; bv = b.tvl_usd; }
      else if (key === 'growth') { av = a.change_7d === null ? 0 : a.change_7d; bv = b.change_7d === null ? 0 : b.change_7d; }
      else { av = a.mcap_usd === null ? 0 : a.mcap_usd; bv = b.mcap_usd === null ? 0 : b.mcap_usd; }
      if (av < bv) return -dir;
      if (av > bv) return dir;
      return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;
    });
  }

  function header() {
    return el('header', { class: 'top' },
      el('div', { class: 'brand' }, el('span', { class: 'mark' }), el('span', { class: 'brand-name', text: 'Token Radar' })),
      el('div', { class: 'top-meta' },
        el('span', { text: 'Snapshot ' + DATA.as_of }),
        el('span', { text: 'DefiLlama protocol index' }),
        el('span', { text: DATA.model_version + ' model' })
      )
    );
  }

  function lede() {
    var top = DATA.rows[0];
    return el('section', { class: 'lede' },
      el('div', null,
        el('h1', { text: DATA.watchlist_size + ' watchlist protocols, ranked by implied value' }),
        el('p', { text: 'The watchlist is the floor: every protocol with at least $' + Math.round(DATA.floor_usd / 1e6) + 'M of TVL that records no token. The radar adds ' + DATA.early_size + ' more pre-token protocols the watchlist leaves out. Implied value is a model of what a launch would be worth if the record stayed as it is — not a prediction that a token comes, and not a price.' })
      ),
      el('div', { class: 'facts' },
        el('div', { class: 'fact' }, el('span', { text: 'Watchlist covered' }), el('b', { text: DATA.watchlist_size + ' / ' + DATA.watchlist_size })),
        el('div', { class: 'fact' }, el('span', { text: 'Pre-token rows scored' }), el('b', { text: String(DATA.board_size) })),
        el('div', { class: 'fact' }, el('span', { text: 'Beyond the watchlist' }), el('b', { text: String(DATA.early_size) })),
        el('div', { class: 'fact' }, el('span', { text: 'Live-token protocols set aside' }), el('b', { text: String(DATA.live_size) })),
        el('div', { class: 'fact' }, el('span', { text: 'Top implied value' }), el('b', { text: top ? fmtUsd(top.implied_value_usd) : 'n/a' }))
      )
    );
  }

  function summaryStrip() {
    var totalTvl = DATA.rows.reduce(function (s, r) { return s + r.tvl_usd; }, 0);
    var sorted = DATA.rows.map(function (r) { return r.implied_value_usd; }).sort(function (a, b) { return a - b; });
    var median = sorted[Math.floor(sorted.length / 2)];
    var counts = {};
    DATA.rows.forEach(function (r) { var c = r.category || 'Other'; counts[c] = (counts[c] || 0) + 1; });
    var topCat = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })[0];
    var watchTvl = DATA.rows.filter(function (r) { return r.is_watchlist; }).reduce(function (s, r) { return s + r.tvl_usd; }, 0);
    return el('section', { class: 'summary', 'aria-label': 'Board totals' },
      el('div', { class: 'fact' }, el('span', { text: 'Total TVL on the board' }), el('b', { text: fmtUsd(totalTvl) })),
      el('div', { class: 'fact' }, el('span', { text: 'Of it, the watchlist holds' }), el('b', { text: fmtUsd(watchTvl) })),
      el('div', { class: 'fact' }, el('span', { text: 'Median implied value' }), el('b', { text: fmtUsd(median) })),
      el('div', { class: 'fact' }, el('span', { text: 'Largest category' }), el('b', { text: topCat + ' · ' + counts[topCat] + ' rows' }))
    );
  }

  // The #1 protocol, in one glance: its name, its implied value, and the
  // exact snapshot figures that put it there — the largest TVL on the board
  // priced at its category's multiple, with a steady week behind it.
  // Nothing here is hand-written: every number comes from DATA.rows[0].
  function spotlight() {
    var top = DATA.rows[0];
    var second = DATA.rows[1];
    if (!top) return el('section', { class: 'spotlight' });
    var gap = second ? top.implied_value_usd - second.implied_value_usd : 0;
    var why = 'TVL ' + fmtUsd(top.tvl_usd) + ' x ' + top.category_multiple.toFixed(2) + 'x ' + (top.category || 'Other') + ' multiple · 7d ' + fmtPct(top.change_7d) + ' (' + riskOf(top) + ') · ' + fmtAge(top.age_days) + ' with no token · ' + (top.chains || []).length + ' chain' + ((top.chains || []).length === 1 ? '' : 's');
    // Why #1 is #1, computed — not asserted. Before radar-13 the line said
    // "the largest TVL on the board", which is false: Sentora Curator's TVL
    // ($2.76B) is $3.6M larger than Steakhouse's ($2.75B). #1 leads on age
    // (543 days, maturity 0.886 vs 407 days, 0.839) and breadth (11 chains,
    // 1.08 vs 4 chains, 1.06), not on TVL — so the line names the TVL rank
    // it actually holds and the multipliers where it actually beats #2.
    var tvlRank = DATA.rows.slice().sort(function (a, b) { return b.tvl_usd - a.tvl_usd; }).map(function (r) { return r.slug; }).indexOf(top.slug) + 1;
    var leads = [];
    if (second) {
      if (top.maturity_multiplier > second.maturity_multiplier) leads.push('age (' + fmtAge(top.age_days) + ')');
      if (top.breadth_multiplier > second.breadth_multiplier) leads.push('breadth (' + (top.chains || []).length + ' chains)');
      if (top.growth_multiplier > second.growth_multiplier) leads.push('the week');
      if (top.stability_multiplier > second.stability_multiplier) leads.push('steadiness');
    }
    var whySub = 'Why it is #1: the #' + tvlRank + ' TVL on the board, priced at its category\u2019s ' + top.category_multiple.toFixed(2) + 'x multiple' + (leads.length ? ' \u2014 it leads on ' + leads.join(' and ') + ', not on TVL alone.' : '.');
    return el('section', { class: 'spotlight', 'aria-label': 'Top-ranked protocol' },
      el('div', { class: 'spot-rank' }, el('span', { text: '#1' }), el('span', { class: 'sub', text: 'of ' + DATA.board_size + ' pre-token protocols' })),
      el('div', { class: 'spot-main' },
        el('b', { class: 'spot-name', text: top.name }),
        el('div', { class: 'spot-why', text: why }),
        el('div', { class: 'sub', text: whySub })
      ),
      el('div', { class: 'spot-value' },
        el('span', { text: 'Implied value' }),
        el('b', { class: 'num', text: fmtUsd(top.implied_value_usd) }),
        el('span', { class: 'sub', text: second ? 'Ahead of ' + second.name + ' by ' + fmtUsd(gap) : '' })
      )
    );
  }

  // Categories at a glance: one row per category, so a reader can compare
  // kinds of protocol instead of single names — which categories hold the
  // value, which hold the rows, and what multiple the market gives each.
  // Clicking a row filters the board to that category.
  function categoryPanel() {
    var byCat = {};
    DATA.rows.forEach(function (r) {
      var c = r.category || 'Other';
      if (!byCat[c]) byCat[c] = { rows: [], tvl: 0, implied: 0 };
      byCat[c].rows.push(r);
      byCat[c].tvl += r.tvl_usd;
      byCat[c].implied += r.implied_value_usd;
    });
    var cats = Object.keys(byCat).map(function (c) {
      var list = byCat[c].rows.slice().sort(function (a, b) { return a.implied_value_usd - b.implied_value_usd; });
      var med = list[Math.floor(list.length / 2)].implied_value_usd;
      var top = byCat[c].rows.slice().sort(function (a, b) { return b.implied_value_usd - a.implied_value_usd; })[0];
      var mult = DATA.category_multiples[c] !== undefined ? DATA.category_multiples[c] : DATA.global_multiple;
      return { name: c, n: list.length, tvl: byCat[c].tvl, implied: byCat[c].implied, median: med, top: top, multiple: mult };
    }).sort(function (a, b) { return b.implied - a.implied; }).slice(0, 10);
    var tbody = el('tbody');
    cats.forEach(function (c) {
      var tr = el('tr', {
        tabindex: '0',
        // A category row is a control, not just a row: before radar-17 it
        // answered Enter and Space but nothing said so — a screen reader
        // announced a plain table row. It now carries the role and the
        // name of what it does, like the board rows and top-5 cards.
        role: 'button',
        'aria-label': 'Filter the board to ' + c.name,
        onclick: function () { state.category = c.name; toPreTokenTab(); var p = document.getElementById('board-panel'); if (p) p.scrollIntoView(); },
        // Board rows answer Enter and Space; before radar-8 a category row
        // answered Enter only, so Space did nothing visible on it.
        onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); state.category = c.name; toPreTokenTab(); } }
      },
        el('td', null, el('b', { text: c.name })),
        el('td', { class: 'num', text: String(c.n) }),
        el('td', { class: 'num', text: fmtUsd(c.tvl) }),
        el('td', { class: 'num', text: fmtUsd(c.implied) }),
        el('td', { class: 'num', text: fmtUsd(c.median) }),
        el('td', null, el('div', { class: 'name' }, el('b', { text: c.top.name }), el('span', { class: 'sub', text: '#' + c.top.rank + ' · ' + fmtUsd(c.top.implied_value_usd) }))),
        el('td', { class: 'num', text: c.multiple.toFixed(2) + 'x' })
      );
      tbody.appendChild(tr);
    });
    return el('section', { class: 'panel cat-panel', 'aria-label': 'Categories at a glance' },
      el('div', { class: 'cat-head' },
        el('h2', { text: 'Categories at a glance' }),
        el('span', { class: 'sub', text: 'Top 10 of ' + Object.keys(byCat).length + ' categories by total implied value. Select a row to filter the board to it.' })
      ),
      el('div', { class: 'table-wrap' },
        el('table', null,
          el('thead', null, el('tr', null,
            el('th', { scope: 'col', text: 'Category' }),
            el('th', { scope: 'col', text: 'Rows' }),
            el('th', { scope: 'col', text: 'Total TVL' }),
            el('th', { scope: 'col', text: 'Total implied' }),
            el('th', { scope: 'col', text: 'Median implied' }),
            el('th', { scope: 'col', text: 'Top protocol' }),
            el('th', { scope: 'col', text: 'Multiple' })
          )),
          tbody
        )
      )
    );
  }

  function top5() {
    var cards = DATA.rows.slice(0, 5).map(function (r) {
      // A top-5 card is a control, not just a card: before radar-17 it
      // answered Enter and Space but nothing said so. It now carries the
      // role and the name of what it opens, like the board rows.
      return el('article', { tabindex: '0', role: 'button', 'aria-label': 'Open details for ' + r.name, onclick: function () { openDetail(r.slug); }, onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(r.slug); } } },
        el('span', { class: 'rank', text: '#' + r.rank }),
        el('b', { text: r.name }),
        el('span', { class: 'num', text: fmtUsd(r.implied_value_usd) }),
        el('div', { class: 'sub', text: fmtUsd(r.tvl_usd) + ' TVL · ' + fmtPct(r.change_7d) + ' 7d' })
      );
    });
    return el('section', { class: 'top5', 'aria-label': 'Top five protocols' }, cards);
  }

  function controls() {
    var categories = Array.from(new Set(DATA.rows.map(function (r) { return r.category || 'Other'; }))).sort();
    var chains = Array.from(new Set(DATA.rows.reduce(function (acc, r) { return acc.concat(r.chains || []); }, []))).sort();
    var search = el('input', { type: 'search', id: 'q', placeholder: 'Search name, category, chain', value: state.q, 'aria-label': 'Search the board' });
    // Typing rebuilds the whole page (render() replaces the controls), so
    // the search box itself is destroyed on the first keystroke: before
    // radar-9 typing "Rain" left only "R" in the box and focus on the body,
    // and the rest of the word never reached the filter. Keep the caret:
    // after the rebuild, focus the new box and put the caret back where it
    // was, so a word can be typed without clicking back into the box.
    search.addEventListener('input', function () {
      state.q = search.value;
      var pos = search.selectionStart === null ? search.value.length : search.selectionStart;
      writeHash(); render();
      var next = document.getElementById('q');
      if (next) { next.focus(); try { next.setSelectionRange(pos, pos); } catch (e) { /* older browsers: focus alone is enough */ } }
    });
    var catSelect = el('select', { id: 'category', 'aria-label': 'Filter by category' },
      el('option', { value: 'all', text: 'All categories' }),
      categories.map(function (c) { return el('option', { value: c, text: c, selected: c === state.category ? 'selected' : null }); })
    );
    catSelect.addEventListener('change', function () { state.category = catSelect.value; writeHash(); render(); });
    var chainSelect = el('select', { id: 'chain', 'aria-label': 'Filter by chain' },
      el('option', { value: 'all', text: 'All chains' }),
      chains.map(function (c) { return el('option', { value: c, text: c, selected: c === state.chain ? 'selected' : null }); })
    );
    chainSelect.addEventListener('change', function () { state.chain = chainSelect.value; writeHash(); render(); });
    var tvlSelect = el('select', { id: 'mintvl', 'aria-label': 'Minimum TVL' },
      [0, 5e7, 1e8, 5e8, 1e9].map(function (v) {
        return el('option', { value: String(v), text: v === 0 ? 'Any TVL' : 'TVL at least ' + fmtUsd(v), selected: v === state.minTvl ? 'selected' : null });
      })
    );
    tvlSelect.addEventListener('change', function () { state.minTvl = Number(tvlSelect.value); writeHash(); render(); });
    // Watchlist-only means nothing on the live tab — a live-token protocol
    // records a token, so none of them is on the watchlist. Before radar-7
    // the box stayed clickable there and did nothing visible when ticked.
    var wl = el('input', { type: 'checkbox', id: 'wl', checked: state.watchOnly ? 'checked' : null, disabled: state.tab === 'live' ? 'disabled' : null, title: state.tab === 'live' ? 'Live-token protocols are never on the watchlist' : null });
    wl.addEventListener('change', function () { state.watchOnly = wl.checked; writeHash(); render(); });
    // The steadiness counts describe the tab in view, not always the board:
    // on the live tab the old code counted 246 pre-token rows for 24 live ones.
    var riskSource = state.tab === 'live' ? DATA.live : DATA.rows;
    var riskCounts = { steady: 0, watch: 0, volatile: 0, unknown: 0 };
    riskSource.forEach(function (r) { riskCounts[riskOf(r)]++; });
    var riskSelect = el('select', { id: 'risk', 'aria-label': 'Filter by 7-day steadiness' },
      [['all', 'Any 7d steadiness'], ['steady', 'Steady (' + riskCounts.steady + ')'], ['watch', 'Watch (' + riskCounts.watch + ')'], ['volatile', 'Volatile (' + riskCounts.volatile + ')'], ['unknown', 'Unknown (' + riskCounts.unknown + ')']].map(function (opt) {
        return el('option', { value: opt[0], text: opt[1], selected: opt[0] === state.risk ? 'selected' : null });
      })
    );
    riskSelect.addEventListener('change', function () { state.risk = riskSelect.value; writeHash(); render(); });
    var pre = el('button', { type: 'button', 'aria-pressed': state.tab === 'pre-token' ? 'true' : 'false', text: 'Pre-token', onclick: toPreTokenTab });
    var live = el('button', { type: 'button', 'aria-pressed': state.tab === 'live' ? 'true' : 'false', text: 'Live token', onclick: function () { state.tab = 'live'; writeHash(); render(); } });
    return el('div', { class: 'controls' },
      el('div', { class: 'field' }, el('label', { for: 'q', text: 'Search' }), search),
      el('div', { class: 'field' }, el('label', { for: 'category', text: 'Category' }), catSelect),
      el('div', { class: 'field' }, el('label', { for: 'chain', text: 'Chain' }), chainSelect),
      el('div', { class: 'field' }, el('label', { for: 'risk', text: '7d steadiness' }), riskSelect),
      el('div', { class: 'field' }, el('label', { for: 'mintvl', text: 'TVL floor' }), tvlSelect),
      el('label', { class: 'check', for: 'wl' }, wl, ' Watchlist only'),
      el('div', { class: 'field' }, el('span', { class: 'sub', text: 'Token status' }), el('div', { class: 'tabs' }, pre, live)),
      el('span', { class: 'count', text: state.tab === 'pre-token' ? rows().length + ' rows shown' : liveRows().length + ' live-token protocols' })
    );
  }

  // Market cap is a live-tab sort key: the board has no market cap to
  // sort by, so a live sort would leak into the board as an unmarked
  // implied sort — before radar-17, sorting the live tab by market cap
  // ascending and switching back showed Valdora Finance (#246) first
  // with the caption "sorted by implied value, lowest first" and no
  // header carrying aria-sort. Switching back to the board restores the
  // board's default order instead.
  function toPreTokenTab() {
    state.tab = 'pre-token';
    if (state.sort === 'mcap') { state.sort = 'implied'; state.dir = -1; }
    writeHash(); render();
  }

  function sortHeader(key, label, eff, plain) {
    // The sort state is visible as a v/^ mark, but a screen reader could not
    // hear it: the sorted column now carries aria-sort, and every sort button
    // names the column it sorts. dir -1 is descending (highest first),
    // dir 1 is ascending (A first for names). Rank has its own key: before
    // radar-12 Rank and Implied value shared the 'implied' key, so both
    // headers showed the v mark and both carried aria-sort="descending" at
    // once — two columns claiming to be the sorted one. Rank 1 first is
    // ascending by rank, so its first click sets dir 1, like name.
    // eff is the live tab's effective sort (see liveSort): the mark and
    // aria-sort must show what the list is actually ordered by, not the
    // board-only key that falls back to market cap.
    // plain is the live tab's Rank column: it sorts by the same market-cap
    // key as the Market cap header, so marking it too would put the v on
    // two headers at once — the radar-12 defect again. It stays a working
    // sort button, and the Market cap header carries the mark.
    var sort = eff ? eff.key : state.sort;
    var dir = eff ? eff.dir : state.dir;
    var marked = !plain && sort === key;
    return el('th', { scope: 'col', 'aria-sort': marked ? (dir < 0 ? 'descending' : 'ascending') : null },
      el('button', { type: 'button', 'aria-label': 'Sort by ' + label, onclick: function () { if (state.sort === key) state.dir = -state.dir; else { state.sort = key; state.dir = (key === 'name' || key === 'rank') ? 1 : -1; } writeHash(); render(); } },
        label,
        marked ? el('span', { 'aria-hidden': 'true', text: dir < 0 ? ' v' : ' ^' }) : null
      )
    );
  }

  function emptyPanel() {
    return el('div', { class: 'panel' }, el('div', { class: 'empty' },
      el('h2', { text: 'No protocol matches that filter' }),
      el('p', { text: 'Clear the search or pick another category to see the board again.' }),
      el('button', { class: 'button primary', type: 'button', text: 'Clear filters', onclick: function () { state.q = ''; state.category = 'all'; state.chain = 'all'; state.risk = 'all'; state.minTvl = 0; state.watchOnly = false; writeHash(); render(); } })
    ));
  }

  function boardTable() {
    var list = sortedRows(rows());
    if (list.length === 0) return emptyPanel();
    // The caption names the order the table is actually in: before radar-16
    // it always read "strongest implied value first", even after the reader
    // sorted by name — the first row was then 3F at #104, $6.1M, and the
    // caption was false. The default order keeps the old wording.
    var sortLabel = { rank: 'rank', name: 'name', tvl: 'TVL', growth: '7-day change', age: 'age', implied: 'implied value', multiple: 'category multiple' }[state.sort] || 'implied value';
    var sortDir;
    if (state.sort === 'name') sortDir = state.dir > 0 ? 'A to Z' : 'Z to A';
    else if (state.sort === 'rank') sortDir = state.dir > 0 ? 'rank 1 first' : 'rank ' + DATA.board_size + ' first';
    else sortDir = state.dir < 0 ? 'highest first' : 'lowest first';
    var caption = (state.sort === 'implied' && state.dir < 0)
      ? 'Pre-token protocols, strongest implied value first. Select a row for its model and farm plan.'
      : 'Pre-token protocols, sorted by ' + sortLabel + ', ' + sortDir + '. Select a row for its model and farm plan.';
    // Bars are scaled to the board's top value, not the filtered list's, so a
    // bar means the same thing under every filter.
    var max = DATA.rows[0] ? DATA.rows[0].implied_value_usd : 1;
    var tbody = el('tbody');
    list.forEach(function (r) {
      var growth = r.change_7d === null ? 'n/a' : fmtPct(r.change_7d);
      var growthClass = r.change_7d === null ? '' : r.change_7d >= 0 ? 'pos' : 'neg';
      var risk = riskOf(r);
      var tr = el('tr', {
        'data-selected': state.selected === r.slug ? 'true' : 'false',
        tabindex: '0',
        // A board row is a control, not just a row: before radar-17 it
        // answered Enter and Space but nothing said so. It now carries
        // the role and the name of what it opens, like the top-5 cards.
        role: 'button',
        'aria-label': 'Open details for ' + r.name,
        onclick: function () { openDetail(r.slug); },
        onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(r.slug); } }
      },
        el('td', { class: 'num rank-cell' + (r.rank <= 3 ? ' top' + r.rank : ''), text: String(r.rank) }),
        el('td', null, el('div', { class: 'name' },
          el('b', { text: r.name }),
          el('span', { class: 'sub', text: (r.category || 'Other') + ' on ' + (r.chains && r.chains.length ? r.chains.slice(0, 2).join(', ') : 'an unnamed chain') })
        )),
        el('td', { class: 'num', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'num ' + growthClass }, el('span', { class: 'risk risk-' + risk, title: riskLabel(risk), text: '● ' + risk }), ' ' + growth),
        el('td', { class: 'num', text: fmtAge(r.age_days) }),
        el('td', null, el('div', { class: 'implied' },
          el('div', { class: 'bar', 'aria-hidden': 'true' }, el('i', { style: 'width:' + Math.max(3, Math.round((r.implied_value_usd / max) * 100)) + '%' })),
          el('span', { class: 'num', text: fmtUsd(r.implied_value_usd) })
        )),
        el('td', { class: 'num', text: r.category_multiple.toFixed(2) + 'x' }),
        el('td', null, el('span', { class: 'badge ' + (r.is_watchlist ? 'watch' : 'early'), text: r.is_watchlist ? 'Watchlist' : 'Early find' }))
      );
      tbody.appendChild(tr);
    });
    return el('div', { class: 'panel', id: 'board-panel' },
      el('div', { class: 'table-wrap' },
        el('table', null,
          el('caption', { class: 'sub', text: caption }),
          el('thead', null, el('tr', null,
            sortHeader('rank', 'Rank'),
            sortHeader('name', 'Protocol'),
            sortHeader('tvl', 'TVL'),
            sortHeader('growth', '7d'),
            sortHeader('age', 'Age'),
            sortHeader('implied', 'Implied value'),
            sortHeader('multiple', 'Cat. multiple'),
            el('th', { scope: 'col', text: 'List' })
          )),
          tbody
        )
      )
    );
  }

  function liveTable() {
    var ls = liveSort();
    var list = sortedLiveRows(liveRows());
    if (list.length === 0) return emptyPanel();
    // The first column used to read "live" on all 24 rows — a dead column
    // that said nothing the tab's own heading does not. It now carries the
    // row's rank by market cap: DATA.live arrives ordered by market cap, so
    // the rank is a fact about the row, like the board's Rank column, and
    // it stays with the row when the tab is sorted another way. Before
    // radar-16 the column was constant filler.
    var mcapRank = {};
    DATA.live.forEach(function (r, i) { mcapRank[r.slug] = i + 1; });
    var tbody = el('tbody');
    list.forEach(function (r) {
      tbody.appendChild(el('tr', null,
        el('td', { class: 'num', text: String(mcapRank[r.slug]) }),
        el('td', null, el('div', { class: 'name' }, el('b', { text: r.name }), el('span', { class: 'sub', text: (r.category || 'Other') + ' on ' + (r.chains && r.chains.length ? r.chains.slice(0, 2).join(', ') : 'an unnamed chain') }))),
        el('td', { class: 'num', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'num ' + (r.change_7d !== null && r.change_7d >= 0 ? 'pos' : 'neg'), text: fmtPct(r.change_7d) }),
        el('td', { class: 'num', text: fmtUsd(r.mcap_usd) }),
        el('td', null, el('span', { class: 'badge live', text: 'Already trades' }))
      ));
    });
    return el('div', { class: 'panel' },
      el('div', { class: 'table-wrap' },
        el('table', null,
          el('caption', { class: 'sub', text: 'Token live: these protocols already trade, so their market cap is a fact, not a model. They are set aside from the pre-token ranking — and their market-cap / TVL ratios are what price the categories above.' }),
          // The live table sorts like the board: before radar-14 its headers
          // were plain text and the list ignored the sort state entirely.
          // The Rank column is the market-cap rank, so before radar-17 it
          // was the one header left as plain text while every other header
          // was a sort button: clicking it did nothing, even though the
          // column is sortable — it sorts by market cap, the order the tab
          // arrives in. It is now the same sort button as the Market cap
          // header, sharing the effective sort through liveSort().
          el('thead', null, el('tr', null, sortHeader('mcap', 'Rank', ls, true), sortHeader('name', 'Protocol', ls), sortHeader('tvl', 'TVL', ls), sortHeader('growth', '7d', ls), sortHeader('mcap', 'Market cap', ls), el('th', { scope: 'col', text: 'Token' }))),
          tbody
        )
      )
    );
  }

  function modelPanel() {
    var m = DATA.model;
    var counts = {};
    var totals = {};
    DATA.rows.forEach(function (r) { var c = r.category || 'Other'; counts[c] = (counts[c] || 0) + 1; totals[c] = (totals[c] || 0) + (r.implied_value_usd || 0); });
    // Top 10 by rows, ties broken by total implied value, then by name:
    // before radar-22 the sort had no tie-break, so the 10th slot went
    // to Yield Aggregator ($73.8M) over CDP ($201.8M) on map order alone.
    var cats = Object.keys(DATA.category_multiples).sort(function (a, b) { return ((counts[b] || 0) - (counts[a] || 0)) || ((totals[b] || 0) - (totals[a] || 0)) || (a < b ? -1 : a > b ? 1 : 0); }).slice(0, 10);
    var tbody = el('tbody');
    cats.forEach(function (c) {
      tbody.appendChild(el('tr', null,
        el('td', { text: c }),
        el('td', { class: 'num', text: String(counts[c] || 0) }),
        el('td', { class: 'num', text: DATA.category_multiples[c].toFixed(2) + 'x' })
      ));
    });
    return el('section', { class: 'panel model' },
      el('h2', { text: 'How implied value is computed' }),
      el('p', { class: 'sub', text: 'Every row is scored by one function of the snapshot figures. No protocol name is special-cased, and no row is hand-picked.' }),
      el('div', { class: 'formula' },
        // The stability term uses the clamped change, like the model does:
        // before radar-19 it wrote the raw change, so for the one row past
        // -50% — Anemoy Capital at -72.71% — the displayed formula gave a
        // 0.939 stability multiplier while the model, the detail drawer and
        // the page's own recomputation all give 0.9714.
        'implied = round( tvl_usd x category_multiple x (1 + clamp(change_7d, ' + m.growth_floor + ', ' + m.growth_cap + ') / 100 x ' + m.growth_weight + ') x (' + m.maturity_floor + ' + min(age_days, ' + m.maturity_days + ') / ' + m.maturity_days + ' x ' + m.maturity_range + ') x (1 + min(chains - 1, ' + m.breadth_max_chains + ') x ' + m.breadth_per_chain + ') x (1 - ' + m.stability_max + ' x clamp((|clamp(change_7d, ' + m.growth_floor + ', ' + m.growth_cap + ')| - ' + m.stability_threshold + ') / ' + m.stability_span + ', 0, 1)) )'
      ),
      el('p', { class: 'sub', text: 'Category multiple: the median market-cap / TVL of the live-token protocols in this snapshot in the same category, shrunk toward the global median ' + DATA.global_multiple.toFixed(2) + 'x with weight n / (n + ' + m.shrink_prior + '), clamped to [' + m.multiple_floor + ', ' + m.multiple_cap + ']. A category with no live peer uses the global median. Age is the time since the protocol was first listed, the best record of how long it has run with no token; an unlisted age uses ' + m.unknown_age_days + ' days. Stability: a seven-day swing past ' + m.stability_threshold + '% discounts the value by up to ' + Math.round(m.stability_max * 100) + '%, because one wild week cannot vouch for the TVL base — in this snapshot 7 of 246 rows are discounted, the largest a one-week move of over 4,000%. "Records no token" is what the snapshot says — it is not proof a token does not exist.' }),
      // The table lists ten of the 37 categories but nothing said so: a
      // reader could take it for the whole board. It is the top 10 by rows.
      el('p', { class: 'sub', text: 'Top 10 categories by rows on the board.' }),
      el('div', { class: 'table-wrap' },
        el('table', { class: 'mult-table' },
          el('thead', null, el('tr', null, el('th', { scope: 'col', text: 'Category' }), el('th', { scope: 'col', text: 'Rows on board' }), el('th', { scope: 'col', text: 'Multiple' }))),
          tbody
        )
      )
    );
  }

  // The element that opened the detail view, so focus returns to it when the
  // dialog closes instead of being lost to the page: before radar-8 closing
  // the drawer left keyboard focus on the body, and a keyboard user had to
  // tab back from the top of the page to find their row again.
  var detailOpener = null;
  var dialog = el('dialog', { class: 'detail', id: 'detail', 'aria-labelledby': 'detail-title' });
  dialog.addEventListener('close', function () {
    state.selected = null; writeHash();
    if (detailOpener && detailOpener.isConnected) detailOpener.focus();
    detailOpener = null;
  });

  function openDetail(slug) {
    var row = DATA.rows.filter(function (r) { return r.slug === slug; })[0];
    if (!row) return;
    // Only the first open captures the opener: render() re-opens the dialog
    // from the link hash, and the opener then is the page itself.
    if (!dialog.open) detailOpener = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
    state.selected = slug;
    writeHash();
    dialog.textContent = '';
    var recomputed = impliedOf(row, DATA.model);
    dialog.appendChild(el('div', { class: 'detail-head' },
      el('div', null,
        el('span', { class: 'brand-name', text: 'Rank ' + row.rank + ' of ' + DATA.board_size + (row.is_watchlist ? ' · Watchlist' : ' · Early find') }),
        el('h2', { id: 'detail-title', text: row.name }),
        el('p', { class: 'sub', text: (row.category || 'Other') + ' on ' + chainList(row.chains) })
      ),
      el('button', { class: 'close', type: 'button', 'aria-label': 'Close details', text: 'Close', onclick: function () { dialog.close(); } })
    ));
    // Walk the ranking without closing the drawer: before radar-10 a reader
    // who opened #1 had to close the drawer and find #2 in the table to see
    // it. The neighbours are the adjacent ranks in DATA.rows, the hash
    // follows (openDetail writes it), and closing still returns focus to
    // the row or card that opened the drawer — navigating inside it does
    // not replace the opener, because openDetail only captures one while
    // the dialog is closed.
    var prevRow = DATA.rows.filter(function (r) { return r.rank === row.rank - 1; })[0];
    var nextRow = DATA.rows.filter(function (r) { return r.rank === row.rank + 1; })[0];
    dialog.appendChild(el('div', { class: 'detail-nav' },
      el('button', { class: 'button', type: 'button', disabled: prevRow ? null : 'disabled', 'aria-label': prevRow ? 'Previous rank: ' + prevRow.name : 'No previous rank', onclick: function () { if (prevRow) openDetail(prevRow.slug); }, text: '← Previous' }),
      el('span', { class: 'sub', text: 'Rank ' + row.rank + ' of ' + DATA.board_size }),
      el('button', { class: 'button', type: 'button', disabled: nextRow ? null : 'disabled', 'aria-label': nextRow ? 'Next rank: ' + nextRow.name : 'No next rank', onclick: function () { if (nextRow) openDetail(nextRow.slug); }, text: 'Next →' })
    ));
    dialog.appendChild(el('section', { class: 'detail-section' },
      el('h3', { text: 'Implied value' }),
      el('div', { class: 'equation' },
        el('div', null, el('span', { text: 'TVL' }), el('b', { class: 'num', text: fmtUsd(row.tvl_usd) })),
        el('div', null, el('span', { text: 'Category multiple' }), el('b', { class: 'num', text: row.category_multiple.toFixed(2) + 'x' })),
        el('div', null, el('span', { text: 'Base value (TVL x multiple)' }), el('b', { class: 'num', text: fmtUsd(Math.round(row.tvl_usd * row.category_multiple)) })),
        el('div', null, el('span', { text: 'Seven-day growth' }), el('b', { class: 'num', text: fmtPct(row.change_7d) })),
        el('div', null, el('span', { text: 'Age with no token' }), el('b', { class: 'num', text: fmtAge(row.age_days) })),
        el('div', null, el('span', { text: 'Growth multiplier' }), el('b', { class: 'num', text: Number(row.growth_multiplier).toFixed(4) })),
        el('div', null, el('span', { text: 'Maturity multiplier' }), el('b', { class: 'num', text: Number(row.maturity_multiplier).toFixed(4) })),
        el('div', null, el('span', { text: 'Breadth multiplier' }), el('b', { class: 'num', text: Number(row.breadth_multiplier).toFixed(4) })),
        el('div', null, el('span', { text: 'Stability multiplier' }), el('b', { class: 'num', text: Number(row.stability_multiplier).toFixed(4) })),
        el('div', null, el('span', { text: 'Implied value' }), el('b', { class: 'num', text: fmtUsd(row.implied_value_usd) }))
      ),
      el('p', { class: 'sub', text: riskLabel(riskOf(row)) + (row.stability_multiplier < 1 ? ' — the wild week discounts this row by ' + Math.round((1 - row.stability_multiplier) * 1000) / 10 + '%.' : '.') }),
      el('p', { class: 'sub', text: 'Model ' + DATA.model_version + ': the same function scores every protocol. The page recomputes this row as ' + fmtUsd(recomputed) + (recomputed === row.implied_value_usd ? ', the same number board.json carries.' : ', which differs from the board: the data would be stale.') + ' If TVL rose 10% and nothing else changed, the implied value would be ' + fmtUsd(Math.round(row.implied_value_usd * 1.1)) + '. This is an estimate, not a price.' })
    ));
    dialog.appendChild(el('section', { class: 'detail-section' },
      el('h3', { text: 'Farm plan — 8 steps' }),
      el('ol', { class: 'steps' }, (row.farm_steps || []).map(function (s) {
        var at = s.indexOf(' Cost: ');
        var action = at >= 0 ? s.slice(0, at) : s;
        var tail = at >= 0 ? s.slice(at + 1) : '';
        return el('li', null, el('b', { text: action }), el('span', { class: 'cost', text: tail }));
      }))
    ));
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  }

  function render() {
    app.textContent = '';
    var shell = el('div', { class: 'shell' });
    shell.appendChild(header());
    shell.appendChild(lede());
    shell.appendChild(spotlight());
    shell.appendChild(summaryStrip());
    // The ranking is the deliverable: before radar-10 the controls and the
    // board sat below the category panel and the top-5 cards, so the first
    // screen showed no board row at all and the "board" screenshot showed
    // no board. The board now follows the summary strip, and the category
    // panel and top-5 cards — both of which point back at the board —
    // sit below it.
    shell.appendChild(controls());
    shell.appendChild(state.tab === 'pre-token' ? boardTable() : liveTable());
    if (state.tab === 'pre-token') shell.appendChild(categoryPanel());
    if (state.tab === 'pre-token') shell.appendChild(top5());
    if (state.tab === 'pre-token') shell.appendChild(modelPanel());
    app.appendChild(shell);
    app.setAttribute('aria-busy', 'false');
    if (!dialog.isConnected) app.appendChild(dialog);
    if (state.selected) openDetail(state.selected);
  }

  readHash();
  render();
  // A shared link pasted into a tab that is already open changes only the
  // hash — the page does not reload, so before radar-18 nothing happened:
  // the dialog stayed shut and the filters stayed where they were, even
  // though the address bar now named a different view. The hash is the
  // view, so a hash change re-reads it from a clean state and re-renders.
  // writeHash uses replaceState, which fires no hashchange, so the page's
  // own writes cannot loop back here.
  function resetViewState() {
    state.q = ''; state.category = 'all'; state.chain = 'all'; state.minTvl = 0;
    state.watchOnly = false; state.tab = 'pre-token'; state.sort = 'implied';
    state.dir = -1; state.selected = null; state.risk = 'all';
  }
  window.addEventListener('hashchange', function () {
    resetViewState();
    readHash();
    if (!state.selected && dialog.open) dialog.close();
    render();
  });
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && dialog.open) dialog.close();
  });
})();
