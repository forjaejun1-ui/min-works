importScripts('/min-works/push-sw.js?v=v138');
/* MIN WORKS 오프라인 저장(서비스워커)
   - CORE: 앱을 켜는 데 꼭 필요한 파일. 설치 때 받아 둡니다.
   - OPTIONAL: 서류 도구·플러스 화면 등. 설치 뒤 하나씩 받아 두고, 일부가 실패해도 설치는 성공합니다.
   - 주소에 ?v= 버전이 붙은 파일과 assets 폴더 파일은 저장본을 먼저 씁니다(현장 통신이 느려도 바로 열림).
     파일을 고치면 반드시 ?v= 값을 올리고 CACHE 이름도 바꿔 주세요. (tools/check-versions.mjs 로 검사)
   - 페이지(화면 주소)는 인터넷을 먼저 확인하되 4초 안에 답이 없으면 저장본으로 엽니다. */
const CACHE = 'min-works-v142-documents';
const FONT_CACHE = 'min-works-fonts-v1';
const CORE = [
  './formal-letter.js?v=letters114',
  './formal-letter.css?v=v134',
  './company-start.js?v=mobile115',
  './employee-account.js?v=login105',
  './employee-account.css?v=polish118',
  './push-notifications.js?v=save103',
  './push-notifications.css?v=polish118',
  './storage-buy-guide.css?v=v134',
  './qa-assistant.css?v=v134',
  './qa-assistant.js?v=qa128',
  './guide-current.css?v=v134',
  './guide-current.js?v=qa129',
  './vendor-integration.js?v=v134',
  './schedule-integration.js?v=v134',
  './mobile-controls.js?v=weather108',
  './',
  './device-session.js?v=63',
  './mobile-update.css?v=v134',
  './index.html?v=v142',
  './app-latest.css?v=v137',
  './ui-foundation.css?v=v134',
  './ui-modern.css?v=v140',
  './ui-linear.css?v=v134',
  './report-draft-store.js?v=resume116',
  './report-update.js?v=v141',
  './report-update.css?v=v134',
  './daily-split.js?v=v134',
  './daily-split.css?v=v134',
  './documents-update.js?v=mobile112',
  './documents-update.css?v=v134',
  './navigation-refresh.js?v=letters114',
  './home-board.css?v=v137',
  './home-board.js?v=v134',
  './scroll-line.css?v=v135',
  './scroll-line.js?v=v135',
  './plan-theme.css?v=v135',
  './schedule-share.js?v=v134',
  './app-latest.js?v=v142',
  './issue-owner-sync.js?v=issues22',
  './patch-notes-current.js?v=v142',
  './my-signature.js?v=sign122',
  './qa-board.js?v=patch130',
  './qa-board.css?v=v134',
  './ui-experience.js?v=v136',
  './manifest.webmanifest?v=v138',
  './reader-admin.js?v=v140',
  './safety-engine.js?v=v142',
  './safety-enhancements.js?v=safety124',
  './safety-forms.css?v=v134',
  './safety-native.js?v=v142',
  './safety-native.css?v=v142',
  './assets/icons/min-works-badge-96.png',
  './assets/icons/min-works-building-180.png',
  './assets/icons/min-works-building-192.png',
  './assets/icons/min-works-building-512.png',
  './assets/icons/min-works-building-maskable-512.png',
  './fonts.css?v=polish118',
  './ui-polish.css?v=polish118',
  './frame-autoheight.js?v=sched119',
  './assets/fonts/Chulseokbu-L.woff2',
  './assets/fonts/Chulseokbu-B.woff2',
  './assets/fonts/Mattone-Regular.woff2',
  './assets/fonts/Pretendard-KR-subset.woff2',
  './assets/fonts/MaterialSymbolsRounded.woff2'
];
const OPTIONAL = [
  './form-plan.css?v=v134',
  './assets/min-communication-logo.png',
  './training-print.js?v=field109',
  './document-forms.html?doc=hot-work-permit&v=v142',
  './photo-ledger-theme.css?v=v134',
  './vendor-directory.html?v=v134',
  './vendor-directory.js?v=region106',
  './schedule-tool.html?v=v134',
  './plus-icon-building-180.png',
  './plus-icon-building-192.png',
  './plus-icon-building-512.png',
  './plus-icon-building-maskable-512.png',
  './assets/share-min-works-building.png',
  './assets/share-min-works-plus-building.png',
  './reader.html',
  './reader.js?v=v134',
  './reader.css?v=v134',
  './reader.webmanifest?v=v138',
  './plus-auth.js?v=v138',
  './plus-auth.css?v=v136',
  './plus-opening.js?v=v136',
  './plus-theme.css?v=v140',
  './plus-icon-building.svg',
  './document-forms.html?v=v142',
  './document-forms.js?v=v142',
  './document-forms.css?v=v134',
  './document-tool-theme.css?v=v134',
  './new-hire-print.html?v=v134',
  './worker-pledge-print.html?v=v134',
  './ppe-print.html?v=v134',
  './tbm-tool.html?v=v134',
  './risk-tool.html?v=v142',
  './photo-ledger-pro-v1.html?v=v142'
];
const ASSETS = CORE.concat(OPTIONAL);
const NAV_TIMEOUT = 4000;
const fresh = url => new Request(url, {cache:'reload'});

self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(CORE.map(fresh));
  await Promise.allSettled(OPTIONAL.map(url => cache.add(fresh(url))));
  await self.skipWaiting();
})()));

self.addEventListener('activate', event => event.waitUntil(
  caches.keys()
    .then(keys => Promise.all(keys.filter(key => key.startsWith('min-works-v') && key !== CACHE).map(key => caches.delete(key))))
    .then(() => self.clients.claim())
));

const isVersioned = url => url.searchParams.has('v') || url.pathname.startsWith('/min-works/assets/');

async function putIfOk(request, response) {
  if (response && response.ok) { const cache = await caches.open(CACHE); await cache.put(request, response.clone()); }
  return response;
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  return putIfOk(request, await fetch(request));
}

async function networkFirst(request, isPage) {
  const network = fetch(request, isPage ? {cache:'no-cache'} : undefined).then(response => putIfOk(request, response));
  network.catch(() => {}); // 저장본으로 이미 응답한 뒤 실패해도 오류를 남기지 않습니다.
  const timeout = new Promise(resolve => setTimeout(resolve, NAV_TIMEOUT, null));
  try {
    const first = isPage ? await Promise.race([network, timeout]) : await network;
    if (first) return first;
  } catch (error) { /* 아래에서 저장본을 찾습니다. */ }
  const cached = await caches.match(request, {ignoreSearch:isPage});
  if (cached) return cached;
  if (isPage) {
    const page = await caches.match(new URL(request.url).pathname.endsWith('/reader.html') ? './reader.html' : './index.html?v=v142');
    if (page) return page;
  }
  return network; // 저장본도 없으면 늦더라도 인터넷 응답을 기다립니다.
}

async function fontCache(request) {
  const cache = await caches.open(FONT_CACHE);
  const cached = await cache.match(request);
  const update = fetch(request).then(response => { if (response.ok || response.type === 'opaque') cache.put(request, response.clone()); return response; });
  return cached || update;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') { event.respondWith(fontCache(request)); return; }
  if (url.origin !== self.location.origin) return;
  const isPage = request.mode === 'navigate';
  event.respondWith(!isPage && isVersioned(url) ? cacheFirst(request) : networkFirst(request, isPage));
});
