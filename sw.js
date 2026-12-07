importScripts('/min-works/push-sw.js?v=save103');
/* MIN WORKS 오프라인 저장(서비스워커)
   - CORE: 앱을 켜는 데 꼭 필요한 파일. 설치 때 받아 둡니다.
   - OPTIONAL: 서류 도구·플러스 화면 등. 설치 뒤 하나씩 받아 두고, 일부가 실패해도 설치는 성공합니다.
   - 주소에 ?v= 버전이 붙은 파일과 assets 폴더 파일은 저장본을 먼저 씁니다(현장 통신이 느려도 바로 열림).
     파일을 고치면 반드시 ?v= 값을 올리고 CACHE 이름도 바꿔 주세요. (tools/check-versions.mjs 로 검사)
   - 페이지(화면 주소)는 인터넷을 먼저 확인하되 4초 안에 답이 없으면 저장본으로 엽니다. */
const CACHE = 'min-works-v122-unitprice';
const FONT_CACHE = 'min-works-fonts-v1';
const CORE = [
  './formal-letter.js?v=letters114',
  './formal-letter.css?v=letters114',
  './company-start.js?v=mobile115',
  './employee-account.js?v=login105',
  './employee-account.css?v=polish118',
  './push-notifications.js?v=save103',
  './push-notifications.css?v=polish118',
  './storage-buy-guide.css?v=polish118',
  './qa-assistant.css?v=polish118',
  './qa-assistant.js?v=qa97',
  './guide-current.css?v=guide96',
  './guide-current.js?v=photo107',
  './vendor-integration.js?v=region106',
  './unit-price-integration.js?v=price122',
  './unit-price.html?v=price122',
  './unit-price.js?v=price122',
  './schedule-integration.js?v=sched119',
  './mobile-controls.js?v=weather108',
  './',
  './device-session.js?v=63',
  './mobile-update.css?v=polish118',
  './index.html?v=login104',
  './app-latest.css?v=polish118',
  './ui-foundation.css?v=polish118',
  './ui-modern.css?v=polish118',
  './ui-linear.css?v=polish118',
  './report-draft-store.js?v=resume116',
  './report-update.js?v=resume116',
  './report-update.css?v=polish118',
  './documents-update.js?v=mobile112',
  './documents-update.css?v=57',
  './navigation-refresh.js?v=price122',
  './app-latest.js?v=price122',
  './issue-owner-sync.js?v=issues22',
  './patch-notes-current.js?v=price122',
  './my-signature.js?v=sign121',
  './qa-board.js?v=qa97',
  './qa-board.css?v=qa97',
  './ui-experience.js?v=staff94',
  './manifest.webmanifest?v=design68',
  './reader-admin.js?v=66',
  './safety-engine.js?v=sign121',
  './safety-enhancements.js?v=ios113',
  './safety-forms.css?v=docs20',
  './safety-native.js?v=field109',
  './safety-native.css?v=polish118',
  './assets/icons/min-works-design-180.png',
  './assets/icons/min-works-design-192.png',
  './assets/icons/min-works-design-512.png',
  './assets/icons/min-works-design-maskable-512.png',
  './fonts.css?v=polish118',
  './ui-polish.css?v=polish118',
  './frame-autoheight.js?v=sched119',
  './assets/fonts/Pretendard-KR-subset.woff2',
  './assets/fonts/MaterialSymbolsRounded.woff2'
];
const OPTIONAL = [
  './training-print.js?v=field109',
  './document-forms.html?doc=hot-work-permit&v=field109',
  './photo-ledger-theme.css?v=photo107',
  './vendor-directory.html?v=region106',
  './vendor-directory.js?v=region106',
  './schedule-tool.html?v=sched119',
  './assets/fonts/Chulseokbu-L.woff2',
  './assets/fonts/Chulseokbu-B.woff2',
  './assets/fonts/Mattone-Regular.woff2',
  './plus-icon-design-180.png',
  './plus-icon-design-192.png',
  './plus-icon-design-512.png',
  './plus-icon-design-maskable-512.png',
  './assets/share-min-works.png',
  './assets/share-min-works-plus.png',
  './reader.html',
  './reader.js?v=plus117',
  './reader.css?v=polish118',
  './reader.webmanifest?v=design81',
  './plus-auth.js?v=mobile115',
  './plus-auth.css?v=polish118',
  './plus-opening.js?v=polish118',
  './plus-icon-design.svg',
  './document-forms.html?v=field109',
  './document-forms.js?v=field109',
  './document-forms.css?v=field109',
  './document-tool-theme.css?v=docs20',
  './new-hire-print.html?v=field109',
  './worker-pledge-print.html?v=field109',
  './ppe-print.html?v=field109',
  './tbm-tool.html?v=docs22',
  './risk-tool.html?v=field109',
  './photo-ledger-pro-v1.html?v=photo107'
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
    const page = await caches.match(new URL(request.url).pathname.endsWith('/reader.html') ? './reader.html' : './index.html?v=login104');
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
