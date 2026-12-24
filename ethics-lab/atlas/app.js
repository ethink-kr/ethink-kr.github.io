/* 윤리 사상 지형도 — 지도 엔진과 화면 동작
   데이터: data/thinkers.js(사상가), data/atlas.js(지형도·시대·흐름), data/curriculum.js(교과서 수록 집계), data/land.js(지도 바탕)
   구조: 바탕 지도는 <canvas>에 그리고, 사상가 표지와 이름은 그 위의 <svg>에 그린다. */
(function () {
  'use strict';

  const A = window.ATLAS;
  const LAND = window.ATLAS_LAND;
  const CUR = window.ATLAS_CURRICULUM || { subjects: [], by: {} };
  const K = LAND.K;
  const D2R = Math.PI / 180;
  const $ = (s, r) => (r || document).querySelector(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const BASE_TITLE = document.title;   // 다른 사이트 안에 넣었을 때는 그 사이트의 제목 형식을 따른다.
  const ROMAN = ['', 'Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ', 'Ⅷ'];

  /* ── 투영 (메르카토르, land.js와 같은 식) ── */
  const mercRaw = lat => -K / D2R * Math.log(Math.tan(Math.PI / 4 + clamp(lat, -85, 85) * D2R / 2));
  const Y0 = mercRaw(LAND.latTop);
  const proj = (lon, lat) => [(lon + 180) * K, mercRaw(lat) - Y0];

  /* ── 데이터 준비 ── */
  const TH = A.thinkers;
  const byId = {};
  TH.forEach(t => {
    const p = proj(t.lon, t.lat);
    t.x = p[0]; t.y = p[1];
    t.end = t.d == null ? 9999 : t.d;
    t.cur = CUR.by[t.key || t.n] || {};
    byId[t.id] = t;
  });
  const SUBJ = {};
  CUR.subjects.forEach(s => { SUBJ[s.id] = s; });
  const routeById = {};
  A.routes.forEach(r => { routeById[r.id] = r; });
  const mapById = {};
  A.maps.forEach(m => { mapById[m.id] = m; });

  /* 한 과목의 어느 단원에서든 교과서 2종 이상이 다루면 그 과목의 사상가로 본다. */
  function inSubject(t, sid) {
    const c = t.cur[sid];
    if (!c) return false;
    for (const u in c) if (c[u][0] >= 2) return true;
    return false;
  }
  function members(map) {
    let list;
    if (map.kind === 'tradition') list = TH.filter(t => t.m && t.m.indexOf(map.id) >= 0);
    else if (map.kind === 'subject') list = TH.filter(t => map.subjects.some(s => inSubject(t, s)));
    else list = TH.slice();
    return list.sort((a, b) => a.b - b.b);
  }
  function routesOf(map) {
    if (map.kind === 'all') return A.routes.slice();   // 전체 지형도에서는 모든 흐름을 고를 수 있다.
    return A.routes.filter(r => r.maps.indexOf(map.id) >= 0);
  }

  /* ── 연도 표기 ── */
  function fmtYear(y) {
    return y < 0 ? '기원전 ' + Math.ceil(-y) + '년' : Math.max(1, Math.floor(y)) + '년';
  }
  function fmtBig(y) {
    if (y < 0) return '기원전 ' + Math.ceil(-y) + '년';
    const n = Math.max(1, Math.floor(y));
    return (n < 1000 ? '서기 ' : '') + n + '년';
  }
  function fmtLife(t) {
    if (t.life) return t.life;
    return fmtYear(t.b) + '~' + (t.d == null ? '' : fmtYear(t.d));
  }
  function fmtBirth(t) {
    return fmtYear(t.b) + (t.ab ? '경' : '');
  }

  /* ── 상태 ── */
  const S = {
    map: null, list: [], seq: [], segs: [],
    year: 0, pos: 0, cursor: -1, eraIdx: -1,
    playing: false, speed: 1, pauseOn: true, holdUntil: 0, last: 0, raf: 0, duration: 60,
    sel: null, hover: null, pulse: null, pulseTimer: 0,
    subj: null,
    route: null, rstep: -1, rauto: false, rtimer: 0, routeIds: null, routePick: null,
    view: { cx: LAND.W / 2, cy: LAND.H / 2, s: 0.03 }, W: 0, H: 0, dpr: 1, fly: 0,
    clusters: [], hits: [], visKey: ''
  };

  const stage = $('#stage'), base = $('#base'), overlay = $('#overlay');
  const ctx = base.getContext('2d');
  const slider = $('#slider');

  /* ══════════════ 처음 화면 ══════════════ */
  function renderHub() {
    $('#hub-note').textContent = A.note;
    $('#hub-list').innerHTML = A.maps.map(m => {
      const list = members(m), routes = routesOf(m);
      const from = m.eras[0].from, to = m.eras[m.eras.length - 1].to;
      return '<li class="hub-card"><a href="#' + m.id + '">' +
        '<p class="hub-no">' + esc(m.no) + '</p>' +
        '<p class="hub-kicker mono">' + esc(m.kicker) + '</p>' +
        '<h2>' + esc(m.title) + '</h2>' +
        '<p class="hub-lead">' + esc(m.lead) + '</p>' +
        '<p class="hub-meta mono">사상가 ' + list.length + '명 · 흐름 ' + routes.length + '개 · ' + fmtYear(from) + '~' + fmtYear(to) + '</p>' +
        '</a></li>';
    }).join('');
    const books = CUR.subjects.map(s => s.name + ' ' + s.books + '종').join(', ');
    $('#hub-foot').innerHTML =
      '<h2>자료의 근거</h2>' +
      '<p>사상가 ' + TH.length + '명은 2022 개정 교과서(' + esc(books) + ')의 본문에서 같은 대단원에 이름이 두 번 이상 나오는 교과서가 2종 이상인 인물 가운데 골랐습니다. 사상가 카드의 「교과서 수록」은 그 집계 결과이며, 이름 검색으로 센 것이므로 실제 서술의 비중과는 다를 수 있습니다.</p>' +
      '<p>출생 연도가 분명하지 않은 고대 사상가는 널리 쓰이는 연대를 따르고 「경」을 붙였습니다. 지도 위의 위치는 태어난 곳이나 주로 활동한 곳입니다.</p>' +
      '<p>사상가 소개와 흐름의 설명은 교과서에서 공통으로 다루는 내용을 간추려 쓴 것입니다. 교과서마다 표현과 강조점이 다르므로, 수업에서는 사용하는 교과서의 서술을 함께 확인해 주세요.</p>' +
      '<p>지도 바탕은 Natural Earth(퍼블릭 도메인)의 자료로 그렸으며, 오늘날의 해안선입니다.</p>';
  }

  /* ══════════════ 시간축 ══════════════ */
  function buildTimeline() {
    const eras = S.map.eras;
    let total = 0;
    S.segs = eras.map(e => {
      const n = S.seq.filter(t => t.b >= e.from && t.b < e.to).length;
      const w = 2 + n;
      const seg = { from: e.from, to: e.to, w: w, p0: total };
      total += w;
      return seg;
    });
    S.segs.forEach(sg => { sg.p0 /= total; sg.pw = sg.w / total; });
    S.duration = Math.max(24, S.seq.length * 2.1);
  }
  function yearToPos(y) {
    const sg0 = S.segs[0], sgN = S.segs[S.segs.length - 1];
    if (y <= sg0.from) return 0;
    if (y >= sgN.to) return 1;
    for (const sg of S.segs) {
      if (y < sg.to) return sg.p0 + sg.pw * (y - sg.from) / (sg.to - sg.from);
    }
    return 1;
  }
  function posToYear(p) {
    p = clamp(p, 0, 1);
    for (const sg of S.segs) {
      if (p <= sg.p0 + sg.pw + 1e-9) return sg.from + (sg.to - sg.from) * clamp((p - sg.p0) / sg.pw, 0, 1);
    }
    return S.segs[S.segs.length - 1].to;
  }
  function eraIndexOf(y) {
    const eras = S.map.eras;
    for (let i = 0; i < eras.length; i++) if (y < eras[i].to) return i;
    return eras.length - 1;
  }
  function cursorOf(y) {
    let c = -1;
    for (let i = 0; i < S.seq.length; i++) { if (S.seq[i].b <= y) c = i; else break; }
    return c;
  }

  /* 연도를 바꾸고 화면의 연도 관련 부분을 모두 맞춘다. */
  function applyYear(y, pos, opts) {
    opts = opts || {};
    S.year = y;
    S.pos = pos == null ? yearToPos(y) : pos;
    slider.value = Math.round(S.pos * 1000);
    $('#year-big').textContent = fmtBig(y);
    const ei = eraIndexOf(y);
    if (ei !== S.eraIdx) {
      S.eraIdx = ei;
      renderEra();
      if (opts.flyEra) fitBounds(S.map.eras[ei].bounds || S.map.bounds, 900);
    }
    let shown = 0, alive = 0;
    for (const t of S.seq) { if (t.b <= y) { shown++; if (y <= t.end) alive++; } }
    $('#count-pill').textContent = '등장 ' + shown + '명 / 전체 ' + S.seq.length + '명';
    const key = shown + ':' + alive;
    if (key !== S.visKey || opts.force) {
      S.visKey = key;
      renderIndex();
      redrawOverlay();
    }
  }
  function setYear(y, opts) {
    S.cursor = cursorOf(y);
    applyYear(y, null, opts);
  }

  /* ── 재생 ── */
  function play() {
    if (S.route) closeRoute();
    if (S.pos >= 0.999) setYear(S.segs[0].from, { flyEra: true });
    S.playing = true;
    S.last = performance.now();
    S.holdUntil = 0;
    $('#btn-play').textContent = '❚❚ 멈춤';
    S.raf = requestAnimationFrame(tick);
  }
  function stop() {
    S.playing = false;
    cancelAnimationFrame(S.raf);
    $('#btn-play').textContent = '▶ 재생';
  }
  function tick(now) {
    if (!S.playing) return;
    const dt = Math.min(0.1, (now - S.last) / 1000);
    S.last = now;
    if (now < S.holdUntil) { S.raf = requestAnimationFrame(tick); return; }
    let pos = S.pos + dt * S.speed / S.duration;
    let y = posToYear(pos);
    const nx = S.seq[S.cursor + 1];
    if (nx && nx.b <= y) {
      S.cursor++;
      applyYear(nx.b, yearToPos(nx.b), { flyEra: true });
      announce(nx);
      if (S.pauseOn) S.holdUntil = now + 2600 / Math.sqrt(S.speed);
    } else {
      applyYear(y, pos, { flyEra: true });
    }
    if (S.pos >= 1) { stop(); return; }
    S.raf = requestAnimationFrame(tick);
  }
  function stepThinker(dir) {
    stop();
    if (S.route) closeRoute();
    let i = S.cursor + dir;
    if (dir < 0 && S.cursor >= 0 && S.year > S.seq[S.cursor].b) i = S.cursor;   // 현재 사상가의 출생 시점으로 먼저 돌아간다
    i = clamp(i, 0, S.seq.length - 1);
    const t = S.seq[i];
    if (!t) return;
    S.cursor = i;
    applyYear(t.b, null, { flyEra: true });
    announce(t);
  }

  /* 사상가를 소개한다: 선택하고, 알림 띠에 띄우고, 화면 밖이면 지도를 옮긴다. */
  function announce(t) {
    S.sel = t.id;
    S.pulse = t.id;
    clearTimeout(S.pulseTimer);
    S.pulseTimer = setTimeout(() => { S.pulse = null; redrawOverlay(); }, 3400);
    showBanner(fmtBirth(t), '<b>' + esc(t.n) + '</b> ' + esc(t.t));
    ensureVisible(t);
    renderCard();
    renderIndex();
    redrawOverlay();
  }
  function showBanner(year, html) {
    $('#banner').hidden = false;
    $('#banner-year').textContent = year;
    $('#banner-text').innerHTML = html;
  }
  function select(id) {
    const t = byId[id];
    if (!t) return;
    if (t.b > S.year && !(S.routeIds && S.routeIds.has(id))) {
      stop();
      S.cursor = Math.max(S.seq.indexOf(t), cursorOf(t.b));
      applyYear(t.b, null, { flyEra: false });
    }
    announce(t);
  }

  /* ══════════════ 지도 보기 ══════════════ */
  const PAD = { l: 60, r: 70, t: 150, b: 70 };
  /* 지도 위쪽은 제목 상자와 알림 띠가 가리므로, 그 아래부터를 보이는 영역으로 친다. */
  function topPad() {
    const b = $('#banner');
    return b.hidden ? 130 : b.offsetTop + b.offsetHeight + 26;
  }
  function minScale() { return Math.min(S.W / LAND.W, S.H / LAND.H); }
  function normView(v) {
    v.s = clamp(v.s, minScale(), 3);
    v.cx = clamp(v.cx, 0, LAND.W);
    v.cy = clamp(v.cy, 0, LAND.H);
    return v;
  }
  function rectView(x0, y0, x1, y1, maxS) {
    const pt = topPad();
    const padX = Math.min(PAD.l + PAD.r, S.W * 0.4), padY = Math.min(pt + PAD.b, S.H * 0.55);
    const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0);
    let s = Math.min((S.W - padX) / w, (S.H - padY) / h);
    if (maxS) s = Math.min(s, maxS);
    s = clamp(s, minScale(), 3);
    const offX = (PAD.l - PAD.r) / 2 * (padX / (PAD.l + PAD.r));
    const offY = (pt - PAD.b) / 2 * (padY / (pt + PAD.b));
    return normView({ cx: (x0 + x1) / 2 - offX / s, cy: (y0 + y1) / 2 - offY / s, s: s });
  }
  function boundsView(b) {
    const p0 = proj(b[0], b[3]), p1 = proj(b[2], b[1]);   // [서경, 남위, 동경, 북위]
    return rectView(p0[0], p0[1], p1[0], p1[1]);
  }
  function fitBounds(b, ms) { flyTo(boundsView(b), ms); }
  function flyTo(target, ms) {
    cancelAnimationFrame(S.fly);
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!ms || reduce) { S.view = normView(target); redraw(); return; }
    const from = { cx: S.view.cx, cy: S.view.cy, s: S.view.s };
    const t0 = performance.now();
    const step = now => {
      let k = clamp((now - t0) / ms, 0, 1);
      k = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      S.view = {
        cx: from.cx + (target.cx - from.cx) * k,
        cy: from.cy + (target.cy - from.cy) * k,
        s: Math.exp(Math.log(from.s) + (Math.log(target.s) - Math.log(from.s)) * k)
      };
      redraw();
      if (k < 1) S.fly = requestAnimationFrame(step);
    };
    S.fly = requestAnimationFrame(step);
  }
  function zoomAt(factor, px, py, ms) {
    const v = S.view;
    const s = clamp(v.s * factor, minScale(), 3);
    if (px == null) { px = S.W / 2; py = S.H / 2; }
    const wx = (px - S.W / 2) / v.s + v.cx, wy = (py - S.H / 2) / v.s + v.cy;
    const target = normView({ cx: wx - (px - S.W / 2) / s, cy: wy - (py - S.H / 2) / s, s: s });
    if (ms) flyTo(target, ms); else { S.view = target; redraw(); }
  }
  function ensureVisible(t) {
    const v = S.view;
    const x = (t.x - v.cx) * v.s + S.W / 2, y = (t.y - v.cy) * v.s + S.H / 2;
    const top = Math.min(topPad(), S.H * 0.4);
    if (x < 50 || x > S.W - 90 || y < top || y > S.H - 50) {
      const offY = (top - 50) / 2;
      flyTo(normView({ cx: t.x, cy: t.y - offY / v.s, s: v.s }), 700);
    }
  }
  function resize() {
    const r = stage.getBoundingClientRect();
    if (!r.width || !r.height) return;
    S.W = r.width; S.H = r.height;
    S.dpr = Math.min(window.devicePixelRatio || 1, 2);
    base.width = Math.round(S.W * S.dpr);
    base.height = Math.round(S.H * S.dpr);
    overlay.setAttribute('viewBox', '0 0 ' + S.W + ' ' + S.H);
    S.view = normView(S.view);
    redraw();
  }

  /* ── 바탕 지도 (canvas) ── */
  let paths = null;
  const C = {};
  function readColors() {
    const cs = getComputedStyle(document.documentElement);
    ['sea', 'land', 'coast', 'river', 'grid'].forEach(k => { C[k] = cs.getPropertyValue('--' + k).trim() || '#ccc'; });
  }
  function buildPaths() {
    const mk = (arrs, close) => {
      const p = new Path2D();
      for (const a of arrs) {
        let x = a[0], y = a[1];
        p.moveTo(x, y);
        for (let i = 2; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; p.lineTo(x, y); }
        if (close) p.closePath();
      }
      return p;
    };
    paths = { land: mk(LAND.land, true), lakes: mk(LAND.lakes, true), rivers: mk(LAND.rivers, false) };
  }
  function drawBase() {
    const v = S.view, d = S.dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = C.sea;
    ctx.fillRect(0, 0, base.width, base.height);
    ctx.setTransform(d * v.s, 0, 0, d * v.s, d * (S.W / 2 - v.cx * v.s), d * (S.H / 2 - v.cy * v.s));
    // 경위선
    const stepDeg = v.s < 0.08 ? 30 : v.s < 0.3 ? 10 : 5;
    ctx.beginPath();
    for (let lon = -180; lon <= 180; lon += stepDeg) { const x = (lon + 180) * K; ctx.moveTo(x, 0); ctx.lineTo(x, LAND.H); }
    for (let lat = -50; lat <= 80; lat += stepDeg) { const y = mercRaw(lat) - Y0; ctx.moveTo(0, y); ctx.lineTo(LAND.W, y); }
    ctx.strokeStyle = C.grid;
    ctx.lineWidth = 1 / v.s;
    ctx.stroke();
    // 육지, 호수, 강
    ctx.fillStyle = C.land;
    ctx.fill(paths.land, 'evenodd');
    ctx.strokeStyle = C.coast;
    ctx.lineWidth = 1 / v.s;
    ctx.lineJoin = 'round';
    ctx.stroke(paths.land);
    if (v.s > 0.045) {
      ctx.strokeStyle = C.river;
      ctx.lineWidth = (v.s > 0.3 ? 1.3 : 0.9) / v.s;
      ctx.stroke(paths.rivers);
    }
    ctx.fillStyle = C.sea;
    ctx.fill(paths.lakes);
    ctx.strokeStyle = C.coast;
    ctx.lineWidth = 0.8 / v.s;
    ctx.stroke(paths.lakes);
  }

  /* ── 사상가 표지의 배치 ── */
  const meas = document.createElement('canvas').getContext('2d');
  let twCache = {};
  function tw(text, bold) {
    const k = (bold ? 'b' : 'n') + text;
    if (twCache[k] == null) {
      meas.font = (bold ? '600' : '400') + ' 13px "IBM Plex Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
      twCache[k] = meas.measureText(text).width;
    }
    return twCache[k];
  }
  const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

  function layout() {
    const v = S.view, W = S.W, H = S.H, year = S.year;
    const pool = S.list.slice();
    if (S.routeIds) S.routeIds.forEach(id => { if (pool.indexOf(byId[id]) < 0) pool.push(byId[id]); });
    const items = [];
    for (const t of pool) {
      const inRoute = S.routeIds && S.routeIds.has(t.id);
      if (!inRoute) {
        if (S.route) continue;   // 흐름을 따라가는 동안에는 그 흐름의 사상가만 보인다.
        if (t.b > year) continue;
        if (S.subj && !inSubject(t, S.subj)) continue;
      }
      const x = (t.x - v.cx) * v.s + W / 2, y = (t.y - v.cy) * v.s + H / 2;
      if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
      const alive = year <= t.end && year >= t.b;
      let pr = (alive ? 500 : 100) + clamp(300 - (year - t.b), 0, 300) / 300 * 90;
      if (inRoute) pr += 2000;
      if (t.id === S.hover) pr = 8000;
      if (t.id === S.sel) pr = 9000;
      items.push({ t: t, x: x, y: y, alive: alive || inRoute, pr: pr });
    }
    items.sort((a, b) => b.pr - a.pr);
    const R = 24, clusters = [];
    for (const it of items) {
      let c = null;
      for (const k of clusters) { const dx = k.x - it.x, dy = k.y - it.y; if (dx * dx + dy * dy < R * R) { c = k; break; } }
      if (!c) { c = { x: it.x, y: it.y, items: [] }; clusters.push(c); }
      c.items.push(it);
    }
    const LH = 18, MAXL = v.s > 0.5 ? 9 : 5;
    const placed = clusters.map(c => ({ x: c.x - 7, y: c.y - 7, w: 14, h: 14, own: c }));
    for (const c of clusters) {
      const shown = c.items.slice(0, MAXL), more = c.items.length - shown.length;
      const multi = c.items.length > 1;
      const lines = shown.map(it => ({ it: it, text: it.t.n, w: tw(it.t.n, it.alive) }));
      if (more > 0) lines.push({ more: more, text: '+' + more + '명 더 보기', w: tw('+' + more + '명 더 보기', false) });
      const w = Math.max.apply(null, lines.map(l => l.w)) + (multi ? 16 : 6), h = lines.length * LH;
      const cand = [
        [c.x + 10, c.y - LH / 2], [c.x - 10 - w, c.y - LH / 2],
        [c.x - w / 2, c.y + 10], [c.x - w / 2, c.y - 10 - h],
        [c.x + 10, c.y - h + LH / 2], [c.x - 10 - w, c.y - h + LH / 2],
        [c.x + 10, c.y + 6], [c.x - 10 - w, c.y + 6]
      ];
      let box = null;
      for (const p of cand) {
        const r = { x: p[0], y: p[1], w: w, h: h };
        if (r.x < 2 || r.y < 2 || r.x + w > W - 2 || r.y + h > H - 2) continue;
        if (!placed.some(q => q.own !== c && overlap(q, r))) { box = r; break; }
      }
      const forced = c.items[0].pr >= 2000;
      if (!box && forced) box = { x: clamp(c.x + 10, 2, W - w - 2), y: clamp(c.y - LH / 2, 2, H - h - 2), w: w, h: h };
      c.box = box; c.lines = lines; c.multi = multi;
      if (box) placed.push(box);
    }
    S.clusters = clusters;
  }

  /* ── 지도 위 표지 (svg) ── */
  function renderOverlay() {
    const v = S.view, W = S.W, H = S.H;
    const sx = x => (x - v.cx) * v.s + W / 2, sy = y => (y - v.cy) * v.s + H / 2;
    const f = n => n.toFixed(1);
    let h = '';
    const hits = [];

    // 바다·지역 이름
    const era = S.map.eras[S.eraIdx] || {};
    const geo = A.geo.concat(era.labels || []);
    for (const g of geo) {
      if (g.min && v.s < g.min) continue;
      if (g.max && v.s > g.max) continue;
      const p = proj(g.lon, g.lat), x = sx(p[0]), y = sy(p[1]);
      if (x < -60 || x > W + 60 || y < -20 || y > H + 20) continue;
      h += '<text class="geo' + (g.place ? ' place' : '') + '" x="' + f(x) + '" y="' + f(y) + '" text-anchor="middle">' + esc(g.t) + '</text>';
    }

    // 흐름의 경로
    if (S.route && S.rstep >= 0) {
      const steps = S.route.steps;
      const firstNo = {};
      for (let i = 0; i <= S.rstep; i++) if (firstNo[steps[i].t] == null) firstNo[steps[i].t] = i + 1;
      for (let i = 1; i <= S.rstep; i++) {
        const a = byId[steps[i - 1].t], b = byId[steps[i].t];
        if (!a || !b || a === b) continue;
        const ax = sx(a.x), ay = sy(a.y), bx = sx(b.x), by = sy(b.y);
        const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
        if (len < 22) continue;
        const bend = Math.min(60, len * 0.16);
        const mx = (ax + bx) / 2 - dy / len * bend, my = (ay + by) / 2 + dx / len * bend;
        // 끝점은 표지에서 조금 떨어진 곳에 둔다.
        const tx = bx - mx, ty = by - my, tl = Math.hypot(tx, ty) || 1;
        const ex = bx - tx / tl * 9, ey = by - ty / tl * 9;
        const cls = i === S.rstep ? 'rt-line' : 'rt-line old';
        h += '<path class="' + cls + '" d="M' + f(ax) + ' ' + f(ay) + ' Q' + f(mx) + ' ' + f(my) + ' ' + f(ex) + ' ' + f(ey) + '"/>';
        const ux = tx / tl, uy = ty / tl;
        h += '<path class="rt-head"' + (i === S.rstep ? '' : ' opacity="0.45"') + ' d="M' + f(ex + ux * 3) + ' ' + f(ey + uy * 3) +
          ' L' + f(ex - ux * 7 - uy * 4.5) + ' ' + f(ey - uy * 7 + ux * 4.5) + ' L' + f(ex - ux * 7 + uy * 4.5) + ' ' + f(ey - uy * 7 - ux * 4.5) + 'Z"/>';
      }
      S._firstNo = firstNo;
    } else {
      S._firstNo = null;
    }

    // 표지와 이름
    let top = '';
    for (const c of S.clusters) {
      for (let i = c.items.length - 1; i >= 0; i--) {
        const it = c.items[i], t = it.t;
        const isSel = t.id === S.sel;
        let s = '';
        if (isSel) s += '<circle class="halo" cx="' + f(it.x) + '" cy="' + f(it.y) + '" r="11"/>';
        if (t.id === S.pulse) s += '<circle class="pulse" cx="' + f(it.x) + '" cy="' + f(it.y) + '" r="9"/>';
        s += '<circle class="dot g-' + t.g + (it.alive ? '' : ' past') + '" cx="' + f(it.x) + '" cy="' + f(it.y) + '" r="' + (it.alive ? 5.5 : 4) + '"/>';
        if (isSel) s += '<circle class="ring" cx="' + f(it.x) + '" cy="' + f(it.y) + '" r="7.5"/>';
        if (S._firstNo && S._firstNo[t.id]) {
          s += '<g class="rt-no"><circle cx="' + f(it.x - 9) + '" cy="' + f(it.y - 10) + '" r="7.5"/><text x="' + f(it.x - 9) + '" y="' + f(it.y - 6.4) + '">' + S._firstNo[t.id] + '</text></g>';
        }
        if (isSel) top += s; else h += s;
        hits.push({ cx: it.x, cy: it.y, r: 10, id: t.id });
      }
      if (!c.box) continue;
      const b = c.box, LH = 18;
      c.lines.forEach((ln, i) => {
        const ly = b.y + i * LH, tx = b.x + (c.multi ? 13 : 3);
        if (ln.more) {
          h += '<text class="lb more" x="' + f(tx) + '" y="' + f(ly + 13) + '">' + esc(ln.text) + '</text>';
          hits.push({ x: b.x - 2, y: ly, w: b.w + 4, h: LH, more: c });
          return;
        }
        const t = ln.it.t, isSel = t.id === S.sel;
        let s = '';
        if (isSel) s += '<rect class="lb-bg" x="' + f(b.x - 3) + '" y="' + f(ly) + '" width="' + f(ln.w + (c.multi ? 20 : 10)) + '" height="' + LH + '" rx="3"/>';
        if (c.multi) s += '<circle class="g-' + t.g + '" cx="' + f(b.x + 5) + '" cy="' + f(ly + 9) + '" r="3.2"' + (isSel ? ' stroke="#fff" stroke-width="1"' : '') + '/>';
        s += '<text class="lb' + (isSel ? ' sel' : ln.it.alive ? '' : ' past') + '" x="' + f(tx) + '" y="' + f(ly + 13.5) + '">' + esc(ln.text) + '</text>';
        if (isSel) top += s; else h += s;
        hits.unshift({ x: b.x - 3, y: ly, w: b.w + 6, h: LH, id: t.id });
      });
    }
    overlay.innerHTML = h + top;
    S.hits = hits;
  }
  function hitTest(px, py) {
    for (const q of S.hits) {
      if (q.r != null) { const dx = px - q.cx, dy = py - q.cy; if (dx * dx + dy * dy <= q.r * q.r) return q; }
      else if (px >= q.x && px <= q.x + q.w && py >= q.y && py <= q.y + q.h) return q;
    }
    return null;
  }
  function redrawOverlay() { if (!S.map || !S.W) return; layout(); renderOverlay(); }
  function redraw() { if (!S.map || !S.W) return; drawBase(); layout(); renderOverlay(); }

  /* ══════════════ 설명 패널 ══════════════ */
  function renderEra() {
    const eras = S.map.eras, e = eras[S.eraIdx];
    $('#era-idx').textContent = (S.eraIdx + 1) + ' / ' + eras.length;
    $('#era-name').textContent = e.title;
    $('#p-era').innerHTML =
      '<p class="p-label">이 시대</p>' +
      '<h2>' + (S.eraIdx + 1) + '. ' + esc(e.title) + '</h2>' +
      '<p class="p-range mono">' + fmtYear(e.from) + ' ~ ' + fmtYear(e.to) + '</p>' +
      '<p class="p-text">' + esc(e.desc) + '</p>';
    Array.prototype.forEach.call($('#era-tabs').children, (b, i) => b.setAttribute('aria-selected', i === S.eraIdx ? 'true' : 'false'));
  }
  function renderTabs() {
    $('#era-tabs').innerHTML = S.map.eras.map((e, i) =>
      '<button type="button" class="era-tab" role="tab" data-era="' + i + '" title="' + esc(e.title) + '">' + (i + 1) + '. ' + esc(e.title) + '</button>').join('');
    $('#ticks').innerHTML = S.seq.map(t => '<i style="left:' + (yearToPos(t.b) * 100).toFixed(2) + '%"></i>').join('');
  }
  function renderFilter() {
    const subs = CUR.subjects.filter(s => S.list.some(t => inSubject(t, s.id)));
    if (subs.length < 2) { $('#p-filter').innerHTML = ''; return; }
    $('#p-filter').innerHTML =
      '<p class="p-label">과목으로 좁히기</p><div class="chips">' +
      '<button type="button" class="fchip" data-subj="" aria-pressed="' + (!S.subj) + '">전체</button>' +
      subs.map(s => '<button type="button" class="fchip" data-subj="' + s.id + '" aria-pressed="' + (S.subj === s.id) + '">' + esc(s.name) + '</button>').join('') +
      '</div>';
  }
  function renderLegend() {
    const used = A.groups.filter(g => S.list.some(t => t.g === g.id));
    $('#legend').innerHTML = used.map(g => '<span><i class="bg-' + g.id + '"></i>' + esc(g.name) + '</span>').join('');
  }
  function unitLabel(sid, no) {
    if (sid === 'ys') { const p = no.split('-'); return ROMAN[+p[0]] + '-' + p[1]; }
    return ROMAN[+no] || no;
  }
  function renderCard() {
    const t = byId[S.sel];
    if (!t) {
      $('#p-card').innerHTML = '<p class="p-label">사상가</p><p class="p-text muted">지도에서 이름을 누르거나 아래 목록에서 고르면, 핵심 개념과 교과서 수록 단원이 여기에 나타납니다.</p>';
      return;
    }
    const g = A.groups.find(x => x.id === t.g);
    let h = '<p class="p-label">사상가 · ' + esc(g ? g.name : '') + '</p>' +
      '<div class="card-head"><div class="card-name"><h2><i class="bg-' + t.g + '"></i>' + esc(t.n) + '</h2>' +
      (t.o ? '<span class="card-orig">' + esc(t.o) + '</span>' : '') + '</div>' +
      '<p class="mono muted">' + esc(fmtLife(t)) + ' · ' + esc(t.p) + '</p></div>' +
      '<p class="card-tag"><span>' + esc(t.t) + '</span></p>' +
      '<div class="chips">' + t.k.map(k => '<span class="tag">' + esc(k) + '</span>').join('') + '</div>' +
      '<p class="p-text">' + esc(t.s) + '</p>';
    if (t.w && t.w.length) h += '<p class="small muted">주요 저작 · ' + t.w.map(esc).join(', ') + '</p>';

    // 교과서 수록
    let cur = '';
    for (const s of CUR.subjects) {
      const c = t.cur[s.id];
      if (!c) continue;
      const units = s.units.filter(u => c[u.no] && c[u.no][0] >= 1);
      if (!units.length) continue;
      cur += '<li><p class="cur-subj">' + esc(s.name) + '</p>' + units.map(u => {
        const d = c[u.no];
        return '<div class="cur-unit"><span>' + unitLabel(s.id, u.no) + ' ' + esc(u.title) + '</span><span class="cu-n">' + d[0] + '/' + s.books + '종</span>' +
          (d[1] && d[1].length ? '<span class="cu-t">' + d[1].map(esc).join(' · ') + '</span>' : '') + '</div>';
      }).join('') + '</li>';
    }
    h += '<h3>교과서 수록</h3>' + (cur ? '<ul class="cur-list">' + cur + '</ul><p class="small muted">분수는 그 대단원에서 이 사상가를 두 번 이상 언급한 교과서의 수입니다.</p>' : '<p class="small muted">집계된 수록 단원이 없습니다.</p>');

    const rs = A.routes.filter(r => r.steps.some(st => st.t === t.id));
    if (rs.length) {
      h += '<h3>이 사상가가 나오는 흐름</h3><div class="link-list">' +
        rs.map(r => '<button type="button" class="linkish" data-route="' + r.id + '">' + esc(r.title) + '</button>').join('') + '</div>';
    }
    $('#p-card').innerHTML = h;
  }
  function renderIndex() {
    const eras = S.map.eras;
    let h = '<p class="p-label">이 지형도의 사상가 ' + S.seq.length + '명</p>';
    eras.forEach((e, i) => {
      const ts = S.seq.filter(t => t.b >= e.from && t.b < e.to);
      if (!ts.length) return;
      h += '<p class="idx-era">' + (i + 1) + '. ' + esc(e.title) + '</p><div class="idx-list">' +
        ts.map(t => '<button type="button" class="idx' + (t.b > S.year ? ' yet' : '') + (t.id === S.sel ? ' on' : '') + '" data-sel="' + t.id + '"><i class="bg-' + t.g + '"></i>' + esc(t.n) + '</button>').join('') + '</div>';
    });
    $('#p-index').innerHTML = h;
  }

  /* ── 사상의 흐름 따라가기 ── */
  function renderRoute() {
    const rs = routesOf(S.map);
    const el = $('#p-route');
    if (!rs.length && !S.route) { el.innerHTML = ''; return; }
    if (!S.route) {
      if (!S.routePick || !rs.some(r => r.id === S.routePick)) S.routePick = rs[0].id;
      const r = routeById[S.routePick];
      el.innerHTML = '<h3>사상의 흐름 따라가기</h3>' +
        '<select id="route-select" aria-label="따라갈 흐름">' + rs.map(x => '<option value="' + x.id + '"' + (x.id === r.id ? ' selected' : '') + '>' + esc(x.title) + '</option>').join('') + '</select>' +
        '<p class="p-text muted">' + esc(r.lead) + '</p>' +
        '<p class="small muted">' + r.steps.map(st => esc(byId[st.t].n)).filter((n, i, a) => a.indexOf(n) === i).join(' → ') + '</p>' +
        '<div class="row"><button type="button" class="abtn primary" data-act="r-start">흐름 보기</button></div>';
      return;
    }
    const r = S.route, n = r.steps.length;
    el.innerHTML = '<p class="p-label">사상의 흐름 따라가기 · ' + (S.rstep + 1) + ' / ' + n + '</p>' +
      '<h3>' + esc(r.title) + '</h3>' +
      '<ol class="steps">' + r.steps.map((st, i) =>
        '<li><button type="button" class="step' + (i === S.rstep ? ' cur' : i < S.rstep ? ' done' : '') + '" data-step="' + i + '">' +
        '<span class="st-name">' + esc(st.h || byId[st.t].n) + '</span><span class="st-text">' + esc(st.x) + '</span></button></li>').join('') + '</ol>' +
      '<div class="row">' +
      '<button type="button" class="abtn small" data-act="r-prev"' + (S.rstep <= 0 ? ' disabled' : '') + '>◀ 이전</button>' +
      '<button type="button" class="abtn small primary" data-act="r-next"' + (S.rstep >= n - 1 ? ' disabled' : '') + '>다음 ▶</button>' +
      '<button type="button" class="abtn small" data-act="r-auto">' + (S.rauto ? '자동 넘김 멈춤' : '자동으로 넘기기') + '</button>' +
      '<button type="button" class="abtn small" data-act="r-close">닫기</button></div>' +
      (r.ask ? '<div class="qbox"><b>생각해 볼 질문</b><span>' + esc(r.ask) + '</span></div>' : '');
  }
  function startRoute(id) {
    const r = routeById[id];
    if (!r) return;
    stop();
    S.route = r; S.routePick = id; S.rstep = -1; S.rauto = false;
    gotoStep(0);
    $('#p-route').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function gotoStep(i) {
    const r = S.route;
    if (!r) return;
    i = clamp(i, 0, r.steps.length - 1);
    S.rstep = i;
    S.routeIds = new Set(r.steps.slice(0, i + 1).map(st => st.t));
    const st = r.steps[i], t = byId[st.t];
    // 연도 표시는 그 사상가가 활동하던 때로 옮긴다.
    const y = Math.min(t.end === 9999 ? 2025 : t.end, t.b + 45);
    S.cursor = cursorOf(y);
    S.sel = t.id; S.pulse = t.id;
    clearTimeout(S.pulseTimer);
    S.pulseTimer = setTimeout(() => { S.pulse = null; redrawOverlay(); }, 3400);
    applyYear(y, null, { force: true });
    showBanner((i + 1) + ' / ' + r.steps.length, '<b>' + esc(st.h || t.n) + '</b> ' + esc(st.x));
    // 직전 단계의 사상가와 함께 보이도록 지도를 맞춘다.
    // 지나치게 확대되지 않도록, 이 시대의 기본 보기보다 조금 더 가까운 정도까지만 다가간다.
    const era = S.map.eras[S.eraIdx] || {};
    const ms = clamp(boundsView(era.bounds || S.map.bounds).s * 1.6, 0.2, 0.9);
    const prev = i > 0 ? byId[r.steps[i - 1].t] : null;
    if (prev && prev !== t) {
      const m = 260;
      flyTo(rectView(Math.min(prev.x, t.x) - m, Math.min(prev.y, t.y) - m, Math.max(prev.x, t.x) + m, Math.max(prev.y, t.y) + m, ms), 900);
    } else {
      const m = 0.5 * S.W / ms;
      flyTo(rectView(t.x - m, t.y - m * 0.6, t.x + m, t.y + m * 0.6, ms), 900);
    }
    renderRoute(); renderCard(); renderIndex(); redrawOverlay();
    clearTimeout(S.rtimer);
    if (S.rauto) {
      if (i >= r.steps.length - 1) { S.rauto = false; renderRoute(); }
      else S.rtimer = setTimeout(() => gotoStep(S.rstep + 1), 4200 + st.x.length * 75);
    }
  }
  function closeRoute() {
    clearTimeout(S.rtimer);
    S.route = null; S.rstep = -1; S.rauto = false; S.routeIds = null;
    renderRoute(); redrawOverlay();
  }

  /* ══════════════ 지형도 열고 닫기 ══════════════ */
  function setSubject(sid) {
    S.subj = sid || null;
    S.seq = S.subj ? S.list.filter(t => inSubject(t, S.subj)) : S.list.slice();
    buildTimeline();
    renderTabs();
    renderFilter();
    S.eraIdx = -1; S.visKey = '';
    // 고른 과목에 없는 사상가가 선택되어 있었다면 선택을 푼다.
    if (S.sel && S.seq.indexOf(byId[S.sel]) < 0) {
      S.sel = null; S.pulse = null;
      $('#banner').hidden = true;
      renderCard();
    }
    setYear(S.year, { force: true });
    fitBounds(S.map.eras[S.eraIdx].bounds || S.map.bounds, 600);
  }
  function openMap(id) {
    const m = mapById[id];
    if (!m) { closeMap(); return; }
    stop();
    S.map = m;
    S.list = members(m);
    S.seq = S.list.slice();
    S.subj = null; S.sel = null; S.hover = null; S.pulse = null;
    S.route = null; S.rstep = -1; S.routeIds = null; S.routePick = null; S.rauto = false;
    S.eraIdx = -1; S.visKey = '';
    $('#hub').hidden = true;
    $('#atlas').hidden = false;
    document.body.classList.add('atlas-on');
    document.title = m.title + ' · ' + BASE_TITLE;
    $('#map-kicker').textContent = m.no + ' ' + m.kicker;
    $('#map-title').textContent = m.title;
    $('#banner').hidden = true;
    buildTimeline();
    renderTabs(); renderFilter(); renderLegend(); renderRoute(); renderCard();
    resize();
    S.view = boundsView(m.eras[0].bounds || m.bounds);
    const first = S.seq[0];
    if (first) {
      S.cursor = 0;
      applyYear(first.b, null, { force: true });
      announce(first);
    } else {
      applyYear(m.eras[0].from, null, { force: true });
      $('#p-card').innerHTML = '<p class="p-text muted">이 지형도에 해당하는 사상가 자료가 없습니다.</p>';
    }
    redraw();
    $('#panel').scrollTop = 0;
    window.scrollTo(0, 0);
  }
  function closeMap() {
    stop();
    clearTimeout(S.rtimer);
    S.map = null;
    $('#atlas').hidden = true;
    $('#hub').hidden = false;
    document.body.classList.remove('atlas-on');
    document.title = BASE_TITLE;
  }
  function route() {
    const id = (location.hash || '').replace(/^#/, '');
    if (mapById[id]) openMap(id); else closeMap();
  }

  /* ══════════════ 입력 처리 ══════════════ */
  // 지도 끌기, 확대, 누르기
  const ptrs = new Map();
  let drag = null, pinch = null;
  const local = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  stage.addEventListener('pointerdown', e => {
    if (e.target.closest('.ui')) return;
    cancelAnimationFrame(S.fly);
    stage.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, local(e));
    if (ptrs.size === 1) {
      const p = local(e);
      drag = { x: p[0], y: p[1], cx: S.view.cx, cy: S.view.cy, moved: false, t: performance.now() };
    } else if (ptrs.size === 2) {
      const a = Array.from(ptrs.values());
      pinch = { d: Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), s: S.view.s };
      drag = null;
    }
  });
  stage.addEventListener('pointermove', e => {
    const p = local(e);
    if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, p);
    if (pinch && ptrs.size === 2) {
      const a = Array.from(ptrs.values());
      const d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]);
      const mx = (a[0][0] + a[1][0]) / 2, my = (a[0][1] + a[1][1]) / 2;
      zoomAt(pinch.s * d / pinch.d / S.view.s, mx, my);
      return;
    }
    if (drag) {
      const dx = p[0] - drag.x, dy = p[1] - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) > 4) { drag.moved = true; stage.classList.add('dragging'); }
      if (drag.moved) {
        S.view = normView({ cx: drag.cx - dx / S.view.s, cy: drag.cy - dy / S.view.s, s: S.view.s });
        redraw();
      }
      return;
    }
    if (e.target.closest('.ui')) { if (S.hover) { S.hover = null; redrawOverlay(); } stage.classList.remove('hit'); return; }
    const q = hitTest(p[0], p[1]);
    const id = q && q.id ? q.id : null;
    stage.classList.toggle('hit', !!q);
    if (id !== S.hover) { S.hover = id; redrawOverlay(); }
  });
  const endPtr = e => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (ptrs.size < 2) pinch = null;
    if (drag && ptrs.size === 0) {
      stage.classList.remove('dragging');
      if (!drag.moved && e.type === 'pointerup') {
        const p = local(e), q = hitTest(p[0], p[1]);
        if (q && q.id) { stop(); select(q.id); }
        else if (q && q.more) zoomAt(2.4, q.more.x, q.more.y, 500);
      }
      drag = null;
    }
  };
  stage.addEventListener('pointerup', endPtr);
  stage.addEventListener('pointercancel', endPtr);
  stage.addEventListener('pointerleave', () => { if (S.hover) { S.hover = null; redrawOverlay(); } });
  stage.addEventListener('wheel', e => {
    if (e.target.closest('.ui')) return;
    e.preventDefault();
    cancelAnimationFrame(S.fly);
    const p = local(e);
    zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)), p[0], p[1]);
  }, { passive: false });

  $('#zoom-in').addEventListener('click', () => zoomAt(1.7, null, null, 300));
  $('#zoom-out').addEventListener('click', () => zoomAt(1 / 1.7, null, null, 300));
  $('#zoom-fit').addEventListener('click', () => fitBounds(S.map.eras[S.eraIdx].bounds || S.map.bounds, 600));

  // 조작부
  $('#btn-play').addEventListener('click', () => { if (S.playing) stop(); else play(); });
  $('#btn-first').addEventListener('click', () => {
    stop(); if (S.route) closeRoute();
    const first = S.seq[0];
    fitBounds(S.map.eras[0].bounds || S.map.bounds, 600);
    if (first) { S.cursor = 0; applyYear(first.b, null, { force: true }); announce(first); }
  });
  $('#btn-prev').addEventListener('click', () => stepThinker(-1));
  $('#btn-next').addEventListener('click', () => stepThinker(1));
  slider.addEventListener('input', () => {
    stop();
    const y = posToYear(slider.value / 1000);
    S.cursor = cursorOf(y);
    applyYear(y, slider.value / 1000);
  });
  $('#speed').addEventListener('change', e => { S.speed = +e.target.value; });
  $('#pause-on').addEventListener('change', e => { S.pauseOn = e.target.checked; });
  $('#era-tabs').addEventListener('click', e => {
    const b = e.target.closest('[data-era]');
    if (!b) return;
    stop(); if (S.route) closeRoute();
    const era = S.map.eras[+b.dataset.era];
    const first = S.seq.find(t => t.b >= era.from && t.b < era.to);
    fitBounds(era.bounds || S.map.bounds, 800);
    if (first) { S.cursor = S.seq.indexOf(first); applyYear(first.b, null, { force: true }); announce(first); }
    else setYear(era.from, { force: true });
  });

  // 패널
  $('#panel').addEventListener('click', e => {
    const el = e.target.closest('[data-sel],[data-route],[data-step],[data-act],[data-subj]');
    if (!el) return;
    if (el.dataset.sel) { stop(); select(el.dataset.sel); }
    else if (el.dataset.route) startRoute(el.dataset.route);
    else if (el.dataset.step != null) { S.rauto = false; gotoStep(+el.dataset.step); }
    else if (el.dataset.subj != null) { stop(); if (S.route) closeRoute(); setSubject(el.dataset.subj); }
    else if (el.dataset.act === 'r-start') startRoute(S.routePick);
    else if (el.dataset.act === 'r-prev') { S.rauto = false; gotoStep(S.rstep - 1); }
    else if (el.dataset.act === 'r-next') { S.rauto = false; gotoStep(S.rstep + 1); }
    else if (el.dataset.act === 'r-auto') {
      S.rauto = !S.rauto;
      if (S.rauto) gotoStep(S.rstep >= S.route.steps.length - 1 ? 0 : S.rstep);
      else { clearTimeout(S.rtimer); renderRoute(); }
    }
    else if (el.dataset.act === 'r-close') closeRoute();
  });
  $('#panel').addEventListener('change', e => {
    if (e.target.id === 'route-select') { S.routePick = e.target.value; renderRoute(); }
  });

  // 자판
  document.addEventListener('keydown', e => {
    if (!S.map || e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
    if (e.key === ' ' && tag !== 'button') { e.preventDefault(); if (S.playing) stop(); else play(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); if (S.route) gotoStep(S.rstep + 1); else stepThinker(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); if (S.route) gotoStep(S.rstep - 1); else stepThinker(-1); }
    else if (e.key === '+' || e.key === '=') zoomAt(1.5, null, null, 200);
    else if (e.key === '-') zoomAt(1 / 1.5, null, null, 200);
    else if (e.key === 'Escape' && S.route) closeRoute();
  });

  /* ══════════════ 시작 ══════════════ */
  buildPaths();
  readColors();
  renderHub();
  if (window.ResizeObserver) new ResizeObserver(() => { if (S.map) resize(); }).observe(stage);
  else window.addEventListener('resize', () => { if (S.map) resize(); });
  const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  const onTheme = () => { readColors(); redraw(); };
  if (mq && mq.addEventListener) mq.addEventListener('change', onTheme);
  new MutationObserver(onTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { twCache = {}; redraw(); });
  window.addEventListener('hashchange', route);
  route();
})();
