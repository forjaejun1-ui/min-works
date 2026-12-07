/* 내부 화면(iframe) 높이를 내용에 맞게 자동으로 맞춥니다.
   위험성평가·TBM·사진대지·서류양식·협력업체 화면은 이미 각자 높이를 알려주므로 건드리지 않고,
   출력용 서류처럼 높이가 고정돼 있던 화면만 맡습니다. data-no-autoheight 가 붙은 화면(공정표)은 건드리지 않습니다. 같은 사이트 안의 화면에만 적용됩니다. */
(() => {
  'use strict';
  const SELF_SIZED = new Set(['vendorFrame', 'riskToolFrame', 'tbmToolFrame', 'photoLedgerFrame', 'documentFormFrame']);
  const MIN_HEIGHT = 480;
  const MAX_HEIGHT = 60000;
  const watched = new WeakSet();

  function attach(frame) {
    if (watched.has(frame) || SELF_SIZED.has(frame.id) || frame.hasAttribute('data-no-autoheight')) return;
    watched.add(frame);
    let observer = null;
    const fit = () => {
      let doc;
      try { doc = frame.contentDocument; } catch { return; }
      if (!doc || !doc.documentElement || !doc.body) return;
      const height = Math.ceil(doc.documentElement.getBoundingClientRect().height);
      if (!Number.isFinite(height) || height <= 0) return;
      const next = Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, height + 8)) + 'px';
      if (frame.style.height !== next) frame.style.height = next;
    };
    const onLoad = () => {
      observer?.disconnect();
      let doc;
      try { doc = frame.contentDocument; } catch { return; }
      if (!doc?.body || typeof ResizeObserver !== 'function') return;
      observer = new ResizeObserver(() => requestAnimationFrame(fit));
      observer.observe(doc.body);
      doc.fonts?.ready?.then(fit);
      fit();
    };
    frame.addEventListener('load', onLoad);
    if (frame.contentDocument?.readyState === 'complete' && frame.getAttribute('src')) onLoad();
  }

  const scan = root => root.querySelectorAll?.('iframe').forEach(attach);
  scan(document);
  new MutationObserver(records => {
    for (const record of records) record.addedNodes.forEach(node => {
      if (node.nodeType !== 1) return;
      if (node.tagName === 'IFRAME') attach(node); else scan(node);
    });
  }).observe(document.documentElement, {childList: true, subtree: true});
})();
