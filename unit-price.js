(() => {
  'use strict';
  const bridge = window.parent !== window ? window.parent.MIN_WORKS_UNITPRICES : null;
  if (!bridge) {
    document.body.innerHTML = '<main style="padding:32px;font-family:sans-serif"><h2>MIN WORKS 실행단가</h2><p>민웍스에 로그인한 뒤 실행단가 메뉴를 열어주세요.</p><a href="./#unitPrice" target="_top">민웍스 열기</a></main>';
    return;
  }
  const $ = id => document.getElementById(id);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const won = v => (v == null || v === '' || !Number.isFinite(+v)) ? '' : Math.round(+v).toLocaleString('ko-KR');
  const pct = v => (Math.round(v * 1000) / 10).toLocaleString('ko-KR') + '%';
  const num = v => { const n = Number(String(v ?? '').replace(/[,%\s]/g, '')); return Number.isFinite(n) ? n : null; };
  const toast = msg => { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(() => t.classList.remove('show'), 2600); };

  /* Markup choices are personal: they stay on this device for this account. */
  const MK_KEY = 'minWorksUnitPriceMarkupV1:' + bridge.userId();
  let mk;
  try { mk = JSON.parse(localStorage.getItem(MK_KEY) || 'null') || {}; } catch { mk = {}; }
  mk = {base: Number.isFinite(mk.base) ? mk.base : 15, round: [1,10,100,1000].includes(mk.round) ? mk.round : 10, trade: mk.trade && typeof mk.trade === 'object' ? mk.trade : {}, item: mk.item && typeof mk.item === 'object' ? mk.item : {}};
  const saveMk = () => { try { localStorage.setItem(MK_KEY, JSON.stringify(mk)); } catch {} };

  let busy = false;
  let data = {revision:'', sites:[], choices:{}};
  const nk = v => String(v ?? '').toLowerCase().replace(/[^0-9a-z가-힣]/g, '');
  const keyOf = (g, n, spec, u) => [g || '', nk(n), nk(spec), nk(u)].join('|');
  const bigrams = t => { const out = new Map(); for (let i = 0; i < t.length - 1; i++) { const b = t.slice(i, i + 2); out.set(b, (out.get(b) || 0) + 1); } return out; };
  const sim = (a, b) => { if (!a || !b) return a === b ? 1 : 0; if (a === b) return 1; if (a.length < 2 || b.length < 2) return 0; const A = bigrams(a), B = bigrams(b); let hit = 0; for (const [k, n] of A) hit += Math.min(n, B.get(k) || 0); return 2 * hit / (a.length - 1 + b.length - 1); };
  const state = {tab:'items', site:'', trade:'', q:'', vendorOnly:false, match:'', undecided:false};
  const itemKey = (site, it) => [site.id, it.g, it.n, it.spec, it.u].join('|');
  const rateFor = (site, it) => {
    const own = mk.item[itemKey(site, it)];
    if (Number.isFinite(own)) return own / 100;
    const tr = mk.trade[it.g];
    if (Number.isFinite(tr)) return tr / 100;
    return mk.base / 100;
  };
  const tradeRate = g => (Number.isFinite(mk.trade[g]) ? mk.trade[g] : mk.base) / 100;
  const bid = (v, r) => Math.round((+v || 0) * (1 + r) / mk.round) * mk.round;

  function load() {
    data = bridge.read();
    if (!data.choices) data.choices = {};
    const meta = $('dataMeta');
    if (data.sites.length) meta.textContent = `현장 ${data.sites.length}곳 · 품목 ${data.sites.reduce((n, s) => n + s.items.length, 0).toLocaleString('ko-KR')}개` + (data.updatedAt ? ` · 최종 변경 ${new Date(data.updatedAt).toLocaleDateString('ko-KR')} ${data.updatedBy || ''}` : '');
    const canEdit = bridge.canImport();
    $('importBtn').hidden = !canEdit;
    $('deleteSite').hidden = !canEdit || !state.site;
    const sel = $('siteFilter');
    sel.replaceChildren(new Option('전체 현장', ''), ...data.sites.map(s => new Option(`${s.name}${s.period ? ' (' + s.period + ')' : ''}`, s.id)));
    if (!data.sites.some(s => s.id === state.site)) state.site = '';
    sel.value = state.site;
  }

  const sites = () => data.sites.filter(s => !state.site || s.id === state.site);
  function rows() {
    const out = [];
    for (const site of sites()) for (const it of site.items) out.push({site, it});
    return out;
  }
  const matchesQ = (q, ...parts) => !q || parts.join(' ').toLowerCase().includes(q);

  function renderChips(list, getG) {
    const counts = new Map();
    for (const x of list) counts.set(getG(x), (counts.get(getG(x)) || 0) + 1);
    if (state.trade && !counts.has(state.trade)) state.trade = '';
    const chips = [['', '전체', list.length], ...[...counts].map(([g, n]) => [g, g, n])];
    $('tradeChips').innerHTML = chips.map(([g, label, n]) => `<button type="button" data-trade="${esc(g)}" class="${g === state.trade ? 'on' : ''}">${esc(label)}<em>${n}</em></button>`).join('');
  }

  function vendorHtml(it) {
    if (!it.v?.length) return '<span class="none">업체견적 없음</span>';
    const base = (+it.m || 0) + (+it.l || 0);
    return '<div class="vq">' + it.v.map(v => {
      const d = base && v.t ? v.t / base - 1 : null;
      const cls = d == null ? '' : `diff ${d > 0 ? 'up' : 'down'}${Math.abs(d) >= .5 ? ' big' : ''}`;
      const warn = v.st && v.st !== '일치' ? `<span class="warn">${esc(v.st)}</span>` : '';
      const labor = !v.m && v.l ? ' · 노무만' : (!v.l && v.m && it.l ? ' · 자재만' : '');
      return `<div><small>${esc(v.c)} · ${esc(v.d)}${labor}</small><span><b>${won(v.t)}</b> ${d == null ? '' : `<span class="${cls}">${d > 0 ? '+' : ''}${pct(d)}</span>`}</span></div>${warn}${v.note ? `<small>${esc(v.note)}</small>` : ''}`;
    }).join('') + '</div>';
  }

  function renderItems() {
    const q = state.q.toLowerCase();
    let list = rows().filter(({it}) => (!state.vendorOnly || it.v?.length) && matchesQ(q, it.g, it.n, it.spec, ...(it.v || []).map(v => v.c)));
    renderChips(list, x => x.it.g);
    if (state.trade) list = list.filter(x => x.it.g === state.trade);
    const multi = !state.site && data.sites.length > 1;
    $('itemsMeta').textContent = `${list.length.toLocaleString('ko-KR')}개 품목 · 업체견적 ${list.filter(x => x.it.v?.length).length}개 · 개별 %는 칸에 입력하면 바로 반영`;
    $('itemRows').innerHTML = list.map(({site, it}, i) => {
      const r = rateFor(site, it), own = mk.item[itemKey(site, it)];
      const bm = bid(it.m, r), bl = bid(it.l, r);
      return `<tr><td><span class="trade">${esc(it.g)}</span>${multi ? `<span class="site-tag">${esc(site.name)}</span>` : ''}</td>
        <td><span class="name">${esc(it.n)}</span>${it.spec ? `<span class="spec">${esc(it.spec)}</span>` : ''}${it.note ? `<span class="warn">${esc(it.note)}</span>` : ''}</td>
        <td>${esc(it.u)}</td><td class="num">${won(it.m)}</td><td class="num">${won(it.l)}</td><td class="num"><b>${won((+it.m || 0) + (+it.l || 0))}</b></td>
        <td>${vendorHtml(it)}</td>
        <td class="num"><input class="item-mk" data-i="${i}" inputmode="decimal" value="${Number.isFinite(own) ? own : ''}" placeholder="${pct(r).replace('%', '')}" aria-label="${esc(it.n)} 개별 마크업"></td>
        <td class="num">${won(bm)}</td><td class="num">${won(bl)}</td><td class="num bid">${won(bm + bl)}</td></tr>`;
    }).join('');
    $('itemCards').innerHTML = list.map(({site, it}, i) => {
      const r = rateFor(site, it), own = mk.item[itemKey(site, it)];
      const bm = bid(it.m, r), bl = bid(it.l, r);
      return `<article class="card"><header><div><span class="trade">${esc(it.g)}</span> <span class="name">${esc(it.n)}</span>${it.spec ? `<span class="spec">${esc(it.spec)} · ${esc(it.u)}</span>` : ''}${multi ? `<span class="site-tag">${esc(site.name)}</span>` : ''}</div></header>
        <div class="grid"><div><small>실행 재료</small><b>${won(it.m)}</b></div><div><small>실행 노무</small><b>${won(it.l)}</b></div><div><small>실행 합계</small><b>${won((+it.m || 0) + (+it.l || 0))}</b></div>
        <div class="bidbox"><small>제출 재료</small><b>${won(bm)}</b></div><div class="bidbox"><small>제출 노무</small><b>${won(bl)}</b></div><div class="bidbox"><small>제출 합계</small><b>${won(bm + bl)}</b></div></div>
        ${it.v?.length ? vendorHtml(it) : ''}
        <footer><span>개별 마크업</span><input class="item-mk" data-i="${i}" inputmode="decimal" value="${Number.isFinite(own) ? own : ''}" placeholder="${pct(r).replace('%', '')}"></footer></article>`;
    }).join('');
    renderItems.list = list;
    showEmpty(!list.length);
  }

  function renderSummary() {
    const list = rows();
    renderChips(list, x => x.it.g);
    const by = new Map();
    for (const {it} of list) {
      const g = by.get(it.g) || {n:0, v:0, amt:0}; g.n++; if (it.v?.length) g.v++; g.amt += +it.amt || 0; by.set(it.g, g);
    }
    let tn = 0, tv = 0, ta = 0, tb = 0;
    const html = [...by].filter(([g]) => !state.trade || g === state.trade).map(([g, x]) => {
      const r = tradeRate(g), b = Math.round(x.amt * (1 + r) / 1000) * 1000;
      tn += x.n; tv += x.v; ta += x.amt; tb += b;
      return `<tr><td><span class="trade">${esc(g)}</span></td><td class="num">${x.n}</td><td class="num">${x.v} <small class="none">(${x.n ? Math.round(x.v / x.n * 100) : 0}%)</small></td><td class="num">${won(x.amt)}</td><td class="num">${pct(r)}</td><td class="num"><b>${won(b)}</b></td></tr>`;
    }).join('');
    $('summaryRows').innerHTML = html + (html ? `<tr class="sum-row"><td>합계</td><td class="num">${tn}</td><td class="num">${tv}</td><td class="num">${won(ta)}</td><td></td><td class="num">${won(tb)}</td></tr>` : '');
    showEmpty(!html);
  }

  function renderQuotes() {
    const q = state.q.toLowerCase();
    let list = [];
    for (const site of sites()) for (const x of site.quotes || []) list.push({site, x});
    list = list.filter(({x}) => (!state.match || x.match === state.match) && matchesQ(q, x.g, x.c, x.d, x.n, x.spec, x.code));
    renderChips(list, o => o.x.g);
    if (state.trade) list = list.filter(o => o.x.g === state.trade);
    $('quotesMeta').textContent = `${list.length}건 · 업체 단가는 VAT 별도 기준`;
    $('quoteRows').innerHTML = list.map(({x}) => `<tr><td><span class="trade">${esc(x.g)}</span></td><td><b>${esc(x.c)}</b><span class="spec">${esc(x.d)}</span></td>
      <td><span class="name">${x.code ? esc(x.code) + ' ' : ''}${esc(x.n)}</span>${x.spec ? `<span class="spec">${esc(x.spec)}</span>` : ''}</td><td>${esc(x.u)}</td>
      <td class="num">${won(x.m)}</td><td class="num">${won(x.l)}</td><td class="num"><b>${won(x.t)}</b></td>
      <td>${x.match === '반영' ? '<span class="diff down">반영</span>' : x.match === '확인필요' ? '<span class="warn">확인필요</span>' : '<span class="none">미매칭</span>'}${x.cand ? `<span class="spec">후보: ${esc(x.cand)}</span>` : ''}</td>
      <td><span class="spec">${esc(x.note)}</span></td></tr>`).join('');
    showEmpty(!list.length);
  }

  /* ---- 중복 비교·선택: same item across sites and vendor quotes, side by side ---- */
  let pendingChoices = {};
  const optTotal = o => (o.m || o.l) ? (o.m || 0) + (o.l || 0) : (o.t || 0);
  function optionsOf(list) {
    const opts = [];
    for (const {site, it} of list) {
      opts.push({id: `s:${site.id}`, kind: 'site', label: `${site.name} 실행`, sub: site.period || '', m: +it.m || 0, l: +it.l || 0, g: it.g});
      (it.v || []).forEach((v, i) => opts.push({id: `v:${site.id}:${i}`, kind: 'vendor', label: v.c, sub: `${v.d || ''} · ${site.name}`, m: +v.m || 0, l: +v.l || 0, t: +v.t || 0, g: it.g, note: v.st && v.st !== '일치' ? v.st : ''}));
    }
    return opts;
  }
  function compareGroups() {
    const q = state.q.toLowerCase(), map = new Map();
    for (const {site, it} of rows()) {
      if (!matchesQ(q, it.g, it.n, it.spec, ...(it.v || []).map(v => v.c))) continue;
      const key = keyOf(it.g, it.n, it.spec, it.u);
      if (!map.has(key)) map.set(key, {key, g: it.g, n: it.n, spec: it.spec, u: it.u, list: []});
      map.get(key).list.push({site, it});
    }
    return [...map.values()].map(x => ({...x, opts: optionsOf(x.list)})).filter(x => x.opts.length > 1);
  }
  const chosen = key => pendingChoices[key] || data.choices[key];
  function renderCompare() {
    let groups = compareGroups();
    renderChips(groups, x => x.g);
    if (state.trade) groups = groups.filter(x => x.g === state.trade);
    if (state.undecided) groups = groups.filter(x => !chosen(x.key));
    const can = bridge.canImport(), pend = Object.keys(pendingChoices).length;
    $('compareMeta').innerHTML = `같은 품목에 단가가 2개 이상인 것 ${groups.length}개 · 고른 단가는 <b>견적 자동채우기</b>에서 먼저 씁니다.` +
      (can ? ` <button class="btn primary" type="button" id="saveChoices" ${pend ? '' : 'disabled'}>선택 저장 (${pend}건)</button> <button class="btn" type="button" id="exportChoices">선택 결과 내보내기</button>` : ' (선택 저장은 관리자만 가능)');
    $('compareRows').innerHTML = groups.map((x, gi) => {
      const cur = chosen(x.key)?.id;
      return `<article class="cmp"><header><span class="trade">${esc(x.g)}</span><span class="name">${esc(x.n)}</span>${x.spec ? `<span class="spec">${esc(x.spec)}</span>` : ''}<span class="spec">${esc(x.u)}</span>${cur ? '<span class="st pick">선택됨</span>' : ''}</header>
        <div class="opts">${x.opts.map(o => `<label class="opt ${o.kind}${o.id === cur ? ' on' : ''}"><input type="radio" name="cmp${gi}" data-key="${esc(x.key)}" data-gi="${gi}" data-id="${esc(o.id)}" ${o.id === cur ? 'checked' : ''} ${can ? '' : 'disabled'}><small>${o.kind === 'site' ? '실행단가' : '업체견적'} · ${esc(o.sub)}</small><span>${esc(o.label)}</span><b>${won(optTotal(o))}</b><small>재료 ${won(o.m)} · 노무 ${won(o.l)}</small>${o.note ? `<span class="warn">${esc(o.note)}</span>` : ''}</label>`).join('')}</div></article>`;
    }).join('');
    renderCompare.groups = groups;
    showEmpty(!groups.length);
  }
  document.addEventListener('change', e => {
    const radio = e.target.closest('#compareRows input[type=radio]');
    if (!radio) return;
    const g = renderCompare.groups?.[+radio.dataset.gi], o = g?.opts.find(x => x.id === radio.dataset.id);
    if (!g || !o) return;
    pendingChoices[g.key] = {id: o.id, label: `${o.label} (${o.sub})`, m: o.m, l: o.l, t: optTotal(o), g: g.g, n: g.n, spec: g.spec, u: g.u, at: new Date().toISOString()};
    render();
  });
  document.addEventListener('click', async e => {
    if (e.target.closest('#saveChoices')) {
      if (busy || !Object.keys(pendingChoices).length) return;
      try {
        busy = true; load(); toast('저장 중…');
        await bridge.save({sites: data.sites, choices: {...data.choices, ...pendingChoices}}, data.revision);
        pendingChoices = {}; load(); render(); toast('선택한 단가를 저장했습니다.');
      } catch (error) { toast(error.message || '저장하지 못했습니다.'); }
      finally { busy = false; }
    }
    if (e.target.closest('#exportChoices')) {
      const all = {...data.choices, ...pendingChoices}, list = Object.values(all);
      if (!list.length) { toast('아직 고른 단가가 없습니다.'); return; }
      const cell = v => { const t = String(v ?? ''); return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
      const lines = [['공종', '품명', '규격', '단위', '선택한 단가', '재료', '노무', '합계', '선택일'].join(',')].concat(list.map(c => [c.g, c.n, c.spec, c.u, c.label, c.m, c.l, c.t, (c.at || '').slice(0, 10)].map(cell).join(',')));
      downloadBlob(new Blob(['﻿' + lines.join('\r\n')], {type: 'text/csv;charset=utf-8'}), `실행단가_선택결과_${new Date().toISOString().slice(0, 10)}.csv`);
    }
  });
  function downloadBlob(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }

  /* ---- 견적 자동채우기: upload an item/quantity sheet, fill unit prices, download ---- */
  let fill = null;
  const loadExcelJS = () => window.ExcelJS ? Promise.resolve() : new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'assets/vendor/exceljs.min.js?v=price122';
    script.onload = resolve; script.onerror = () => reject(Error('엑셀 도구를 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.'));
    document.head.appendChild(script);
  });
  const cellText = c => { const v = c?.value; if (v == null) return ''; if (typeof v === 'object') { if (v.richText) return v.richText.map(t => t.text).join(''); if ('result' in v) return String(v.result ?? ''); if (v.text) return String(v.text); } return String(c.text ?? v); };
  const cellNum = c => { const v = c?.value; const n = typeof v === 'object' && v ? Number(v.result) : Number(v); return Number.isFinite(n) ? n : null; };
  const colL = n => { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
  function findLayout(wb) {
    for (const ws of wb.worksheets) {
      const last = Math.min(ws.rowCount, 40);
      for (let r = 1; r <= last; r++) {
        const row = ws.getRow(r), cols = {};
        for (let c = 1; c <= ws.columnCount; c++) {
          const t = nk(cellText(row.getCell(c)));
          if (!cols.name && ['품명', '품목', '명칭', '품명및규격', '품목명'].includes(t)) cols.name = c;
          else if (!cols.spec && ['규격', '사양', '규격및사양'].includes(t)) cols.spec = c;
          else if (!cols.unit && t === '단위') cols.unit = c;
          else if (!cols.qty && ['수량', '물량'].includes(t)) cols.qty = c;
          else if (!cols.trade && t === '공종') cols.trade = c;
        }
        if (!cols.name || !cols.qty) continue;
        const sub = ws.getRow(r + 1); let hasSub = false;
        for (let c = 1; c <= ws.columnCount; c++) {
          const top = nk(cellText(row.getCell(c))), s = nk(cellText(sub.getCell(c)));
          const kind = /단가/.test(s) ? 'U' : /금액|합계/.test(s) ? 'A' : '';
          if (kind) hasSub = true;
          const grp = /재료|자재/.test(top) ? 'm' : /노무|인건/.test(top) ? 'l' : /합계|합게|^계$|견적/.test(top) ? 't' : '';
          if (grp && kind && !cols[grp + kind]) cols[grp + kind] = c;
          if (!grp && !kind) { if (top === '단가' && !cols.tU) cols.tU = c; else if (top === '금액' && !cols.tA) cols.tA = c; }
        }
        return {ws, header: r, start: r + (hasSub ? 2 : 1), cols};
      }
    }
    return null;
  }
  function candidatesFor(name, spec, unit, trade) {
    const nn = nk(name), ns = nk(spec), nu = nk(unit), found = [];
    data.sites.forEach((site, si) => site.items.forEach(it => {
      if (trade && it.g !== trade && nk(trade) !== nk(it.g)) return;
      const in_ = nk(it.n), is = nk(it.spec);
      let score = 0;
      if (in_ === nn) score = is === ns ? 100 : 80 + 15 * sim(is, ns);
      else { const s1 = sim(in_, nn); if (s1 >= .8) score = 50 + 30 * s1 * (ns || is ? sim(is, ns) : 1); }
      if (score && nu && it.u && nk(it.u) !== nu) score -= 15;
      if (score >= 55) found.push({site, si, it, score});
    }));
    found.sort((a, b) => b.score - a.score || b.si - a.si);
    const opts = [], seen = new Set();
    for (const f of found.slice(0, 6)) {
      const key = keyOf(f.it.g, f.it.n, f.it.spec, f.it.u), c = data.choices[key];
      if (c && !seen.has('c' + key)) { seen.add('c' + key); opts.push({label: `기준 선택: ${c.label}`, m: c.m, l: c.l, t: c.t, g: f.it.g, score: f.score + 1, src: f.it}); }
      for (const o of optionsOf([{site: f.site, it: f.it}])) {
        if (seen.has(o.id + f.it.n + f.it.spec)) continue; seen.add(o.id + f.it.n + f.it.spec);
        opts.push({label: `${o.kind === 'site' ? '실행' : '업체'} ${o.label}${o.kind === 'vendor' ? ' (' + o.sub + ')' : ' (' + f.site.period + ')'}`, m: o.m || (!o.l ? o.t : 0), l: o.l, t: optTotal(o), g: f.it.g, score: f.score, src: f.it});
      }
    }
    opts.sort((a, b) => b.score - a.score);
    return opts.slice(0, 10);
  }
  const fillMode = () => document.querySelector('input[name=fillMode]:checked')?.value || 'bid';
  function priced(o) {
    if (!o) return null;
    if (fillMode() === 'cost') return {m: o.m || 0, l: o.l || 0};
    const r = tradeRate(o.g); return {m: bid(o.m, r), l: bid(o.l, r)};
  }
  function renderFill() {
    showEmpty(false);
    if (!fill) { $('fillMeta').textContent = data.sites.length ? '' : '먼저 단가 자료를 가져와야 자동채우기를 쓸 수 있습니다.'; $('fillWrap').hidden = true; $('fillDownload').hidden = true; return; }
    const ok = fill.rows.filter(x => x.pick >= 0 && x.opts[x.pick]?.score >= 80).length, simc = fill.rows.filter(x => x.pick >= 0 && x.opts[x.pick]?.score < 80).length, none = fill.rows.filter(x => x.pick < 0).length;
    $('fillMeta').innerHTML = `<b>${esc(fill.fileName)}</b> · ${esc(fill.ws.name)} 시트 · 품목 ${fill.rows.length}줄 — <span class="st ok">찾음 ${ok}</span><span class="st sim">비슷한 것 ${simc}</span><span class="st no">없음 ${none}</span> · ${fillMode() === 'bid' ? '제출단가(마크업 적용)' : '실행단가'}로 넣습니다.`;
    $('fillWrap').hidden = false; $('fillDownload').hidden = false;
    $('fillRows').innerHTML = fill.rows.map((x, i) => {
      const o = x.opts[x.pick], p = priced(o), st = !o ? '<span class="st no">없음</span>' : o.score >= 80 ? '<span class="st ok">찾음</span>' : '<span class="st sim">비슷</span>';
      return `<tr><td>${x.r}</td><td><span class="name">${esc(x.name)}</span>${x.spec ? `<span class="spec">${esc(x.spec)}</span>` : ''}</td><td>${esc(x.unit)}</td><td class="num">${won(x.qty)}</td>
        <td>${st}<select class="fill-sel" data-i="${i}"><option value="-1">단가 넣지 않음</option>${x.opts.map((op, j) => `<option value="${j}" ${j === x.pick ? 'selected' : ''}>${esc(op.src.n)}${op.src.spec ? ' ' + esc(op.src.spec) : ''} · ${esc(op.label)} · ${won(op.t)}</option>`).join('')}</select></td>
        <td class="num">${p ? won(p.m) : ''}</td><td class="num">${p ? won(p.l) : ''}</td><td class="num bid">${p ? won(p.m + p.l) : ''}</td><td class="num">${p ? won((p.m + p.l) * x.qty) : ''}</td></tr>`;
    }).join('');
  }
  $('fillPick').addEventListener('click', () => $('fillFile').click());
  $('fillFile').addEventListener('change', async e => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    try {
      if (!data.sites.length) throw Error('먼저 단가 자료를 가져와 주세요.');
      if (file.size > 20 * 1024 * 1024) throw Error('파일이 너무 큽니다(20MB 이하).');
      if (!/\.xlsx$/i.test(file.name)) throw Error('.xlsx 파일만 올릴 수 있습니다. (.xls는 엑셀에서 .xlsx로 저장해 주세요)');
      toast('엑셀 읽는 중…');
      await loadExcelJS();
      const buffer = await file.arrayBuffer(), wb = new ExcelJS.Workbook();
      await wb.xlsx.load(buffer);
      const lay = findLayout(wb);
      if (!lay) throw Error('품명·수량 칸이 있는 표를 찾지 못했습니다.');
      const rowsOut = [];
      for (let r = lay.start; r <= lay.ws.rowCount; r++) {
        const row = lay.ws.getRow(r), name = cellText(row.getCell(lay.cols.name)).trim(), qty = cellNum(row.getCell(lay.cols.qty));
        if (!name || !(qty > 0) || /^(소\s*계|합\s*계|계)$/.test(name)) continue;
        const spec = lay.cols.spec ? cellText(row.getCell(lay.cols.spec)).trim() : '', unit = lay.cols.unit ? cellText(row.getCell(lay.cols.unit)).trim() : '', trade = lay.cols.trade ? cellText(row.getCell(lay.cols.trade)).trim() : '';
        const opts = candidatesFor(name, spec, unit, trade);
        rowsOut.push({r, name, spec, unit, qty, opts, pick: opts.length && opts[0].score >= 80 ? 0 : -1});
      }
      if (!rowsOut.length) throw Error('수량이 있는 품목 줄을 찾지 못했습니다.');
      fill = {buffer, fileName: file.name, ws: lay.ws, sheet: lay.ws.name, layout: {header: lay.header, cols: lay.cols}, rows: rowsOut};
      render(); toast(`${rowsOut.length}줄을 읽었습니다. 단가를 확인한 뒤 내려받으세요.`);
    } catch (error) { toast(error.message || '엑셀을 읽지 못했습니다.'); }
  });
  document.addEventListener('change', e => {
    const sel = e.target.closest('.fill-sel');
    if (sel && fill) { fill.rows[+sel.dataset.i].pick = +sel.value; render(); }
    if (e.target.name === 'fillMode') render();
  });
  $('fillDownload').addEventListener('click', async () => {
    if (!fill) return;
    try {
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(fill.buffer);
      const ws = wb.getWorksheet(fill.sheet), {header, cols} = fill.layout, c = {...cols};
      const addCol = (title) => { const n = ws.columnCount + 1; const h = ws.getRow(header).getCell(n); h.value = title; h.font = {bold: true}; h.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: 'FFE2EFDA'}}; return n; };
      if (!c.mU && !c.lU && !c.tU) { c.mU = addCol('재료비 단가'); c.lU = addCol('노무비 단가'); c.tU = addCol('합계 단가'); c.tA = addCol('금액'); }
      const srcCol = addCol('단가 출처');
      const L = colL, q = L(cols.qty);
      const put = (r, col, val) => { if (!col) return; const cell = ws.getRow(r).getCell(col); if (cell.formula || cell.value?.formula || cell.value?.sharedFormula) return; cell.value = val; };
      for (const x of fill.rows) {
        const o = x.opts[x.pick], src = ws.getRow(x.r).getCell(srcCol);
        if (!o) { src.value = '단가 없음'; src.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: 'FFFFF2CC'}}; continue; }
        const p = priced(o);
        if (c.mU) put(x.r, c.mU, p.m);
        if (c.lU) put(x.r, c.lU, p.l);
        if (c.mA && c.mU) put(x.r, c.mA, {formula: `${q}${x.r}*${L(c.mU)}${x.r}`});
        if (c.lA && c.lU) put(x.r, c.lA, {formula: `${q}${x.r}*${L(c.lU)}${x.r}`});
        if (c.tU) put(x.r, c.tU, c.mU && c.lU ? {formula: `${L(c.mU)}${x.r}+${L(c.lU)}${x.r}`} : p.m + p.l);
        if (c.tA) put(x.r, c.tA, c.mA && c.lA ? {formula: `${L(c.mA)}${x.r}+${L(c.lA)}${x.r}`} : c.tU ? {formula: `${q}${x.r}*${L(c.tU)}${x.r}`} : (p.m + p.l) * x.qty);
        src.value = `${o.src.n}${o.src.spec ? ' ' + o.src.spec : ''} · ${o.label}${o.score < 80 ? ' (비슷한 품목)' : ''}`;
        if (o.score < 80) src.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: 'FFFFF2CC'}};
      }
      wb.calcProperties.fullCalcOnLoad = true;
      const out = await wb.xlsx.writeBuffer();
      downloadBlob(new Blob([out], {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}), fill.fileName.replace(/\.xlsx$/i, '') + `_단가입력_${fillMode() === 'bid' ? '제출' + mk.base + '%' : '실행'}.xlsx`);
    } catch (error) { toast(error.message || '엑셀을 만들지 못했습니다.'); }
  });
  $('undecidedOnly').addEventListener('change', e => { state.undecided = e.target.checked; render(); });

  function showEmpty(empty) {
    const box = $('emptyState');
    box.hidden = !empty;
    if (!empty) return;
    box.innerHTML = data.sites.length ? '조건에 맞는 자료가 없습니다.' : (bridge.canImport()
      ? '아직 등록된 단가 자료가 없습니다.<br>오른쪽 위 <b>단가 자료 가져오기</b>로 정리된 현장 파일(.json)을 올려 주세요.'
      : '아직 등록된 단가 자료가 없습니다.<br>관리자가 현장 단가 자료를 올리면 여기에 표시됩니다.');
  }

  function renderMarkup() {
    $('baseMarkup').value = mk.base;
    $('roundUnit').value = String(mk.round);
    $('quickMarkup').innerHTML = [5, 8, 10, 12, 15, 18, 20, 25, 30].map(p => `<button type="button" data-p="${p}" class="${p === mk.base ? 'on' : ''}">${p}%</button>`).join('');
    const row = $('tradeMarkupRow');
    row.hidden = !state.trade;
    if (state.trade) {
      $('tradeMarkupLabel').textContent = `${state.trade} 공종 마크업`;
      $('tradeMarkup').value = Number.isFinite(mk.trade[state.trade]) ? mk.trade[state.trade] : '';
    }
  }

  function render() {
    $('itemsTab').hidden = state.tab !== 'items';
    $('summaryTab').hidden = state.tab !== 'summary';
    $('quotesTab').hidden = state.tab !== 'quotes';
    $('compareTab').hidden = state.tab !== 'compare';
    $('fillTab').hidden = state.tab !== 'fill';
    $('undecidedWrap').hidden = state.tab !== 'compare';
    document.querySelector('.filters').hidden = state.tab === 'fill';
    $('tradeChips').hidden = state.tab === 'fill';
    $('vendorOnlyWrap').hidden = state.tab !== 'items';
    $('matchFilter').hidden = state.tab !== 'quotes';
    $('deleteSite').hidden = !bridge.canImport() || !state.site;
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === state.tab));
    if (state.tab === 'items') renderItems(); else if (state.tab === 'summary') renderSummary(); else if (state.tab === 'compare') renderCompare(); else if (state.tab === 'fill') renderFill(); else renderQuotes();
    renderMarkup();
  }

  /* ---- events ---- */
  $('tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { state.tab = b.dataset.tab; render(); } });
  $('tradeChips').addEventListener('click', e => { const b = e.target.closest('[data-trade]'); if (b) { state.trade = b.dataset.trade; render(); } });
  $('siteFilter').addEventListener('change', e => { state.site = e.target.value; render(); });
  let searchTimer;
  $('search').addEventListener('input', e => { clearTimeout(searchTimer); searchTimer = setTimeout(() => { state.q = e.target.value.trim(); render(); }, 180); });
  $('vendorOnly').addEventListener('change', e => { state.vendorOnly = e.target.checked; render(); });
  $('matchFilter').addEventListener('change', e => { state.match = e.target.value; render(); });
  $('quickMarkup').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) { mk.base = +b.dataset.p; saveMk(); render(); } });
  $('baseMarkup').addEventListener('change', e => {
    const v = num(e.target.value);
    if (v == null || v < -50 || v > 300) { toast('마크업은 -50 ~ 300 사이 숫자로 입력해 주세요.'); renderMarkup(); return; }
    mk.base = v; saveMk(); render();
  });
  $('roundUnit').addEventListener('change', e => { mk.round = +e.target.value; saveMk(); render(); });
  $('tradeMarkup').addEventListener('change', e => {
    const raw = e.target.value.trim();
    if (!raw) delete mk.trade[state.trade];
    else { const v = num(raw); if (v == null || v < -50 || v > 300) { toast('마크업은 -50 ~ 300 사이 숫자로 입력해 주세요.'); renderMarkup(); return; } mk.trade[state.trade] = v; }
    saveMk(); render();
  });
  document.addEventListener('change', e => {
    const input = e.target.closest('.item-mk');
    if (!input) return;
    const x = renderItems.list?.[+input.dataset.i];
    if (!x) return;
    const key = itemKey(x.site, x.it), raw = input.value.trim();
    if (!raw) delete mk.item[key];
    else { const v = num(raw); if (v == null || v < -50 || v > 300) { toast('마크업은 -50 ~ 300 사이 숫자로 입력해 주세요.'); render(); return; } mk.item[key] = v; }
    saveMk(); render();
  });

  $('exportCsv').addEventListener('click', () => {
    const list = state.tab === 'items' ? (renderItems.list || []) : rows();
    if (!list.length) { toast('내보낼 품목이 없습니다.'); return; }
    const head = ['현장', '공종', '품명', '규격', '단위', '실행재료', '실행노무', '실행합계', '업체①', '①합계', '업체②', '②합계', '적용마크업%', '제출재료', '제출노무', '제출합계', '비고'];
    const cell = v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const lines = [head.join(',')].concat(list.map(({site, it}) => {
      const r = rateFor(site, it), bm = bid(it.m, r), bl = bid(it.l, r), [a, b] = it.v || [];
      return [site.name, it.g, it.n, it.spec, it.u, it.m, it.l, (+it.m || 0) + (+it.l || 0), a ? `${a.c} ${a.d}` : '', a?.t ?? '', b ? `${b.c} ${b.d}` : '', b?.t ?? '', Math.round(r * 1000) / 10, bm, bl, bm + bl, it.note].map(cell).join(',');
    }));
    const blob = new Blob(['﻿' + lines.join('\r\n')], {type:'text/csv;charset=utf-8'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `실행단가_제출단가_${mk.base}%_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  /* ---- admin: import / delete ---- */
  const str = (v, max = 300) => String(v ?? '').slice(0, max);
  const n0 = v => { const n = Number(v); return Number.isFinite(n) ? n : null; };
  function cleanSite(raw) {
    if (raw?.format !== 'minworks-unitprice' || !raw.site || !Array.isArray(raw.items)) throw Error('MIN WORKS 실행단가 파일(.json)이 아닙니다.');
    if (raw.items.length > 5000 || (raw.quotes || []).length > 5000) throw Error('품목이 너무 많습니다.');
    const s = raw.site;
    const id = str(s.id, 80).replace(/[^\w가-힣-]/g, '') || 'site-' + Date.now();
    return {
      id, name: str(s.name, 80) || '이름 없는 현장', type: str(s.type, 40), period: str(s.period, 40), source: str(s.source), directCost: n0(s.directCost),
      quoteFiles: Array.isArray(s.quoteFiles) ? s.quoteFiles.slice(0, 100).map(f => str(f)) : [], importedAt: new Date().toISOString(),
      items: raw.items.map(it => ({g: str(it.g, 40) || '기타', n: str(it.n, 200), spec: str(it.spec), u: str(it.u, 20), m: n0(it.m) || 0, l: n0(it.l) || 0, cnt: n0(it.cnt), qty: n0(it.qty), amt: n0(it.amt), note: str(it.note),
        v: (Array.isArray(it.v) ? it.v : []).slice(0, 4).map(v => ({c: str(v.c, 80), d: str(v.d, 60), m: n0(v.m), l: n0(v.l), t: n0(v.t), st: str(v.st, 60), note: str(v.note)}))})).filter(it => it.n),
      quotes: (Array.isArray(raw.quotes) ? raw.quotes : []).map(x => ({g: str(x.g, 40), c: str(x.c, 80), d: str(x.d, 60), code: str(x.code, 40), n: str(x.n, 200), spec: str(x.spec), u: str(x.u, 20), m: n0(x.m), l: n0(x.l), t: n0(x.t), note: str(x.note), match: ['반영', '확인필요'].includes(x.match) ? x.match : '미매칭', cand: str(x.cand)})).filter(x => x.n)
    };
  }
  $('importBtn').addEventListener('click', () => $('importFile').click());
  $('importFile').addEventListener('change', async e => {
    const files = [...(e.target.files || [])]; e.target.value = '';
    if (!files.length || busy) return;
    try {
      const incoming = [];
      for (const file of files) {
        if (file.size > 5 * 1024 * 1024) throw Error(`${file.name}: 파일이 너무 큽니다(5MB 이하).`);
        incoming.push(cleanSite(JSON.parse(await file.text())));
      }
      load();
      const lines = incoming.map(site => `· ${site.name} — 품목 ${site.items.length}개 · 업체견적 ${site.quotes.length}건${data.sites.some(s => s.id === site.id) ? ' (기존 자료 교체)' : ''}`);
      if (!confirm(`회사 단가표에 저장할까요?\n\n${lines.join('\n')}`)) return;
      busy = true; toast('저장 중…');
      let sitesNext = [...data.sites];
      for (const site of incoming) sitesNext = sitesNext.some(s => s.id === site.id) ? sitesNext.map(s => s.id === site.id ? site : s) : [...sitesNext, site];
      await bridge.save({sites: sitesNext, choices: data.choices}, data.revision);
      state.site = incoming.length === 1 ? incoming[0].id : ''; state.trade = ''; load(); render();
      toast(`${incoming.length}개 현장 단가 자료를 저장했습니다.`);
    } catch (error) { toast(error.message || '가져오지 못했습니다.'); }
    finally { busy = false; }
  });
  $('deleteSite').addEventListener('click', async () => {
    const site = data.sites.find(s => s.id === state.site);
    if (!site || busy) return;
    if (!confirm(`${site.name} 단가 자료(품목 ${site.items.length}개)를 회사 단가표에서 삭제할까요?`)) return;
    try {
      busy = true; load();
      await bridge.save({sites: data.sites.filter(s => s.id !== site.id), choices: data.choices}, data.revision);
      state.site = ''; load(); render(); toast('삭제했습니다.');
    } catch (error) { toast(error.message || '삭제하지 못했습니다.'); }
    finally { busy = false; }
  });
  window.addEventListener('storage', e => { if (e.key === 'minWorksUnitPriceV1' && !busy) { load(); render(); } });

  try { load(); } catch (error) { document.body.innerHTML = `<main style="padding:32px;font-family:sans-serif"><p>${esc(error.message)}</p></main>`; return; }
  render();
})();
