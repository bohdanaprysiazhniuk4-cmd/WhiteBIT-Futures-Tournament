(() => {
  const body = document.body;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STATES = ['guest', 'user', 'joined', 'ended'];
  const SUBS = ['winner', 'participant', 'guest'];
  const ALIASES = { 'not-logged-in': 'guest', loggedout: 'guest', 'logged-in': 'user', loggedin: 'user', participating: 'joined', finished: 'ended' };

  /* ---------- Data ---------- */
  /* Single source of truth for every number on the page */
  const ME = { rank: 18, nick: 'romanenkos#8816', vol: 15240.0 };          // Joined / Ended as winner
  const ME_OUT = { rank: 42, vol: 2915.4 };                                 // Ended as participant outside the top 30
  const FILLER = ['arcturus_x#2291', 15003.72];                             // takes place 18 when the user is not there
  const top30 = [
    ['sparktaker#7173', 888888.0], ['nextlash#5206', 536035.81], ['ShadowRift#7271', 376572.57],
    ['stormbear#4955', 98744.64], ['Crex#0558', 98380.04], ['mission_pancakeswap#0087', 55692.58],
    ['eastam_polygon#9390', 50759.81], ['Hulia#9901', 49585.91], ['KattySatti#43', 33395.08],
    ['Daryna#8885', 29792.86], ['Majestic_Dragon#9667', 26640.69], ['easy_festival#4424', 20056.55],
    ['Romance_M#0699', 19100.37], ['Master#5557', 17660.82], ['party_trick#7699', 16779.61],
    ['lunar_whale#3310', 16102.44], ['orbit_kid#7720', 15588.09], [null, null], ['vega_trades#1184', 14215.30],
    ['nomad_bull#5531', 12940.76], ['quietfox#0912', 11877.15], ['delta_drift#6645', 10320.48],
    ['Marta_K#2208', 9786.02], ['pixel_long#4417', 8455.90], ['saltymarket#0071', 7612.33],
    ['hodl_hana#9920', 6988.14], ['kyiv_scalper#3005', 6120.57], ['zenith#7788', 5402.11],
    ['blue_candle#1450', 4876.65], ['Oleh_T#6032', 4310.20],
  ];
  const fmt = n => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const rewards = [
    ['1st place', '200 USDT'], ['2nd place', '100 USDT'], ['3rd place', '50 USDT'],
    ['Places 4–5', '25 USDT each'], ['Places 6–15', '10 USDT each'],
    ['Places 16–20', 'VIP level 2'], ['Places 21–30', 'TradingView subscription'],
  ];

  const faq = [
    ['When does trading volume start counting?', 'Your eligible futures trading volume starts counting after you join the tournament and remains active through 10 November 2026.'],
    ['Do trades made before joining count?', 'No. Only futures trades opened after you press Join are counted, so join first and then trade.'],
    ['Which trades count?', 'All USDT-margined futures trades on your main account count toward your volume — both opening and closing a position.'],
    ['Does spot trading count?', 'No. Only futures trading volume is counted in this tournament. Spot, margin and conversions are not included.'],
    ['Do canceled orders count?', 'No. Only executed (filled) orders add to your volume. Canceled or unfilled orders are ignored.'],
    ['How often is my progress updated?', 'The leaderboard and your personal volume are refreshed every few minutes. The time of the last update is shown above the table.'],
    ['Do sub-account trades count?', 'No. Only trades from the main account that joined the tournament are counted.'],
    ['What happens to open positions?', 'Positions still open at 23:59 UTC on 10 November 2026 count only for the volume already executed. Closing them later does not add volume.'],
    ['How are winners determined?', 'Participants are ranked by total eligible futures volume. The top 30 traders with at least 1,000 USDT volume win prizes by place.'],
    ['When will the results be announced?', 'Final results are published on this page by 19.11.2026, within 7 working days after the tournament ends. Prizes are credited to winners’ accounts by 24.11.2026.'],
    ['Where can I read the full rules?', 'The full terms and conditions are available in the <a href="https://help.whitebit.com/hc/en-gb" target="_blank" rel="noopener">WhiteBIT Help Center</a>. WhiteBIT may disqualify accounts for wash trading or abuse.'],
  ];
  // Which question opens first, per state — the one most relevant to what the user does next
  const FAQ_OPEN = { guest: 0, user: 1, joined: 5, ended: 9 };

  const ordN = n => n === 1 ? '1st place' : n === 2 ? '2nd place' : n === 3 ? '3rd place' : `Place ${n}`;
  const prizeFor = n => n === 1 ? '200 USDT' : n === 2 ? '100 USDT' : n === 3 ? '50 USDT' : n <= 5 ? '25 USDT' : n <= 15 ? '10 USDT' : n <= 20 ? 'VIP level 2' : n <= 30 ? 'TradingView, 1 month' : '—';
  // Who is "you" in the current state: null, the ranked user (#18) or the participant outside the top 30 (#42)
  const youNow = () => {
    const st = body.dataset.state, sub = body.dataset.sub;
    if (st === 'joined' || (st === 'ended' && sub === 'winner')) return { rank: ME.rank, vol: ME.vol, inTable: true };
    if (st === 'ended' && sub === 'participant') return { rank: ME_OUT.rank, vol: ME_OUT.vol, inTable: false };
    return null;
  };
  // Standings 1–30 with the user (or the filler trader) at place 18
  const standings = () => {
    const you = youNow();
    return top30.map(([n, v], i) => n ? { rank: i + 1, nick: n, vol: v, you: false }
      : (you && you.inTable ? { rank: 18, nick: ME.nick, vol: ME.vol, you: true } : { rank: 18, nick: FILLER[0], vol: FILLER[1], you: false }));
  };

  /* ---------- State ---------- */
  function readState() {
    // ?state=joined  or  #joined (hash variant works where query strings are stripped)
    const p = new URLSearchParams(location.search).get('state') || location.hash.slice(1);
    const s = ALIASES[p] || p;
    return STATES.includes(s) ? s : 'guest';
  }
  function readSub() { const a = new URLSearchParams(location.search).get('as'); return SUBS.includes(a) ? a : 'winner'; }

  function setState(s, { push = true, animate = true, sub = body.dataset.sub || 'winner' } = {}) {
    if (!STATES.includes(s)) return;
    const prev = body.dataset.state + (body.dataset.sub || '');
    body.dataset.state = s;
    body.dataset.sub = SUBS.includes(sub) ? sub : 'winner';
    document.querySelectorAll('[data-set-state]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.setState === s)));
    document.querySelectorAll('[data-set-sub]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.setSub === body.dataset.sub)));
    if (push) {
      const url = new URL(location.href);
      url.searchParams.set('state', s);
      if (s === 'ended') url.searchParams.set('as', body.dataset.sub); else url.searchParams.delete('as');
      history.replaceState(null, '', url);
    }
    if (animate && prev !== s + body.dataset.sub && !reduced) {
      body.classList.remove('is-switching'); void body.offsetWidth; body.classList.add('is-switching');
      setTimeout(() => body.classList.remove('is-switching'), 500);
    }
    renderYou();
    renderTable();
    requestAnimationFrame(() => typeof fitPodium === 'function' && fitPodium());
    renderMe();
    markTrack();
    markDots();
    openFaq(FAQ_OPEN[s]);
    playHero();
    // re-run in-view animations for newly shown blocks
    document.querySelectorAll('.progress').forEach(el => el.classList.toggle('is-in', s === 'joined'));
  }

  document.querySelectorAll('[data-set-state]').forEach(b => b.addEventListener('click', () => setState(b.dataset.setState)));
  // States tooltip: hover/focus on desktop (CSS), tap to toggle on touch
  const swLabel = document.querySelector('.switcher__label');
  if (swLabel) {
    swLabel.addEventListener('click', e => {
      e.stopPropagation();
      swLabel.setAttribute('aria-expanded', String(swLabel.getAttribute('aria-expanded') !== 'true'));
    });
    document.addEventListener('click', () => swLabel.setAttribute('aria-expanded', 'false'));
    addEventListener('keydown', e => { if (e.key === 'Escape') swLabel.setAttribute('aria-expanded', 'false'); });
  }
  document.querySelectorAll('[data-set-sub]').forEach(b => b.addEventListener('click', () => setState('ended', { sub: b.dataset.setSub })));

  /* Prototype actions: CTAs move the user through the states */
  const toastEl = document.getElementById('toast');
  let toastT;
  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add('is-on');
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('is-on'), 2600);
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-action]');
    if (!a) return;
    e.preventDefault();
    const act = a.dataset.action;
    if (act === 'login') {
      // like whitebit.com: logged-out actions go to a separate sign-in page, which brings the user back here
      const back = new URL(location.href); back.hash = '';
      if (body.dataset.state === 'ended') { back.searchParams.set('state', 'ended'); back.searchParams.set('as', 'winner'); }
      else { back.searchParams.set('state', 'user'); back.searchParams.delete('as'); }
      location.href = `auth/${a.dataset.mode === 'signup' ? 'signup' : 'login'}.html?redirect=${encodeURIComponent(back.pathname + back.search)}`;
      return;
    }
    if (act === 'logout') {
      closeAccount();
      if (body.dataset.state === 'ended') setState('ended', { sub: 'guest' }); else setState('guest');
      toast('You’ve logged out'); scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
      return;
    }
    if (act === 'notify') { toast('We’ll let you know when the next tournament starts'); return; }
    if (act === 'login') { setState('user'); toast('Logged in as romanenkos#8816'); scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); }
    if (act === 'join') { setState('joined'); toast('You’ve joined the tournament — your volume now counts'); scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); }
    if (act === 'trade') toast('Demo: this would open the futures trading terminal');
  });

  /* ---------- Hero video: muted seamless loop, paused off-screen ---------- */
  const vHero = document.querySelector('.hero__video');
  function playHero() { if (!reduced) vHero.play().catch(() => {}); }
  if (reduced) vHero.removeAttribute('autoplay');
  new IntersectionObserver(([en]) => {
    if (reduced) return;
    en.isIntersecting ? vHero.play().catch(() => {}) : vHero.pause();
  }).observe(vHero);

  document.querySelectorAll('.hero__intro > .anim-up').forEach((el, i) => el.style.setProperty('--i', i));

  /* ---------- Header ---------- */
  const header = document.querySelector('.header');
  const onScroll = () => header.classList.toggle('is-scrolled', scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* Mobile menu */
  const burger = document.querySelector('.burger');
  const setMenu = open => { header.classList.toggle('menu-open', open); burger.setAttribute('aria-expanded', String(open)); burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); };
  burger.addEventListener('click', () => setMenu(!header.classList.contains('menu-open')));
  document.querySelectorAll('.mnav a').forEach(a => a.addEventListener('click', () => setMenu(false)));

  /* Demo switcher steps aside while scrolling down, comes back on scroll up */
  const sw = document.querySelector('.switcher');
  let lastY = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY;
    const hide = y > lastY && y > 200;
    sw.classList.toggle('is-hidden', hide);
    document.querySelector('.notes-btn:not([aria-pressed="true"])')?.classList.toggle('is-hidden', hide);
    lastY = y;
  }, { passive: true });

  /* ---------- Prize track ---------- */
  const track = document.getElementById('track');
  const delays = [180, 420, 660, 900, 1140, 1460, 1700];
  const divider = track.querySelector('.track-divider');
  const group = track.querySelector('.track-group');
  group.style.order = 0;
  divider.style.order = 6;
  rewards.forEach(([title, prize], i) => {
    const place = i % 2 === 0 ? 'above' : 'below';
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'track-node' + (i === 0 ? ' is-hero' : '');
    b.style.cssText = `--node-delay:${delays[i]}ms;--label-delay:${delays[i] + 170}ms;order:${i < 5 ? i + 1 : i + 2}`;
    b.setAttribute('aria-label', `${title}: ${prize}`);
    b.innerHTML = `
      <span class="track-label track-label-${place}"><span class="track-label-copy">
        <span class="track-title">${title}</span><span class="track-prize">${prize}</span>
        <span class="track-you">You’re here</span></span></span>
      <span class="node-connector node-connector-${place}" aria-hidden="true"><span class="connector-dot"></span></span>
      <span class="node-circle" aria-hidden="true"><img class="reward-icon" src="assets/gift.svg" alt="" width="41" height="38"></span>`;
    const on = () => activate(i), off = () => activate(null);
    b.addEventListener('pointerenter', e => e.pointerType === 'mouse' && on());
    b.addEventListener('pointerleave', e => e.pointerType === 'mouse' && off());
    b.addEventListener('pointerup', e => e.pointerType !== 'mouse' && on());
    b.addEventListener('focus', on); b.addEventListener('blur', off);
    track.insertBefore(b, divider);
  });
  const nodes = [...track.querySelectorAll('.track-node')];
  function activate(idx) {
    nodes.forEach((n, i) => {
      n.classList.toggle('is-active', i === idx);
      n.classList.toggle('is-dimmed', idx !== null && i !== idx);
    });
  }

  /* Desktop: a descending staircase from 1st place to places 21–30, fitted to the grid width */
  const svg = track.querySelector('.track-lines');
  const pCash = svg.querySelector('.track-line-cash'), pNon = svg.querySelector('.track-line-noncash'), pHalo = svg.querySelector('.track-halo');
  const grad = svg.querySelector('#cash-track');
  function layoutTrack() {
    if (matchMedia('(max-width:1100px)').matches) return;
    const W = track.clientWidth, H = track.clientHeight;
    const pad = 104, gap = (W - pad * 2) / 6, top = 170, step = 36, r = Math.min(34, gap / 4);
    const x = i => pad + gap * i, y = i => top + step * i, m = i => x(i) + gap / 2;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    nodes.forEach((n, i) => { n.style.left = x(i) + 'px'; n.style.top = y(i) + 'px'; });
    const stepTo = i => `H ${m(i) - r} C ${m(i)} ${y(i)} ${m(i)} ${y(i + 1)} ${m(i) + r} ${y(i + 1)} `;
    let cash = `M 0 ${y(0)} `;
    for (let i = 0; i < 4; i++) cash += stepTo(i);
    cash += `H ${m(4)}`;
    const non = `M ${m(4)} ${y(4)} C ${m(4) + r * .6} ${y(4)} ${m(4) + r * .4} ${y(5)} ${m(4) + r} ${y(5)} ` + stepTo(5).replace(/^H [^ ]+ /, `H ${m(5) - r} `) + `H ${W}`;
    pCash.setAttribute('d', cash); pNon.setAttribute('d', non); pHalo.setAttribute('d', cash);
    grad.setAttribute('x2', m(4));
    divider.style.left = m(4) + 'px';
    divider.style.top = (y(4) - 44) + 'px';
    divider.style.height = (y(5) - y(4) + 88) + 'px';
  }
  new ResizeObserver(layoutTrack).observe(track);
  layoutTrack();
  function markTrack() { const y = youNow(); nodes.forEach((n, i) => n.classList.toggle('is-you', !!(y && y.inTable) && i === 5)); }

  /* ---------- Winner dots: 15 cash, 5 VIP, 10 TradingView ---------- */
  const dots = document.querySelector('.dots');
  const ord = n => n === 1 ? '1st place' : n === 2 ? '2nd place' : n === 3 ? '3rd place' : `Place ${n}`;
  const prizeOf = n => n === 1 ? '200 USDT' : n === 2 ? '100 USDT' : n === 3 ? '50 USDT' : n <= 5 ? '25 USDT' : n <= 15 ? '10 USDT' : n <= 20 ? 'VIP level 2' : 'TradingView, 1 month';
  dots.innerHTML = Array.from({ length: 30 }, (_, k) => {
    const n = k + 1, col = k % 10;
    const type = n <= 15 ? 'd-cash' : n <= 20 ? 'd-vip' : 'd-tv';
    const side = col < 3 ? ' tip-l' : col > 6 ? ' tip-r' : '';
    return `<button type="button" class="dot ${type}${side}" style="--k:${k}" data-n="${n}" data-tip="${ord(n)} · ${prizeOf(n)}" aria-label="${ord(n)}: ${prizeOf(n)}"></button>`;
  }).join('');
  // tooltips near the card edges open inwards; the column count changes with the layout (10 or 15)
  const tipSides = () => {
    const cols = getComputedStyle(dots).gridTemplateColumns.split(' ').length;
    dots.querySelectorAll('.dot').forEach((d, k) => {
      const col = k % cols;
      d.classList.toggle('tip-l', col < 3);
      d.classList.toggle('tip-r', col > cols - 4);
    });
  };
  tipSides(); addEventListener('resize', tipSides);
  // tap / click toggles the tooltip (hover and keyboard focus are handled in CSS)
  dots.addEventListener('click', e => {
    const d = e.target.closest('.dot'); if (!d) return;
    const on = !d.classList.contains('is-tip');
    dots.querySelectorAll('.is-tip').forEach(x => x.classList.remove('is-tip'));
    d.classList.toggle('is-tip', on);
  });
  document.addEventListener('click', e => { if (!e.target.closest('.dots')) dots.querySelectorAll('.is-tip').forEach(x => x.classList.remove('is-tip')); });
  function markDots() {
    dots.querySelectorAll('.dot').forEach(d => {
      const y = youNow(), you = !!(y && y.inTable) && d.dataset.n === String(ME.rank);
      d.classList.toggle('is-you', you);
      const base = `${ord(+d.dataset.n)} · ${prizeOf(+d.dataset.n)}`;
      d.dataset.tip = you ? `You’re here · ${base}` : base;
    });
  }

  /* ---------- Leaderboard ---------- */
  const tbody = document.getElementById('lb-body');
  const youBody = document.getElementById('lb-you');
  let page = 1;
  const PER = 10, PAGES = 3;   // 10 rows so the table and its pager fit one desktop screen
  function rowHTML(rank, nick, vol, isYou) {
    const cls = rank <= 3 ? `r${rank}` : '';
    const r = rank <= 3 ? `<span class="rank-pill">${rank}</span>` : rank;
    return `<tr class="${cls}${isYou ? ' is-you' : ''}"><td class="c-rank">${r}</td><td>${nick.replace('#', '<wbr>#')}${isYou ? '<span class="you-tag">You</span>' : ''}</td><td class="c-vol">${fmt(vol)}</td></tr>`;
  }
  function rows() { return standings().map(r => [r.rank, r.nick, r.vol, r.you]); }
  function renderTable(animate) {
    const draw = () => {
      tbody.innerHTML = rows().slice((page - 1) * PER, page * PER).map(r => rowHTML(...r)).join('');
      tbody.querySelectorAll('tr').forEach((tr, i) => tr.style.setProperty('--r', i));
      document.getElementById('pg-info').textContent = `Showing ${(page - 1) * PER + 1}–${page * PER} of 30`;
      document.querySelectorAll('.pg-num').forEach(b => { if (+b.dataset.page === page) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
      document.getElementById('pg-prev').disabled = page === 1;
      document.getElementById('pg-next').disabled = page === PAGES;
      const y = youNow();
      // pinned row only while the user's place comes after the current page; '···' when places are skipped before it
      const after = y && y.rank > page * PER;
      if (after) youBody.style.removeProperty('display'); else youBody.style.setProperty('display', 'none', 'important');
      const gap = youBody.querySelector('.gap-row');
      if (gap) gap.style.display = after && y.rank > page * PER + 1 ? '' : 'none';
      requestAnimationFrame(fitPodium);
    };
    if (animate && !reduced) { tbody.classList.add('is-swapping'); setTimeout(() => { draw(); tbody.classList.remove('is-swapping'); }, 180); }
    else draw();
  }
  function renderYou() {
    const y = youNow();
    youBody.hidden = !y;
    // '···' marks the skipped places between the current page and the user's own row
    youBody.innerHTML = y ? '<tr class="gap-row" aria-hidden="true"><td colspan="3">···</td></tr>' + rowHTML(y.rank, ME.nick, y.vol, true) : '';
  }
  /* Personal numbers everywhere (header chip, hero stats, personal cards) come from ME / ME_OUT */
  function renderMe() {
    const y = youNow() || { rank: ME.rank, vol: ME.vol };
    document.querySelectorAll('[data-me="rank"]').forEach(el => el.textContent = '#' + y.rank);
    document.querySelectorAll('[data-me="vol"]').forEach(el => el.textContent = fmt(y.vol));
    document.querySelectorAll('[data-me="prize"]').forEach(el => el.textContent = prizeFor(ME.rank));
    document.querySelectorAll('[data-part="rank"]').forEach(el => el.textContent = '#' + ME_OUT.rank);
    const top15 = top30[14][1], gap = Math.max(0, top15 - ME.vol);
    const gapEl = document.getElementById('mj-gap'); if (gapEl) gapEl.textContent = fmt(gap) + ' USDT';
    const p = Math.round(ME.vol / top15 * 100) + '%';
    ['mj-bar', 'mj-dot'].forEach(id => { const el = document.getElementById(id); if (el) el.style.setProperty('--p', p); });
  }
  /* Podium and hero winners come from the same standings */
  const podium = document.getElementById('podium');
  const maxV = top30[0][1];
  podium.innerHTML = [1, 0, 2].map(i => {
    const [n, v] = top30[i], h = [196, 150, 118][i];
    return `<div class="podium__col p${i + 1}"><p class="podium__n${i === 0 ? ' lime' : ''}">${i + 1}</p><p class="podium__nick">${n.replace('#', '<wbr>#')}</p><p class="podium__vol">${fmt(v)}</p><div class="podium__bar" style="--h:${h}px"></div></div>`;
  }).join('');
  const heroTop = document.getElementById('hero-top3');
  if (heroTop) heroTop.innerHTML = top30.slice(0, 3).map(([n, v], i) =>
    `<li><span class="ht__n">${i + 1}</span><span class="ht__nick">${n}</span><span class="ht__vol">${fmt(v)} <small>USDT</small></span></li>`).join('');
  const goPage = p => { if (p === page) return; page = p; renderTable(true); };
  document.querySelectorAll('.pg-num').forEach(b => b.addEventListener('click', () => goPage(+b.dataset.page)));
  document.getElementById('pg-prev').addEventListener('click', () => goPage(Math.max(1, page - 1)));
  document.getElementById('pg-next').addEventListener('click', () => goPage(Math.min(PAGES, page + 1)));

  /* ---------- FAQ ---------- */
  const list = document.getElementById('faq-list');
  list.innerHTML = faq.map(([q, a], i) => `
    <div class="qa" id="faq-${i + 1}">
      <h3><button class="qa__q" aria-expanded="false" aria-controls="faq-a-${i}" id="faq-q-${i}"><span>${q}</span><svg class="qa__icon" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="m5 7.5 5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button></h3>
      <div class="qa__a" id="faq-a-${i}" role="region" aria-labelledby="faq-q-${i}"><div><p>${a}</p></div></div>
    </div>`).join('');
  const items = [...list.querySelectorAll('.qa')];
  function openFaq(idx) {
    items.forEach((it, i) => {
      const open = i === idx;
      it.classList.toggle('is-open', open);
      it.querySelector('.qa__q').setAttribute('aria-expanded', String(open));
    });
  }
  items.forEach((it, i) => it.querySelector('.qa__q').addEventListener('click', () => {
    const open = !it.classList.contains('is-open');
    it.classList.toggle('is-open', open);
    it.querySelector('.qa__q').setAttribute('aria-expanded', String(open));
  }));

  // links to a FAQ item open it
  document.querySelectorAll('a[href^="#faq-"]').forEach(l => l.addEventListener('click', () => {
    const it = document.querySelector(l.getAttribute('href')); if (!it) return;
    it.classList.add('is-open'); it.querySelector('.qa__q').setAttribute('aria-expanded', 'true');
  }));

  /* ---------- In-view animations ---------- */
  function countUp(el) {
    if (body.dataset.state === 'ended') { el.textContent = el.dataset.count; return; }
    const to = +el.dataset.count; if (reduced) { el.textContent = to; return; }
    const t0 = performance.now(), d = 1100;
    const tick = t => { const k = Math.min(1, (t - t0) / d); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); };
    el.textContent = 0; requestAnimationFrame(tick);
  }
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (!en.isIntersecting) return;
    const el = en.target;
    el.classList.add('is-in');
    el.querySelectorAll?.('[data-count]').forEach(countUp);
    el.querySelectorAll?.('.dots,.podium,.progress').forEach(x => x.classList.add('is-in'));
    io.unobserve(el);
  }), { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.reveal, .track-canvas, .steps').forEach(el => io.observe(el));
  document.querySelectorAll('.steps .step').forEach((el, i) => el.style.setProperty('--s', i));
  // stagger sibling reveals
  document.querySelectorAll('.rewards__grid .reveal, .steps .reveal').forEach((el, i) => el.style.transitionDelay = `${(i % 4) * 80}ms`);

  /* ---------- Scroll focus on tablet & mobile: the card / prize place in the middle of the screen is highlighted ---------- */
  const focusIO = new IntersectionObserver(entries => entries.forEach(en => en.target.classList.toggle('is-focus', en.isIntersecting)),
    { rootMargin: '-47% 0px -47% 0px' });

  /* Vertical prize list: places light up one by one from 1st to last as you scroll,
     and the lime line fills down to the last reached place */
  const vertical = matchMedia('(max-width:1100px)');
  let ticking = false;
  function progressTrack() {
    ticking = false;
    if (!vertical.matches) { nodes.forEach(n => n.classList.remove('is-focus')); return; }
    const mid = innerHeight * 0.55, top = track.getBoundingClientRect().top;
    let fill = 0;
    nodes.forEach(n => {
      const c = n.querySelector('.node-circle').getBoundingClientRect();
      const center = c.top + c.height / 2;
      const on = center < mid;
      n.classList.toggle('is-focus', on);
      if (on) fill = center - top - 64;
    });
    track.style.setProperty('--fill', Math.max(0, fill) + 'px');
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(progressTrack); } }, { passive: true });
  addEventListener('resize', progressTrack);
  progressTrack();

  /* ---------- "Ends in" countdown (demo: starts from a fixed remainder, ticks every minute) ---------- */
  const endsEl = document.getElementById('ends-in');
  const endsAt = Date.now() + ((8 * 24 + 14) * 60 + 22) * 60000;
  function tickEnds() {
    const m = Math.max(0, Math.floor((endsAt - Date.now()) / 60000));
    endsEl.textContent = `${Math.floor(m / 1440)}d ${Math.floor(m % 1440 / 60)}h ${m % 60}m`;
  }
  tickEnds(); setInterval(tickEnds, 30000);

  /* ---------- Init ---------- */

  /* Desktop: the Top traders card ends exactly where the leaderboard table ends.
     The bars scale to whatever height is left, in every state. */
  const lbGrid = document.querySelector('.lb__grid');
  function fitPodium() {
    const table = document.querySelector('.table-card'), card = document.querySelector('.podium-card'), pod = document.getElementById('podium');
    if (!table || !card || !pod) return;
    lbGrid.classList.remove('is-fit'); pod.style.setProperty('--ps', 1);
    if (!matchMedia('(min-width:1024px)').matches) return;
    const diff = card.getBoundingClientRect().bottom - table.getBoundingClientRect().bottom;
    const tallest = 196;
    pod.style.setProperty('--ps', Math.max(0.35, Math.min(1.6, (tallest - diff) / tallest)).toFixed(3));
    lbGrid.classList.add('is-fit');
  }
  addEventListener('resize', () => requestAnimationFrame(fitPodium));
  document.fonts?.ready.then(fitPodium);
  addEventListener('load', fitPodium);

  /* ---------- Account menu: nickname + Log out ---------- */
  const accBtn = document.querySelector('.account .user-chip'), accMenu = document.getElementById('account-menu');
  function closeAccount() { accMenu.hidden = true; accBtn.setAttribute('aria-expanded', 'false'); }
  accBtn.addEventListener('click', e => { e.stopPropagation(); const open = accMenu.hidden; accMenu.hidden = !open; accBtn.setAttribute('aria-expanded', String(open)); if (open) accMenu.querySelector('button').focus(); });
  document.addEventListener('click', e => { if (!e.target.closest('.account')) closeAccount(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !accMenu.hidden) { closeAccount(); accBtn.focus(); } });

  setState(readState(), { push: false, animate: false, sub: readSub() });
  // back from the sign-in page: greet the user and clean the address
  { const u = new URL(location.href), a = u.searchParams.get('auth');
    if (a) { u.searchParams.delete('auth'); history.replaceState(null, '', u); setTimeout(() => toast(a === 'signup' ? 'Account created · logged in as romanenkos#8816' : 'Logged in as romanenkos#8816'), 400); } }
})();
