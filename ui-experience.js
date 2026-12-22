/* test61 experience sample: splash, concise headers, and unread-only NEW badges */
(() => {
  'use strict';


  if (window.MIN_WORKS_EXPERIENCE_INITIALIZED) return;
  window.MIN_WORKS_EXPERIENCE_INITIALIZED = true;

  const splash = document.getElementById('mwSplash');
  const openingPreferenceKey = 'minWorksOpeningEnabledV1';
  const openingToggle = document.getElementById('openingToggle');
  const openingEnabled = localStorage.getItem(openingPreferenceKey) !== 'false';
  if (openingToggle) {
    openingToggle.checked = openingEnabled;
    openingToggle.addEventListener('change', () => {
      localStorage.setItem(openingPreferenceKey, String(openingToggle.checked));
    });
  }
  let splashFinished = false;
  const finishSplash = () => {
    if (!splash || splashFinished) return;
    splashFinished = true;
    splash.classList.add('leaving');
    window.setTimeout(() => splash.remove(), 480);
  };
  if (!openingEnabled || document.documentElement.dataset.skipOpening === 'true') {
    splash?.remove();
  } else {
    // 오프닝은 페이지가 열린 순간 시작하므로, 회사 자료를 기다린 시간도 포함해서 잽니다.
    const playSplash = from => {
      const afterLoad = () => window.setTimeout(finishSplash, Math.max(0, 2300 - (performance.now() - from)));
      if (document.readyState === 'complete') afterLoad();
      else window.addEventListener('load', afterLoad, { once: true });
      window.setTimeout(finishSplash, 4800);
    };
    // 앱이 화면 뒤에서 먼저 열렸으면, 사용자가 화면을 볼 때 처음부터 시작합니다.
    if (document.hidden) {
      splash?.classList.add('wait');
      const show = () => {
        if (document.hidden) return;
        document.removeEventListener('visibilitychange', show);
        splash?.classList.remove('wait');
        playSplash(performance.now());
      };
      document.addEventListener('visibilitychange', show);
    } else playSplash(0);
  }

  const syncCurrentView = () => {
    const active = document.querySelector('.view.active');
    if (!active?.id) return;
    document.body.dataset.uiView = active.id.replace(/View$/, '');
    const ownTitle = active.querySelector('.section-title h2, .sample-page-head h2, .help-hero h2');
    document.body.classList.toggle('ui-view-has-title', Boolean(ownTitle?.textContent.trim()));
  };
  document.querySelectorAll('.view').forEach(view => {
    new MutationObserver(syncCurrentView).observe(view, { attributes: true, attributeFilter: ['class'] });
  });
  syncCurrentView();

  const unreadKey = 'minWorksUnreadV1';
  // 최신 패치 날짜는 patch-notes-current.js가 정합니다(그 파일이 이 파일보다 늦게 불러와짐).
  const latestPatch = () => window.MIN_WORKS_LATEST_PATCH || '';
  const readUnread = () => {
    try { return JSON.parse(localStorage.getItem(unreadKey) || '{}'); }
    catch { return {}; }
  };
  let unread = readUnread();
  const renderUnread = () => {
    document.querySelectorAll('[data-unread-badge]').forEach(badge => {
      badge.hidden = !(Number(unread[badge.dataset.unreadBadge]) > 0);
    });
  };
  const saveUnread = () => {
    localStorage.setItem(unreadKey, JSON.stringify(unread));
    renderUnread();
  };
  const markUnread = (view, count = 1) => {
    if (!view || document.getElementById(`${view}View`)?.classList.contains('active')) return;
    unread[view] = Math.max(Number(unread[view]) || 0, Number(count) || 1);
    saveUnread();
  };
  const clearUnread = view => {
    if (!view || !unread[view]) return;
    delete unread[view];
    if (view === 'patch') localStorage.setItem('minWorksSeenPatchV1', latestPatch());
    saveUnread();
  };
  window.MIN_WORKS_TEST_UNREAD = Object.freeze({ mark: markUnread, clear: clearUnread });
  window.addEventListener('minworks:new-content', event => markUnread(event.detail?.view, event.detail?.count));

  Promise.resolve(window.minWorksScriptsReady).then(() => {
    if (latestPatch() && localStorage.getItem('minWorksSeenPatchV1') !== latestPatch()) markUnread('patch');
  });
  renderUnread();

  document.querySelectorAll('[data-view]').forEach(button => {
    button.addEventListener('click', () => window.setTimeout(() => {
      syncCurrentView();
      clearUnread(button.dataset.view);
    }, 0));
  });
  document.querySelectorAll('[data-go]').forEach(button => {
    button.addEventListener('click', () => window.setTimeout(() => {
      syncCurrentView();
      clearUnread(button.dataset.go);
    }, 0));
  });

  const watchNewCards = (selector, view) => {
    const root = document.querySelector(selector);
    if (!root) return;
    new MutationObserver(records => {
      const added = records.reduce((total, record) => total + [...record.addedNodes].filter(node => node.nodeType === 1).length, 0);
      if (added) markUnread(view, added);
    }).observe(root, { childList: true });
  };
  watchNewCards('#dailyListScreen', 'daily');
  watchNewCards('#riskView', 'risk');
  watchNewCards('#documentsView', 'documents');
})();
