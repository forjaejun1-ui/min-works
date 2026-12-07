/* 실행단가 정리표: shared company data bridge. The public bundle contains no price records. */
(() => {
  'use strict';
  const KEY = 'minWorksUnitPriceV1';
  let busy = false;
  const user = () => window.MIN_WORKS_USER;
  const requireUser = () => {
    if (!user() || document.body.classList.contains('auth-pending')) throw Error('로그인 후 이용해 주세요.');
  };
  const read = () => {
    requireUser();
    let data;
    try { data = JSON.parse(localStorage.getItem(KEY) || 'null') || {}; } catch { data = {}; }
    return {revision:data.revision || '', sites:Array.isArray(data.sites)?data.sites:[], choices:data.choices && typeof data.choices==='object' && !Array.isArray(data.choices)?data.choices:{}, updatedAt:data.updatedAt || '', updatedBy:data.updatedBy || ''};
  };
  const save = async ({sites, choices = {}}, revision) => {
    requireUser();
    if (user()?.role !== 'admin') throw Error('관리자만 단가 자료를 바꿀 수 있습니다.');
    if (busy) throw Error('저장 중입니다. 잠시 기다려 주세요.');
    if (!Array.isArray(sites) || sites.length > 200) throw Error('현장 자료 형식을 확인해 주세요.');
    const ids = new Set();
    for (const site of sites) {
      if (!site || typeof site.id !== 'string' || !site.id || ids.has(site.id) || !site.name || !Array.isArray(site.items)) throw Error('현장 번호가 겹치거나 품목 자료가 없습니다.');
      ids.add(site.id);
    }
    if (!choices || typeof choices !== 'object' || Array.isArray(choices) || Object.keys(choices).length > 20000) throw Error('선택 단가 형식을 확인해 주세요.');
    const current = read();
    if (current.revision !== revision) throw Error('다른 직원이 단가 자료를 변경했습니다. 새로고침 후 다시 시도해 주세요.');
    const before = localStorage.getItem(KEY);
    const next = {revision:crypto.randomUUID(), sites, choices, updatedAt:new Date().toISOString(), updatedBy:[user().department,user().name || '관리자',user().rank].filter(Boolean).join(' ')};
    busy = true;
    window.MIN_WORKS_UNITPRICE_DIRTY = true;
    try {
      if (!window.MIN_WORKS_CLOUD?.saveNow) throw Error('회사 자료 연결을 확인한 뒤 저장해 주세요.');
      try { localStorage.setItem(KEY, JSON.stringify(next)); }
      catch { throw Error('이 기기 저장공간이 부족해 단가 자료를 저장하지 못했습니다.'); }
      await window.MIN_WORKS_CLOUD.saveNow();
      return next;
    } catch (error) {
      if (before == null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, before);
      throw error;
    } finally { busy = false; window.MIN_WORKS_UNITPRICE_DIRTY = false; }
  };
  window.MIN_WORKS_UNITPRICES = Object.freeze({read, save, canImport:()=>user()?.role==='admin', userId:()=>user()?.id || user()?.name || 'admin'});

  const view = document.getElementById('unitPriceView');
  const frame = document.getElementById('unitPriceFrame');
  if (!view || !frame) return;
  let resizeFrame = () => {};
  frame.setAttribute('scrolling','no');
  frame.addEventListener('load', () => {
    const doc = frame.contentDocument;
    const shell = doc?.querySelector('.shell');
    if (!shell) return;
    let queued = false;
    resizeFrame = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        if (!view.classList.contains('active')) return;
        const height = Math.ceil(shell.getBoundingClientRect().height) + 4;
        if (height > 4 && frame.style.height !== height+'px') frame.style.height = height+'px';
        const rect = frame.getBoundingClientRect();
        const mobileNav = document.querySelector('.mobile-nav')?.getBoundingClientRect();
        const visibleBottom = mobileNav?.height > 0 ? Math.min(innerHeight, mobileNav.top) : innerHeight;
        doc.documentElement.style.setProperty('--overlay-top', Math.max(0,-rect.top)+'px');
        doc.documentElement.style.setProperty('--viewport-height', Math.max(160, Math.min(visibleBottom,rect.bottom)-Math.max(0,rect.top))+'px');
      });
    };
    const observer = new ResizeObserver(resizeFrame);
    observer.observe(shell);
    doc.fonts.ready.then(resizeFrame);
    resizeFrame();
  });
  window.addEventListener('resize', () => resizeFrame());
  window.addEventListener('scroll', () => resizeFrame(), {passive:true});
  let previousGreeting = null;
  function open() {
    const greeting = document.getElementById('greetingMessage');
    if (!view.classList.contains('active')) {
      if (previousGreeting !== null && greeting) { greeting.textContent = previousGreeting; previousGreeting = null; }
      return;
    }
    if (greeting) { if (previousGreeting === null) previousGreeting = greeting.textContent; greeting.textContent = '현장별 실행단가와 업체견적을 비교하고 제출단가를 계산하세요.'; }
    if (!user()) return;
    if (!frame.getAttribute('src')) frame.src = 'unit-price.html?v=price122';
    resizeFrame();
  }
  new MutationObserver(open).observe(view, {attributes:true, attributeFilter:['class']});
  document.addEventListener('minworks:user-ready', open);
  window.addEventListener('beforeunload', event => { if (window.MIN_WORKS_UNITPRICE_DIRTY) { event.preventDefault(); event.returnValue = ''; } });
  open();
})();
