(()=>{'use strict';
const API='https://min-works-api.forjaejun.workers.dev';
const SESSION_KEY='minWorksSessionV1';
const $=selector=>document.querySelector(selector);
const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const dayFormat=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'});
function day(offset=0){
  const parts=Object.fromEntries(dayFormat.formatToParts(new Date(Date.now()+offset*86400000)).map(part=>[part.type,part.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}
const safePhoto=src=>{try{const url=new URL(src,location.href);return /^data:image\/(png|jpeg|webp|gif);/i.test(src)||url.protocol==='https:'||url.origin===location.origin?src:''}catch{return''}};
const number=value=>Number.isFinite(Number(value))&&value!==null&&value!==''?Number(value):null;

const pushParams=new URL(location.href).searchParams;
let requestedReport=pushParams.get('report')||'';
const requestedDate=pushParams.get('date');
const isDate=value=>/^\d{4}-\d{2}-\d{2}$/.test(value)&&new Date(value+'T12:00:00Z').toJSON()?.slice(0,10)===value;
function quickSelection(preset){
  const date=day(preset==='yesterday'?-1:0);
  return {preset,from:date,to:date,site:'',basis:'registered'};
}
let selected=quickSelection('today');
if(requestedReport&&isDate(requestedDate)&&requestedDate!==selected.from){
  if(requestedDate===day(-1))selected=quickSelection('yesterday');
  else selected={from:requestedDate,to:requestedDate,site:'',basis:'registered'};
}
let groups=[],siteIndex=0,reportIndex=0,lastFingerprint='',inFlight=null,snapshot=null,loadedToken='';
let currentPhotos=[],photoIndex=0,suppressClickUntil=0,readTimer=null;
const dayReports=new Map();
const nav=$('nav');
nav.setAttribute('aria-label','공사일보 조회');
// The two published Plus entry pages can update at different times.
nav.querySelector('.active-site-summary')?.remove();
nav.insertAdjacentHTML('beforeend',`<button id="openReportSearch" type="button" aria-haspopup="dialog">기간·현장 검색</button>`);
$('#notice').insertAdjacentHTML('beforebegin',`
  <p id="readerSelection" class="reader-selection" aria-live="polite" hidden></p>
  <button id="openMissingSites" class="reader-missing" type="button" aria-haspopup="dialog" hidden>
    <span id="missingSiteCount"></span><span id="missingSitePreview"></span><span aria-hidden="true">›</span>
  </button>`);
$('main').insertAdjacentHTML('beforeend',`
  <dialog id="reportSearchDialog" class="reader-dialog" aria-labelledby="reportSearchTitle">
    <header><h2 id="reportSearchTitle">기간·현장 검색</h2><button id="closeReportSearch" type="button">닫기</button></header>
    <form id="reportSearchForm">
      <div class="reader-search-dates">
        <label>시작일<input id="reportFrom" type="date" required></label>
        <label>종료일<input id="reportTo" type="date" required></label>
      </div>
      <label>현장<select id="reportSite"><option value="">전체 현장</option></select></label>
      <p>일보에 적힌 작업일로 검색해요.</p>
      <p id="reportSearchError" role="alert"></p>
      <button class="reader-search-submit" type="submit">검색</button>
    </form>
  </dialog>
  <dialog id="missingSitesDialog" class="reader-dialog" aria-labelledby="missingSitesTitle">
    <header><h2 id="missingSitesTitle">일보 미등록 현장</h2><button id="closeMissingSites" type="button">닫기</button></header>
    <p id="missingSitesPeriod"></p>
    <ul id="missingSiteList"></ul>
  </dialog>`);
const searchDialog=$('#reportSearchDialog'),missingDialog=$('#missingSitesDialog');
const siteSelect=$('#reportSite'),fromInput=$('#reportFrom'),toInput=$('#reportTo');

const dateRange=({from,to})=>from===to?from:`${from} ~ ${to}`;
function updateSelection(result){
  for(const name of ['today','yesterday']){
    const button=$('#'+name),active=selected.preset===name;
    button.classList.toggle('selected',active);
    button.setAttribute('aria-pressed',String(active));
  }
  $('#openReportSearch').classList.toggle('selected',selected.basis==='work');
  $('#summaryLabel').textContent=selected.preset==='today'?'오늘 올라온 공사일보':selected.preset==='yesterday'?'전일 올라온 공사일보':'공사일보 조회 결과';
  const summary=$('#readerSelection');
  summary.hidden=!!selected.preset;
  if(!summary.hidden){
    const basis=selected.basis==='work'?'작업일':'등록일';
    summary.textContent=`${basis} ${dateRange(selected)} · ${selected.site||'전체 현장'}${result?' · '+result.reports.length+'건':''}`;
  }
}
function updateSiteOptions(sites){
  const value=siteSelect.value;
  const names=value&&!sites.includes(value)?[value,...sites]:sites;
  if(siteSelect.options.length===names.length+1&&names.every((name,index)=>siteSelect.options[index+1].value===name))return;
  siteSelect.replaceChildren(new Option('전체 현장',''),...names.map(name=>new Option(name,name)));
  siteSelect.value=value;
}
function showMissing(data){
  const missing=data.missingSites;
  const remaining=missing.length-2;
  const preview=missing.slice(0,2).join(' · ');
  $('#missingSiteCount').textContent=`일보 미등록 ${missing.length}곳`;
  $('#missingSitePreview').textContent=preview?(preview+(remaining>0?` 외 ${remaining}곳`:'')):(data.trackedSiteCount?'대상 현장 모두 등록':'해당 기간 대상 현장 없음');
  $('#missingSitesPeriod').textContent=`작업일 ${dateRange(selected)} 기준 · 대상 ${data.trackedSiteCount}곳 중 ${missing.length}곳 미등록`;
  const names=missing.length?missing:[data.trackedSiteCount?'대상 현장 모두 등록됐어요.':'해당 기간에 공사 중인 현장이 없어요.'];
  $('#missingSiteList').replaceChildren(...names.map(name=>{const item=document.createElement('li');item.textContent=name;return item}));
  $('#openMissingSites').classList.toggle('has-missing',missing.length>0);
  $('#openMissingSites').hidden=false;
}

const previewUrls=new Map();
const previewDb=new Promise(resolve=>{
  if(!('indexedDB' in window))return resolve(null);
  const request=indexedDB.open('minworks-plus-photo-previews-v1',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('photos');
  request.onsuccess=()=>{const db=request.result;resolve(db);const cursor=db.transaction('photos','readwrite').objectStore('photos').openCursor();cursor.onsuccess=()=>{const row=cursor.result;if(!row)return;if(Date.now()-row.value.savedAt>3*86400000)row.delete();row.continue()}};request.onerror=()=>resolve(null);
});
async function cachedPreview(src){
  if(previewUrls.has(src))return previewUrls.get(src);
  const db=await previewDb;if(!db)return null;
  return new Promise(resolve=>{const request=db.transaction('photos','readonly').objectStore('photos').get(src);request.onsuccess=()=>{const entry=request.result;if(!entry?.blob||Date.now()-entry.savedAt>3*86400000)return resolve(null);const url=URL.createObjectURL(entry.blob);previewUrls.set(src,url);resolve(url)};request.onerror=()=>resolve(null)});
}
async function cachePreview(src,image){
  if(!image.naturalWidth||image.naturalWidth<=1080)return;
  try{
    const db=await previewDb;if(!db)return;
    const scale=Math.min(1,1080/Math.max(image.naturalWidth,image.naturalHeight));
    const canvas=document.createElement('canvas');canvas.width=Math.round(image.naturalWidth*scale);canvas.height=Math.round(image.naturalHeight*scale);
    canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.68));if(!blob)return;
    db.transaction('photos','readwrite').objectStore('photos').put({blob,savedAt:Date.now()},src);
  }catch{} // Signed images without canvas permission still display normally.
}
async function hydrateThumb(image,src){
  const tile=image.parentElement;
  image.addEventListener('load',()=>{tile.classList.remove('is-loading','is-error')});
  image.addEventListener('error',()=>{
    if(image.src.startsWith('blob:')&&!image.dataset.fallback){image.dataset.fallback='1';image.src=src;return}
    tile.classList.remove('is-loading');tile.classList.add('is-error');
  });
  const cached=await cachedPreview(src);if(!image.isConnected)return;
  if(cached){image.src=cached;return}
  try{
    const response=await fetch(src,{cache:'no-store'});if(!response.ok)throw Error('preview unavailable');
    const blobUrl=URL.createObjectURL(await response.blob());
    if(!image.isConnected){URL.revokeObjectURL(blobUrl);return}
    image.addEventListener('load',()=>{cachePreview(src,image).finally(()=>setTimeout(()=>URL.revokeObjectURL(blobUrl),60000))},{once:true});
    image.src=blobUrl;
  }catch{if(image.isConnected)image.src=src}
}

function scopeKey(){
  const token=localStorage.getItem(SESSION_KEY)||'guest';
  let hash=2166136261;
  for(let i=0;i<token.length;i++)hash=Math.imul(hash^token.charCodeAt(i),16777619);
  return 'minworks-plus-seen-v1-'+(hash>>>0).toString(36);
}
let seenScope=scopeKey();
function readSeen(){try{return new Set(JSON.parse(localStorage.getItem(seenScope)||'[]'))}catch{return new Set()}}
let seen=readSeen();
function syncSeenScope(){const next=scopeKey();if(next!==seenScope){seenScope=next;seen=readSeen()}}
function reportKey(report){return [report.id||[report.site,report.reportDate,report.author,report.time].join(':'),report.createdAt||report.reportDate||''].join('|')}
function saveSeen(){try{localStorage.setItem(seenScope,JSON.stringify([...seen].slice(-1500)))}catch{}}
function unread(date){return (dayReports.get(date)||[]).filter(report=>!seen.has(reportKey(report))).length}
function pruneHistory(){
  const allowed=new Set([day(),day(-1)]);
  for(const date of dayReports.keys())if(!allowed.has(date))dayReports.delete(date);
  const visibleKeys=new Set([...dayReports.values()].flatMap(reports=>reports.map(reportKey)));
  const retained=new Set([...seen].filter(key=>visibleKeys.has(key)));
  if(retained.size!==seen.size){seen=retained;saveSeen()}
}
function updateUnread(){
  for(const [date,badge] of [[day(),'#todayUnread'],[day(-1),'#yesterdayUnread']]){
    const count=unread(date),node=$(badge);
    node.hidden=!count;
    node.textContent=count?'+'+count:'';
    node.setAttribute('aria-label',count?`읽지 않은 공사일보 ${count}건`:'');
  }
}
const current=()=>groups[siteIndex]?.reports[reportIndex];
function markVisible(){
  clearTimeout(readTimer);
  const report=current(),date=selected;
  if(!report)return;
  const key=reportKey(report);
  readTimer=setTimeout(()=>{
    if(selected!==date||reportKey(current()||{})!==key||document.hidden||!window.MINWORKS_PLUS_READY)return;
    syncSeenScope();
    if(!seen.has(key)){seen.add(key);saveSeen();updateUnread()}
  },800);
}
function pager(){
  $('#pagePosition').textContent=groups.length?`${siteIndex+1} / ${groups.length} 현장`:'0 / 0 현장';
  $('#prevSite').disabled=siteIndex<=0;
  $('#nextSite').disabled=siteIndex>=groups.length-1;
  $('#swipeHint').textContent=groups.length>1?'좌우로 넘겨 현장 보기':'15초마다 자동 갱신';
}
function closePhotos(){if($('#photoDialog').open)$('#photoDialog').close();$('#largePhoto').removeAttribute('src');currentPhotos=[]}
function clear(){clearTimeout(readTimer);groups=[];siteIndex=reportIndex=0;lastFingerprint='';$('#reports').replaceChildren();closePhotos();pager()}
function processRows(processes){
  if(!processes?.length)return '<p class="process-empty">등록된 공정 정보가 없습니다.</p>';
  return processes.map(process=>{
    const cumulative=number(process.cumulative);
    return `<button type="button" class="process-row" aria-expanded="false" aria-label="${esc(`${process.name||'미등록'}, ${process.work||'작업내용 없음'}, 금일 ${number(process.today)??0}명, 누계 ${cumulative===null?'미입력':cumulative+'명'}`)}"><b>${esc(process.name||'미등록')}</b><span class="process-work">${esc(process.work||'작업내용 없음')}</span><strong>${number(process.today)??0}<small>명</small></strong><strong class="cumulative">${cumulative===null?'—':cumulative+'<small>명</small>'}</strong></button>`;
  }).join('');
}
// 본판은 '내일 할 일'을 특이사항 안에 표시를 달아 저장하므로 여기서 두 줄로 나눠 보여 줍니다.
function noteRows(text){
  const [note,...next]=String(text||'').split(/\n?\[내일 할 일\]\s*/);
  return [['특이사항',note.trim()],['내일 할 일',next.join(' ').trim()]].filter(([,value])=>value).map(([label,value])=>`<p class="report-note"><b>${label}</b> ${esc(value)}</p>`).join('');
}
function draw(direction=0){
  const report=current();pager();
  if(!report){$('#reports').innerHTML='<div class="empty"><b>조건에 맞는 일보가 없어요</b><span>기간이나 현장을 바꿔 조회해 보세요.</span></div>';return}
  const photos=(report.photos||[]).filter(photo=>safePhoto(photo.src));
  const progress=Math.min(100,Math.max(0,number(report.progress)??0));
  const group=groups[siteIndex];
  $('#reports').innerHTML=`<article class="report ${direction>0?'slide-next':direction<0?'slide-prev':''}" aria-label="${esc(report.site)} 공사일보">
    <div class="report-top"><div><span class="report-kicker ${groups.length>1?'swipe-guide':''}">${groups.length>1?'← 좌우로 스와이프해 다른 현장 보기 →':'DAILY REPORT'}</span><h2>${esc(report.site)}</h2></div><time>${esc(report.time||'')}</time></div>
    <div class="site-progress"><div><span>공정률</span><b>${progress}%</b><span class="today-total">금일 총인원 <strong>${number(report.totalPeople)??0}명</strong></span></div><div class="progress" role="progressbar" aria-label="현장 공정률" aria-valuenow="${progress}" aria-valuemin="0" aria-valuemax="100"><i style="width:${progress}%"></i></div></div>
    <div class="process-list" aria-label="공정별 작업내용과 인원"><div class="process-head"><span>공정</span><span>작업내용</span><span>금일</span><span>누계</span></div>${processRows(report.processes)}${noteRows(report.note)}</div>
    <div class="photos" aria-label="현장사진">${photos.slice(0,3).map((photo,index)=>`<button class="is-loading" data-photo="${index}" aria-label="${esc(report.site)} 사진 ${index+1} 보기"><img draggable="false" loading="${index?'lazy':'eager'}" decoding="async" ${index?'':'fetchpriority="high"'} data-source="${esc(safePhoto(photo.src))}" alt="현장사진 ${index+1}">${index===2&&photos.length>3?`<em>+${photos.length-2}</em>`:''}</button>`).join('')||'<small>등록된 사진 없음</small>'}</div>
    <div class="meta"><span>${esc(report.author||'작성자 미등록')}</span><span>작업일 ${esc(report.workDate||report.reportDate||'—')}</span></div>
    ${group.reports.length>1?`<div class="report-bottom"><select id="reportSelect" aria-label="이 현장의 일보 선택">${group.reports.map((item,index)=>`<option value="${index}" ${index===reportIndex?'selected':''}>${esc([item.workDate||item.reportDate,item.author,item.time].filter(Boolean).join(' · ')||`${index+1}번째 일보`)}</option>`).join('')}</select></div>`:''}
  </article>`;
  $('#reportSelect')?.addEventListener('change',event=>{reportIndex=Number(event.target.value);closePhotos();draw()});
  $('#reports').querySelectorAll('.process-row').forEach(row=>row.onclick=()=>{
    const expanded=row.getAttribute('aria-expanded')==='true';
    row.setAttribute('aria-expanded',String(!expanded));
  });
  $('#reports').querySelectorAll('[data-photo]').forEach(button=>button.onclick=()=>{
    currentPhotos=photos;photoIndex=Number(button.dataset.photo);showPhoto();$('#photoDialog').showModal();
  });
  $('#reports').querySelectorAll('.photos img').forEach(image=>hydrateThumb(image,image.dataset.source));
  markVisible();
}
function render(data){
  const oldSite=groups[siteIndex]?.key,oldKey=current()?reportKey(current()):null,bySite=new Map();
  for(const report of data.reports||[]){const key=report.site||'현장 미등록';if(!bySite.has(key))bySite.set(key,{key,reports:[]});bySite.get(key).reports.push(report)}
  groups=[...bySite.values()];
  siteIndex=Math.max(0,groups.findIndex(group=>group.key===oldSite));
  reportIndex=Math.max(0,groups[siteIndex]?.reports.findIndex(report=>reportKey(report)===oldKey)??0);
  if(requestedReport){const index=groups.findIndex(g=>g.reports.some(r=>r.id===requestedReport));if(index>=0){siteIndex=index;reportIndex=groups[index].reports.findIndex(r=>r.id===requestedReport)}else $('#notice').textContent='알림에 연결된 일보를 찾을 수 없어요.';requestedReport='';const u=new URL(location.href);u.searchParams.delete('report');u.searchParams.delete('date');history.replaceState(null,'',u)}
  draw();
  if($('#photoDialog').open){
    if(!current()||reportKey(current())!==oldKey)closePhotos();
    else{
      const src=currentPhotos[photoIndex]?.src;
      currentPhotos=(current().photos||[]).filter(photo=>safePhoto(photo.src));
      photoIndex=currentPhotos.findIndex(photo=>photo.src===src);
      if(photoIndex<0)closePhotos();else showPhoto();
    }
  }
}
function move(delta){const next=siteIndex+delta;if(next<0||next>=groups.length)return;siteIndex=next;reportIndex=0;closePhotos();draw(delta)}
async function showPhoto(){
  const src=safePhoto(currentPhotos[photoIndex]?.src||'');
  $('#largePhoto').removeAttribute('src');
  $('#photoCount').textContent=`${photoIndex+1} / ${currentPhotos.length}`;
  $('#prevPhoto').disabled=photoIndex===0;$('#nextPhoto').disabled=photoIndex===currentPhotos.length-1;
  const cached=await cachedPreview(src);if(currentPhotos[photoIndex]?.src===src&&$('#photoDialog').open)$('#largePhoto').src=cached||src;
}
async function load(){
  if(!window.MINWORKS_PLUS_READY)return;
  if(selected.preset){
    const todaySelection=quickSelection(selected.preset);
    if(selected.from!==todaySelection.from)return select(todaySelection);
  }
  const token=localStorage.getItem(SESSION_KEY);
  if(!token)return;
  if(inFlight?.selection===selected&&inFlight.token===token)return;
  inFlight?.controller.abort();
  if(loadedToken!==token){
    loadedToken=token;snapshot=null;dayReports.clear();syncSeenScope();updateUnread();
    siteSelect.value='';updateSiteOptions([]);
    if(searchDialog.open)searchDialog.close();
    updateSelection();showLoading();
  }
  const selection=selected;
  const controller=new AbortController();
  const request={selection,token,controller};
  const isCurrent=()=>request===inFlight&&selection===selected&&localStorage.getItem(SESSION_KEY)===token&&window.MINWORKS_PLUS_READY;
  inFlight=request;
  $('#refresh').disabled=true;
  const timeout=setTimeout(()=>controller.abort(),15000);
  try{
    const {from,to,site,basis}=selection;
    const params=new URLSearchParams({from,to,basis});
    if(site)params.set('site',site);
    if(snapshot){params.set('since',String(snapshot.version));params.set('asOf',snapshot.asOf)}
    const response=await fetch(API+'/daily-reader/search?'+params,{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:controller.signal});
    if(!isCurrent())return;
    if([401,403].includes(response.status)){
      if(searchDialog.open)searchDialog.close();
      if($('#photoDownloadDialog').open)$('#photoDownloadDialog').close();
      snapshot=null;showLoading();
      window.MINWORKS_PLUS_AUTH?.check();
      throw Error(response.status===403?'민웍스+ 이용 권한을 확인해 주세요.':'로그인이 만료됐어요. 다시 연결해 주세요.');
    }
    if(!response.ok)throw Error('일보를 불러오지 못했어요.');
    const data=await response.json();
    if(!isCurrent())return;
    $('#notice').textContent='';
    if(!data.unchanged){
      snapshot={version:data.version,asOf:data.asOf};
      for(const [date,reports] of Object.entries(data.recent))dayReports.set(date,reports);
      pruneHistory();updateUnread();
      updateSiteOptions(data.sites);showMissing(data);updateSelection(data);
      const fingerprint=JSON.stringify(data.reports);
      if(fingerprint!==lastFingerprint){render(data);lastFingerprint=fingerprint}
    }
    $('#sync').textContent=new Date().toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'})+' 갱신';
  }catch(error){
    if(isCurrent()){
      const message=error instanceof TypeError||controller.signal.aborted?'서버에 연결하지 못했어요.':error.message;
      $('#notice').textContent=message+(snapshot?' 마지막 조회 자료를 표시해요.':'');
      if(!snapshot)$('#reports').innerHTML='<div class="empty"><b>일보를 불러오지 못했어요</b><span>상단의 새로고침을 눌러 다시 시도해 주세요.</span></div>';
      $('#sync').textContent='연결 확인 필요';
    }
  }finally{
    clearTimeout(timeout);
    if(inFlight===request){inFlight=null;$('#refresh').disabled=false}
  }
}
function showLoading(){
  if(missingDialog.open)missingDialog.close();
  $('#openMissingSites').hidden=true;
  $('#notice').textContent='';
  $('#sync').textContent='일보 불러오는 중';
  clear();
  $('#reports').innerHTML='<div class="empty" role="status"><span>공사일보 불러오는 중…</span></div>';
}
function select(next){
  if(next.preset===selected.preset&&next.from===selected.from&&next.to===selected.to&&next.site===selected.site&&next.basis===selected.basis)return load();
  selected=next;snapshot=null;requestedReport='';
  updateSelection();showLoading();load();
}
$('#openReportSearch').onclick=()=>{
  fromInput.value=selected.from;toInput.value=selected.to;siteSelect.value=selected.site;
  $('#reportSearchError').textContent='';searchDialog.showModal();
};
$('#closeReportSearch').onclick=()=>searchDialog.close();
$('#openMissingSites').onclick=()=>missingDialog.showModal();
$('#closeMissingSites').onclick=()=>missingDialog.close();
$('#reportSearchForm').onsubmit=event=>{
  event.preventDefault();
  const from=fromInput.value,to=toInput.value,site=siteSelect.value;
  if(!isDate(from)||!isDate(to)||from>to){
    $('#reportSearchError').textContent='종료일을 시작일과 같거나 이후로 선택해 주세요.';
    toInput.focus();return;
  }
  searchDialog.close();select({from,to,site,basis:'work'});
};
const surface=$('#reports');
function attachSwipe(element,change,threshold){
  let start=null;
  const begin=(x,y)=>{start={x,y}};
  const end=(x,y)=>{
    if(!start)return;
    const dx=x-start.x,dy=y-start.y;start=null;
    if(Math.abs(dx)>=threshold&&Math.abs(dx)>Math.abs(dy)*1.25){suppressClickUntil=Date.now()+100;change(dx<0?1:-1)}
  };
  element.addEventListener('touchstart',event=>{if(event.touches.length!==1||event.target.closest('select'))return;begin(event.touches[0].clientX,event.touches[0].clientY)},{passive:true});
  element.addEventListener('touchmove',event=>{if(!start||event.touches.length!==1)return;const dx=event.touches[0].clientX-start.x,dy=event.touches[0].clientY-start.y;if(Math.abs(dx)>15&&Math.abs(dx)>Math.abs(dy)*1.2)event.preventDefault()},{passive:false});
  element.addEventListener('touchend',event=>{if(event.changedTouches.length)end(event.changedTouches[0].clientX,event.changedTouches[0].clientY)},{passive:true});
  element.addEventListener('touchcancel',()=>start=null,{passive:true});
  element.addEventListener('pointerdown',event=>{if(event.pointerType==='touch'||!event.isPrimary||event.button!==0||event.target.closest('select'))return;begin(event.clientX,event.clientY)});
  element.addEventListener('pointerup',event=>{if(event.pointerType!=='touch')end(event.clientX,event.clientY)});
  element.addEventListener('pointercancel',event=>{if(event.pointerType!=='touch')start=null});
}
attachSwipe(surface,delta=>move(delta),55);
surface.addEventListener('click',event=>{if(Date.now()<suppressClickUntil){event.preventDefault();event.stopImmediatePropagation()}},true);
surface.addEventListener('dragstart',event=>event.preventDefault());
surface.addEventListener('keydown',event=>{if(event.target.closest('select'))return;if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();move(event.key==='ArrowRight'?1:-1)}});
$('#prevSite').onclick=()=>move(-1);$('#nextSite').onclick=()=>move(1);
$('#today').onclick=()=>select(quickSelection('today'));$('#yesterday').onclick=()=>select(quickSelection('yesterday'));
$('#refresh').onclick=load;
$('#closePhoto').onclick=closePhotos;
$('#prevPhoto').onclick=()=>{if(photoIndex>0){photoIndex--;showPhoto()}};
$('#nextPhoto').onclick=()=>{if(photoIndex<currentPhotos.length-1){photoIndex++;showPhoto()}};
const downloadDialog=$('#photoDownloadDialog'),downloadStatus=$('#downloadStatus');
$('#downloadPhoto').onclick=()=>{downloadStatus.textContent='';downloadDialog.showModal()};
$('#cancelDownload').onclick=()=>downloadDialog.close();
const crcTable=Uint32Array.from({length:256},(_,index)=>{let value=index;for(let bit=0;bit<8;bit++)value=value&1?0xedb88320^(value>>>1):value>>>1;return value>>>0});
function crc32(bytes){let crc=-1;for(const byte of bytes)crc=crcTable[(crc^byte)&255]^(crc>>>8);return(crc^-1)>>>0}
function zipPhotos(files){
  const encoder=new TextEncoder(),parts=[],directory=[];let offset=0;
  for(const file of files){
    const name=encoder.encode(file.name),data=file.data,crc=crc32(data),header=new Uint8Array(30+name.length),view=new DataView(header.buffer);
    view.setUint32(0,0x04034b50,true);view.setUint16(4,20,true);view.setUint32(14,crc,true);view.setUint32(18,data.length,true);view.setUint32(22,data.length,true);view.setUint16(26,name.length,true);header.set(name,30);parts.push(header,data);
    const entry=new Uint8Array(46+name.length),central=new DataView(entry.buffer);
    central.setUint32(0,0x02014b50,true);central.setUint16(4,20,true);central.setUint16(6,20,true);central.setUint32(16,crc,true);central.setUint32(20,data.length,true);central.setUint32(24,data.length,true);central.setUint16(28,name.length,true);central.setUint32(42,offset,true);entry.set(name,46);directory.push(entry);offset+=header.length+data.length;
  }
  const end=new Uint8Array(22),view=new DataView(end.buffer);view.setUint32(0,0x06054b50,true);view.setUint16(8,files.length,true);view.setUint16(10,files.length,true);view.setUint32(12,directory.reduce((sum,entry)=>sum+entry.length,0),true);view.setUint32(16,offset,true);
  return new Blob([...parts,...directory,end],{type:'application/zip'});
}
async function photoFile(photo,index){
  const response=await fetch(safePhoto(photo.src),{cache:'no-store'});
  if(!response.ok)throw Error(`사진 ${index+1}을 불러오지 못했어요.`);
  const blob=await response.blob(),type=blob.type.split(';')[0],ext=type==='image/png'?'png':type==='image/webp'?'webp':type==='image/gif'?'gif':type==='image/svg+xml'?'svg':'jpg';
  return{name:`현장사진_${String(index+1).padStart(2,'0')}.${ext}`,data:new Uint8Array(await blob.arrayBuffer()),blob};
}
function saveBlob(blob,name){const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
async function downloadPhotos(all){
  const buttons=[$('#downloadCurrent'),$('#downloadAll')];buttons.forEach(button=>button.disabled=true);
  try{
    const indices=all?currentPhotos.map((_,index)=>index):[photoIndex];
    if(!indices.length)throw Error('저장할 사진이 없어요.');
    const files=[];
    for(const index of indices){downloadStatus.textContent=`사진 ${files.length+1} / ${indices.length} 준비 중`;files.push(await photoFile(currentPhotos[index],index))}
    if(all)saveBlob(zipPhotos(files),`민웍스_현장사진_${current()?.workDate||selected.from}.zip`);
    else saveBlob(files[0].blob,files[0].name);
    downloadDialog.close();
  }catch(error){downloadStatus.textContent=error.message||'사진 저장에 실패했어요. 다시 시도해 주세요.'}
  finally{buttons.forEach(button=>button.disabled=false)}
}
$('#downloadCurrent').onclick=()=>downloadPhotos(false);
$('#downloadAll').onclick=()=>downloadPhotos(true);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});
window.addEventListener('storage',event=>{if(event.key===SESSION_KEY){syncSeenScope();load()}else if(event.key===seenScope){seen=readSeen();updateUnread()}});
setInterval(()=>{if(!document.hidden)load()},15000);
window.addEventListener('minworks:plus-ready',load);
updateSelection();showLoading();load();

const photoStage=$('.photo-stage');
attachSwipe(photoStage,delta=>{const next=photoIndex+delta;if(next>=0&&next<currentPhotos.length){photoIndex=next;showPhoto()}},45);
photoStage.addEventListener('dragstart',event=>event.preventDefault());
$('#photoDialog').addEventListener('keydown',event=>{if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();const next=photoIndex+(event.key==='ArrowRight'?1:-1);if(next>=0&&next<currentPhotos.length){photoIndex=next;showPhoto()}}});
if('serviceWorker' in navigator&&!['localhost','127.0.0.1'].includes(location.hostname))navigator.serviceWorker.register(location.pathname.startsWith('/min-works-plus/')?'/min-works-plus/sw.js':'/min-works/sw.js',{updateViaCache:'none'}).catch(()=>{});
})();
