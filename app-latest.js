/* Remove bundled placeholder markup only; preserve existing device data. */
(() => {
  document.querySelectorAll('.site-list .site-card,.site-table-row,.report-card,.issue-detail-card,.briefing-item,.home-event,#paymentPanel>.finance-row,#receivablePanel>.finance-row').forEach(node=>node.remove());
  document.querySelectorAll('#dailyForm>div:first-child select option,#issueSite option,#paymentSite option,#receivableSite option,.site-option').forEach(node=>node.remove());
  document.querySelectorAll('.daily-filter button:not(:first-child)').forEach(node=>node.remove());
  const current=document.getElementById('currentSiteName');if(current)current.textContent='등록된 현장 없음';
})();

/* v38 cloud snapshot bootstrap: apply the last server copy before event handlers are attached. */
(() => {
  try {
    const cached=window.minWorksInitialSnapshot || JSON.parse(localStorage.getItem('minWorksCloudSnapshotV1')||'null');
    window.minWorksAppliedSnapshot=cached;
    function storeSection(key,value){
      try{if(localStorage.getItem(key)!==value)localStorage.setItem(key,value);}
      catch{window.minWorksSectionStorageFull=true;}
    }
    const state=cached?.payload;if(!state)return;if(state.constructionReports&&!window.MIN_WORKS_TEST){for(const [key,value] of Object.entries(state.constructionReports)){if(['minworks-imports-v1','minworks-evaluations-v1','minworks-vendors-v1'].includes(key))storeSection(key,JSON.stringify(value))}}
    const parseNodes=html=>{const host=document.createElement('div');host.innerHTML=html||'';return [...host.children]};
    if(state.siteCards!=null){const host=document.querySelector('.site-list');if(host)host.replaceChildren(...parseNodes(state.siteCards))}
    if(state.siteRows!=null){const table=document.querySelector('.site-table');if(table){document.querySelectorAll('.site-table-row').forEach(node=>node.remove());parseNodes(state.siteRows).forEach(node=>table.appendChild(node))}}
    if(state.reports!=null){document.querySelectorAll('.report-card').forEach(node=>node.remove());const target=document.getElementById('todayReports');parseNodes(state.reports).forEach(node=>{try{node.reportProcesses=JSON.parse(node.dataset.cloudProcesses||'[]');node.reportPhotos=JSON.parse(node.dataset.cloudPhotos||'[]')}catch{}target?.appendChild(node)})}
    if(state.issues!=null){const host=document.querySelector('.issue-board');if(host)host.replaceChildren(...parseNodes(state.issues))}
    if(Array.isArray(state.safetyRecords))storeSection('SafetyRecordsV1',JSON.stringify(state.safetyRecords));
    if(Array.isArray(state.tbmReports))storeSection('minWorksTbmRecordsV1',JSON.stringify(state.tbmReports));
    if(Array.isArray(state.payments))storeSection('minWorksPlannedPaymentsV2',JSON.stringify(state.payments));
    if(Array.isArray(state.receivables))storeSection('minWorksReceivablesV2',JSON.stringify(state.receivables));
    if(state.vendorDirectory&&typeof state.vendorDirectory==='object')storeSection('minWorksVendorDirectoryV1',JSON.stringify(state.vendorDirectory));
    if(state.qaBoard&&typeof state.qaBoard==='object')storeSection('minWorksQaBoardV1',JSON.stringify(state.qaBoard));
    if(state.schedules&&typeof state.schedules==='object')storeSection('minWorksSchedulesV1',JSON.stringify(state.schedules));
    const names=[...document.querySelectorAll('.site-table-row')].map(row=>row.dataset.siteRow).filter(Boolean);
    ['#dailyForm>div:first-child select','#issueSite','#paymentSite','#receivableSite'].forEach(selector=>{const select=document.querySelector(selector);if(select){select.replaceChildren();names.forEach(name=>select.add(new Option(name,name)))}});
    const current=document.getElementById('currentSiteName');if(current&&names[0])current.textContent=names[0];
    window.MIN_WORKS_CLOUD_VERSION=Number(cached.version)||0;
  } catch(error) { console.warn('Cloud snapshot bootstrap skipped',error); }
})();

/* v40 shared company data and private Google Drive photo synchronization */
(() => {
  if(window.MIN_WORKS_TEST)return;
  'use strict';
  const API='https://min-works-api.forjaejun.workers.dev',TOKEN_KEY='minWorksSessionV1',CACHE_KEY='minWorksCloudSnapshotV1';
  let version=Number(window.MIN_WORKS_CLOUD_VERSION)||0,timer=null,started=false,saving=false,dirty=false;
  let baseline=window.minWorksAppliedSnapshot?.payload || {};
  const token=()=>localStorage.getItem(TOKEN_KEY)||'';
  const uploadedPhotos=new WeakMap();
  const saveProgress=(text,percent)=>window.dispatchEvent(new CustomEvent('minworks:save-progress',{detail:{text,percent}}));
  async function request(path,options={}){
    const headers={...(options.headers||{}),Authorization:`Bearer ${token()}`};if(options.json)headers['Content-Type']='application/json';
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),options.form?90000:25000);
    try{const response=await fetch(API+path,{method:options.method||'GET',headers,cache:'no-store',body:options.form||options.json&&JSON.stringify(options.json),signal:controller.signal});let data={};try{data=await response.json()}catch(error){if(controller.signal.aborted)throw error}return{response,data}}
    catch(error){if(controller.signal.aborted){const e=new Error(options.form?'사진 저장 응답이 늦습니다. 입력 내용은 유지되니 잠시 후 다시 등록해 주세요.':'회사 서버 응답이 늦습니다. 입력 내용은 유지됩니다.');e.code='SAVE_TIMEOUT';throw e}throw error}
    finally{clearTimeout(timeout)}
  }
  async function writeSnapshot(payload,baseVersion){
    saveProgress('일보 저장 중…',90);
    try{const result=await request('/company-state',{method:'PUT',json:{baseVersion,payload}});if(result.response.status>=500||(result.response.ok&&!Number.isFinite(result.data.version)))throw new Error(result.data.error||'서버 저장 결과를 확인하지 못했습니다.');return result}catch(error){
      // A lost response does not mean the write failed. Confirm before allowing a retry.
      saveProgress('저장 결과 확인 중…',96);
      try{const check=await request('/company-state');if(check.response.ok&&check.data.payload?.savedAt===payload.savedAt)return {response:check.response,data:{ok:true,version:check.data.version}}}catch{}
      throw error;
    }
  }
  function cleanOuter(node){
    const clone=node.cloneNode(true);
    clone.querySelectorAll('.site-record-actions,.report-record-actions,.record-edit-button,.record-delete-button,.card-check-summary,.report-pdf-action').forEach(item=>item.remove());
    clone.querySelectorAll('.site-manager,.recent-report-link,.owner-mark').forEach(item=>{
      item.textContent='';item.removeAttribute('disabled');item.removeAttribute('title');
    });
    clone.hidden=false;clone.removeAttribute('style');
    return clone.outerHTML;
  }
  function serializedReports(){
    return [...document.querySelectorAll('.report-card')]
      .sort((a,b)=>(b.dataset.reportDate||'').localeCompare(a.dataset.reportDate||'')||
        (b.dataset.createdAt||'').localeCompare(a.dataset.createdAt||'')||
        (a.dataset.recordId||'').localeCompare(b.dataset.recordId||''))
      .map(cleanOuter).join('');
  }
  function readArray(key){try{const value=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(value)?value:[]}catch{return[]}}
  const storedPhotos=photos=>photos.map(({src,type,size,id})=>({src,type,size,id}));
  async function recoverUploadedPhoto(id){
    const deadline=Date.now()+14000;
    do{
      const {response,data}=await request('/files/upload-status/'+id);
      if(response.status===404)return null;
      if(response.status===200 && data.id===id && data.url)return data;
      if(response.status!==202)throw Error(data.error||'사진 저장 상태를 확인하지 못했습니다.');
      saveProgress('앞서 올린 사진 확인 중…');
      await new Promise(resolve=>setTimeout(resolve,1400));
    }while(Date.now()<deadline);
    throw Error('이전 사진이 아직 서버에 저장 중입니다. 잠시 후 이어 올리기를 눌러주세요.');
  }
  async function uploadReportPhoto(photo,site){
    const file=photo.file;
    let data=uploadedPhotos.get(file);
    if(!data&&photo.uploadKey&&photo.attempted)data=await recoverUploadedPhoto(photo.uploadKey);
    if(!data){
      // Read restored file bytes before writing upload status, which can replace the IndexedDB Blob reference on WebKit.
      const bodyFile=photo.uploadKey?new File([await file.arrayBuffer()],file.name,{type:file.type,lastModified:file.lastModified}):file;
      if(photo.uploadKey)await window.MIN_WORKS_BATCH?.photoUploadStarted(photo.uploadKey);
      const form=new FormData();
      form.append('file',bodyFile,bodyFile.name);form.append('site',site);form.append('category','report');
      if(photo.uploadKey)form.append('uploadId',photo.uploadKey);
      const result=await request('/files',{method:'POST',form});
      if(result.data.pending&&photo.uploadKey){
        data=await recoverUploadedPhoto(photo.uploadKey);
        if(!data)throw Error('사진 저장을 완료하지 못했습니다. 이어 올리기를 눌러주세요.');
      }else{
        if(!result.response.ok)throw Error(result.data.error||'사진을 회사 저장소에 저장하지 못했습니다.');
        data=result.data;
      }
      if(!data.id||!data.url)throw Error('사진 저장 결과를 확인하지 못했습니다.');
      uploadedPhotos.set(file,data);
    }
    if(photo.uploadKey)await window.MIN_WORKS_BATCH?.photoUploadFinished(photo.uploadKey,data);
    return data;
  }
  async function uploadPendingPhotos(newCard){
    const cards=newCard?[newCard]:[...document.querySelectorAll('.report-card')],total=cards.reduce((n,c)=>n+(c.reportPhotos||[]).filter(p=>p.file instanceof File).length,0);let done=0;
    for(const card of cards){const photos=Array.isArray(card.reportPhotos)?card.reportPhotos:[];
      for(const photo of photos){if(!(photo.file instanceof File))continue;saveProgress('사진 저장 중…',10+Math.round(75*done/total));
        const data=await uploadReportPhoto(photo,card.dataset.site||'');
        if(!window.MIN_WORKS_TRANSACTION&&String(photo.src).startsWith('blob:'))URL.revokeObjectURL(photo.src);photo.src=data.url;photo.size=data.size;photo.id=data.id;delete photo.file;done++;saveProgress('사진 저장 중…',10+Math.round(75*done/total));
      }
      card.dataset.cloudProcesses=JSON.stringify(card.reportProcesses||[]);card.dataset.cloudPhotos=JSON.stringify(storedPhotos(photos));
    }
  }
  function capture(){document.querySelectorAll('.report-card').forEach(card=>{card.dataset.cloudProcesses=JSON.stringify(card.reportProcesses||[]);card.dataset.cloudPhotos=JSON.stringify(storedPhotos(card.reportPhotos||[]))});return{
    ...baseline,
    schedules:(()=>{try{return JSON.parse(localStorage.getItem('minWorksSchedulesV1')||'null')||undefined}catch{return undefined}})(),
    vendorDirectory:(()=>{try{return JSON.parse(localStorage.getItem('minWorksVendorDirectoryV1')||'null')||undefined}catch{return undefined}})(),
    siteCards:[...document.querySelectorAll('.site-list .site-card')].map(cleanOuter).join(''),
    siteRows:[...document.querySelectorAll('.site-table-row')].map(cleanOuter).join(''),
    reports:serializedReports(),
    issues:[...document.querySelectorAll('.issue-detail-card')].map(cleanOuter).join(''),
    constructionReports:Object.fromEntries(['minworks-imports-v1','minworks-evaluations-v1','minworks-vendors-v1'].map(key=>{try{return[key,JSON.parse(localStorage.getItem(key)||(key.includes('evaluations')?'{}':'[]'))]}catch{return[key,key.includes('evaluations')?{}:[]]}})),safetyRecords:readArray('SafetyRecordsV1'),tbmReports:readArray('minWorksTbmRecordsV1'),payments:readArray('minWorksPlannedPaymentsV2'),receivables:readArray('minWorksReceivablesV2'),qaBoard:(()=>{try{return JSON.parse(localStorage.getItem('minWorksQaBoardV1')||'{"posts":[],"plans":[]}')}catch{return{posts:[],plans:[]}}})(),savedAt:new Date().toISOString()
  }}
  function cache(payload,nextVersion){baseline=payload;try{localStorage.setItem(CACHE_KEY,JSON.stringify({version:nextVersion,payload}));}catch{/* The current session keeps the acknowledged server copy in memory. */}window.MIN_WORKS_CLOUD_VERSION=nextVersion;version=nextVersion}
  function isEditing(){if(document.querySelector('#lettersView.active') && ['letterMemo','letter-gemini','letter-pc'].some(id=>document.getElementById(id)?.value.trim()))return true;if(window.MIN_WORKS_VENDOR_DIRTY||window.MIN_WORKS_SAFETY_DIRTY||window.MIN_WORKS_REPORT_DIRTY||window.MIN_WORKS_TRANSACTION||window.MIN_WORKS_TBM_DIRTY)return true;/* 사진대지와 안전서류는 화면을 보는 동안만 작성 중으로 봅니다. */return !!document.querySelector('#documentsView.active #safetyEditor:not([hidden]) :is(#photoLedgerFrame,#riskToolFrame,#documentFormFrame),#documentsView.active #safetyEditor.safety-cost-editor:not([hidden]),.modal.show,.daily-editor:not([hidden]),.report-viewer.show:not(.docked),.issue-peek.show,.export-modal.show,.report-download-modal.show')}
  function offerUpdate(){
    if(document.getElementById('companyUpdateButton'))return;
    const button=document.createElement('button');
    button.id='companyUpdateButton';button.type='button';button.className='primary';
    button.textContent='최신 회사 자료 보기';
    button.style.cssText='position:fixed;bottom:calc(80px + env(safe-area-inset-bottom));right:16px;z-index:100';
    button.onclick=()=>{
      if(isEditing()||saving||dirty){notify('작성 중인 내용을 저장하거나 닫은 뒤 다시 눌러주세요.');return;}
      window.MIN_WORKS_RELOAD_COMPANY();
    };
    document.body.appendChild(button);
  }
  async function pull(showUpdate=true){
    const {response,data}=await request(showUpdate?`/company-state?since=${version}`:'/company-state');
    if(!response.ok||!Number.isInteger(data.version))throw new Error(data.error||'회사 자료를 불러오지 못했습니다.');
    if(data.unchanged)return data;
    if(showUpdate && data.version>version && !saving && !dirty && !isEditing()){
      const latest=data.payload;
      const otherKeys=new Set([...Object.keys(baseline),...Object.keys(latest||{})]);
      otherKeys.delete('reports');otherKeys.delete('savedAt');
      if(latest && [...otherKeys].every(key=>!differs(latest[key],baseline[key]))){
        if(latest.reports!==baseline.reports){
          const host=document.createElement('div');
          host.innerHTML=latest.reports||'';
          const target=document.getElementById('todayReports');
          if(!target){offerUpdate();return data;}
          const reports=[...host.children];
          for(const card of reports){
            card.reportProcesses=JSON.parse(card.dataset.cloudProcesses||'[]');
            card.reportPhotos=JSON.parse(card.dataset.cloudPhotos||'[]');
            attachReportCard(card);
          }
          document.querySelectorAll('.report-card').forEach(node=>node.remove());
          target.append(...reports);
          window.MIN_WORKS_BATCH.refresh();
          rendered.reports=serializedReports();
        }
        cache(latest,data.version);
        document.getElementById('companyUpdateButton')?.remove();
      }else offerUpdate();
    }else if(showUpdate && data.version===0 && version>0)offerUpdate();
    return data;
  }
  async function insertReport(card){
    const report={
      id:card.dataset.recordId, site:card.dataset.site, reportDate:card.dataset.reportDate,
      createdAt:card.dataset.createdAt, note:card.dataset.note,
      processes:card.reportProcesses.map(({name,today,work})=>({name,today,work})),
      photos:card.reportPhotos.map(({id,type})=>({id,type}))
    };
    saveProgress('일보 저장 중…',90);
    const send=()=>request('/daily-reports',{method:'POST',json:report});
    let result;
    try{result=await send();}
    catch(error){
      // The same report number lets the server confirm a write whose response was lost.
      if(!(error instanceof TypeError)&&error.code!=='SAVE_TIMEOUT')throw error;
    }
    if(!result||result.response.status>=500||(result.response.ok&&result.data.reportId!==report.id)){
      saveProgress('저장 결과 확인 중…',96);
      result=await send();
    }
    const {response,data}=result;
    if(!response.ok||data.reportId!==report.id||!Number.isInteger(data.version)){
      throw Error(data.error||'일보 저장 결과를 확인하지 못했습니다. 같은 내용으로 다시 등록해 주세요.');
    }
    if(typeof data.reportHtml==='string'){
      const template=document.createElement('template');
      template.innerHTML=data.reportHtml;
      const saved=template.content.firstElementChild;
      if(saved?.dataset.recordId===report.id){
        Object.assign(card.dataset,saved.dataset);
        card.reportProcesses=JSON.parse(saved.dataset.cloudProcesses);
        card.reportPhotos=JSON.parse(saved.dataset.cloudPhotos);
      }
      if(data.fromVersion===version){
        cache({...baseline,reports:(baseline.reports||'')+data.reportHtml,savedAt:data.savedAt},data.version);
        return;
      }
    }
    if(data.version!==version)offerUpdate();
  }
  function differs(a,b){return JSON.stringify(a)!==JSON.stringify(b);}
  async function save(explicit=false,newCard=null){
    if(saving||(!explicit&&window.MIN_WORKS_TRANSACTION))return;
    if(!token()){if(explicit)throw Error('로그인이 필요합니다.');return;}
    clearTimeout(timer);
    const pendingChanges=dirty;
    saving=true;dirty=false;
    try{
      await uploadPendingPhotos(newCard);
      if(!explicit&&window.MIN_WORKS_TRANSACTION)return;
      if(newCard){
        await insertReport(newCard);
        rendered.reports=serializedReports();
        if(pendingChanges)dirty=true;
      }else{
        if(window.minWorksSectionStorageFull){
          if(explicit)throw Error('기기의 임시 보관 공간이 부족해 회사 자료를 안전하게 갱신할 수 없습니다.');
          return;
        }
        const local=capture();
        const changes=Object.keys(local).filter(key=>key!=='savedAt' && (!version||differs(local[key],rendered[key])));
        if(!changes.length)return;
        const patch=Object.fromEntries(changes.map(key=>[key,local[key]]));
        let next={...baseline,...patch,savedAt:local.savedAt};
        let result=await writeSnapshot(next,version);
        let usedLatest=false;
        if(result.response.status===409){
          const latest=await pull(false);
          offerUpdate();
          if(changes.some(key=>differs(baseline[key],latest.payload?.[key]) && differs(patch[key],latest.payload?.[key])))
            throw Error('같은 자료가 다른 기기에서 수정됐습니다. 작성 내용은 유지됩니다. 최신 자료를 확인해 주세요.');
          next={...latest.payload,...patch,savedAt:local.savedAt};
          result=await writeSnapshot(next,latest.version);
          usedLatest=true;
        }
        if(!result.response.ok)throw Error(result.data.error||'회사 자료를 저장하지 못했습니다.');
        if(!usedLatest)cache(next,result.data.version);
        rendered=local;
      }
      try{window.refreshMinWorksStorage?.();}catch(error){console.warn('Storage display refresh failed',error);}
    }catch(error){
      if(explicit)throw error;
      notify(error.message);
    }finally{
      saving=false;
      if(dirty)timer=setTimeout(save,3000);
    }
  }
  function queue(){if(window.MIN_WORKS_TRANSACTION)return;if(!started||document.body.classList.contains('auth-pending'))return;dirty=true;if(saving)return;clearTimeout(timer);timer=setTimeout(save,900)}
  // 새로고침 버튼: 서버에서 새 자료를 받습니다. 'latest' 반영됨, 'offer' 최신 자료 보기 버튼 표시, 'busy' 작성·저장 중
  async function refreshNow(){
    if(!started)await init();
    while(polling)await new Promise(r=>setTimeout(r,100));
    if(isEditing()||saving||dirty)return 'busy';
    polling=true;
    try{await pull(true);}finally{polling=false;}
    return document.getElementById('companyUpdateButton')?'offer':'latest';
  }
  window.MIN_WORKS_CLOUD={refresh:refreshNow,saveNow:async(newCard=null)=>{if(!started)await init();const until=Date.now()+30000;if(saving)saveProgress('이전 저장 완료 기다리는 중…');while(saving){if(Date.now()>until)throw new Error("이전 저장을 기다리는 중입니다. 잠시 뒤 다시 저장하세요.");await new Promise(r=>setTimeout(r,100));}return save(true,newCard);},hasSaved:async(key,value)=>{const {response,data}=await request('/company-state');if(!response.ok)throw Error(data.error||'저장 결과를 확인하지 못했습니다.');return !differs(data.payload?.[key],value);}};
  window.addEventListener('minworks:qa-changed',queue);
  let polling=false;
  async function poll(){
    if(document.hidden||isEditing()||saving||dirty||polling||!token())return;
    polling=true;
    try{await pull(true);}catch{/* A later check can recover without disturbing the current screen. */}
    finally{polling=false;}
  }
  function startObservers(){
    if(started)return;
    started=true;
    ['.site-list','.site-table','#dailyListScreen','#issuesView','#mwPaymentList','#mwReceivableList'].forEach(selector=>{
      const node=document.querySelector(selector);
      if(node)new MutationObserver(queue).observe(node,{childList:true,subtree:true,attributes:true,attributeFilter:['data-progress','data-status','data-comments','data-due','data-checks','data-issue-owner']});
    });
    document.addEventListener('click',event=>{
      if(event.target.closest('#savePayment,#saveReceivable,#mwSavePayment,#mwSaveReceivable,#saveIssue,#saveIssueOwnerChange,#createSite,#deleteIssue,#toggleIssueStatus,#addIssueComment,[data-site-edit],[data-site-delete],.record-edit-button,.record-delete-button'))setTimeout(queue,100);
    });
    document.addEventListener('visibilitychange',poll);
    window.addEventListener('online',poll);
    setInterval(poll,15000);
  }
  let connecting, rendered;
  function init(){
    if(started)return Promise.resolve();
    if(!token())return Promise.reject(Error('로그인이 필요합니다.'));
    if(!connecting)connecting=(async()=>{
      const remote=window.minWorksInitialSnapshot || await pull(false);
      if(remote.version!==version){
        // A new login or recovered offline session must hydrate the full screen first.
        if(!isEditing() && !window.minWorksBootHadToken){window.MIN_WORKS_RELOAD_COMPANY();throw Error('최신 회사 자료를 여는 중입니다.');}
        offerUpdate();
      }
      rendered=capture();
      window.minWorksInitialSnapshot=null;window.minWorksAppliedSnapshot=null;
      startObservers();
      if(remote.version===0 && version===0)queue();
      window.refreshMinWorksStorage?.();
    })().finally(()=>{connecting=null;});
    return connecting;
  }
  document.addEventListener('minworks:user-ready',()=>init().catch(error=>notify(error.message)));window.addEventListener('minworks:reports-changed',queue);
})();

/* SOURCE: app.js */
const views = document.querySelectorAll('.view');
const navButtons = document.querySelectorAll('[data-view]');
const titles = {dashboard:'좋은 아침입니다',sites:'현장관리',daily:'공사일보',documents:'현장서류',finance:'공사보고·분석',vendors:'협력업체',letters:'공문다듬기',issues:'이슈 관리',calendar:'회사 일정',settings:'사용자 설정',help:'앱 사용법',patch:'패치노트',qa:'버그·개선 Q&A',storage:'저장공간 정리'};
function currentSiteNames(){return [...new Set([...document.querySelectorAll('.site-table-row')].map(row=>row.dataset.siteRow?.trim()).filter(Boolean))]}
function syncOperationalSiteOptions(){
  const names=currentSiteNames(),selectors=['#dailyForm>div:first-child select','#issueSite','#paymentSite','#receivableSite','#mwPaymentSite','#mwReceivableSite'];
  selectors.forEach(selector=>{const select=document.querySelector(selector);if(!select)return;const previous=select.value;select.replaceChildren(...names.map(name=>new Option(name,name)));if(names.includes(previous))select.value=previous;if(!names.length){const option=new Option('등록된 현장이 없습니다.','');option.disabled=true;option.selected=true;select.add(option)}});
  const current=document.getElementById('currentSiteName');if(current)current.textContent=names[0]||'등록된 현장 없음';
  window.rebuildMinWorksReportFilters?.();
}
window.syncOperationalSiteOptions=syncOperationalSiteOptions;
syncOperationalSiteOptions();
const operationalSiteTable=document.querySelector('.site-table');
function showView(name){if(name==='risk')name='documents';if(window.MIN_WORKS_REPORT_DIRTY&&document.getElementById('financeView')?.classList.contains('active')&&name!=='finance'){if(!confirm('작성 중인 공사보고서 내용이 있습니다. 화면을 이동할까요?'))return;}document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id===name+'View'));document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===name));document.getElementById('pageTitle').textContent=titles[name]||'MIN WORKS';window.scrollTo({top:0,behavior:'smooth'});}

// 서울 시간 기준 인사말
function updateGreeting(){
  const hour=Number(new Intl.DateTimeFormat('ko-KR',{hour:'2-digit',hour12:false,timeZone:'Asia/Seoul'}).format(new Date()).replace('시','').trim());
  let greeting='좋은 아침입니다',message='오늘도 안전하게 현장 시작하세요.';
  if(hour>=12&&hour<18){greeting='좋은 오후입니다';message='진행 중인 현장과 오후 일정을 확인해보세요.'}
  else if(hour>=18||hour<5){greeting='오늘도 수고하셨습니다';message='공사일보와 남은 이슈를 확인해보세요.'}
  const userName=window.MIN_WORKS_USER?.name?.replace(/\s/g,'');titles.dashboard=userName?`${greeting}, ${userName}님`:greeting;if(document.getElementById('dashboardView').classList.contains('active'))document.getElementById('pageTitle').textContent=titles.dashboard;
  document.getElementById('greetingMessage').textContent=message;
}
updateGreeting();
navButtons.forEach(b=>b.addEventListener('click',()=>showView(b.dataset.view)));
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.go)));
document.getElementById('writeDaily').addEventListener('click',()=>{showView('daily');openDailyEditor()});
const toast=document.getElementById('toast');
function notify(message){toast.textContent=message;toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),2200)}
document.querySelectorAll('.task input').forEach(input=>input.addEventListener('change',()=>notify(input.checked?'업무를 완료 처리했습니다.':'완료를 취소했습니다.')));
const dailyListScreen=document.getElementById('dailyListScreen'),dailyEditor=document.getElementById('dailyEditor');
function openDailyEditor(){dailyListScreen.hidden=true;dailyEditor.hidden=false;document.getElementById('openDailyEditor').style.display='none';restoreDailyDraft();window.MIN_WORKS_BATCH?.editorOpened();const dateInput=document.querySelector('#dailyForm input[type=date]');if(dateInput&&!dateInput.value){const now=new Date(),local=new Date(now.getTime()-now.getTimezoneOffset()*60000);dateInput.value=local.toISOString().slice(0,10)}updateCumulativePeople();window.scrollTo({top:0,behavior:'smooth'})}
function closeDailyEditor(){window.MIN_WORKS_BATCH?.saveDraft();dailyEditor.hidden=true;dailyListScreen.hidden=false;document.getElementById('openDailyEditor').style.display='flex';window.scrollTo({top:0,behavior:'smooth'})}
document.getElementById('openDailyEditor').addEventListener('click',openDailyEditor);
document.getElementById('closeDailyEditor').addEventListener('click',closeDailyEditor);
const workProcessOptions=['철거','제작가구','경량공사','금속','샷시','수장','도장','목공','석공','습식','미장','방수','준공청소','청소','용역','유리','인조석','조경(생화)','조경(조화)','큐비클','타일','필름','사인','전기','통신','전기통신','소방전기','소방','기계설비','위생설비','공조설비','에어컨','가설','폐기물','이동식가구','매트','건축','토목','잡철물','어닝','디지털사이니지','방송','영상','DID','살균','조형','DP'];
function createProcessSelect(value=''){
  const input=document.createElement('input');input.className='process-name';input.setAttribute('aria-label','공정 선택 또는 직접 입력');input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-expanded','false');input.setAttribute('aria-controls','workProcessSuggestions');input.placeholder='공정 선택 또는 직접 입력';input.autocomplete='off';input.value=value;return input;
}
function addCumulativeField(row){
  if(row.querySelector('.cumulative-people'))return;
  const label=document.createElement('label');label.className='cumulative-field';label.innerHTML='<span>누계인원</span><input class="cumulative-people" type="number" value="0" readonly tabindex="-1"><i>명</i>';
  row.insertBefore(label,row.children[2]||null);
}
function cardProcessEntries(card){
  if(Array.isArray(card.reportProcesses))return card.reportProcesses;
  const summary=card.querySelector('p')?.textContent||'';const entries=[];
  summary.replace(/([^·]+?)\s+(\d+)명/g,(_,name,count)=>{const clean=name.trim();if(workProcessOptions.includes(clean)||clean==="경량")entries.push({name:clean,today:Number(count)||0})});
  return entries;
}
function updateCumulativePeople(){if(window.MIN_WORKS_BATCH)return window.MIN_WORKS_BATCH.updateCumulative();
  const form=document.getElementById('dailyForm');if(!form)return;
  const site=form.querySelector('select')?.value.replace(' 학생식당','')||'';const date=form.querySelector('input[type=date]')?.value||'';
  document.querySelectorAll('#processRows .process-row').forEach(row=>{
    const process=row.querySelector('.process-name')?.value||'';const today=Number(row.querySelector('input[type=number]:not(.cumulative-people)')?.value)||0;
    const previous=[...document.querySelectorAll('.report-card')].filter(card=>card.dataset.site===site&&card.dataset.reportDate&&card.dataset.reportDate<date).reduce((total,card)=>total+cardProcessEntries(card).filter(item=>item.name===process).reduce((sum,item)=>sum+(Number(item.today)||0),0),0);
    const cumulative=row.querySelector('.cumulative-people');if(cumulative)cumulative.value=process?previous+today:0;
  });
  const total=[...document.querySelectorAll('#processRows input[type=number]:not(.cumulative-people)')].reduce((sum,input)=>sum+(Number(input.value)||0),0),output=document.getElementById('dailyTotalPeople');if(output)output.textContent=`${total}명`;
}
document.querySelectorAll('#processRows .process-row').forEach(row=>{const input=row.querySelector('label:first-child input');if(input)input.replaceWith(createProcessSelect());const peopleLabel=row.children[1];if(peopleLabel?.querySelector('span'))peopleLabel.querySelector('span').textContent='금일인원';addCumulativeField(row)});
document.getElementById('dailyForm').addEventListener('input',updateCumulativePeople);
document.getElementById('dailyForm').addEventListener('change',updateCumulativePeople);
document.getElementById('dailyForm').addEventListener('keydown',event=>{if(event.key==='Enter'&&event.target.tagName!=='TEXTAREA'){event.preventDefault();notify('공사일보는 아래 등록 버튼을 눌러 저장해주세요.')}});
document.getElementById('dailyForm').addEventListener('submit',e=>{e.preventDefault();window.MIN_WORKS_BATCH?.submit();});
document.getElementById('photoBtn').addEventListener('click',()=>notify('카메라 기능은 정식 버전에서 연결됩니다.'));
const tbmGalleryInput=document.getElementById('tbmGalleryInput');
const progressGalleryInput=document.getElementById('progressGalleryInput');
function openPhotoPicker(input){const connection=navigator.connection||navigator.mozConnection||navigator.webkitConnection;if(userSettings?.wifiOnly&&connection?.type&&connection.type!=='wifi'){notify('Wi‑Fi에서만 사진 업로드하도록 설정되어 있습니다.');return}input.click()}
const photoSourceSheet=document.createElement('div');photoSourceSheet.className='photo-source-sheet';photoSourceSheet.innerHTML='<div class="photo-source-backdrop"></div><section><header><div><b>사진 추가</b><small>추가할 방법을 선택하세요.</small></div><button type="button" aria-label="닫기">×</button></header><button type="button" data-photo-source="camera"><span class="material-symbols-rounded">photo_camera</span><div><b>카메라로 촬영</b><small>지금 바로 사진을 찍습니다.</small></div></button><button type="button" data-photo-source="gallery"><span class="material-symbols-rounded">photo_library</span><div><b>갤러리에서 선택</b><small>휴대폰에 저장된 사진을 고릅니다.</small></div></button></section>';document.body.appendChild(photoSourceSheet);
let activePhotoInput=null,activePhotoMeta=null;
function closePhotoSourceSheet(){photoSourceSheet.classList.remove('show')}
function choosePhotoSource(input,type){activePhotoInput=input;activePhotoMeta=type;photoSourceSheet.classList.add('show')}
photoSourceSheet.querySelector('header button').addEventListener('click',closePhotoSourceSheet);photoSourceSheet.querySelector('.photo-source-backdrop').addEventListener('click',closePhotoSourceSheet);
photoSourceSheet.querySelector('[data-photo-source="gallery"]').addEventListener('click',()=>{closePhotoSourceSheet();if(activePhotoInput)openPhotoPicker(activePhotoInput)});
const reportCameraInput=document.createElement('input');
reportCameraInput.type='file';
reportCameraInput.accept='image/*';
reportCameraInput.setAttribute('capture','environment');
reportCameraInput.hidden=true;
document.body.appendChild(reportCameraInput);
let cameraPhotoMeta=null;
reportCameraInput.addEventListener('change',()=>{
  if(cameraPhotoMeta)addReportPhotoSelection(reportCameraInput,cameraPhotoMeta);
});
photoSourceSheet.querySelector('[data-photo-source="camera"]').addEventListener('click',()=>{
  closePhotoSourceSheet();
  if(!activePhotoMeta)return;
  cameraPhotoMeta=activePhotoMeta;
  openPhotoPicker(reportCameraInput);
});
document.getElementById('tbmGalleryBtn').addEventListener('click',()=>choosePhotoSource(tbmGalleryInput,'TBM 사진'));
document.getElementById('progressPhotoAdd').addEventListener('click',()=>choosePhotoSource(progressGalleryInput,'진행사진'));
const REPORT_PHOTO_LIMIT = 5 * 1024 * 1024;
const reportPhotoTypes = new Set(['image/jpeg','image/png','image/webp']);
const heicBrands = new Set(['heic','heix','hevc','hevx','heim','heis','hevm','hevs','mif1','msf1']);


function loadReportImage(blob) {
  return new Promise((resolve,reject)=>{
    const url=URL.createObjectURL(blob);
    const image=new Image();
    const finish=error=>{
      clearTimeout(timeout);
      image.onload=image.onerror=null;
      URL.revokeObjectURL(url);
      if(error)reject(error);else resolve(image);
    };
    const timeout=setTimeout(()=>finish(Error('사진을 읽는 데 시간이 오래 걸립니다.')),10000);
    image.onload=()=>finish();
    image.onerror=()=>finish(Error('사진을 읽지 못했습니다.'));
    image.src=url;
  });
}

async function preparePhotoFile(file){
  if(!file.size)throw Error('빈 파일입니다.');
  const mode=userSettings?.photoQuality||'고화질';
  const header=new Uint8Array(await file.slice(0,32).arrayBuffer());
  const tag=(start,end)=>String.fromCharCode(...header.slice(start,end));
  const mime=file.type.toLowerCase();
  const actual=header[0]===255&&header[1]===216?'image/jpeg':
    tag(1,4)==='PNG'?'image/png':
    tag(0,4)==='RIFF'&&tag(8,12)==='WEBP'?'image/webp':'';
  const heic=!actual&&(/\.hei[cf]$/i.test(file.name)||/^image\/hei[cf]/.test(mime)||
    (tag(4,8)==='ftyp'&&heicBrands.has(tag(8,12))));
  const supported=actual||(reportPhotoTypes.has(mime)?mime:'');
  if(!heic&&supported&&file.size<=REPORT_PHOTO_LIMIT&&mode==='원본'){
    return supported===mime?file:new File([file],file.name,{type:supported,lastModified:file.lastModified});
  }
  let image;
  const canvas=document.createElement('canvas');
  try{
    const source=supported&&supported!==mime?file.slice(0,file.size,supported):file;
    try{
      if(typeof createImageBitmap==='function')image=await createImageBitmap(source);
    }catch{}
    if(!image){
      try{image=await loadReportImage(source);}
      catch(error){
        if(!heic)throw error;
        let timeout;
        try{
          const converted=await Promise.race([
            import('./assets/heic-to/heic-to-1.6.7.js').then(({heicTo})=>heicTo({blob:file,type:'image/jpeg',quality:.95})),
            new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('사진 변환 시간 초과')),30000);}),
          ]);
          image=await loadReportImage(converted);
        }finally{clearTimeout(timeout);}
      }
    }
    const width=image.naturalWidth||image.width,height=image.naturalHeight||image.height;
    const limit=mode==='용량 절약'?1600:2400;
    const scale=Math.min(1,limit/Math.max(width,height));
    canvas.width=Math.max(1,Math.round(width*scale));
    canvas.height=Math.max(1,Math.round(height*scale));
    const ctx=canvas.getContext('2d',{alpha:false});
    if(!ctx)throw Error('사진 변환을 시작하지 못했습니다.');
    ctx.fillStyle='#fff';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    const encode=quality=>new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
    let blob=await encode(mode==='용량 절약'?.72:mode==='원본'?.93:.86);
    if(blob?.size>REPORT_PHOTO_LIMIT)blob=await encode(.68);
    if(!blob?.size||blob.size>REPORT_PHOTO_LIMIT)throw Error('사진을 저장 가능한 크기로 변환하지 못했습니다.');
    return new File([blob],file.name.replace(/\.[^.]+$/,'')+'.jpg',{type:'image/jpeg',lastModified:file.lastModified});
  }catch(error){
    if(!heic&&supported&&file.size<=REPORT_PHOTO_LIMIT){
      return supported===mime?file:new File([file],file.name,{type:supported,lastModified:file.lastModified});
    }
    throw Error(heic?'HEIC 사진을 변환하지 못했습니다. JPEG 사진을 다시 선택해 주세요.':(supported?'사진을 5MB 이하로 줄이지 못했습니다.':'지원하지 않는 사진 형식입니다. JPG·PNG·WEBP를 선택해 주세요.'),{cause:error});
  }finally{
    image?.close?.();
    canvas.width=canvas.height=1;
  }
}
function addReportPhotoSelection(input,type){
  const files=Array.from(input.files||[]);
  input.value='';
  if(files.length)window.MIN_WORKS_BATCH?.addPhotos(files,type);
}
tbmGalleryInput.addEventListener('change',()=>addReportPhotoSelection(tbmGalleryInput,'TBM 사진'));
progressGalleryInput.addEventListener('change',()=>addReportPhotoSelection(progressGalleryInput,'진행사진'));
const modal=document.getElementById('modal');
['newSiteBtn','newSiteBtn2'].forEach(id=>document.getElementById(id).addEventListener('click',()=>modal.classList.add('show')));
document.getElementById('modalClose').addEventListener('click',()=>modal.classList.remove('show'));
let creatingSite=false;
document.getElementById('createSite').addEventListener('click',()=>{
  if(creatingSite)return;
  const name=document.getElementById('newSiteName').value.trim(),type=document.getElementById('newSiteType').value;
  if(!name){notify('현장명을 입력해주세요.');return}
  if([...document.querySelectorAll('.site-table-row')].some(row=>row.dataset.siteRow===name)){notify('같은 이름의 현장이 이미 등록되어 있습니다.');return}
  const startDate=document.getElementById('newSiteStart').value,endDate=document.getElementById('newSiteEnd').value;
  if(!startDate||!endDate){notify('착공일과 준공일을 모두 입력해주세요.');return}
  if(endDate<startDate){notify('준공일은 착공일보다 빠를 수 없습니다.');return}
  const amount=parseMoneyInput(document.getElementById('newSiteAmount').value),extra=parseMoneyInput(document.getElementById('newSiteExtraAmount').value);
  const createButton=document.getElementById('createSite'),siteId=crypto.randomUUID();creatingSite=true;createButton.disabled=true;modal.classList.remove('show');
  const card=document.createElement('article');card.className='site-card';card.dataset.site=name;card.dataset.siteId=siteId;card.dataset.amount=amount;card.dataset.extraAmount=extra;card.tabIndex=0;card.innerHTML=`<div class="site-color green"></div><div class="site-main"><div class="site-top"><span class="tag">${type}</span><span>신규</span></div><h3>${issueEscape(name)}</h3><p>공사금액 ${won(amount)} · 추가 예상 ${won(extra)}</p><div class="progress-row"><div class="progress"><i style="width:0%"></i></div><b>0%</b></div></div>`;
  document.querySelector('.site-list').prepend(card);attachHomeSiteCard(card);
  const row=document.createElement('div');row.className='table-row site-table-row';row.dataset.siteRow=name;row.dataset.siteId=siteId;row.dataset.client=document.getElementById('newSiteClient')?.value.trim()||'';card.dataset.client=row.dataset.client;row.dataset.startDate=startDate;row.dataset.endDate=endDate;row.innerHTML=`<span><b>${issueEscape(name)}</b><small>${type} · ${startDate} ~ ${endDate}</small></span><span class="site-manager">일보 미등록</span><button class="progress-edit" data-progress="0"><div class="inline-progress"><i style="width:0%"></i></div><b>0%</b><span class="material-symbols-rounded">edit</span></button><button class="recent-report-link" data-report-site="${issueEscape(name)}">일보 없음</button><span><em class="status ok">신규</em></span>`;
  document.querySelector('.site-table').appendChild(row);window.MIN_WORKS_BATCH?.queueRefresh();attachRecentReportLink(row.querySelector('.recent-report-link'));window.refreshProjectStatuses?.();
  ['issueSite','paymentSite','receivableSite'].forEach(id=>{const option=document.createElement('option');option.textContent=name;document.getElementById(id)?.appendChild(option)});
  syncOperationalSiteOptions();
  let budgets=document.getElementById('siteBudgetSummary');if(!budgets){budgets=document.createElement('section');budgets.id='siteBudgetSummary';budgets.className='site-budget-summary';budgets.innerHTML='<div class="panel-head"><div><p class="eyebrow">SITE BUDGET</p><h2>현장 계약금액</h2></div></div>';const budgetAnchor=document.querySelector('.finance-tabs');if(budgetAnchor)budgetAnchor.before(budgets);else document.getElementById('financeView')?.appendChild(budgets)}
  const budget=document.createElement('article');budget.innerHTML=`<div><b>${issueEscape(name)}</b><small>${type}</small></div><span>공사금액 <strong>${won(amount)}</strong></span><span>추가 예상 <strong>${won(extra)}</strong></span><em>총 예상 ${won(amount+extra)}</em>`;budgets.appendChild(budget);
  ['newSiteName','newSiteStart','newSiteEnd','newSiteAmount','newSiteExtraAmount'].forEach(id=>document.getElementById(id).value='');applyExtendedSettings();notify('새 현장과 공사금액을 등록했습니다.');setTimeout(()=>{creatingSite=false;createButton.disabled=false},800);
});
modal.addEventListener('click',e=>{if(e.target===modal)modal.classList.remove('show')});
document.getElementById('newIssue').addEventListener('click',()=>document.getElementById('issueFormModal').classList.add('show'));
document.querySelectorAll('.filter').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.filter').forEach(x=>x.classList.remove('active'));b.classList.add('active')}));

// 현장 전환
const siteSheet=document.getElementById('siteSheet');
document.getElementById('siteSwitcher').addEventListener('click',()=>siteSheet.classList.add('show'));
document.getElementById('siteSheetClose').addEventListener('click',()=>siteSheet.classList.remove('show'));
siteSheet.querySelector('.sheet-backdrop').addEventListener('click',()=>siteSheet.classList.remove('show'));
document.querySelectorAll('.site-option').forEach(option=>option.addEventListener('click',()=>{
  document.querySelectorAll('.site-option').forEach(x=>{x.classList.remove('active');x.querySelector('em').textContent=''});
  option.classList.add('active');option.querySelector('em').textContent='선택됨';
  document.getElementById('currentSiteName').textContent=option.dataset.siteName;
  siteSheet.classList.remove('show');notify(option.dataset.siteName+' 현장으로 변경했습니다.');
}));
document.getElementById('mobileDailyStart').addEventListener('click',()=>{showView('daily');openDailyEditor()});

// 사진 분류
document.querySelectorAll('.photo-categories button').forEach(b=>b.addEventListener('click',()=>{
  document.querySelectorAll('.photo-categories button').forEach(x=>x.classList.remove('active'));b.classList.add('active');
}));

// 공정 입력줄 추가
function addProcessRow(){
  const rows=document.getElementById('processRows');
  const number=rows.children.length+1;
  const row=document.createElement('div');
  row.className='process-row';
  row.innerHTML=`<label><span>공정 ${number}</span></label><label><span>금일인원</span><input type="number" min="0"><i>명</i></label><label><span>작업내용</span><input placeholder="세부 작업내용"></label>`;
  row.querySelector('label:first-child').appendChild(createProcessSelect());
  addCumulativeField(row);
  rows.appendChild(row);
  return row;
}
document.getElementById('addProcess').addEventListener('click',()=>{
  const row=addProcessRow();
  row.querySelector('.process-name').focus();
  notify(`공정 ${row.parentElement.children.length} 입력줄을 추가했습니다.`);
});

// 완료된 공사일보: 작성자만 수정, 그 외 사용자는 열람 전용
let currentUser='';
window.setMinWorksUser=function(user){
  if(!user)return;
  if(user.role==='employee'&&user.name){
    currentUser=user.name;
    const nameOnly=user.name.replace(/\s/g,'');
    const hour=Number(new Intl.DateTimeFormat('ko-KR',{hour:'2-digit',hour12:false,timeZone:'Asia/Seoul'}).format(new Date()).replace('시','').trim());
    const greeting=hour>=18||hour<5?'오늘도 수고하셨습니다':hour>=12?'좋은 오후입니다':'좋은 아침입니다';
    titles.dashboard=`${greeting}, ${nameOnly}님`;
    if(document.getElementById('dashboardView').classList.contains('active'))document.getElementById('pageTitle').textContent=titles.dashboard;
    const editorAuthor=document.querySelector('#dailyEditor .editor-head small');if(editorAuthor)editorAuthor.textContent=`작성자 · ${user.department||''} ${user.name} ${user.rank||''}`.replace(/\s+/g,' ').trim();
  }else if(user.role==='admin'){
    currentUser='관리자';
    titles.dashboard='관리자님, 안녕하세요';
    if(document.getElementById('dashboardView').classList.contains('active'))document.getElementById('pageTitle').textContent=titles.dashboard;
  }
};
function currentUserTitle(){const user=window.MIN_WORKS_USER;if(!user)return currentUser||'작성자';return user.role==='admin'?'관리자':[user.department,user.name,user.rank].filter(Boolean).join(' ')}
const legacyViewerPhotos=document.querySelector('#reportViewer .viewer-photos');
legacyViewerPhotos.className='viewer-photo-gallery';
legacyViewerPhotos.setAttribute('aria-label','공사일보 현장사진');
legacyViewerPhotos.innerHTML='<div class="viewer-photo-head"><div><span class="material-symbols-rounded">photo_library</span><div><b>현장사진</b><small id="viewerPhotoSummary">사진을 옆으로 넘겨 확인하세요.</small></div></div><em id="viewerPhotoCounter">0 / 0</em></div><div class="viewer-photo-stage"><button type="button" class="viewer-photo-arrow prev" id="viewerPhotoPrev" aria-label="이전 사진"><span class="material-symbols-rounded">chevron_left</span></button><div class="viewer-photo-track" id="viewerPhotoTrack"></div><button type="button" class="viewer-photo-arrow next" id="viewerPhotoNext" aria-label="다음 사진"><span class="material-symbols-rounded">chevron_right</span></button></div><div class="viewer-photo-dots" id="viewerPhotoDots"></div>';
const reportViewer=document.getElementById('reportViewer');
let activeReportSite='';
let activeReportCard=null;
function safeText(value){const node=document.createElement('span');node.textContent=String(value||'');return node.innerHTML}
function attachReportCard(card){card.addEventListener('click',()=>{
  activeReportCard=card;
  activeReportSite=card.dataset.site;
  document.getElementById('viewerSite').textContent=card.dataset.site;
  document.getElementById('viewerAuthor').textContent=card.querySelector('.report-author b').textContent;
  const savedTotal=Number(card.dataset.totalPeople),processTotal=Array.isArray(card.reportProcesses)?card.reportProcesses.reduce((sum,item)=>sum+(Number(item.today)||0),0):0,summaryText=card.querySelector('p')?.textContent||'',explicitTotal=Number(summaryText.match(/총출력\s*(\d+)명/)?.[1]||0),summaryTotal=explicitTotal||[...summaryText.matchAll(/(\d+)명/g)].reduce((sum,match)=>sum+Number(match[1]),0);document.getElementById('viewerTotalPeople').textContent=`${savedTotal||processTotal||summaryTotal||0}명`;
  document.getElementById('editOwnReport').classList.toggle('visible',card.dataset.author===currentUser);
  window.MIN_WORKS_BATCH?.renderViewer(card);
  renderViewerPhotos(card);
  reportViewer.classList.add('show');
})}
let viewerPhotoIndex=0;
function reportPhotos(card){
  if(Array.isArray(card.reportPhotos))return card.reportPhotos;
  try{return JSON.parse(card.dataset.photos||'[]')}catch{return []}
}
function renderViewerPhotos(card){
  const photos=reportPhotos(card),track=document.getElementById('viewerPhotoTrack'),dots=document.getElementById('viewerPhotoDots');viewerPhotoIndex=0;track.style.transform='translateX(0)';track.replaceChildren();dots.replaceChildren();
  if(!photos.length){const empty=document.createElement('div');empty.className='viewer-photo-empty';empty.innerHTML='<span class="material-symbols-rounded">photo_camera</span><b>등록된 현장사진이 없습니다.</b><small>사진을 첨부한 일보는 이곳에서 좌우로 넘겨볼 수 있습니다.</small>';track.appendChild(empty);updateViewerPhotoState(photos);return}
  photos.forEach((photo,index)=>{const figure=document.createElement('figure');figure.className='viewer-photo-slide';const img=document.createElement('img');img.src=photo.src;img.alt=`${photo.type||'현장사진'} ${index+1}`;const caption=document.createElement('figcaption');caption.innerHTML=`<span>${photo.type||'현장사진'}</span><b>${index+1} / ${photos.length}</b>`;figure.append(img,caption);track.appendChild(figure);const dot=document.createElement('button');dot.type='button';dot.setAttribute('aria-label',`${index+1}번 사진`);dot.addEventListener('click',()=>goViewerPhoto(index,photos));dots.appendChild(dot)});updateViewerPhotoState(photos);
}
function updateViewerPhotoState(photos){const count=photos.length;document.getElementById('viewerPhotoCounter').textContent=count?`${viewerPhotoIndex+1} / ${count}`:'0 / 0';document.getElementById('viewerPhotoSummary').textContent=count?`등록 사진 ${count}장 · 좌우로 넘겨보기`:'등록 사진 없음';document.getElementById('viewerPhotoPrev').disabled=count<2;document.getElementById('viewerPhotoNext').disabled=count<2;document.querySelectorAll('#viewerPhotoDots button').forEach((dot,index)=>dot.classList.toggle('active',index===viewerPhotoIndex));}
function goViewerPhoto(index,photos){if(!photos.length)return;viewerPhotoIndex=(index+photos.length)%photos.length;document.getElementById('viewerPhotoTrack').style.transform=`translateX(-${viewerPhotoIndex*100}%)`;updateViewerPhotoState(photos)}
document.getElementById('viewerPhotoPrev').addEventListener('click',()=>{goViewerPhoto(viewerPhotoIndex-1,reportPhotos(activeReportCard||{}))});
document.getElementById('viewerPhotoNext').addEventListener('click',()=>{goViewerPhoto(viewerPhotoIndex+1,reportPhotos(activeReportCard||{}))});
document.querySelectorAll('.report-card').forEach(attachReportCard);
document.getElementById('closeReportViewer').addEventListener('click',()=>reportViewer.classList.remove('show'));
reportViewer.querySelector('.viewer-backdrop').addEventListener('click',()=>reportViewer.classList.remove('show'));
document.getElementById('editOwnReport').addEventListener('click',()=>window.MIN_WORKS_BATCH?.edit(activeReportCard));

// 공사일보·현장 이슈 삭제 상태는 이 기기에 보관합니다.
const deletedRecordKey='minWorksDeletedRecordsV1';
function deletedRecords(){try{return JSON.parse(localStorage.getItem(deletedRecordKey)||'{"reports":[],"issues":[]}')}catch{return {reports:[],issues:[]}}}
function saveDeletedRecord(type,id){const saved=deletedRecords();if(!saved[type].includes(id))saved[type].push(id);localStorage.setItem(deletedRecordKey,JSON.stringify(saved))}
function recordId(element,type){
  if(element.dataset.recordId)return element.dataset.recordId;
  const parts=type==='reports'
    ?[element.dataset.site,element.dataset.author,element.querySelector('b')?.textContent,element.dataset.reportDate]
    :[element.dataset.issueCard,element.querySelector('h3')?.textContent,element.querySelector('small')?.textContent];
  element.dataset.recordId=parts.filter(Boolean).join('|').replace(/\s+/g,' ').trim();
  return element.dataset.recordId;
}
function removeReportCard(card){const group=card.closest('.date-group');card.remove();if(group&&!group.querySelector('.report-card'))group.remove()}
function syncSiteIssueAlerts(){document.querySelectorAll('[data-issue-site]').forEach(alert=>{const site=alert.dataset.issueSite;if(![...document.querySelectorAll('.issue-detail-card')].some(card=>card.dataset.issueCard===site))alert.closest('span').innerHTML='<em class="status ok">이슈 없음</em>'})}
function refreshAfterRecordDelete(){window.MIN_WORKS_BATCH?.queueRefresh();updateSiteManagersFromReports();updateRecentReportLinks();refreshIssueSummary();syncSiteIssueAlerts();window.refreshProjectStatuses?.();window.refreshMinWorksSummary?.()}
function canDeleteReport(card){
  const user=window.MIN_WORKS_USER;
  return user?.role==='admin'||Boolean(user&&card&&(card.dataset.authorId?card.dataset.authorId===user.id:card.dataset.author===currentUser));
}
const reportDeleteButton=document.createElement('button');
reportDeleteButton.type='button';reportDeleteButton.id='deleteReport';reportDeleteButton.className='record-delete-button';
reportDeleteButton.innerHTML='<span class="material-symbols-rounded">delete</span>일보 삭제';
document.querySelector('#reportViewer .viewer-actions')?.prepend(reportDeleteButton);
reportDeleteButton.addEventListener('click',()=>{
  const card=activeReportCard;if(!card)return;
  if(!canDeleteReport(card)){notify('관리자 또는 작성자만 공사일보를 삭제할 수 있습니다.');return}
  const title=card.querySelector('div>b')?.textContent||'공사일보';
  if(!confirm(`${card.dataset.site} · ${title}\n\n이 공사일보를 삭제할까요? 삭제 후 되돌릴 수 없습니다.`))return;
  saveDeletedRecord('reports',recordId(card,'reports'));removeReportCard(card);reportViewer.classList.remove('show');activeReportCard=null;refreshAfterRecordDelete();notify('공사일보를 삭제했습니다.');
});
// 공사일보 현장별 필터
document.querySelectorAll('.daily-filter button').forEach(button=>button.addEventListener('click',()=>{
  document.querySelectorAll('.daily-filter button').forEach(x=>x.classList.remove('active'));
  button.classList.add('active');
  const filter=button.textContent.trim();
  document.querySelectorAll('.report-card').forEach(card=>{
    card.style.display=filter==='전체 현장'||card.dataset.site.includes(filter)?'grid':'none';
  });
  document.querySelectorAll('.date-group').forEach(group=>{
    const hasVisible=[...group.querySelectorAll('.report-card')].some(card=>card.style.display!=='none');
    group.style.display=hasVisible?'block':'none';
  });
  const exportButton=document.getElementById('exportSiteBtn');
  exportButton.hidden=filter==='전체 현장';
  exportButton.dataset.site=filter;
  notify(filter==='전체 현장'?'전체 현장 일보를 표시합니다.':filter+' 현장 일보만 표시합니다.');
}));

// 현장 종료 자료 내보내기
const exportModal=document.getElementById('exportModal');
document.getElementById('exportSiteBtn').addEventListener('click',e=>{
  document.getElementById('exportSiteName').textContent=e.currentTarget.dataset.site+' 현장';
  exportModal.classList.add('show');
});
document.getElementById('closeExportModal').addEventListener('click',()=>exportModal.classList.remove('show'));
exportModal.querySelector('.export-backdrop').addEventListener('click',()=>exportModal.classList.remove('show'));
document.querySelectorAll('[data-export]').forEach(button=>button.addEventListener('click',()=>{
  notify(button.dataset.export+' 다운로드가 완료되었습니다.');
  exportModal.classList.remove('show');
  const site=document.getElementById('exportSiteName').textContent;
  document.getElementById('retentionSiteName').textContent=site;
  document.getElementById('deleteSiteName').textContent=site;
  setTimeout(()=>document.getElementById('retentionModal').classList.add('show'),450);
}));

// 다운로드 완료 후 보관 또는 삭제 선택
const retentionModal=document.getElementById('retentionModal');
const deleteConfirmModal=document.getElementById('deleteConfirmModal');
const retentionDates={3:'2026년 11월 20일까지',6:'2027년 2월 20일까지',12:'2027년 8월 20일까지',forever:'삭제 전까지 계속 보관'};
document.getElementById('retentionPeriod').addEventListener('change',e=>document.getElementById('retentionDate').textContent=retentionDates[e.target.value]);
document.getElementById('keepReports').addEventListener('click',()=>{retentionModal.classList.remove('show');notify(document.getElementById('retentionDate').textContent+' 보관합니다.')});
document.getElementById('requestReportDelete').addEventListener('click',()=>{retentionModal.classList.remove('show');deleteConfirmModal.classList.add('show')});
document.getElementById('cancelReportDelete').addEventListener('click',()=>{deleteConfirmModal.classList.remove('show');retentionModal.classList.add('show')});
document.getElementById('confirmReportDelete').addEventListener('click',()=>{
  const filter=document.getElementById('exportSiteBtn').dataset.site;
  document.querySelectorAll('.report-card').forEach(card=>{if(card.dataset.site.includes(filter))card.remove()});
  document.querySelectorAll('.date-group').forEach(group=>{if(!group.querySelector('.report-card'))group.style.display='none'});
  deleteConfirmModal.classList.remove('show');document.getElementById('exportSiteBtn').hidden=true;
  notify(filter+' 현장의 공사일보를 삭제했습니다.');
});

// Google Calendar 일정 분류 보기
document.querySelectorAll('[data-calendar-filter]').forEach(button=>button.addEventListener('click',()=>{
  document.querySelectorAll('[data-calendar-filter]').forEach(x=>x.classList.remove('active'));button.classList.add('active');
  const filter=button.dataset.calendarFilter;
  document.querySelectorAll('.agenda-event').forEach(event=>event.style.display=filter==='all'||event.dataset.source===filter?'grid':'none');
  document.querySelectorAll('.agenda-date').forEach(group=>group.style.display=[...group.querySelectorAll('.agenda-event')].some(x=>x.style.display!=='none')?'block':'none');
}));
document.getElementById('newCalendarEvent').addEventListener('click',()=>notify('일정 등록 화면은 다음 단계에서 Google Calendar에 연결합니다.'));

// 사용자 설정: 기기별 자동 저장 및 즉시 반영
const settingsKey='minWorksUserSettings';
const settingDefaults={theme:'light',fontSize:'normal',fontStep:3,density:'comfortable',accent:'lime',contrast:false,displayMode:'pc',startView:'dashboard',siteCount:'4',financeSummary:true,calendarSummary:true,processRows:'1',photoQuality:'고화질',autosave:true,openAfterSubmit:false,hideMoney:false,retention:'1년',wifiOnly:false};
const storedSettings=JSON.parse(localStorage.getItem(settingsKey)||'{}');
let userSettings={...settingDefaults,...storedSettings};
// v134에서 한 칸 올렸던 PC 글자 단계를 되돌렸습니다. 그 사이 '작게'를 골라 둔 PC는 '보통'으로 옮겨 같은 크기를 유지합니다.
if(storedSettings.fontStep!==3&&Object.keys(storedSettings).length){if(storedSettings.fontStep===2&&storedSettings.fontSize==='small'&&!(window.innerWidth<=700||matchMedia('(pointer: coarse)').matches&&window.innerWidth<=1100))userSettings.fontSize='normal';userSettings.fontStep=3;localStorage.setItem(settingsKey,JSON.stringify(userSettings));}
// Older versions stored five rows even when the user never selected a preference.
if(userSettings.processRows==='5'&&!userSettings.customProcessRows)userSettings.processRows='1';
userSettings.theme='light';
if(['galaxy','fold','iphone'].includes(userSettings.displayMode))userSettings.displayMode='mobile';
const accentColors={lime:'#047835',blue:'#327ae8',orange:'#ef8d23',charcoal:'#252525'};
function saveUserSettings(){localStorage.setItem(settingsKey,JSON.stringify(userSettings));applyUserSettings();notify('설정이 저장되었습니다.');}
function applyUserSettings(){
  userSettings.theme='light';document.documentElement.dataset.theme='light';document.documentElement.style.colorScheme='light';const themeMeta=document.querySelector('meta[name="theme-color"]');if(themeMeta)themeMeta.content='#f9fafb';
  document.documentElement.style.setProperty('--accent',accentColors[userSettings.accent]||accentColors.lime);
  document.documentElement.style.setProperty('--green',accentColors[userSettings.accent]||accentColors.lime);
  document.body.classList.toggle('font-small',userSettings.fontSize==='small');document.body.classList.toggle('font-large',userSettings.fontSize==='large');userSettings.density='comfortable';document.body.classList.remove('density-compact');document.body.classList.toggle('high-contrast',!!userSettings.contrast);document.body.classList.toggle('hide-finance-summary',!userSettings.financeSummary);document.body.classList.toggle('hide-calendar-summary',!userSettings.calendarSummary);document.body.classList.toggle('hide-money',!!userSettings.hideMoney);
  applyExtendedSettings();
  window.dispatchEvent(new Event('minworks:settings-changed'));
}
function syncSettingsUI(){document.querySelectorAll('[data-setting]').forEach(g=>g.querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.value===String(userSettings[g.dataset.setting]))));document.querySelectorAll('[data-toggle-setting]').forEach(i=>i.checked=!!userSettings[i.dataset.toggleSetting]);document.querySelectorAll('[data-select-setting]').forEach(i=>i.value=userSettings[i.dataset.selectSetting]??i.value);document.querySelectorAll('[data-input-setting]').forEach(i=>i.value=userSettings[i.dataset.inputSetting]??i.value);}
document.querySelectorAll('[data-settings-group]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-settings-group]').forEach(x=>x.classList.toggle('active',x===b));document.querySelectorAll('[data-settings-panel]').forEach(x=>x.classList.toggle('active',x.dataset.settingsPanel===b.dataset.settingsGroup));}));
document.querySelectorAll('[data-setting] button').forEach(b=>b.addEventListener('click',()=>{userSettings[b.parentElement.dataset.setting]=b.dataset.value;syncSettingsUI();saveUserSettings();}));
document.querySelectorAll('[data-toggle-setting]').forEach(i=>i.addEventListener('change',()=>{userSettings[i.dataset.toggleSetting]=i.checked;saveUserSettings();}));document.querySelectorAll('[data-select-setting]').forEach(i=>i.addEventListener('change',()=>{userSettings[i.dataset.selectSetting]=i.value;if(i.dataset.selectSetting==='processRows')userSettings.customProcessRows=true;saveUserSettings();}));document.querySelectorAll('[data-input-setting]').forEach(i=>i.addEventListener('change',()=>{userSettings[i.dataset.inputSetting]=i.value;saveUserSettings();}));
document.getElementById('resetSettings').addEventListener('click',()=>{userSettings={...settingDefaults};syncSettingsUI();saveUserSettings();});
syncSettingsUI();applyUserSettings();

// 자금 현황 탭
document.querySelectorAll('[data-finance-tab]').forEach(button=>button.addEventListener('click',()=>{
  document.querySelectorAll('[data-finance-tab]').forEach(x=>x.classList.remove('active'));button.classList.add('active');
  document.querySelectorAll('.finance-panel').forEach(x=>x.classList.remove('active'));
  document.getElementById(button.dataset.financeTab==='payment'?'paymentPanel':'receivablePanel').classList.add('active');
}));
document.querySelectorAll('[data-approval-stage]').forEach(button=>button.addEventListener('click',()=>{
  document.querySelectorAll('[data-approval-stage]').forEach(x=>x.classList.remove('active'));button.classList.add('active');
  const stage=button.dataset.approvalStage;
  document.querySelectorAll('#paymentPanel .finance-row').forEach(row=>row.style.display=stage==='all'||row.dataset.stage===stage?'grid':'none');
}));

// 지출·기성 3단계 결재 보드
const stageInfo={public:{title:'공무부 확인',subtitle:'현장에서 보낸 내역',button:'확인 후 경리부로 전달',next:'accounting'},accounting:{title:'경리부 확인',subtitle:'공무부 확인 완료',button:'확인 후 대표님께 전달',next:'representative'},representative:{title:'대표님 검토·결제 대기',subtitle:'경리부 확인 완료',button:'결제 완료 확인',next:'complete'}};
const paymentBoard=document.createElement('div');paymentBoard.className='payment-workflow-board';paymentBoard.innerHTML=Object.entries(stageInfo).map(([key,value])=>`<section class="workflow-column" data-workflow-column="${key}"><header><div><b>${value.title}</b><small>${value.subtitle}</small></div><span>0</span></header><div class="workflow-cards"></div></section>`).join('');
const workflowNotice=document.createElement('div');workflowNotice.className='workflow-notice';workflowNotice.innerHTML='<span class="material-symbols-rounded">info</span><p><b>결재 진행 참고용</b><small>실제 전자결재가 아닌 부서별 확인·전달 상태를 공유하는 화면입니다.</small></p>';document.querySelector('#paymentPanel .finance-panel-toolbar').after(workflowNotice);workflowNotice.after(paymentBoard);
function updateWorkflowCounts(){document.querySelectorAll('[data-workflow-column]').forEach(column=>column.querySelector('header span').textContent=column.querySelectorAll('.workflow-card').length)}
function createWorkflowCard({site,urgent='-',progress='-',date='일정 미정',memo='',stage='public',author='현장소장'}){
  if(stage==='complete')return;
  const card=document.createElement('article');card.className='workflow-card';card.dataset.stage=stage;card.innerHTML=`<div class="workflow-card-top"><span>${site}</span><em>${author}</em></div><div class="workflow-money"><div><small>긴급지출</small><b>${urgent}</b></div><div><small>이번 달 기성</small><b>${progress}</b></div></div>${memo?`<p>${memo}</p>`:''}<div class="workflow-date"><span class="material-symbols-rounded">event</span><span>지급 예정</span><b>${date}</b></div><button class="workflow-move">${stageInfo[stage].button}<span class="material-symbols-rounded">arrow_forward</span></button>`;
  document.querySelector(`[data-workflow-column="${stage}"] .workflow-cards`).prepend(card);updateWorkflowCounts();
}
document.querySelectorAll('#paymentPanel>.finance-row').forEach(row=>{const cells=row.children;createWorkflowCard({site:cells[0].querySelector('b').textContent,author:cells[0].querySelector('small').textContent.replace('담당 ',''),urgent:cells[1].querySelector('b').textContent,progress:cells[2].querySelector('b').textContent,date:cells[4].querySelector('b').textContent,stage:row.dataset.stage});});
paymentBoard.addEventListener('click',event=>{const button=event.target.closest('.workflow-move');if(!button)return;const card=button.closest('.workflow-card'),current=card.dataset.stage,next=stageInfo[current].next;if(next==='complete'){button.disabled=true;button.innerHTML='<span class="material-symbols-rounded">check_circle</span> 결제 완료 확인됨';card.classList.add('workflow-complete');notify('결제 완료 상태를 참고용으로 기록했습니다.');return}card.dataset.stage=next;button.innerHTML=`${stageInfo[next].button}<span class="material-symbols-rounded">arrow_forward</span>`;document.querySelector(`[data-workflow-column="${next}"] .workflow-cards`).prepend(card);updateWorkflowCounts();notify(next==='accounting'?'공무부 확인 후 경리부 칸으로 전달했습니다.':'경리부 확인 후 대표님 검토·결제 대기 칸으로 전달했습니다.');});

// 현장소장 지출·기성 작성 / 공무·경리 수금 예정 작성
const paymentFormModal=document.getElementById('paymentFormModal'),receivableFormModal=document.getElementById('receivableFormModal');
document.getElementById('openPaymentForm').addEventListener('click',()=>paymentFormModal.classList.add('show'));
document.getElementById('openReceivableForm').addEventListener('click',()=>receivableFormModal.classList.add('show'));
document.querySelectorAll('[data-close-money]').forEach(button=>button.addEventListener('click',()=>document.getElementById(button.dataset.closeMoney).classList.remove('show')));
document.querySelectorAll('.money-modal-backdrop').forEach(backdrop=>backdrop.addEventListener('click',()=>backdrop.parentElement.classList.remove('show')));
const won=value=>'₩ '+Number(value||0).toLocaleString('ko-KR');
document.getElementById('savePayment').addEventListener('click',()=>{
  const site=document.getElementById('paymentSite').value,type=document.getElementById('paymentType').value,amount=document.getElementById('paymentAmount').value,memo=document.getElementById('paymentMemo').value.trim()||type;
  if(!amount){notify('금액을 입력해주세요.');return}
  const urgent=type.includes('긴급')?won(amount):'-',progress=type.includes('기성')?won(amount):'-';
  createWorkflowCard({site,urgent,progress,date:document.getElementById('paymentDate').value||'일정 미정',memo,stage:'public',author:'현장소장'});paymentFormModal.classList.remove('show');notify('지출·기성을 공무부 확인 칸으로 보냈습니다.');
});
document.getElementById('saveReceivable').addEventListener('click',()=>{
  const client=document.getElementById('receivableClient').value.trim(),site=document.getElementById('receivableSite').value,amount=document.getElementById('receivableAmount').value,date=document.getElementById('receivableDate').value;
  if(!client||!amount||!date){notify('거래처, 금액, 입금 예정일을 입력해주세요.');return}
  const row=document.createElement('article');row.className='finance-row receivable-row';row.innerHTML=`<div><b>${client}</b><small>${site}</small></div><div><b>${won(amount)}</b><small>신규 청구</small></div><div><b>-</b><small>미입금</small></div><div><span class="money-status scheduled">입금 예정</span></div><div><b>${date}</b><small>입금 예정</small></div>`;
  document.getElementById('receivablePanel').appendChild(row);receivableFormModal.classList.remove('show');notify('거래처 수금 예정일을 등록했습니다.');
});

// 현장 이슈 등록 및 현장 탭 연동
const issueFormModal=document.getElementById('issueFormModal'),issuePeek=document.getElementById('issuePeek');
const issueEscape=value=>{const span=document.createElement('span');span.textContent=String(value??'');return span.innerHTML.replace(/"/g,'&quot;')};
const issueDueLabel=document.createElement('label');issueDueLabel.innerHTML='완료 기한<input id="issueDue" type="date">';issueFormModal.querySelector('.issue-form-grid').appendChild(issueDueLabel);
const issueFilterButtons=[...document.querySelectorAll('.issue-summary button')];['all','urgent','active','complete'].forEach((key,index)=>issueFilterButtons[index].dataset.issueFilter=key);
function refreshIssueSummary(){const cards=[...document.querySelectorAll('.issue-detail-card')],counts=[cards.length,cards.filter(c=>c.dataset.urgency==='urgent').length,cards.filter(c=>c.dataset.status!=='complete').length,cards.filter(c=>c.dataset.status==='complete').length];issueFilterButtons.forEach((button,index)=>button.textContent=['전체 ','긴급 ','진행 중 ','완료 '][index]+counts[index]);}
function issueComments(card){try{const items=JSON.parse(card.dataset.issueComments||'[]');return Array.isArray(items)?items:[]}catch{return[]}}
function issueCommentAuthor(){const user=window.MIN_WORKS_USER;return [user?.department,user?.name,user?.rank].filter(Boolean).join(' ')||currentUserTitle()}
function renderIssueComments(card){
  const comments=issueComments(card),list=document.getElementById('peekCommentList');
  list.replaceChildren();
  if(!comments.length){const empty=document.createElement('span');empty.className='empty-check';empty.textContent='등록된 댓글이 없습니다.';list.append(empty)}
  comments.forEach(item=>{const line=document.createElement('p'),author=document.createElement('strong');author.textContent=item.author||'작성자';line.append(author,document.createTextNode(' '+(item.text||'')));list.append(line)});
  document.getElementById('peekCommentCount').textContent=String(comments.length);
}
document.querySelectorAll('.issue-detail-card').forEach(card=>{card.dataset.urgency=card.classList.contains('urgent')?'urgent':'normal';card.dataset.status=card.dataset.status||'active';card.dataset.comments=String(issueComments(card).length||Number(card.querySelector('.issue-meta span:last-child')?.textContent.match(/\d+/)?.[0])||0);card.dataset.due=card.dataset.due||card.querySelector('.issue-meta span:nth-child(2)')?.textContent.trim()||'기한 미정';});
issueFilterButtons.forEach(button=>button.addEventListener('click',()=>{issueFilterButtons.forEach(x=>x.classList.toggle('active',x===button));document.querySelectorAll('.issue-detail-card').forEach(card=>{const f=button.dataset.issueFilter;card.style.display=f==='all'||f===card.dataset.urgency||(f==='active'&&card.dataset.status==='active')||(f==='complete'&&card.dataset.status==='complete')?'block':'none';});}));
const issueDetailActions=document.createElement('div');issueDetailActions.className='issue-detail-actions';issueDetailActions.innerHTML='<div class="issue-status-row"><span id="peekDue">기한 미정</span><div><button id="deleteIssue" class="record-delete-button"><span class="material-symbols-rounded">delete</span>이슈 삭제</button><button id="toggleIssueStatus">완료 처리</button></div></div><section class="issue-comments"><b>댓글 <em id="peekCommentCount">0</em></b><div id="peekCommentList"><span class="empty-check">등록된 댓글이 없습니다.</span></div><label><input id="issueCommentInput" placeholder="댓글을 입력하세요"><button id="addIssueComment">등록</button></label></section>';issuePeek.querySelector('section').appendChild(issueDetailActions);let activeIssueCard=null;
document.getElementById('closeIssueForm').addEventListener('click',()=>issueFormModal.classList.remove('show'));
issueFormModal.querySelector('.issue-modal-backdrop').addEventListener('click',()=>issueFormModal.classList.remove('show'));
document.getElementById('saveIssue').addEventListener('click',()=>{
  const site=document.getElementById('issueSite').value,title=document.getElementById('issueTitle').value.trim()||'새 현장 이슈',description=document.getElementById('issueDescription').value.trim()||'상세 내용이 없습니다.';
  const urgency=document.getElementById('issueUrgency').value,category=document.getElementById('issueCategory').value,selectedOwner=document.getElementById('issueOwner').value,owner=selectedOwner==='__other__'?document.getElementById('issueOwnerOther')?.value.trim():selectedOwner,due=document.getElementById('issueDue').value||'기한 미정';
  if(!site||!owner){notify('현장과 담당자를 선택해 주세요.');return}
  const card=document.createElement('article');card.className='issue-detail-card'+(urgency==='긴급'?' urgent':'');card.dataset.issueCard=site;
  card.dataset.urgency=urgency==='긴급'?'urgent':'normal';card.dataset.status='active';card.dataset.comments='0';card.dataset.due=due;card.dataset.issueOwner=owner;card.innerHTML=`<header><div><span class="issue-label ${urgency==='긴급'?'':'normal'}">${issueEscape(urgency)}</span><span class="issue-category">${issueEscape(category)}</span></div><em>진행 중</em></header><small>${issueEscape(site)} · 오늘</small><h3>${issueEscape(title)}</h3><p>${issueEscape(description)}</p><div class="issue-meta"><span><i class="material-symbols-rounded">person</i>담당 ${issueEscape(owner)}</span><span><i class="material-symbols-rounded">schedule</i>${issueEscape(due)}</span><span><i class="material-symbols-rounded">chat</i>댓글 0</span></div>`;
  document.querySelector('.issue-board').prepend(card);attachIssueCard(card);
  const row=document.querySelector(`[data-site-row="${CSS.escape(site)}"]`);if(row){const cell=row.children[4];cell.innerHTML=`<button class="site-issue-alert" data-issue-site="${issueEscape(site)}"><span class="material-symbols-rounded">error</span>이슈 있음</button>`;attachSiteIssueAlert(cell.querySelector('button'))}
  issueFormModal.classList.remove('show');refreshIssueSummary();notify(site+' 현장에 이슈를 등록했습니다.');
});
function showIssuePeek(site,selectedCard){const card=selectedCard||document.querySelector(`[data-issue-card="${site}"]`);if(!card)return;activeIssueCard=card;document.getElementById('peekSite').textContent=site;document.getElementById('peekTitle').textContent=card.querySelector('h3').textContent;document.getElementById('peekDescription').textContent=card.querySelector('p').textContent;document.getElementById('peekOwner').textContent=card.querySelector('.issue-meta span').textContent.replace(/^person\s*/,'').trim();document.getElementById('peekUrgency').textContent=card.querySelector('.issue-label').textContent;document.getElementById('peekDue').textContent='완료 기한 '+card.dataset.due;renderIssueComments(card);document.getElementById('issueCommentInput').value='';document.getElementById('toggleIssueStatus').textContent=card.dataset.status==='complete'?'다시 진행':'완료 처리';issuePeek.classList.add('show')}
function attachSiteIssueAlert(button){button.addEventListener('click',()=>showIssuePeek(button.dataset.issueSite))}
function attachIssueCard(card){card.addEventListener('click',()=>showIssuePeek(card.dataset.issueCard,card))}
document.querySelectorAll('.site-issue-alert').forEach(attachSiteIssueAlert);document.querySelectorAll('.issue-detail-card').forEach(attachIssueCard);
document.getElementById('closeIssuePeek').addEventListener('click',()=>issuePeek.classList.remove('show'));issuePeek.querySelector('.issue-peek-backdrop').addEventListener('click',()=>issuePeek.classList.remove('show'));
document.getElementById('goToIssue').addEventListener('click',()=>{issuePeek.classList.remove('show');showView('issues')});
document.getElementById('toggleIssueStatus').addEventListener('click',()=>{if(!activeIssueCard)return;const complete=activeIssueCard.dataset.status!=='complete';activeIssueCard.dataset.status=complete?'complete':'active';activeIssueCard.classList.toggle('issue-completed',complete);activeIssueCard.querySelector('header>em').textContent=complete?'완료':'진행 중';document.getElementById('toggleIssueStatus').textContent=complete?'다시 진행':'완료 처리';refreshIssueSummary();notify(complete?'이슈를 완료 처리했습니다.':'이슈를 다시 진행 상태로 바꿨습니다.');});
document.getElementById('deleteIssue').addEventListener('click',()=>{
  if(!activeIssueCard)return;
  const user=window.MIN_WORKS_USER,owner=activeIssueCard.querySelector('.issue-meta span')?.textContent||'';
  if(user?.role!=='admin'&&!owner.includes(currentUser)){notify('관리자 또는 담당자만 이슈를 삭제할 수 있습니다.');return}
  const site=activeIssueCard.dataset.issueCard,title=activeIssueCard.querySelector('h3')?.textContent||'현장 이슈';
  if(!confirm(`${site} · ${title}\n\n이 이슈를 삭제할까요? 삭제 후 되돌릴 수 없습니다.`))return;
  saveDeletedRecord('issues',recordId(activeIssueCard,'issues'));activeIssueCard.remove();issuePeek.classList.remove('show');activeIssueCard=null;
  const remaining=[...document.querySelectorAll('.issue-detail-card')].some(card=>card.dataset.issueCard===site);
  if(!remaining){const alert=[...document.querySelectorAll('[data-issue-site]')].find(item=>item.dataset.issueSite===site);if(alert)alert.closest('span').innerHTML='<em class="status ok">이슈 없음</em>'}
  refreshAfterRecordDelete();notify('현장 이슈를 삭제했습니다.');
});
document.getElementById('addIssueComment').addEventListener('click',async()=>{
  const input=document.getElementById('issueCommentInput'),button=document.getElementById('addIssueComment'),text=input.value.trim(),card=activeIssueCard;
  if(!text||!card)return;
  if(!window.MIN_WORKS_USER){notify('로그인 후 댓글을 등록해 주세요.');return}
  const before=card.dataset.issueComments,previousCount=card.dataset.comments;
  const next=[...issueComments(card),{id:crypto.randomUUID?.()||String(Date.now()),authorId:window.MIN_WORKS_USER.id||'',author:issueCommentAuthor(),text,createdAt:new Date().toISOString()}];
  button.disabled=true;window.MIN_WORKS_TRANSACTION=true;
  card.dataset.issueComments=JSON.stringify(next);card.dataset.comments=String(next.length);
  card.querySelector('.issue-meta span:last-child').innerHTML=`<i class="material-symbols-rounded">chat</i>댓글 ${next.length}`;
  renderIssueComments(card);
  try{
    if(!window.MIN_WORKS_TEST)await window.MIN_WORKS_CLOUD.saveNow();
    input.value='';notify('댓글을 등록했습니다.');
  }catch(error){
    if(before===undefined)delete card.dataset.issueComments;else card.dataset.issueComments=before;
    card.dataset.comments=previousCount;
    card.querySelector('.issue-meta span:last-child').innerHTML=`<i class="material-symbols-rounded">chat</i>댓글 ${previousCount}`;
    renderIssueComments(card);notify('댓글 저장 실패 · '+error.message);
  }finally{window.MIN_WORKS_TRANSACTION=false;button.disabled=false}
});refreshIssueSummary();

// 삭제한 샘플은 새로고침해도 다시 나타나지 않습니다.
(()=>{const saved=deletedRecords();document.querySelectorAll('.report-card').forEach(card=>{if(saved.reports.includes(recordId(card,'reports')))removeReportCard(card)});document.querySelectorAll('.issue-detail-card').forEach(card=>{if(saved.issues.includes(recordId(card,'issues')))card.remove()});refreshAfterRecordDelete()})();

// 공정률은 현장소장이 직접 갱신하고 이력을 남김
const progressModal=document.getElementById('progressModal'),progressRange=document.getElementById('progressRange');let activeProgressButton=null;
document.querySelectorAll('.progress-edit').forEach(button=>button.addEventListener('click',()=>{activeProgressButton=button;const site=button.closest('.site-table-row').dataset.siteRow;document.getElementById('progressSiteName').textContent=site;progressRange.value=button.dataset.progress;document.getElementById('progressValue').textContent=button.dataset.progress;progressModal.classList.add('show')}));
progressRange.addEventListener('input',()=>document.getElementById('progressValue').textContent=progressRange.value);
document.getElementById('closeProgressModal').addEventListener('click',()=>progressModal.classList.remove('show'));progressModal.querySelector('.progress-backdrop').addEventListener('click',()=>progressModal.classList.remove('show'));
document.getElementById('saveProgress').addEventListener('click',()=>{if(!activeProgressButton)return;activeProgressButton.dataset.progress=progressRange.value;activeProgressButton.querySelector('.inline-progress i').style.width=progressRange.value+'%';activeProgressButton.querySelector('b').textContent=progressRange.value+'%';progressModal.classList.remove('show');notify('공정률 변경 이력을 저장했습니다.')});

// Revision 5: 현장 카드, 최근 일보, 담당자, 화면 모드와 설정의 실제 동작
function parseMoneyInput(value){return Number(String(value||'').replace(/[^0-9]/g,''))||0}
['newSiteAmount','newSiteExtraAmount'].forEach(id=>document.getElementById(id).addEventListener('input',event=>{const value=parseMoneyInput(event.target.value);event.target.value=value?value.toLocaleString('ko-KR'):''}));

function attachHomeSiteCard(card){
  const open=()=>{const site=card.dataset.site;showView('sites');document.querySelectorAll('.site-table-row').forEach(row=>row.classList.toggle('focused-site',row.dataset.siteRow===site));const target=document.querySelector(`[data-site-row="${CSS.escape(site)}"]`);target?.scrollIntoView({behavior:'smooth',block:'center'});notify(site+' 현장 상세를 열었습니다.');};
  card.tabIndex=0;card.setAttribute('role','button');card.setAttribute('aria-label',card.dataset.site+' 현장 상세 열기');card.addEventListener('click',open);card.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();open()}});
}
document.querySelectorAll('.site-card').forEach(attachHomeSiteCard);

function updateSiteManagersFromReports(){if(window.MIN_WORKS_BATCH)return window.MIN_WORKS_BATCH.managers();
  const latest={};document.querySelectorAll('.report-card').forEach(card=>{if(!latest[card.dataset.site])latest[card.dataset.site]=card.dataset.author});
  document.querySelectorAll('.site-table-row').forEach(row=>{const manager=latest[row.dataset.siteRow];if(manager)row.querySelector('.site-manager').textContent=manager});
}
function updateRecentReportLinks(){if(window.MIN_WORKS_BATCH)return window.MIN_WORKS_BATCH.recent();
  document.querySelectorAll('.recent-report-link').forEach(link=>{const card=[...document.querySelectorAll('.report-card')].find(report=>report.dataset.site===link.dataset.reportSite);link.disabled=!card;if(card?.dataset.createdAt)link.textContent='방금 전'});
}
function attachRecentReportLink(link){link.addEventListener('click',()=>{if(window.MIN_WORKS_BATCH)return window.MIN_WORKS_BATCH.openRecent(link);const card=[...document.querySelectorAll('.report-card')].find(report=>report.dataset.site===link.dataset.reportSite);if(!card){notify('등록된 공사일보가 없습니다.');return}showView('daily');card.click();});}
document.querySelectorAll('.recent-report-link').forEach(attachRecentReportLink);updateSiteManagersFromReports();updateRecentReportLinks();

function resizeProcessRows(wanted){
  const rows=document.getElementById('processRows');
  while(rows.children.length<wanted)addProcessRow();
  while(rows.children.length>wanted&&rows.children.length>1)rows.lastElementChild.remove();
}
function applyProcessRowCount(){
  if(window.MIN_WORKS_BATCH?.hasDraft())return;
  resizeProcessRows(Number(userSettings.processRows)||1);
}
function applyDisplayMode(){
  const physicalMobile=window.matchMedia('(pointer: coarse)').matches&&window.innerWidth<=1100;
  const foldOpen=physicalMobile&&window.innerWidth>700;
  const previewMobile=!physicalMobile&&userSettings.displayMode==='mobile';
  document.body.classList.toggle('auto-mobile',physicalMobile);
  document.body.classList.toggle('force-mobile',previewMobile);
  document.body.classList.toggle('force-galaxy',previewMobile);
  document.body.classList.toggle('force-fold',foldOpen);
  document.body.classList.remove('force-iphone');
  const selected=physicalMobile?'mobile':userSettings.displayMode;
  document.querySelectorAll('[data-display-mode]').forEach(button=>button.classList.toggle('active',button.dataset.displayMode===selected));
}
window.addEventListener('resize',applyDisplayMode,{passive:true});
window.matchMedia('(pointer: coarse)').addEventListener?.('change',applyDisplayMode);
function applyExtendedSettings(){
  const list=document.querySelector('.site-list'),cards=[...list.children];
  cards.forEach((card,index)=>{if(card.dataset.originalOrder==null)card.dataset.originalOrder=String(index)});
  cards.sort((a,b)=>Number(a.dataset.originalOrder)-Number(b.dataset.originalOrder)).forEach(card=>list.appendChild(card));
  const count=Number(userSettings.siteCount)||4;[...list.querySelectorAll('.site-card')].forEach((card,index)=>{card.hidden=index>=count;card.classList.toggle('is-setting-hidden',index>=count)});
  applyDisplayMode();
  const retentionMap={'3개월':'3','6개월':'6','1년':'12','계속':'forever'};const retention=document.getElementById('retentionPeriod');if(retention&&retentionMap[userSettings.retention]){retention.value=retentionMap[userSettings.retention];retention.dispatchEvent(new Event('change'))}
  if(document.getElementById('processRows'))applyProcessRowCount();
  document.body.dataset.photoQuality=userSettings.photoQuality;document.body.dataset.autosave=userSettings.autosave?'on':'off';document.body.dataset.wifiOnly=userSettings.wifiOnly?'on':'off';
}
document.querySelectorAll('[data-display-mode]').forEach(button=>button.addEventListener('click',()=>{userSettings.displayMode=button.dataset.displayMode;saveUserSettings()}));
document.querySelector('[data-select-setting="startView"]').addEventListener('change',event=>showView(event.target.value));

// 공사일보 자동 임시 저장
const draftKey='minWorksDailyDraftV2';
function saveDailyDraft(){if(window.MIN_WORKS_BATCH)return window.MIN_WORKS_BATCH.saveDraft();if(!userSettings.autosave)return;const fields=[...document.querySelectorAll('#dailyForm input, #dailyForm select, #dailyForm textarea')];localStorage.setItem(draftKey,JSON.stringify(fields.map(field=>({name:field.name||field.placeholder||field.type,value:field.value}))));}
function restoreDailyDraft(){if(window.MIN_WORKS_BATCH)return window.MIN_WORKS_BATCH.restoreDraft();if(!userSettings?.autosave)return;try{const saved=JSON.parse(localStorage.getItem(draftKey)||'[]'),fields=[...document.querySelectorAll('#dailyForm input, #dailyForm select, #dailyForm textarea')];saved.forEach((item,index)=>{if(fields[index]&&item.value)fields[index].value=item.value});if(saved.length)notify('자동 저장된 공사일보 초안을 불러왔습니다.')}catch{localStorage.removeItem(draftKey)}}
document.getElementById('dailyForm').addEventListener('input',()=>{clearTimeout(window.minWorksDraftTimer);window.minWorksDraftTimer=setTimeout(saveDailyDraft,350)});

// 설정 내보내기를 실제 JSON 파일로 제공
document.getElementById('exportMySettings').addEventListener('click',()=>{const blob=new Blob([JSON.stringify(userSettings,null,2)],{type:'application/json'}),link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='min-works-settings.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);});

// 시작 화면 설정은 새로 열 때 적용
if(userSettings.startView&&userSettings.startView!=='dashboard')showView(userSettings.startView);
applyExtendedSettings();



/* SOURCE: revision-8.js */
(() => {
  'use strict';

  const CALENDAR_KEY = 'minWorksCompanyCalendarV1';
  const kstToday = getKstDate();
  let calendarMonth = new Date(kstToday.getFullYear(), kstToday.getMonth(), 1);
  let selectedDate = dateKey(kstToday);
  let calendarEvents = loadCalendarEvents();
  let activeCalendarFilter = 'all';

  enableBackNavigation();
  makeBrandHomeButton();
  connectBriefingCards();
  connectSiteStatusFilters();
  connectPhotoShortcut();
  connectFinanceMonthButtons();
  initializeInternalCalendar();
  initializePersonalGoogleCalendar();

  function enableBackNavigation() {
    const originalShowView = showView;
    let restoringHistory = false;
    const visibleView = () => document.querySelector('.view.active')?.id.replace(/View$/, '') || 'dashboard';
    const initialView = visibleView();
    history.replaceState({ minWorks: true, view: initialView }, '', location.href);

    window.showView = function(name) {
      originalShowView(name);
      if (!restoringHistory && history.state?.view !== name) {
        history.pushState({ minWorks: true, view: name }, '', `#${name}`);
      }
    };

    window.addEventListener('popstate', event => {
      closeTopLayer();
      const view = event.state?.minWorks ? event.state.view : 'dashboard';
      restoringHistory = true;
      originalShowView(view || 'dashboard');
      restoringHistory = false;
    });
  }

  function closeTopLayer() {
    document.querySelectorAll('.show').forEach(element => {
      if (element.classList.contains('view')) return;
      element.classList.remove('show');
    });
    document.querySelectorAll('.admin-security-modal').forEach(element => element.hidden = true);
  }

  function makeBrandHomeButton() {
    const brand = document.querySelector('.brand');
    if (!brand) return;
    brand.tabIndex = 0;
    brand.setAttribute('role', 'button');
    brand.setAttribute('aria-label', '홈으로 이동');
    brand.title = '홈으로 이동';
    const goHome = () => {
      showView('dashboard');
      document.querySelectorAll('[data-view]').forEach(button => button.classList.toggle('active', button.dataset.view === 'dashboard'));
    };
    brand.addEventListener('click', goHome);
    brand.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        goHome();
      }
    });
  }

  function connectBriefingCards() {
    document.querySelectorAll('.briefing-item').forEach(button => {
      button.addEventListener('click', () => {
        const site = button.querySelector('b')?.textContent.trim();
        showView('sites');
        document.querySelectorAll('.site-table-row').forEach(row => row.classList.toggle('focused-site', row.dataset.siteRow === site));
        document.querySelector(`[data-site-row="${cssEscape(site)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        notify(`${site} 현장으로 이동했습니다.`);
      });
    });
  }

  function connectSiteStatusFilters() {
    const buttons = [...document.querySelectorAll('.filter-row .filter')];
    const table = document.querySelector('.site-table');
    if (!buttons.length || !table) return;
    const keys = ['active','complete'];
    const sampleDates = [
      ['2026-07-01','2026-09-30'],
      ['2026-08-01','2026-09-15'],
      ['2026-08-15','2027-02-28'],
      ['2026-08-05','2026-10-31']
    ];
    document.querySelectorAll('.site-table-row').forEach((row,index) => {
      row.dataset.startDate ||= sampleDates[index]?.[0] || '';
      row.dataset.endDate ||= sampleDates[index]?.[1] || '';
    });
    buttons.forEach((button,index) => button.dataset.siteStatus = keys[index]);
    let empty = document.createElement('div');
    empty.className = 'site-filter-empty';
    empty.hidden = true;
    table.appendChild(empty);
    let activeKey = buttons.find(button => button.classList.contains('active'))?.dataset.siteStatus || 'active';
    const classify = row => {
      const today = dateKey(kstToday);
      if (row.dataset.endDate && row.dataset.endDate < today) return 'complete';
      return 'active';
    };
    const render = () => {
      const rows = [...document.querySelectorAll('.site-table-row')];
      const counts = { active:0, scheduled:0, complete:0 };
      rows.forEach(row => {
        row.dataset.projectStatus = classify(row);
        counts[row.dataset.projectStatus] += 1;
      });
      buttons.forEach(button => {
        const key = button.dataset.siteStatus;
        const label = key === 'active' ? '진행 중' : '완료';
        button.textContent = `${label} ${counts[key]}`;
        button.classList.toggle('active', key === activeKey);
      });
      let visible = 0;
      rows.forEach(row => {
        const show = row.dataset.projectStatus === activeKey;
        row.hidden = !show;
        if (show) visible += 1;
      });
      empty.hidden = visible > 0;
      empty.textContent = activeKey === 'complete' ? '준공일이 지난 현장이 없습니다.' : '진행 중인 현장이 없습니다.';
    };
    buttons.forEach(button => button.addEventListener('click', () => {
      activeKey = button.dataset.siteStatus;
      render();
    }));
    window.refreshProjectStatuses = render;
    render();
  }

  function connectPhotoShortcut() {
    const oldButton = document.getElementById('photoBtn');
    if (!oldButton) return;
    const button = oldButton.cloneNode(true);
    oldButton.replaceWith(button);
    button.addEventListener('click', () => {
      showView('daily');
      openDailyEditor();
      setTimeout(() => document.querySelector('.photo-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
      notify('공사일보의 현장사진 등록 화면을 열었습니다.');
    });
  }

  function connectFinanceMonthButtons() {
    const period = document.querySelector('.finance-period');
    if (!period) return;
    const label = period.querySelector('b');
    const buttons = period.querySelectorAll('button');
    let shown = new Date(kstToday.getFullYear(), kstToday.getMonth(), 1);
    const render = () => label.textContent = `${shown.getFullYear()}년 ${shown.getMonth() + 1}월`;
    buttons[0]?.addEventListener('click', () => { shown = new Date(shown.getFullYear(), shown.getMonth() - 1, 1); render(); notify('선택한 달의 자금 내역을 표시했습니다.'); });
    buttons[1]?.addEventListener('click', () => { shown = new Date(shown.getFullYear(), shown.getMonth() + 1, 1); render(); notify('선택한 달의 자금 내역을 표시했습니다.'); });
    render();
  }

  function initializeInternalCalendar() {
    const view = document.getElementById('calendarView');
    if (!view) return;
    view.querySelector('.section-title .eyebrow').textContent = 'MIN WORKS CALENDAR';
    const account = view.querySelector('.google-account-bar');
    if (account) {
      account.classList.add('internal-calendar-bar');
      account.querySelector('.google-g').textContent = 'MIN';
      account.querySelector('b').textContent = 'MIN WORKS 회사 일정';
      account.querySelector('small').textContent = '회사 내부 일정 · 오늘 이후 자동 표시';
      account.querySelector('span').innerHTML = '<i></i>사용 중';
    }

    const month = view.querySelector('.mini-month');
    const header = month.querySelector('header');
    const originalButtons = header.querySelectorAll('button');
    originalButtons[0].id = 'calendarPrevMonth';
    originalButtons[1].id = 'calendarNextMonth';
    const todayButton = document.createElement('button');
    todayButton.id = 'calendarToday';
    todayButton.className = 'calendar-today-button';
    todayButton.textContent = '오늘';
    header.insertBefore(todayButton, originalButtons[1]);

    document.getElementById('calendarPrevMonth').addEventListener('click', () => changeCalendarMonth(-1));
    document.getElementById('calendarNextMonth').addEventListener('click', () => changeCalendarMonth(1));
    todayButton.addEventListener('click', () => {
      calendarMonth = new Date(kstToday.getFullYear(), kstToday.getMonth(), 1);
      selectedDate = dateKey(kstToday);
      renderCalendar();
    });

    const oldNewButton = document.getElementById('newCalendarEvent');
    const newButton = oldNewButton.cloneNode(true);
    oldNewButton.replaceWith(newButton);
    newButton.addEventListener('click', openCalendarForm);
    createCalendarForm();

    document.querySelectorAll('[data-calendar-filter]').forEach(button => {
      button.addEventListener('click', () => {
        activeCalendarFilter = button.dataset.calendarFilter;
        renderCalendarAgenda();
      });
    });
    renderCalendar();
  }

  function initializePersonalGoogleCalendar() {
    const calendarView = document.getElementById('calendarView');
    const companyBar = calendarView?.querySelector('.internal-calendar-bar');
    if (!calendarView || !companyBar) return;
    const storageKey = 'minWorksPersonalGoogleCalendarV1';
    let connected = localStorage.getItem(storageKey) === 'connected';
    const settingsGoogle = document.querySelector('[data-settings-panel="data"] .connection-card');
    const card = document.createElement('section');
    card.className = 'personal-calendar-card';
    companyBar.insertAdjacentElement('afterend', card);

    const modal = document.createElement('div');
    modal.className = 'google-consent-modal';
    modal.innerHTML = `<div class="google-consent-backdrop"></div><section><button class="google-consent-close" aria-label="닫기">×</button><header><span class="google-g">G</span><div><p class="eyebrow">OPTIONAL CONNECTION</p><h2>개인 Google 캘린더 연결</h2></div></header><div class="google-warning"><span class="material-symbols-rounded">privacy_tip</span><div><b>연결 전에 꼭 확인해주세요.</b><p>개인 캘린더 연결은 선택 사항이며 회사 공동 일정 사용에는 영향을 주지 않습니다.</p></div></div><ul><li><b>나에게만 표시</b><span>개인 일정은 본인 화면에서만 보이고 다른 직원에게 자동 공유되지 않습니다.</span></li><li><b>회사 공유는 별도 등록</b><span>직원들과 공유할 일정은 MIN WORKS 회사 일정에 따로 등록해야 합니다.</span></li><li><b>읽기 전용 연결</b><span>앱은 일정을 보여주기 위한 권한만 요청하며 Google 원본 일정을 수정하지 않습니다.</span></li><li><b>언제든 연결 해제</b><span>연결을 해제해도 Google 캘린더의 원본 일정은 삭제되지 않습니다.</span></li></ul><label class="google-consent-check"><input type="checkbox"><span>위 내용을 확인했고 개인 캘린더 연결에 동의합니다.</span></label><div class="google-consent-actions"><button class="google-consent-cancel">취소</button><button class="google-consent-confirm" disabled>동의하고 연결</button></div></section>`;
    document.body.appendChild(modal);

    const render = () => {
      card.classList.toggle('connected', connected);
      card.innerHTML = connected
        ? `<div class="google-calendar-icon">G</div><div><b>개인 Google 캘린더</b><small>내 화면에만 표시 · 회사 공동 일정과 분리</small></div><span class="google-connected"><i></i>연결됨</span><button class="google-disconnect">연결 해제</button>`
        : `<div class="google-calendar-icon">G</div><div><b>개인 Google 캘린더</b><small>원하는 직원만 선택적으로 연결할 수 있습니다.</small></div><em>선택 사항</em><button class="google-connect">주의사항 확인 후 연결</button>`;
      card.querySelector('.google-connect')?.addEventListener('click', () => modal.classList.add('show'));
      card.querySelector('.google-disconnect')?.addEventListener('click', () => {
        if (!confirm('개인 Google 캘린더 연결을 해제할까요?\nGoogle의 원본 일정은 삭제되지 않습니다.')) return;
        connected = false;
        localStorage.removeItem(storageKey);
        render();
        notify('개인 Google 캘린더 연결을 해제했습니다.');
      });
      if (settingsGoogle) {
        settingsGoogle.querySelector('b').textContent = '개인 Google 캘린더';
        settingsGoogle.querySelector('small').textContent = connected ? '내 계정에만 연결됨 · 회사 일정과 분리' : '선택 사항 · 일정 탭에서 연결';
        settingsGoogle.querySelector('em').textContent = connected ? '연결됨' : '미연결';
        settingsGoogle.querySelector('em').classList.toggle('waiting', !connected);
      }
    };
    const close = () => {
      modal.classList.remove('show');
      modal.querySelector('input').checked = false;
      modal.querySelector('.google-consent-confirm').disabled = true;
    };
    modal.querySelector('.google-consent-close').addEventListener('click', close);
    modal.querySelector('.google-consent-cancel').addEventListener('click', close);
    modal.querySelector('.google-consent-backdrop').addEventListener('click', close);
    modal.querySelector('input').addEventListener('change', event => modal.querySelector('.google-consent-confirm').disabled = !event.target.checked);
    modal.querySelector('.google-consent-confirm').addEventListener('click', () => {
      connected = true;
      localStorage.setItem(storageKey, 'connected');
      close();
      render();
      notify('개인 Google 캘린더 연결을 저장했습니다.');
    });
    render();
  }

  function changeCalendarMonth(amount) {
    calendarMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + amount, 1);
    selectedDate = '';
    renderCalendar();
  }

  function renderCalendar() {
    const title = document.querySelector('.mini-month header h3');
    const grid = document.querySelector('.mini-month .month-grid');
    if (!title || !grid) return;
    title.textContent = `${calendarMonth.getFullYear()}년 ${calendarMonth.getMonth() + 1}월`;
    grid.replaceChildren();
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    for (let index = 0; index < firstDay; index++) grid.appendChild(document.createElement('i'));
    for (let day = 1; day <= totalDays; day++) {
      const date = new Date(year, month, day);
      const key = dateKey(date);
      const events = calendarEvents.filter(event => event.date === key);
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'calendar-day';
      cell.textContent = day;
      cell.dataset.date = key;
      if (key === dateKey(kstToday)) cell.classList.add('today');
      if (key === selectedDate) cell.classList.add('selected');
      if (events.some(event => event.type === 'business')) cell.classList.add('has-business');
      if (events.some(event => event.type === 'attendance')) cell.classList.add('has-attendance');
      if (events.some(event => event.type === 'business') && events.some(event => event.type === 'attendance')) cell.classList.add('has-both');
      cell.addEventListener('click', () => {
        selectedDate = key;
        document.querySelectorAll('.calendar-day').forEach(item => item.classList.toggle('selected', item.dataset.date === key));
        renderCalendarAgenda();
      });
      grid.appendChild(cell);
    }
    renderCalendarAgenda();
  }

  function renderCalendarAgenda() {
    const panel = document.querySelector('.calendar-agenda');
    if (!panel) return;
    panel.querySelectorAll('.agenda-date,.calendar-empty').forEach(item => item.remove());
    const todayKey = dateKey(kstToday);
    let events = calendarEvents.filter(event => event.date >= todayKey);
    if (selectedDate) events = events.filter(event => event.date === selectedDate || !isCurrentCalendarMonthSelected());
    if (activeCalendarFilter !== 'all') events = events.filter(event => event.type === activeCalendarFilter);
    events.sort((a, b) => `${a.date} ${a.time || '00:00'}`.localeCompare(`${b.date} ${b.time || '00:00'}`));
    if (!events.length) {
      const empty = document.createElement('div');
      empty.className = 'calendar-empty';
      empty.innerHTML = `<span class="material-symbols-rounded">event_available</span><b>${selectedDate ? formatDateHeading(selectedDate) : '다가오는 일정'}이 없습니다.</b><small>‘일정 등록’을 눌러 회사 일정을 추가할 수 있습니다.</small>`;
      panel.appendChild(empty);
      renderHomeCalendar();
      return;
    }
    const grouped = Map.groupBy ? Map.groupBy(events, event => event.date) : groupEvents(events);
    for (const [date, items] of grouped) {
      const group = document.createElement('div');
      group.className = 'agenda-date';
      const heading = document.createElement('h4');
      heading.textContent = formatDateHeading(date);
      group.appendChild(heading);
      items.forEach(event => group.appendChild(createAgendaEvent(event)));
      panel.appendChild(group);
    }
    renderHomeCalendar();
  }

  function createAgendaEvent(event) {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = `agenda-event ${event.type}`;
    item.dataset.source = event.type;
    item.innerHTML = `<i></i><time>${escapeHtml(event.time || '종일')}</time><div><b>${escapeHtml(event.title)}</b><small>${event.type === 'attendance' ? '근태 관리' : '회사 주요 일정'}${event.memo ? ' · ' + escapeHtml(event.memo) : ''}</small></div><span class="material-symbols-rounded">chevron_right</span>`;
    item.addEventListener('click', () => openCalendarForm(event));
    return item;
  }

  function createCalendarForm() {
    const modal = document.createElement('div');
    modal.id = 'calendarEventModal';
    modal.className = 'calendar-event-modal';
    modal.innerHTML = `<div class="calendar-event-backdrop"></div><section><header><div><p class="eyebrow">COMPANY SCHEDULE</p><h2 id="calendarFormTitle">회사 일정 등록</h2></div><button type="button" id="closeCalendarForm">×</button></header><form id="calendarEventForm"><input type="hidden" name="id"><label>일정명<input name="title" required maxlength="60" placeholder="예: 현장 준공, 직원 연차"></label><div class="calendar-form-grid"><label>날짜<input name="date" type="date" required></label><label>시간<input name="time" type="time"></label><label>구분<select name="type"><option value="business">회사 주요 일정</option><option value="attendance">근태 관리</option></select></label></div><label>메모<input name="memo" maxlength="100" placeholder="필요한 내용을 간단히 입력"></label><div class="calendar-form-actions"><button type="button" class="calendar-delete" id="deleteCalendarEvent" hidden>삭제</button><button type="submit" class="primary">저장</button></div></form></section>`;
    document.body.appendChild(modal);
    modal.querySelector('.calendar-event-backdrop').addEventListener('click', closeCalendarForm);
    document.getElementById('closeCalendarForm').addEventListener('click', closeCalendarForm);
    document.getElementById('calendarEventForm').addEventListener('submit', saveCalendarEvent);
    document.getElementById('deleteCalendarEvent').addEventListener('click', deleteCalendarEvent);
  }

  function openCalendarForm(existing) {
    const form = document.getElementById('calendarEventForm');
    form.reset();
    form.elements.id.value = existing?.id || '';
    form.elements.title.value = existing?.title || '';
    form.elements.date.value = existing?.date || selectedDate || dateKey(kstToday);
    form.elements.time.value = existing?.time || '';
    form.elements.type.value = existing?.type || 'business';
    form.elements.memo.value = existing?.memo || '';
    document.getElementById('calendarFormTitle').textContent = existing?.id ? '회사 일정 수정' : '회사 일정 등록';
    document.getElementById('deleteCalendarEvent').hidden = !existing?.id;
    document.getElementById('calendarEventModal').classList.add('show');
    setTimeout(() => form.elements.title.focus(), 50);
  }

  function closeCalendarForm() {
    document.getElementById('calendarEventModal').classList.remove('show');
  }

  function saveCalendarEvent(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const record = { id: data.id || crypto.randomUUID(), title: data.title.trim(), date: data.date, time: data.time, type: data.type, memo: data.memo.trim() };
    if (!record.title || !record.date) return;
    const index = calendarEvents.findIndex(item => item.id === record.id);
    if (index >= 0) calendarEvents[index] = record; else calendarEvents.push(record);
    persistCalendarEvents();
    calendarMonth = new Date(`${record.date}T00:00:00`);
    calendarMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1);
    selectedDate = record.date;
    closeCalendarForm();
    renderCalendar();
    notify(index >= 0 ? '회사 일정을 수정했습니다.' : '회사 일정을 등록했습니다.');
  }

  function deleteCalendarEvent() {
    const id = document.getElementById('calendarEventForm').elements.id.value;
    if (!id || !confirm('이 일정을 삭제할까요?')) return;
    calendarEvents = calendarEvents.filter(event => event.id !== id);
    persistCalendarEvents();
    closeCalendarForm();
    renderCalendar();
    notify('회사 일정을 삭제했습니다.');
  }

  function renderHomeCalendar() {
    const list = document.querySelector('.home-event-list');
    if (!list) return;
    const todayKey = dateKey(kstToday);
    const events = calendarEvents.filter(event => event.date >= todayKey).sort((a,b) => a.date.localeCompare(b.date)).slice(0,3);
    list.replaceChildren();
    if (!events.length) {
      const empty = document.createElement('button');
      empty.className = 'home-calendar-empty';
      empty.innerHTML = '<span class="material-symbols-rounded">event_available</span><b>다가오는 회사 일정이 없습니다.</b><small>일정 탭에서 새 일정을 등록하세요.</small>';
      empty.addEventListener('click', () => showView('calendar'));
      list.appendChild(empty);
      return;
    }
    events.forEach(event => {
      const date = new Date(`${event.date}T00:00:00`);
      const item = document.createElement('button');
      item.className = 'home-event';
      item.innerHTML = `<time><b>${date.getDate()}</b><small>${date.getMonth()+1}월</small></time><div><span class="event-type ${event.type === 'attendance' ? 'leave' : 'site'}">${event.type === 'attendance' ? '근태' : '회사'}</span><b>${escapeHtml(event.title)}</b></div><em>${relativeDay(event.date)}</em>`;
      item.addEventListener('click', () => { selectedDate = event.date; calendarMonth = new Date(date.getFullYear(), date.getMonth(), 1); showView('calendar'); renderCalendar(); });
      list.appendChild(item);
    });
  }

  function loadCalendarEvents() {
    try {
      const saved = JSON.parse(localStorage.getItem(CALENDAR_KEY) || '[]');
      return Array.isArray(saved) ? saved.filter(event => event.id && event.title && event.date) : [];
    } catch (_) {
      return [];
    }
  }

  function persistCalendarEvents() {
    localStorage.setItem(CALENDAR_KEY, JSON.stringify(calendarEvents));
  }

  function getKstDate() {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
    const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
    return new Date(Number(values.year), Number(values.month) - 1, Number(values.day));
  }

  function dateKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
  }

  function formatDateHeading(key) {
    const date = new Date(`${key}T00:00:00`);
    return new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' }).format(date);
  }

  function relativeDay(key) {
    const date = new Date(`${key}T00:00:00`);
    const diff = Math.round((date - kstToday) / 86400000);
    return diff === 0 ? '오늘' : diff === 1 ? '내일' : `D-${diff}`;
  }

  function groupEvents(events) {
    const groups = new Map();
    events.forEach(event => {
      if (!groups.has(event.date)) groups.set(event.date, []);
      groups.get(event.date).push(event);
    });
    return groups;
  }

  function isCurrentCalendarMonthSelected() {
    if (!selectedDate) return false;
    const date = new Date(`${selectedDate}T00:00:00`);
    return date.getFullYear() === calendarMonth.getFullYear() && date.getMonth() === calendarMonth.getMonth();
  }

  function cssEscape(value) {
    return window.CSS?.escape ? CSS.escape(value) : String(value).replace(/["\\]/g, '\\$&');
  }

  function escapeHtml(value) {
    return String(value || '').replace(/[&<>'"]/g, character => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', "'":'&#39;', '"':'&quot;' })[character]);
  }
})();

/* Storage manager and site archive export */
(() => {
  'use strict';
  const TRASH_KEY='minworks_storage_trash_v1',RETENTION_KEY='minworks_storage_retention_v1',EXPORTED_KEY='minworks_exported_sites_v2'/* v1에는 일보 한 건만 저장한 기록이 섞여 있어 쓰지 않습니다. */;
  const encoder=new TextEncoder();
  const cards=()=>[...document.querySelectorAll('.report-card')];
  const cardPhotos=card=>Array.isArray(card.reportPhotos)?card.reportPhotos:[];
  const safe=value=>String(value||'MIN_WORKS').replace(/[\\/:*?"<>|]/g,'_').trim();
  const bytes=value=>encoder.encode(String(value||'')).length;
  function formatBytes(value){const size=Math.max(0,Number(value)||0);if(size<1024)return `${size} B`;if(size<1048576)return `${(size/1024).toFixed(1)} KB`;if(size<1073741824)return `${(size/1048576).toFixed(1)} MB`;return `${(size/1073741824).toFixed(1)} GB`}
  function read(key,fallback){try{return JSON.parse(localStorage.getItem(key)||JSON.stringify(fallback))}catch{return fallback}}
  function siteStats(){const map=new Map();cards().forEach(card=>{const site=card.dataset.site||'현장 미지정',current=map.get(site)||{site,reports:0,photos:0,photoBytes:0,documentBytes:0};current.reports+=1;current.documentBytes+=bytes(card.textContent)+bytes(JSON.stringify(card.reportProcesses||[]));cardPhotos(card).forEach(photo=>{current.photos+=1;current.photoBytes+=Number(photo.size)||0});map.set(site,current)});return [...map.values()]}
  function localDataBytes(){let total=0;for(let index=0;index<localStorage.length;index+=1){const key=localStorage.key(index);total+=bytes(key)+bytes(localStorage.getItem(key))}return total}
  async function cloudStats(){if(window.MIN_WORKS_TEST)return null;const token=localStorage.getItem('minWorksSessionV1');if(!token)return null;try{const response=await fetch('https://min-works-api.forjaejun.workers.dev/storage-stats',{headers:{Authorization:`Bearer ${token}`}});return response.ok?response.json():null}catch{return null}}
  async function refreshStorage(){
    const stats=siteStats(),photoBytes=stats.reduce((sum,item)=>sum+item.photoBytes,0),documentBytes=localDataBytes()+stats.reduce((sum,item)=>sum+item.documentBytes,0);
    const cloud=await cloudStats();const shownPhotoBytes=Number(cloud?.photoBytes)||photoBytes,shownDocumentBytes=Number(cloud?.documentBytes)||documentBytes;
    const usage=Number(cloud?.totalBytes)||(shownPhotoBytes+shownDocumentBytes),quota=Number(cloud?.quotaBytes)||0,other=Math.max(0,usage-shownPhotoBytes-shownDocumentBytes),percent=quota?Math.min(100,usage/quota*100):0;
    const set=(id,value)=>{const element=document.getElementById(id);if(element)element.textContent=value};
    set('storageMiniValue',quota?`${formatBytes(usage)} / ${formatBytes(quota)}`:formatBytes(usage));set('storageMiniBreakdown',`사진 ${formatBytes(shownPhotoBytes)} · 문서 ${formatBytes(shownDocumentBytes)}`);
    set('storageUsed',formatBytes(usage));set('storageQuota',cloud?`회사 클라우드 ${formatBytes(quota)} 중 사용`:'연결 전 임시 사용량');set('storagePercent',`${percent.toFixed(percent<1?2:0)}%`);set('storagePhotos',formatBytes(shownPhotoBytes));set('storageDocuments',formatBytes(shownDocumentBytes));set('storageOther',formatBytes(other));
    ['storageMiniBar','storageMainBar'].forEach(id=>{const bar=document.getElementById(id);if(bar)bar.style.width=`${Math.max(percent,usage?1:0)}%`});
    renderSites(stats);renderTrash();
  }
  function renderSites(stats){
    const list=document.getElementById('storageSiteList');if(!list)return;
    if(!stats.length){list.innerHTML='<p class="storage-empty">내보낼 현장 자료가 없습니다.</p>';return}
    list.innerHTML=stats.map(item=>`<article class="storage-site-row" data-storage-site="${escapeHtml(item.site)}"><div><b>${escapeHtml(item.site)}</b><small>공사일보 ${item.reports}개 · 사진 ${item.photos}장 · 확인된 원본 ${formatBytes(item.photoBytes)}</small></div><strong>${formatBytes(item.photoBytes+item.documentBytes)}</strong><div><button data-site-zip><span class="material-symbols-rounded">folder_zip</span>ZIP</button><button data-site-pdf><span class="material-symbols-rounded">picture_as_pdf</span>PDF</button><button class="danger" data-site-clean><span class="material-symbols-rounded">delete</span>정리</button></div></article>`).join('');
    list.querySelectorAll('[data-site-zip]').forEach(button=>button.addEventListener('click',()=>exportSiteZip(button.closest('[data-storage-site]').dataset.storageSite)));
    list.querySelectorAll('[data-site-pdf]').forEach(button=>button.addEventListener('click',()=>openSitePdf(button.closest('[data-storage-site]').dataset.storageSite)));
    list.querySelectorAll('[data-site-clean]').forEach(button=>button.addEventListener('click',()=>requestSiteCleanup(button.closest('[data-storage-site]').dataset.storageSite)));
  }
  function reportText(card){const processes=Array.isArray(card.reportProcesses)?card.reportProcesses:[];return [`MIN WORKS 공사일보`,`현장: ${card.dataset.site||''}`,`작성일: ${card.dataset.reportDate||''}`,`작성자: ${card.querySelector('.report-author b')?.textContent||''}`,`요약: ${card.querySelector('div>p')?.textContent||''}`,`총출력: ${processes.reduce((sum,item)=>sum+(Number(item.today)||0),0)}명`,...processes.map(item=>`${item.name}: 금일 ${item.today||0}명 / 누계 ${item.cumulative||0}명 / ${item.work||'작업내용 없음'}`),'',`특이사항:`,(card.dataset.note||'없음').replace(/\r?\n/g,'\r\n')].join('\r\n')}
  // PC 크롬·엣지에서는 저장할 위치를 먼저 고릅니다. 지원하지 않는 기기(아이폰 등)는 기기의 기본 위치로 내려받습니다.
  async function pickZipTarget(name){
    if(!window.showSaveFilePicker)return null;
    try{return await window.showSaveFilePicker({id:'minworks-zip',startIn:'downloads',suggestedName:name,types:[{description:'ZIP 파일',accept:{'application/zip':['.zip']}}]})}
    catch(error){if(error.name==='AbortError')return false;console.warn('Save picker unavailable',error);return null}
  }
  let zipBusy=false;
  async function exportSiteZip(site){
    if(zipBusy)return notify('ZIP 파일을 만들고 있습니다. 잠시만 기다려 주세요.');
    const selected=cards().filter(card=>card.dataset.site===site);if(!selected.length)return notify('내보낼 자료가 없습니다.');
    zipBusy=true;
    try{
      const fileName=`${safe(site)}_MIN_WORKS_현장자료.zip`,target=await pickZipTarget(fileName);
      if(target===false)return notify('ZIP 저장을 취소했습니다.');
      const total=selected.reduce((sum,card)=>sum+cardPhotos(card).length,0),entries=[],used=new Set();let done=0,missing=0;
      notify('현장 ZIP 파일을 만들고 있습니다.');
      for(let index=0;index<selected.length;index+=1){
        const card=selected[index],folder=`${safe(site)}/${safe(card.dataset.reportDate||`일보_${index+1}`)}`;
        // 같은 날짜의 일보가 여러 건이면 폴더를 나눠 서로 덮어쓰지 않게 합니다.
        let base=folder;for(let n=2;used.has(base);n+=1)base=`${folder}_${n}`;used.add(base);
        entries.push({name:`${base}/공사일보.txt`,data:encoder.encode(reportText(card))});
        for(let photoIndex=0;photoIndex<cardPhotos(card).length;photoIndex+=1){
          const photo=cardPhotos(card)[photoIndex];
          try{
            const response=await fetch(photo.src);if(!response.ok)throw Error(`사진 응답 ${response.status}`);
            const blob=await response.blob(),extension=(blob.type.split('/')[1]||'jpg').replace('jpeg','jpg');
            entries.push({name:`${base}/사진_${photoIndex+1}.${extension}`,data:new Uint8Array(await blob.arrayBuffer())});
          }catch(error){missing+=1;console.warn('ZIP photo skipped',error)}
          done+=1;if(done%10===0&&done<total)notify(`사진을 담고 있습니다. ${done} / ${total}장`);
        }
      }
      const blob=new Blob([makeZip(entries)],{type:'application/zip'});
      if(target){const writer=await target.createWritable();try{await writer.write(blob);await writer.close()}catch(error){await writer.abort().catch(()=>{});throw error}}
      else{const anchor=document.createElement('a');anchor.href=URL.createObjectURL(blob);anchor.download=fileName;anchor.click();setTimeout(()=>URL.revokeObjectURL(anchor.href),60000)}
      if(missing){const exported=read(EXPORTED_KEY,{});delete exported[site];localStorage.setItem(EXPORTED_KEY,JSON.stringify(exported));alert(`ZIP은 저장했지만 사진 ${total}장 중 ${missing}장을 담지 못했습니다.\n인터넷 연결을 확인하고 다시 받아 주세요. 다 담길 때까지 앱 자료를 정리하지 마세요.`);return}
      markExported(site,'ZIP');notify(target?`${target.name} 파일을 선택한 위치에 저장했습니다.`:`${site} 현장 ZIP을 내려받았습니다.`);
      document.dispatchEvent(new CustomEvent('minworks:exported',{detail:{site,type:'ZIP'}}));
    }catch(error){console.error('ZIP export failed',error);alert(`ZIP 파일을 저장하지 못했습니다. 저장 위치와 남은 용량을 확인해 주세요.\n${error.message}`)}
    finally{zipBusy=false}
  }
  function makeZip(entries){const local=[],central=[];let offset=0;const now=new Date(),time=(now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1),date=((now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate();entries.forEach(entry=>{const name=encoder.encode(entry.name),data=entry.data instanceof Uint8Array?entry.data:new Uint8Array(entry.data),crc=crc32(data),header=concat(le32(0x04034b50),le16(20),le16(0x0800),le16(0),le16(time),le16(date),le32(crc),le32(data.length),le32(data.length),le16(name.length),le16(0),name);local.push(header,data);const center=concat(le32(0x02014b50),le16(20),le16(20),le16(0x0800),le16(0),le16(time),le16(date),le32(crc),le32(data.length),le32(data.length),le16(name.length),le16(0),le16(0),le16(0),le16(0),le32(0),le32(offset),name);central.push(center);offset+=header.length+data.length});const centralData=concat(...central),localData=concat(...local),end=concat(le32(0x06054b50),le16(0),le16(0),le16(entries.length),le16(entries.length),le32(centralData.length),le32(localData.length),le16(0));return concat(localData,centralData,end)}
  const crcTable=(()=>{const table=new Uint32Array(256);for(let n=0;n<256;n+=1){let value=n;for(let k=0;k<8;k+=1)value=(value&1)?0xedb88320^(value>>>1):value>>>1;table[n]=value>>>0}return table})();
  function crc32(data){let crc=0xffffffff;for(const value of data)crc=crcTable[(crc^value)&255]^(crc>>>8);return (crc^0xffffffff)>>>0}
  function le16(value){return new Uint8Array([value&255,(value>>>8)&255])}function le32(value){return new Uint8Array([value&255,(value>>>8)&255,(value>>>16)&255,(value>>>24)&255])}function concat(...arrays){const length=arrays.reduce((sum,array)=>sum+array.length,0),result=new Uint8Array(length);let offset=0;arrays.forEach(array=>{result.set(array,offset);offset+=array.length});return result}
  function openSitePdf(site){const button=document.querySelector('.all-reports-pdf');if(!button)return notify('PDF 내보내기 기능을 찾지 못했습니다.');button.click();setTimeout(()=>{const select=document.querySelector('.report-download-modal .report-site-select select');if(select&&[...select.options].some(option=>option.value===site)){select.value=site;select.dispatchEvent(new Event('change'))}},0)}
  function markExported(site,type){const exported=read(EXPORTED_KEY,{});exported[site]={type,at:new Date().toISOString(),reports:Object.fromEntries(cards().filter(card=>card.dataset.site===site).map(card=>[recordId(card,'reports'),reportStamp(card)]))};localStorage.setItem(EXPORTED_KEY,JSON.stringify(exported))}
  const reportStamp=card=>card.dataset.updatedAt||card.dataset.createdAt||'';
  // 내보낸 뒤에 새로 쓰거나 고친 일보 수. 예전 기록에는 일보 목록이 없고 ZIP에 특이사항도 빠져 있어 다시 받게 합니다.
  function notExported(site){const saved=read(EXPORTED_KEY,{})[site],list=cards().filter(card=>card.dataset.site===site);return saved?.reports?list.filter(card=>saved.reports[recordId(card,'reports')]!==reportStamp(card)).length:list.length}
  function requestSiteCleanup(site){const exported=read(EXPORTED_KEY,{});if(!exported[site]){notify('안전을 위해 ZIP 또는 PDF로 먼저 내보내주세요.');return}const missing=notExported(site);if(missing){notify(`내보낸 파일에 없는 일보가 ${missing}건 있습니다. ZIP 또는 PDF로 다시 내보낸 뒤 정리해 주세요.`);return}if(!confirm(trashQuestion(site)))return;moveSiteToTrash(site)}
  function trashQuestion(site){const count=cards().filter(card=>card.dataset.site===site).length;return `${site} 현장의 공사일보 ${count}건을 모두 휴지통으로 옮길까요?\n\n다른 직원 화면에서도 사라집니다. 7일 안에 이 기기에서만 복구할 수 있습니다.`}
  function moveSiteToTrash(site){const trash=read(TRASH_KEY,[]),selected=cards().filter(card=>card.dataset.site===site);selected.forEach(card=>{trash.push({site,html:card.outerHTML,photos:cardPhotos(card),processes:card.reportProcesses||[],deletedAt:Date.now()})});try{localStorage.setItem(TRASH_KEY,JSON.stringify(trash))}catch{notify('기기 저장공간이 부족해 휴지통으로 옮기지 않았습니다. 자료는 그대로 있습니다.');return}selected.forEach(card=>card.remove());window.MIN_WORKS_BATCH?.refresh();window.refreshMinWorksSummary?.();refreshStorage();notify(`${site} 자료를 휴지통으로 이동했습니다.`)}
  function renderTrash(){purgeExpiredTrash();const trash=read(TRASH_KEY,[]),count=document.getElementById('storageTrashCount');if(count)count.textContent=`${trash.length}개 자료 · 7일 후 영구 삭제`}
  function purgeExpiredTrash(){const limit=Date.now()-7*86400000,trash=read(TRASH_KEY,[]),kept=trash.filter(item=>Number(item.deletedAt)>limit);if(kept.length!==trash.length)localStorage.setItem(TRASH_KEY,JSON.stringify(kept))}
  // 회사 서버에 저장된 것을 확인한 뒤에만 휴지통을 비웁니다. 실패하면 화면을 되돌리고 휴지통은 그대로 둡니다.
  let restoringTrash=false;
  async function restoreTrash(){
    if(restoringTrash||window.MIN_WORKS_TRANSACTION)return notify('다른 저장이 끝난 뒤 다시 눌러 주세요.');
    const trash=read(TRASH_KEY,[]);if(!trash.length)return notify('복구할 자료가 없습니다.');
    const button=document.getElementById('restoreStorageTrash'),added=[];
    restoringTrash=true;if(button)button.disabled=true;window.MIN_WORKS_TRANSACTION=true;
    const redraw=()=>{window.MIN_WORKS_BATCH?.refresh();window.refreshMinWorksSummary?.()};
    try{
      if(!window.MIN_WORKS_CLOUD)throw Error('회사 자료 연결을 확인해 주세요.');
      notify('휴지통 자료를 회사 자료로 되돌리는 중입니다.');
      redraw();
      const target=document.getElementById('todayReports'),known=new Set(cards().map(card=>recordId(card,'reports')));
      trash.forEach(item=>{
        const wrap=document.createElement('div');wrap.innerHTML=item.html;const card=wrap.firstElementChild;if(!card)return;
        // 이미 목록에 있는 일보는 두 번 넣지 않습니다.
        const id=recordId(card,'reports');if(known.has(id))return;known.add(id);
        card.reportPhotos=item.photos||[];card.reportProcesses=item.processes||[];target.prepend(card);window.attachReportCard?.(card);added.push(card);
      });
      redraw();
      await window.MIN_WORKS_CLOUD.saveNow();
      localStorage.setItem(TRASH_KEY,'[]');
      notify(added.length?`공사일보 ${added.length}건을 복구했습니다.`:'휴지통에 있던 일보는 이미 목록에 있습니다.');
    }catch(error){
      console.warn('Trash restore failed',error);added.forEach(card=>card.remove());redraw();
      notify('복구하지 못했습니다. 자료는 휴지통에 그대로 있습니다. '+(error instanceof TypeError?'인터넷 연결을 확인해 주세요.':error.message||''));
    }finally{
      await new Promise(resolve=>setTimeout(resolve,0));
      window.MIN_WORKS_TRANSACTION=false;restoringTrash=false;if(button)button.disabled=false;refreshStorage();
    }
  }
  function emptyTrash(){const trash=read(TRASH_KEY,[]);if(!trash.length)return notify('휴지통이 비어 있습니다.');if(!confirm(`${trash.length}개 자료를 영구 삭제할까요? 복구할 수 없습니다.`))return;localStorage.setItem(TRASH_KEY,'[]');refreshStorage();notify('휴지통을 비웠습니다.')}
  function offerRetention(site,type){if(!site)return;if(window.MIN_WORKS_TEST){if(type!=='PDF')markExported(site,type);return;}markExported(site,type);setTimeout(()=>{if(confirm(`${site} 내보내기가 완료되었습니다. 앱 자료를 30일간 더 보관할까요?`)){const retention=read(RETENTION_KEY,{});retention[site]={until:Date.now()+30*86400000,type};localStorage.setItem(RETENTION_KEY,JSON.stringify(retention));notify('30일 보관으로 설정했습니다.')}else if(confirm(trashQuestion(site)))moveSiteToTrash(site)},1200)}
  function escapeHtml(value){return String(value||'').replace(/[&<>'"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[char]))}
  document.getElementById('storageRefresh')?.addEventListener('click',refreshStorage);document.getElementById('restoreStorageTrash')?.addEventListener('click',restoreTrash);document.getElementById('emptyStorageTrash')?.addEventListener('click',emptyTrash);
  document.querySelectorAll('[data-view="storage"]').forEach(button=>button.addEventListener('click',()=>setTimeout(refreshStorage,0)));
  document.addEventListener('minworks:exported',event=>offerRetention(event.detail?.site,event.detail?.type));
  document.addEventListener('minworks:storage-refresh',refreshStorage);
  window.refreshMinWorksStorage=refreshStorage;
  refreshStorage();
})();

/* v28 unified workflow and dashboard enhancements */
(() => {
  'use strict';
  const financeAllowed=user=>user?.role==='admin'||['임원','공무팀','관리팀','시공팀'].includes(user?.department);
  window.applyMinWorksAccess=user=>{
    document.querySelectorAll('[data-view="finance"],[data-go="finance"],[data-menu-view="finance"],[data-bottom-view="finance"]').forEach(node=>node.hidden=!financeAllowed(user));
    const canWritePayment=user?.role==='admin'||user?.department==='시공팀';const canWriteReceivable=user?.role==='admin'||['공무팀','관리팀'].includes(user?.department);
    if(document.getElementById('mwOpenPayment'))document.getElementById('mwOpenPayment').hidden=!canWritePayment;
    if(document.getElementById('mwOpenReceivable'))document.getElementById('mwOpenReceivable').hidden=!canWriteReceivable;
    document.body.classList.toggle('finance-restricted',!financeAllowed(user));
    if(!financeAllowed(user)&&document.getElementById('financeView')?.classList.contains('active'))window.showView?.('dashboard');
    const eyebrow=document.querySelector('.greeting-wrap .eyebrow');if(eyebrow)eyebrow.textContent='MIN WORKS';
    const profile=user?.role==='admin'?'관리자':`${user?.department||''} ${user?.name||''} ${user?.rank||''}`.trim();
    const live=document.querySelector('.live-user-welcome');if(live)live.textContent=`${profile}님, MIN WORKS에 오신 것을 환영합니다.`;
  };

  document.querySelector('.greeting-wrap .eyebrow')?.replaceChildren(document.createTextNode('MIN WORKS'));
  const financeNav=document.querySelector('.nav-item[data-view="finance"]');if(financeNav)financeNav.lastChild.textContent=' 공사보고·분석';
  document.querySelectorAll('[data-go="finance"] b').forEach(node=>node.textContent='공사보고·분석');
  document.querySelectorAll('[data-menu-view="finance"] b').forEach(node=>node.textContent='공사보고·분석');
  document.querySelectorAll('option[value="finance"]').forEach(node=>node.textContent='공사보고·분석');
  const mobileFinance=document.querySelector('.mobile-nav [data-view="finance"]');if(mobileFinance)mobileFinance.lastChild.textContent='공사보고·분석';
  const dailyBottom=document.querySelector('.mobile-nav .fab[data-view="daily"]');if(dailyBottom){dailyBottom.classList.remove('fab');dailyBottom.classList.add('daily-highlight');dailyBottom.append(document.createTextNode('공사일보'))}

  const reportEdit=document.createElement('button');reportEdit.hidden=true;reportEdit.type='button';reportEdit.className='record-edit-button';reportEdit.innerHTML='<span class="material-symbols-rounded">edit</span>일보 수정';document.querySelector('#reportViewer .viewer-actions')?.prepend(reportEdit);
  reportEdit.addEventListener('click',()=>{const card=activeReportCard,user=window.MIN_WORKS_USER;if(!card)return;if(user?.role!=='admin'&&card.dataset.author!==currentUser)return notify('관리자 또는 작성자만 수정할 수 있습니다.');const title=prompt('공사일보 제목을 수정하세요.',card.querySelector('div>b')?.textContent||'');if(!title)return;card.querySelector('div>b').textContent=title;document.querySelector('#reportViewer header h2').textContent=title;reportViewer.classList.remove('show');notify('공사일보를 수정했습니다.')});
  const issueEdit=document.createElement('button');issueEdit.type='button';issueEdit.className='record-edit-button';issueEdit.innerHTML='<span class="material-symbols-rounded">edit</span>이슈 수정';document.querySelector('.issue-status-row>div')?.prepend(issueEdit);
  issueEdit.addEventListener('click',()=>{const card=activeIssueCard,user=window.MIN_WORKS_USER;if(!card)return;const owner=card.querySelector('.issue-meta span')?.textContent||'';if(user?.role!=='admin'&&!owner.includes(currentUser))return notify('관리자 또는 담당자만 수정할 수 있습니다.');const title=prompt('이슈 제목을 수정하세요.',card.querySelector('h3')?.textContent||'');if(!title)return;const description=prompt('상세 내용을 수정하세요.',card.querySelector('p')?.textContent||'');if(description===null)return;card.querySelector('h3').textContent=title;card.querySelector('p').textContent=description;document.getElementById('peekTitle').textContent=title;document.getElementById('peekDescription').textContent=description;notify('현장 이슈를 수정했습니다.');refreshHomeExtras()});

  const photos=document.createElement('section');photos.className='panel today-photo-panel';photos.innerHTML='<div class="panel-head"><div><p class="eyebrow">TODAY SITE PHOTOS</p><h2>오늘 현장 사진</h2></div><button class="text-btn" data-photo-all>전체보기 →</button></div><div class="today-photo-strip"></div>';
  document.querySelector('.quick-panel')?.before(photos);
  photos.querySelector('[data-photo-all]').addEventListener('click',()=>window.showView?.('daily'));

  const issueHost=document.createElement('section');issueHost.className='home-issue-briefing';issueHost.innerHTML='<header><div><p class="eyebrow">SITE ISSUES</p><h2>현장 이슈사항</h2></div><span class="count-badge">0</span></header><div class="home-issue-list"></div><button class="text-btn" data-issue-all>전체보기 →</button>';
  document.querySelector('.briefing-list')?.after(issueHost);
  issueHost.querySelector('[data-issue-all]').addEventListener('click',()=>window.showView?.('issues'));

  function refreshHomeExtras(){
    const strip=photos.querySelector('.today-photo-strip');strip.replaceChildren();
    const reportCards=[...document.querySelectorAll('.report-card')];
    const photoItems=reportCards.filter(card=>card.dataset.reportDate===(window.MIN_WORKS_BATCH?.today()||new Date().toLocaleDateString('en-CA'))).flatMap(card=>(Array.isArray(card.reportPhotos)?card.reportPhotos:[]).map(photo=>({card,photo}))).slice(0,8);
    if(!photoItems.length)strip.innerHTML='<div class="home-extra-empty"><span class="material-symbols-rounded">photo_camera</span><b>오늘 등록된 현장 사진이 없습니다.</b><small>공사일보에 사진을 올리면 여기에 표시됩니다.</small></div>';
    photoItems.forEach(({card,photo})=>{const button=document.createElement('button');button.innerHTML=`<img src="${issueEscape(photo.src)}" alt=""><span><b>${issueEscape(card.dataset.site)}</b><small>${issueEscape(photo.type||'현장사진')} · ${issueEscape(card.dataset.author||'작성자')}</small></span>`;button.addEventListener('click',()=>card.click());strip.appendChild(button)});
    const list=issueHost.querySelector('.home-issue-list'),issues=[...document.querySelectorAll('.issue-detail-card')].filter(card=>card.dataset.status!=='complete');list.replaceChildren();issueHost.querySelector('.count-badge').textContent=issues.length;
    if(!issues.length)list.innerHTML='<div class="home-extra-empty"><b>현재 진행 중인 이슈가 없습니다.</b></div>';
    issues.slice(0,5).forEach(card=>{const button=document.createElement('button');const urgent=card.dataset.urgency==='urgent';const owner=card.querySelector('.issue-meta span')?.textContent?.replace(/^person\s*/,'').trim()||'담당자 미지정';button.innerHTML=`<i class="${urgent?'urgent':''}"></i><span><b>${issueEscape(card.dataset.issueCard)}</b><small>${issueEscape(card.querySelector('h3')?.textContent||'현장 이슈')} · ${issueEscape(owner)}</small></span><em>${urgent?'긴급':'일반'}</em>`;button.addEventListener('click',()=>card.click());list.appendChild(button)});
  }

  const SITE_KEY='minWorksSiteStateV28';
  function siteState(){try{return JSON.parse(localStorage.getItem(SITE_KEY)||'{"deleted":[],"updated":{}}')}catch{return {deleted:[],updated:{}}}}
  function saveSiteState(state){localStorage.setItem(SITE_KEY,JSON.stringify(state))}
  function ensureSiteIdentity(row){if(row.dataset.siteId)return row.dataset.siteId;const sameRows=[...document.querySelectorAll('.site-table-row')].filter(item=>item.dataset.siteRow===row.dataset.siteRow),occurrence=Math.max(0,sameRows.indexOf(row)),hash=Array.from(row.dataset.siteRow||'site').reduce((value,letter)=>((value*31)+letter.codePointAt(0))>>>0,7),id=`legacy-${hash.toString(36)}-${occurrence+1}`,matching=[...document.querySelectorAll('.site-card')].filter(card=>card.dataset.site===row.dataset.siteRow&&!card.dataset.siteId)[occurrence]||[...document.querySelectorAll('.site-card')].find(card=>card.dataset.site===row.dataset.siteRow&&!card.dataset.siteId);row.dataset.siteId=id;if(matching)matching.dataset.siteId=id;return id}
  function enhanceSiteRows(){document.querySelectorAll('.site-table-row').forEach(row=>{ensureSiteIdentity(row);if(row.querySelector('.site-record-actions'))return;const actions=document.createElement('div');actions.className='site-record-actions';actions.innerHTML='<button data-site-edit>수정</button><button class="danger" data-site-delete>삭제</button>';row.appendChild(actions);actions.querySelector('[data-site-edit]').addEventListener('click',()=>editSite(row));actions.querySelector('[data-site-delete]').addEventListener('click',()=>deleteSite(row))})}
  function editSite(row){const old=row.dataset.siteRow,name=prompt('현장명을 수정하세요.',old);if(!name)return;const start=prompt('착공일을 입력하세요. (YYYY-MM-DD)',row.dataset.startDate||'');if(start===null)return;const end=prompt('준공일을 입력하세요. (YYYY-MM-DD)',row.dataset.endDate||'');if(end===null)return;if(start&&end&&end<start)return notify('준공일은 착공일보다 빠를 수 없습니다.');document.querySelectorAll(`[data-site="${CSS.escape(old)}"]`).forEach(node=>node.dataset.site=name);document.querySelectorAll(`[data-issue-card="${CSS.escape(old)}"]`).forEach(node=>node.dataset.issueCard=name);document.querySelectorAll(`[data-report-site="${CSS.escape(old)}"]`).forEach(node=>node.dataset.reportSite=name);row.dataset.siteRow=name;row.dataset.startDate=start;row.dataset.endDate=end;row.querySelector('span:first-child b').textContent=name;document.querySelectorAll('select option').forEach(option=>{if(option.textContent===old||option.textContent===`${old} 학생식당`)option.textContent=name});const state=siteState();state.updated[old]={name,start,end};saveSiteState(state);notify('현장 정보를 수정했습니다.');refreshHomeExtras()}
  function deleteSite(row){const site=row.dataset.siteRow,siteId=ensureSiteIdentity(row),otherRows=[...document.querySelectorAll('.site-table-row')].filter(item=>item!==row&&item.dataset.siteRow===site),removeLinked=otherRows.length===0,linked=removeLinked?document.querySelectorAll(`.report-card[data-site="${CSS.escape(site)}"],[data-issue-card="${CSS.escape(site)}"]`).length:0;const message=removeLinked?`${site}\n\n이 현장과 연결된 일보·이슈 ${linked}건도 함께 삭제할까요?`:`${site}\n\n선택한 중복 현장 1건만 삭제할까요?`;if(!confirm(message))return;row.remove();document.querySelector(`.site-card[data-site-id="${CSS.escape(siteId)}"]`)?.remove();if(removeLinked){document.querySelectorAll(`.report-card[data-site="${CSS.escape(site)}"],[data-issue-card="${CSS.escape(site)}"]`).forEach(node=>node.remove());document.querySelectorAll('select option').forEach(option=>{if(option.textContent===site)option.remove()})}const state=siteState();if(!state.deleted.some(item=>(typeof item==='string'?item:item.id)===siteId))state.deleted.push({id:siteId,name:site,removeLinked});saveSiteState(state);notify(removeLinked?'현장과 연결 자료를 삭제했습니다.':'중복 현장 1건만 삭제했습니다.');refreshHomeExtras()}
  function restoreSiteState(){const state=siteState();state.deleted.forEach(item=>{if(typeof item==='string'){document.querySelectorAll(`[data-site="${CSS.escape(item)}"],[data-issue-card="${CSS.escape(item)}"],[data-site-row="${CSS.escape(item)}"]`).forEach(node=>node.remove());return}document.querySelector(`[data-site-id="${CSS.escape(item.id)}"]`)?.remove();document.querySelector(`.site-table-row[data-site-id="${CSS.escape(item.id)}"]`)?.remove();if(item.removeLinked)document.querySelectorAll(`.report-card[data-site="${CSS.escape(item.name)}"],[data-issue-card="${CSS.escape(item.name)}"]`).forEach(node=>node.remove())});Object.entries(state.updated).forEach(([old,data])=>{const value=typeof data==='string'?{name:data}:data,row=document.querySelector(`[data-site-row="${CSS.escape(old)}"]`);if(row){row.dataset.siteRow=value.name;row.dataset.startDate=value.start||row.dataset.startDate||'';row.dataset.endDate=value.end||row.dataset.endDate||'';row.querySelector('span:first-child b').textContent=value.name}})}

  restoreSiteState();enhanceSiteRows();refreshHomeExtras();
  window.refreshMinWorksHomeExtras=()=>{enhanceSiteRows();refreshHomeExtras()};
  if(window.MIN_WORKS_USER)window.applyMinWorksAccess(window.MIN_WORKS_USER);
})();


/* SOURCE: revision-17.js */
(() => {
  'use strict';
  const topbar = document.querySelector('.topbar');
  if (!topbar || topbar.querySelector('.mobile-header-shortcuts')) return;
  const shortcuts = document.createElement('nav');
  shortcuts.className = 'mobile-header-shortcuts';
  shortcuts.setAttribute('aria-label', '모바일 빠른 이동');
  shortcuts.innerHTML = `<button type="button" data-mobile-go="dashboard" aria-label="홈으로 이동"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/></svg></button><button type="button" data-mobile-go="calendar"><span class="material-symbols-rounded">calendar_month</span><b>일정</b><small>Google 연결</small></button>`;
  topbar.prepend(shortcuts);
  shortcuts.querySelectorAll('[data-mobile-go]').forEach(button => button.addEventListener('click', () => {
    const view = button.dataset.mobileGo;
    window.showView(view);
    document.querySelectorAll('[data-view]').forEach(item => item.classList.toggle('active', item.dataset.view === view));
  }));
})();


/* SOURCE: revision-18.js */
(() => {
  'use strict';

  const GOOGLE_KEY = 'minWorksPersonalGoogleCalendarV1';
  setupMobileNavigation();
  setupHomeGoogleCalendar();
  setupReportDownloads();

  function setupMobileNavigation() {
    const shortcuts = document.querySelector('.mobile-header-shortcuts');
    if (shortcuts) {
      shortcuts.innerHTML = `<button type="button" data-mobile-action="home" aria-label="홈으로 이동"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/></svg></button><button type="button" data-mobile-action="menu"><span class="material-symbols-rounded">apps</span><b>전체 메뉴</b></button>`;
      shortcuts.querySelector('[data-mobile-action="home"]').addEventListener('click', () => goView('dashboard'));
      shortcuts.querySelector('[data-mobile-action="menu"]').addEventListener('click', openMenu);
    }
    const sheet = document.createElement('div');
    sheet.className = 'mobile-all-menu';
    sheet.innerHTML = `<div class="mobile-menu-backdrop"></div><section><header><div><p class="eyebrow">ALL MENU</p><h2>전체 메뉴</h2></div><button class="mobile-menu-close" aria-label="닫기">×</button></header><div class="mobile-menu-grid"><button data-menu-view="dashboard"><span class="material-symbols-rounded">home</span><b>홈</b></button><button data-menu-view="sites"><span class="material-symbols-rounded">construction</span><b>현장관리</b></button><button data-menu-view="daily"><span class="material-symbols-rounded">description</span><b>공사일보</b></button><button data-menu-view="documents"><span class="material-symbols-rounded">folder_open</span><b>현장서류</b></button><button data-menu-view="vendors"><span class="material-symbols-rounded">group</span><b>협력업체</b></button><button data-menu-view="letters"><span aria-hidden="true">✎</span><b>공문다듬기</b></button><button data-menu-view="issues"><span class="material-symbols-rounded">report_problem</span><b>이슈 관리</b></button><button data-menu-view="settings"><span class="material-symbols-rounded">settings</span><b>설정</b></button><button data-menu-view="help"><span class="material-symbols-rounded">help</span><b>사용법</b></button><button data-menu-view="patch"><span class="material-symbols-rounded">new_releases</span><b>패치노트</b></button><button data-menu-view="qa"><span class="material-symbols-rounded">forum</span><b>버그·개선 Q&amp;A</b></button><button data-menu-view="storage"><span class="material-symbols-rounded">storage</span><b>저장공간</b></button></div></section>`;
    document.body.appendChild(sheet);
    sheet.querySelector('.mobile-menu-close').addEventListener('click', closeMenu);
    sheet.querySelector('.mobile-menu-backdrop').addEventListener('click', closeMenu);
    sheet.querySelectorAll('[data-menu-view]').forEach(button => button.addEventListener('click', () => { closeMenu(); goView(button.dataset.menuView); }));
    function openMenu() { sheet.classList.add('show'); }
    function closeMenu() { sheet.classList.remove('show'); }
  }

  function goView(view) {
    window.showView(view);
    document.querySelectorAll('[data-view]').forEach(item => item.classList.toggle('active', item.dataset.view === view));
  }

  function setupHomeGoogleCalendar() {
    const panel = document.querySelector('.home-calendar-panel');
    if (!panel) return;
    const render = () => {
      const connected = localStorage.getItem(GOOGLE_KEY) === 'connected';
      panel.innerHTML = `<div class="panel-head"><div><p class="eyebrow">PERSONAL GOOGLE CALENDAR</p><h2>다가오는 일정</h2></div><button class="google-home-action ${connected ? 'connected' : ''}">${connected ? '자세히 보기' : 'Google 캘린더 연동하기'}</button></div><div class="google-home-state ${connected ? 'connected' : ''}"><span class="material-symbols-rounded">${connected ? 'event_available' : 'calendar_add_on'}</span><div><b>${connected ? '개인 Google 캘린더가 연결되어 있습니다.' : 'Google 캘린더를 연결하면 여기에 일정이 표시됩니다.'}</b><p>${connected ? '개인 일정은 본인에게만 보이며 회사 직원에게 공유되지 않습니다.' : '연결은 선택 사항이며, 연결 전에 개인정보 안내를 확인합니다.'}</p></div></div>`;
      panel.querySelector('.google-home-action').addEventListener('click', () => {
        if (connected) {
          window.open('https://calendar.google.com/calendar/u/0/r/agenda', '_blank', 'noopener');
          return;
        }
        const connect = document.querySelector('.google-connect');
        if (connect) connect.click();
        else notify('Google 연결 화면을 준비하지 못했습니다. 새로고침 후 다시 시도해주세요.');
      });
    };
    document.querySelector('.google-consent-confirm')?.addEventListener('click', () => setTimeout(render, 0));
    document.addEventListener('click', event => { if (event.target.closest('.google-disconnect')) setTimeout(render, 0); });
    render();
  }

  function setupReportDownloads() {
    if(document.querySelector('.report-download-modal'))return;
    const modal = document.createElement('div');
    modal.className = 'report-download-modal';
    modal.innerHTML = `<div class="report-download-backdrop"></div><section><button class="report-download-close" aria-label="닫기">×</button><p class="eyebrow">REPORT DOWNLOAD</p><h2>공사일보 저장</h2><p class="report-download-subtitle">기기에 맞는 저장 방식을 선택하세요.</p><label class="report-site-select" hidden>현장 선택<select></select></label><div class="report-download-summary"><span><b id="pdfReportCount">1</b><small>일보</small></span><span><b id="pdfPhotoCount">0</b><small>사진</small></span><span><b id="pdfPageCount">1</b><small>예상 페이지</small></span></div><div class="report-download-options"><button class="jpg-download-option" data-jpg-download><span class="material-symbols-rounded">image</span><div><b>JPG 이미지 저장</b><small>휴대폰 갤러리에 바로 저장 · 사진 포함</small></div><em>모바일 추천</em></button><button data-pdf-photos="include"><span class="material-symbols-rounded">photo_library</span><div><b>사진 포함 PDF</b><small>일보 아래에 등록 사진을 함께 배치</small></div></button><button data-pdf-photos="exclude"><span class="material-symbols-rounded">description</span><div><b>사진 제외 PDF</b><small>작업 내용과 확인 기록만 저장</small></div></button></div><p class="report-download-note"><span class="material-symbols-rounded">info</span>휴대폰은 JPG 저장, PC와 현장 전체 자료는 PDF 저장을 권장합니다.</p></section>`;
    document.body.appendChild(modal);
    let selectedCards = [];
    let bulkMode = false;
    let exporting = false;
    const siteSelect = modal.querySelector('select');
    const close = () => modal.classList.remove('show');
    modal.querySelector('.report-download-close').addEventListener('click', close);
    modal.querySelector('.report-download-backdrop').addEventListener('click', close);

    const reportCards = () => [...new Map([...document.querySelectorAll('.report-card')].map(card=>[recordId(card,'reports'),card])).values()];
    const getPhotos = card => typeof window.reportPhotos === 'function' ? window.reportPhotos(card) : (Array.isArray(card.reportPhotos) ? card.reportPhotos : []);
    const statedPhotoCount = card => Number(card.querySelector('p')?.textContent.match(/사진\s*(\d+)장/)?.[1] || getPhotos(card).length);
    const refreshSummary = () => {
      if (bulkMode) selectedCards = reportCards().filter(card => card.dataset.site === siteSelect.value || card.dataset.site.includes(siteSelect.value));
      const photoCount = selectedCards.reduce((sum,card) => sum + statedPhotoCount(card), 0);
      document.getElementById('pdfReportCount').textContent = selectedCards.length;
      document.getElementById('pdfPhotoCount').textContent = photoCount;
      document.getElementById('pdfPageCount').textContent = selectedCards.length + Math.ceil(photoCount / 2);
    };
    siteSelect.addEventListener('change', refreshSummary);

    function openDialog(card = null) {
      bulkMode = !card;
      const selectLabel = modal.querySelector('.report-site-select');
      selectLabel.hidden = !bulkMode;
      if (bulkMode) {
        const sites = [...new Set(reportCards().map(item => item.dataset.site))];
        siteSelect.replaceChildren(...sites.map(site => { const option = document.createElement('option'); option.value = site; option.textContent = site; return option; }));
        selectedCards = sites.length ? reportCards().filter(item => item.dataset.site === sites[0]) : [];
        modal.querySelector('h2').textContent = '현장 전체 공사일보 저장';
        modal.querySelector('.report-download-subtitle').textContent='선택한 현장의 공사일보를 한 개의 PDF로 묶습니다.';
      } else {
        selectedCards = [card];
        modal.querySelector('h2').textContent = '현재 공사일보 1개 저장';
        modal.querySelector('.report-download-subtitle').textContent='지금 열어본 공사일보 한 개만 저장합니다.';
      }
      refreshSummary();
      modal.classList.add('show');
    }

    window.enhanceMinWorksReportDownloads=()=>reportCards().forEach(card=>addCardDownload(card));
    const downloadBound=new WeakSet();
    reportCards().forEach(card => addCardDownload(card));
    const list = document.getElementById('todayReports');
    if (list) new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(node => { if (node.matches?.('.report-card')) addCardDownload(node); }))).observe(list,{childList:true});
    function addCardDownload(card) {
      if(downloadBound.has(card)&&card.querySelector('.report-pdf-action'))return; card.querySelector('.report-pdf-action')?.remove();downloadBound.add(card);
      const action = document.createElement('span');
      action.className = 'report-pdf-action material-symbols-rounded';
      action.textContent = 'download';
      action.title = '이 공사일보 저장';
      action.tabIndex = 0;
      action.setAttribute('role','button');
      const activate = event => { event.preventDefault(); event.stopPropagation(); openDialog(card); };
      action.addEventListener('click', activate);
      action.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') activate(event); });
      card.appendChild(action);
    }

    const allButton = document.createElement('button');
    allButton.className = 'export-site-btn all-reports-pdf';
    allButton.innerHTML = '<span class="material-symbols-rounded">picture_as_pdf</span>현장 전체 PDF';
    allButton.addEventListener('click', () => openDialog());
    document.querySelector('#dailyView .title-actions')?.prepend(allButton);

    const viewerButton = document.createElement('button');
    viewerButton.className = 'viewer-pdf-button';
    viewerButton.innerHTML = '<span class="material-symbols-rounded">download</span>일보 저장';
    viewerButton.addEventListener('click', () => {
      const card = activeReportCard;
      if (card) openDialog(card); else notify('선택한 일보를 찾지 못했습니다.');
    });
    document.querySelector('#reportViewer .viewer-actions')?.prepend(viewerButton);

    modal.querySelectorAll('[data-pdf-photos]').forEach(button => button.addEventListener('click', async () => {
      if(exporting)return;if (!selectedCards.length) { notify('저장할 공사일보가 없습니다.'); return; }exporting=true;modal.querySelectorAll('.report-download-options button').forEach(item=>item.disabled=true);
      try{await printReports(selectedCards, button.dataset.pdfPhotos === 'include', bulkMode?siteSelect.value:'');close()}finally{exporting=false;modal.querySelectorAll('.report-download-options button').forEach(item=>item.disabled=false)}
    }));
    modal.querySelector('[data-jpg-download]').addEventListener('click', async () => {
      if(exporting)return;if (!selectedCards.length) { notify('저장할 공사일보가 없습니다.'); return; }exporting=true;modal.querySelectorAll('.report-download-options button').forEach(item=>item.disabled=true);
      try{await downloadReportsJpg(selectedCards, bulkMode?siteSelect.value:'');close()}finally{exporting=false;modal.querySelectorAll('.report-download-options button').forEach(item=>item.disabled=false)}
    });

    // wholeSite: 현장 전체를 저장할 때만 현장명이 들어옵니다. 한 건 저장이나 빠진 사진이 있으면 자료 정리를 묻지 않습니다.
    async function downloadReportsJpg(cards, wholeSite='') {
      let completed=0,missing=0;await Promise.race([Promise.all(['44px "MW Plan"','600 24px Pretendard','22px Pretendard'].map(font=>document.fonts.load(font,'가'))).catch(()=>{}),new Promise(resolve=>setTimeout(resolve,3000))]);
      for (const card of cards) {
        const photos=getPhotos(card),processes=cardProcessEntries(card),canvas=document.createElement('canvas');
        canvas.width=1240;let context=canvas.getContext('2d');context.font='22px Pretendard,"Malgun Gothic",Arial,sans-serif';
        const lines=(value,width)=>String(value||'—').split('\n').flatMap(part=>{const result=[];let line='';for(const ch of part){if(line&&context.measureText(line+ch).width>width){result.push(line);line='';}line+=ch;}result.push(line);return result;});
        const rows=processes.map(p=>({p,name:lines(p.name,170),work:lines(p.work,570)}));
        rows.forEach(r=>r.height=Math.max(60,Math.max(r.name.length,r.work.length)*32+24));
        const note=lines(card.dataset.note||'특이사항 없음',1060),tableHeight=rows.reduce((s,r)=>s+r.height,0),noteY=390+tableHeight,photoStart=noteY+95+note.length*32;
        canvas.height=photoStart+Math.ceil(photos.length/2)*390+100;context=canvas.getContext('2d');
        context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);context.fillStyle='#16181a';context.fillRect(70,60,1100,3);
        context.font='44px "MW Plan","Malgun Gothic",Arial,sans-serif';context.fillText('공사일보',70,130);
        context.font='600 25px Pretendard,"Malgun Gothic",Arial,sans-serif';context.fillText(card.dataset.site||'현장 미기록',70,185);
        context.font='22px Pretendard,"Malgun Gothic",Arial,sans-serif';context.fillText('작업일 '+(card.dataset.reportDate||'미기록'),70,235);
        context.fillText('작성자 '+(card.querySelector('.report-author b')?.textContent||card.dataset.author||'미기록'),440,235);
        context.fillText('총인원 '+(card.dataset.totalPeople||'0')+'명',970,235);
        context.fillStyle='#f1f2f3';context.fillRect(70,275,1100,60);context.fillStyle='#16181a';
        ['공정','금일인원','누계인원','작업내용'].forEach((label,i)=>context.fillText(label,[85,285,425,575][i],314));
        let y=335;context.font='22px Pretendard,"Malgun Gothic",Arial,sans-serif';
        for(const row of rows){const {p,name,work}=row;context.fillStyle='#16181a';name.forEach((line,i)=>context.fillText(line,85,y+35+i*32));context.fillText((Number(p.today)||0)+'명',285,y+35);context.fillText((Number(p.cumulative)||0)+'명',425,y+35);work.forEach((line,i)=>context.fillText(line,575,y+35+i*32));y+=row.height;context.strokeStyle='#e2e4e8';context.beginPath();context.moveTo(70,y);context.lineTo(1170,y);context.stroke();}
        context.fillStyle='#16181a';context.font='600 24px Pretendard,"Malgun Gothic",Arial,sans-serif';context.fillText('특이사항 및 요청',70,noteY);
        context.font='22px Pretendard,"Malgun Gothic",Arial,sans-serif';note.forEach((line,i)=>context.fillText(line,70,noteY+40+i*32));
        context.font='600 24px Pretendard,"Malgun Gothic",Arial,sans-serif';context.fillText('현장사진 '+photos.length+'장',70,photoStart-20);
        let failed=0;
        for(let i=0;i<photos.length;i++){const x=70+(i%2)*555,y=photoStart+Math.floor(i/2)*390;context.fillStyle='#f3f4f6';context.fillRect(x,y,525,330);try{const image=await loadCanvasImage(photos[i].src);drawContainedImage(context,image,x,y,525,300);}catch{failed++;context.fillStyle='#71757d';context.font='20px Pretendard,"Malgun Gothic",Arial,sans-serif';context.fillText('사진을 불러오지 못했습니다.',x+90,y+150);}context.fillStyle='#555';context.font='20px Pretendard,"Malgun Gothic",Arial,sans-serif';context.fillText((photos[i].type||'현장사진')+' '+(i+1),x+10,y+323);}
        context.fillStyle='#71757d';context.font='18px Arial,sans-serif';context.fillText('MIN WORKS',70,canvas.height-35);
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.92));if(!blob)throw new Error('이미지를 만들지 못했습니다.');
        const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=safeFileName(card.dataset.site)+'_'+safeFileName(card.dataset.reportDate||'공사일보')+'.jpg';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000);completed++;
        missing+=failed;
        if(failed)notify('사진 '+failed+'장을 불러오지 못했습니다. 원본 사진을 확인해주세요.');
      }
      notify(completed+'개 공사일보 JPG를 만들었습니다.');
      if(wholeSite&&!missing)document.dispatchEvent(new CustomEvent('minworks:exported',{detail:{site:wholeSite,type:'JPG'}}));
    }

    function drawCanvasText(context,text,x,y,maxWidth,lineHeight){let line='';String(text).split(' ').forEach(word=>{const test=line+word+' ';if(context.measureText(test).width>maxWidth&&line){context.fillText(line,x,y);line=word+' ';y+=lineHeight}else line=test});context.fillText(line,x,y)}
    async function photoBlob(source){
      if(!source)throw new Error('사진 주소가 없습니다.');
      const url=String(source),signedFile=/\/files\/[^/]+\/[^/?#]+(?:[?#]|$)/.test(url),headers={};
      if(url.includes('min-works-api.forjaejun.workers.dev')&&!signedFile){const token=localStorage.getItem('minWorksSessionV1');if(token)headers.Authorization=`Bearer ${token}`}
      let lastError;
      for(let attempt=0;attempt<3;attempt+=1){try{const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),45000),response=await fetch(url,{headers,cache:'no-store',signal:controller.signal});clearTimeout(timeout);if(!response.ok)throw new Error(`사진 응답 오류 ${response.status}`);const blob=await response.blob();if(!blob.size)throw new Error('빈 사진 파일');return blob}catch(error){lastError=error;if(attempt<2)await new Promise(resolve=>setTimeout(resolve,700*(attempt+1)))}}
      throw new Error(lastError?.message||'사진을 불러오지 못했습니다.');
    }
    async function photoDataUrl(source){if(String(source).startsWith('data:'))return source;const blob=await photoBlob(source);return await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob)})}
    async function loadCanvasImage(source){const blob=String(source).startsWith('data:')?await fetch(source).then(response=>response.blob()):await photoBlob(source),resolved=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob)});return new Promise((resolve,reject)=>{const image=new Image();image.decoding='async';image.onload=()=>resolve(image);image.onerror=()=>reject(new Error('사진 해석 실패'));image.src=resolved})}
    function drawContainedImage(context,image,x,y,width,height){const ratio=Math.min(width/image.width,height/image.height),drawWidth=image.width*ratio,drawHeight=image.height*ratio;context.drawImage(image,x+(width-drawWidth)/2,y+(height-drawHeight)/2,drawWidth,drawHeight)}
    function safeFileName(value){return String(value||'MIN_WORKS').replace(/[\\/:*?"<>|]/g,'_').trim()}

    async function printReports(cards, includePhotos, wholeSite='') {
      let missing=0;
      const popup = window.open('', '_blank');
      if (!popup) { notify('팝업을 허용한 뒤 다시 시도해주세요.'); return; }
      popup.document.write('<!doctype html><html lang="ko"><meta charset="utf-8"><body style="font-family:sans-serif;padding:32px">사진과 공사일보를 준비하고 있습니다…</body></html>');
      const reports = (await Promise.all(cards.map(async card => {
        const site = escapeText(card.dataset.site);
        const title = escapeText(card.querySelector('div>b')?.textContent || '공사일보');
        const summary = escapeText(card.querySelector('div>p')?.textContent || '작업 내용');
        const author = escapeText(card.querySelector('.report-author b')?.textContent || '작성자 미상');
        const processes = cardProcessEntries(card);
        const processRows = (processes.length?processes:[{name:'등록 공정',today:Number(card.dataset.totalPeople)||0,work:summary}]).map(item=>`<tr><td>${escapeText(item.name)}</td><td>${Number(item.today)||0}명</td><td>${Number(item.cumulative)||0}명</td><td>${escapeText(item.work||'작업내용 미입력')}</td></tr>`).join('');
        const rawPhotos = includePhotos ? getPhotos(card) : [];
        const photos = (await Promise.all(rawPhotos.map(async photo=>{try{return{...photo,src:await photoDataUrl(photo.src)}}catch{missing++;return null}}))).filter(Boolean);
        return `<article class="pdf-report"><header><p>MIN WORKS</p><h1>${site}</h1><h2>${title}</h2></header><dl><div><dt>작성자</dt><dd>${author}</dd></div><div><dt>금일인원 및 작업내용</dt><dd>${processes.length}개 공정</dd></div><div><dt>확인 기록</dt><dd>앱 등록 기록 기준</dd></div></dl><section><h3>금일인원 및 작업내용</h3><table><thead><tr><th>공정</th><th>금일인원</th><th>누계인원</th><th>작업내용</th></tr></thead><tbody>${processRows}</tbody></table></section><section><h3>작업일 · 특이사항</h3><p>${escapeText(card.dataset.reportDate||'')}</p><p style="white-space:pre-wrap">${escapeText(card.dataset.note||'특이사항 없음')}</p></section>${includePhotos ? `<section class="pdf-photos"><h3>현장사진 ${photos.length}장</h3>${photos.length ? `<div>${photos.map((photo,index) => `<figure><img src="${photo.src}" alt="현장사진 ${index+1}"><figcaption>${escapeText(photo.type || '현장사진')} ${index+1}</figcaption></figure>`).join('')}</div>` : '<p>이 일보에 저장된 사진 원본이 없습니다.</p>'}</section>` : ''}</article>`;
      }))).join('');
      popup.document.open();
      popup.document.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>MIN WORKS 공사일보</title><style>@page{size:A4 portrait;margin:12mm}*{box-sizing:border-box}html,body{margin:0;padding:0;color:#16181a;background:#fff;font-family:"MW Print","Noto Sans KR","Malgun Gothic",Arial,sans-serif;print-color-adjust:exact;-webkit-print-color-adjust:exact}@font-face{font-family:"MW Plan";src:url(${new URL('assets/fonts/Chulseokbu-L.woff2',location.href)}) format("woff2")}@font-face{font-family:"MW Print";src:url(${new URL('assets/fonts/Pretendard-KR-subset.woff2',location.href)}) format("woff2");font-weight:45 920}.pdf-report{width:100%;page-break-after:always}.pdf-report:last-child{page-break-after:auto}header{border-top:2px solid #16181a;border-bottom:1px solid #a4a9ae;padding:12px 0 11px}header p{margin:0;color:#047835;font-weight:500;font-size:12.5px}h1{margin:7px 0 4px;font:400 26px/1.25 "MW Plan","MW Print",sans-serif;letter-spacing:-.03em;overflow-wrap:anywhere}h2{margin:0;color:#5f6469;font-size:14px;font-weight:500}dl{display:grid;grid-template-columns:1fr 2fr 1fr;margin:12px 0;border-bottom:1px solid #a4a9ae}dl div{min-width:0;padding:8px 10px;border-right:1px solid #d8dbde}dl div:last-child{border:0}dt{color:#5f6469;font-size:12.5px}dd{margin:4px 0 0;font-size:13.5px;font-weight:500;overflow-wrap:anywhere}h3{margin:16px 0 8px;font-size:14.5px;font-weight:600}section>p{font-size:13.5px;line-height:1.6;margin:0 0 4px}table{border-top:1.5px solid #16181a;width:100%;table-layout:fixed;border-collapse:collapse}th,td{padding:9px;border:1px solid #b9bdc1;font-size:13px;text-align:left;overflow-wrap:anywhere}th{background:#f1f2f3;font-weight:500}.pdf-photos>div{display:grid;grid-template-columns:1fr 1fr;gap:8mm}.pdf-photos figure{min-width:0;margin:0;page-break-inside:avoid;break-inside:avoid;text-align:center}.pdf-photos img{display:block;width:100%;height:92mm;margin:0 auto;object-fit:contain;background:#f2f2f2}.pdf-photos figcaption{padding:6px;color:#666;font-size:12.5px;text-align:center}</style></head><body>${reports}<script>window.addEventListener('load',async()=>{await Promise.race([Promise.all([document.fonts.load('400 26px "MW Plan"','가'),document.fonts.load('400 13px "MW Print"','가')]).catch(()=>{}),new Promise(resolve=>setTimeout(resolve,3000))]);await Promise.all([...document.images].map(img=>img.complete?Promise.resolve():new Promise(resolve=>{img.onload=img.onerror=resolve})));setTimeout(()=>window.print(),250)});<\/script></body></html>`);
      popup.document.close();
      if(wholeSite&&includePhotos&&!missing)document.dispatchEvent(new CustomEvent('minworks:exported',{detail:{site:wholeSite,type:'PDF'}}));
    }
  }

  function escapeText(value) {
    return String(value || '').replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
  }
})();


/* SOURCE: revision-19.js */
(() => {
  'use strict';
  let installPrompt = null;

  const installButton = document.createElement('button');
  installButton.className = 'install-min-works';
  installButton.type = 'button';
  installButton.innerHTML = '<img src="assets/icons/min-works-building-192.png" alt=""><span><b>MIN WORKS 설치</b><small>휴대폰 앱으로 사용</small></span><i class="material-symbols-rounded">download</i>';

  document.querySelector('#appInstallSettings')?.append(installButton);

  const guide = document.createElement('div');
  guide.className = 'install-guide';
  guide.innerHTML = '<div class="install-guide-backdrop"></div><section><button class="install-guide-close" aria-label="닫기">×</button><img src="assets/icons/min-works-building-192.png" alt="MIN WORKS"><p class="eyebrow">INSTALL APP</p><h2>MIN WORKS를 앱으로 설치</h2><div class="install-guide-steps"></div><button class="install-guide-done">확인</button></section>';
  document.body.appendChild(guide);

  const closeGuide = () => guide.classList.remove('show');
  guide.querySelector('.install-guide-close').addEventListener('click', closeGuide);
  guide.querySelector('.install-guide-backdrop').addEventListener('click', closeGuide);
  guide.querySelector('.install-guide-done').addEventListener('click', closeGuide);

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
    installButton.classList.add('ready');
  });

  installButton.addEventListener('click', async () => {
    if (installPrompt) {
      installPrompt.prompt();
      await installPrompt.userChoice;
      installPrompt = null;
      installButton.classList.remove('ready');
      return;
    }
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const samsung = /samsungbrowser/i.test(navigator.userAgent);
    guide.querySelector('.install-guide-steps').innerHTML = ios
      ? '<p><b>1</b>Safari 아래쪽 <strong>공유</strong> 버튼을 누르세요.</p><p><b>2</b><strong>홈 화면에 추가</strong>를 선택하세요.</p><p><b>3</b>오른쪽 위 <strong>추가</strong>를 누르세요.</p>'
      : samsung
        ? '<p><b>1</b>브라우저 메뉴 <strong>≡</strong>를 누르세요.</p><p><b>2</b><strong>현재 페이지 추가</strong>를 선택하세요.</p><p><b>3</b><strong>홈 화면</strong>을 선택하세요.</p>'
        : '<p><b>1</b>브라우저 오른쪽 위 <strong>⋮</strong>를 누르세요.</p><p><b>2</b><strong>앱 설치</strong> 또는 <strong>홈 화면에 추가</strong>를 선택하세요.</p><p><b>3</b>설치를 누르면 MIN WORKS 아이콘이 생깁니다.</p>';
    guide.classList.add('show');
  });

  window.addEventListener('appinstalled', () => {
    installButton.classList.add('installed');
    installButton.querySelector('b').textContent = '설치 완료';
    installButton.querySelector('small').textContent = '홈 화면에서 실행하세요';
  });

  if (!window.MIN_WORKS_TEST && 'serviceWorker' in navigator) {const register=()=>navigator.serviceWorker.register('./sw.js').catch(()=>{});if(document.readyState==='complete')register();else window.addEventListener('load',register,{once:true});}

  const hashView = location.hash.replace('#', '');
  if (['dashboard', 'sites', 'daily', 'risk', 'documents', 'finance', 'vendors', 'letters', 'issues', 'settings', 'help', 'patch', 'qa', 'storage'].includes(hashView)) window.showView?.(hashView);
})();


/* SOURCE: revision-20.js */
(() => {
  'use strict';
  document.querySelector('[data-bottom-menu]')?.addEventListener('click', () => {
    document.querySelector('[data-mobile-action="menu"]')?.click();
  });
})();


/* SOURCE: config.js */
window.MIN_WORKS_CONFIG = Object.freeze({
  apiBaseUrl: 'https://min-works-api.forjaejun.workers.dev'
});


/* SOURCE: revision-21.js */
(() => {
  'use strict';
  const config = window.MIN_WORKS_CONFIG || {};
  cleanInterface();
  setupReportDateGroups();
  setupLiveSummary();
  setupDynamicReportFilters();
  setupHelpGuide();
  setupRealGoogleCalendar();
  setupLiveWelcome();

  function cleanInterface() {
    document.getElementById('newSiteBtn')?.classList.add('removed-control');
    document.getElementById('exportSiteBtn')?.classList.add('removed-control');
    document.querySelector('.quick-panel .panel-head small')?.remove();
    document.querySelector('.nav-item[data-view="calendar"]')?.remove();
    document.getElementById('calendarView')?.remove();
    document.querySelectorAll('.site-table-row > span:first-child > small').forEach(item => item.remove());
    const pending = [...document.querySelectorAll('.summary-card')].find(card => card.querySelector('span')?.textContent.includes('확인 대기'));
    pending?.remove();
    const allPdf = document.querySelector('.all-reports-pdf');
    if (allPdf) allPdf.innerHTML = '<span class="material-symbols-rounded">picture_as_pdf</span>현장별 통합 PDF 내보내기';
  }

  function navigate(view, status) {
    window.showView?.(view);
    if (view === 'sites' && status) document.querySelector(`[data-site-status="${status}"]`)?.click();
  }

  function setupLiveSummary() {
    const cards = [...document.querySelectorAll('.summary-grid .summary-card')];
    cards.forEach(card => { card.tabIndex = 0; card.setAttribute('role', 'button'); });
    cards[0]?.addEventListener('click', () => navigate('sites', 'active'));
    cards[1]?.addEventListener('click', () => navigate('daily'));
    cards[2]?.addEventListener('click', () => navigate('issues'));
    cards.forEach(card => card.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); card.click(); } }));

    const refresh = () => {
      window.refreshProjectStatuses?.();
      const rows = [...document.querySelectorAll('.site-table-row')];
      const activeRows = rows.filter(row => (row.dataset.projectStatus || 'active') === 'active');
      const activeNames = new Set(activeRows.map(row => row.dataset.siteRow));
      const todayKey = localDateKey(new Date());
      const todaySites = new Set([...document.querySelectorAll('.report-card')]
        .filter(card => reportDateKey(card) === todayKey)
        .map(card => card.dataset.site)
        .filter(site => activeNames.has(site)));
      const issues = [...document.querySelectorAll('.issue-detail-card')].filter(card => card.dataset.status !== 'complete');
      const urgent = issues.filter(card => card.querySelector('.issue-label:not(.normal)')).length;
      const briefingList = document.querySelector('.briefing-list');
      const briefingBadge = briefingList?.closest('.today-panel')?.querySelector('.panel-head .count-badge');
      if (briefingList) {
        briefingList.replaceChildren();
        activeRows.forEach(row => {
          const site = row.dataset.siteRow;
          const todayReport = [...document.querySelectorAll(`.report-card[data-site="${CSS.escape(site)}"]`)].find(card => reportDateKey(card) === todayKey);
          const progress = Number(row.querySelector('.progress-edit')?.dataset.progress || 0);
          const button = document.createElement('button');
          button.className = 'briefing-item';
          button.innerHTML = '<b>'+escapeHtml(site)+'</b><span class="briefing-separator"> - </span><span>'+escapeHtml((window.MIN_WORKS_BATCH?.briefing(site))||'오늘 일보 없음')+'</span>';
          button.addEventListener('click', () => { navigate('sites','active'); document.querySelectorAll('.site-table-row').forEach(item => item.classList.toggle('focused-site',item===row)); row.scrollIntoView({behavior:'smooth',block:'center'}); });
          briefingList.appendChild(button);
        });
        if (!activeRows.length) briefingList.innerHTML = '<div class="home-extra-empty"><b>현재 진행 중인 현장이 없습니다.</b></div>';
      }
      if (briefingBadge) briefingBadge.textContent = activeRows.length;
      const liveCards = [...document.querySelectorAll('.summary-grid .summary-card')];
      if (liveCards[0]) { liveCards[0].querySelector('strong').textContent = activeRows.length; const copy=liveCards[0].querySelector('.active-site-copy'); if(copy)copy.textContent=`${activeRows.length}개 현장 운영 중`; liveCards[0].dataset.target = 'sites'; }
      if (liveCards[1]) { liveCards[1].querySelector('strong').innerHTML = `${todaySites.size}<small>/ ${activeRows.length}</small>`; liveCards[1].querySelector('em').textContent = `${todaySites.size}개 현장 보고 완료`; liveCards[1].dataset.target = 'daily'; }
      if (liveCards[2]) { liveCards[2].querySelector('strong').innerHTML = `${issues.length}<small>건</small>`; liveCards[2].querySelector('em').textContent = urgent ? `긴급 ${urgent}건` : '긴급 이슈 없음'; liveCards[2].dataset.target = 'issues'; }
      const focus = document.querySelector('.mobile-focus');
      if (focus) {
        const now = new Date();
        focus.querySelector('.today-label').textContent = `오늘 · ${new Intl.DateTimeFormat('ko-KR',{month:'long',day:'numeric',timeZone:'Asia/Seoul'}).format(now)}`;
        focus.querySelector('h2').textContent = `${activeRows.length}개 현장 운영 중`;
        focus.querySelector('p').textContent = `현장 보고 ${todaySites.size}/${activeRows.length} · 미처리 이슈 ${issues.length}건`;
      }
    };
    window.refreshMinWorksSummary = refresh;
    // 현장 행의 추가/삭제만 감시한다. subtree까지 감시하면 refreshProjectStatuses가
    // 빈 상태 문구를 갱신할 때 다시 refresh가 호출되어 무한 반복할 수 있다.
    document.addEventListener('minworks:summary-refresh',refresh);
    setTimeout(refresh, 0);
  }

  function shortName(name) {
    return name.replace(/\s+(고를샘|AK분당점|시설개선|아산 커뮤니티)$/,'').replace(/대학교$/,'대');
  }

  function setupReportDateGroups() {
    const screen = document.getElementById('dailyListScreen');
    if (!screen) return;
    const groups = () => [...screen.querySelectorAll('.date-group')];
    groups().forEach(group => {
      const firstCard = group.querySelector('.report-card');
      const key = firstCard ? reportDateKey(firstCard) : '';
      if (key) {
        group.dataset.reportDate = key;
        group.querySelectorAll('.report-card').forEach(card => { if (!card.dataset.reportDate) card.dataset.reportDate = key; });
        const date = new Date(`${key}T00:00:00+09:00`);
        const today = key === localDateKey(new Date());
        group.querySelector('h3').innerHTML = `${new Intl.DateTimeFormat('ko-KR',{year:'numeric',month:'long',day:'numeric',timeZone:'Asia/Seoul'}).format(date)}${today?' <em>오늘</em>':''}`;
      }
    });
    const place = card => {
      const key = card.dataset.reportDate;
      if (!key) return;
      let group = groups().find(item => item.dataset.reportDate === key);
      if (!group) {
        group = document.createElement('div');
        group.className = 'date-group';
        group.dataset.reportDate = key;
        const date = new Date(`${key}T00:00:00+09:00`);
        const today = key === localDateKey(new Date());
        group.innerHTML = `<h3>${new Intl.DateTimeFormat('ko-KR',{year:'numeric',month:'long',day:'numeric',timeZone:'Asia/Seoul'}).format(date)}${today?' <em>오늘</em>':''}</h3><div class="completed-reports"></div>`;
        const before = groups().find(item => (item.dataset.reportDate || '') < key);
        if (before) before.before(group); else screen.appendChild(group);
      }
      const target = group.querySelector('.completed-reports');
      if (card.parentElement !== target) target.prepend(card);
    };
    screen.querySelectorAll('.report-card').forEach(place);
    window.placeMinWorksReportByDate=place;
  }

  function localDateKey(date) {
    const parts = new Intl.DateTimeFormat('en-CA', { year:'numeric', month:'2-digit', day:'2-digit', timeZone:'Asia/Seoul' }).formatToParts(date);
    const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
    return `${values.year}-${values.month}-${values.day}`;
  }

  function reportDateKey(card) {
    if (card.dataset.reportDate) return card.dataset.reportDate;
    if (card.dataset.createdAt) return localDateKey(new Date(card.dataset.createdAt));
    const label = card.closest('.date-group')?.querySelector('h3')?.textContent || '';
    const match = label.match(/(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일/);
    if (!match) return '';
    return `${match[1]}-${match[2].padStart(2,'0')}-${match[3].padStart(2,'0')}`;
  }

  function setupDynamicReportFilters() {
    const filter = document.querySelector('.daily-filter');
    if (!filter) return;
    let active = 'all';
    const allButton = document.createElement('button');
    allButton.type = 'button';
    allButton.textContent = '전체 현장';
    allButton.addEventListener('click', () => { active = 'all'; picker.value = ''; renderCards(); updateSelection(); });
    const picker = document.createElement('select');
    picker.setAttribute('aria-label', '현장별 공사일보 찾기');
    picker.addEventListener('change', () => { active = picker.value || 'all'; renderCards(); updateSelection(); });
    filter.replaceChildren(allButton, picker);
    const updateSelection = () => {
      allButton.classList.toggle('active', active === 'all');
      picker.classList.toggle('active', active !== 'all');
    };
    const renderCards = () => {
      document.querySelectorAll('.report-card').forEach(card => {
        if (active === 'all' || card.dataset.site === active) card.style.removeProperty('display');
        else card.style.setProperty('display', 'none', 'important');
      });
      document.querySelectorAll('.date-group').forEach(group => {
        const visible = [...group.querySelectorAll('.report-card')].some(card => card.style.display !== 'none');
        if (visible) group.style.removeProperty('display');
        else group.style.setProperty('display', 'none', 'important');
      });
    };
    const rebuild = () => {
      const names = [...new Set([...document.querySelectorAll('.site-table-row')].map(row => row.dataset.siteRow).filter(Boolean))].sort((a,b) => a.localeCompare(b,'ko'));
      if (active !== 'all' && !names.includes(active)) active = 'all';
      picker.replaceChildren(new Option('현장별로 찾기', ''), ...names.map(name => new Option(name, name)));
      picker.value = active === 'all' ? '' : active;
      picker.disabled = names.length === 0;
      updateSelection();
      renderCards();
    };
    window.rebuildMinWorksReportFilters=rebuild;
    const table = document.querySelector('.site-table');
    if (table) new MutationObserver(rebuild).observe(table,{childList:true,subtree:true,attributes:true,attributeFilter:['data-site-row']});
    const reports = document.getElementById('dailyListScreen');
    if (reports) new MutationObserver(renderCards).observe(reports,{childList:true,subtree:true});
    rebuild();
  }

  function setupHelpGuide() {
    const start = document.querySelector('.help-start');
    start?.querySelector('button')?.remove();
    const grid = document.querySelector('.help-grid');
    if (grid) grid.innerHTML = [
      ['home','홈','진행 현장·오늘 보고·미처리 이슈를 확인합니다. 요약 카드를 누르면 해당 업무로 이동합니다.'],
      ['construction','현장','개설한 현장은 진행 중으로 표시되며, 준공일이 지나면 완료로 자동 분류됩니다.'],
      ['description','공사일보','현장과 날짜, 공정·인원, 사진·특이사항을 입력합니다. 개별 또는 현장별 통합 PDF로 저장할 수 있습니다.'],
      ['payments','공사보고·분석','공사보고서와 공종별 분석, 소장 평가를 확인합니다.'],
      ['report_problem','이슈','현장 문제를 긴급도와 담당자 기준으로 등록하고 미처리 항목을 확인합니다.'],
      ['settings','설정','글자 크기, 화면 밀도, 강조색과 알림 방식을 내 기기에 맞게 저장합니다.'],
      ['apps','전체 메뉴','모바일 하단 전체 메뉴에서 설정과 사용법을 포함한 모든 기능을 열 수 있습니다.']
    ].map((item,index) => `<article class="help-card static"><span class="material-symbols-rounded">${item[0]}</span><div><small>${String(index+1).padStart(2,'0')}</small><h3>${item[1]}</h3><p>${item[2]}</p></div></article>`).join('');
    const details = document.querySelector('.help-details');
    if (details) details.innerHTML = `<div class="panel-head"><div><p class="eyebrow">FAQ</p><h2>자주 묻는 사용법</h2></div></div>${faqItems().map((item,index) => `<details ${index===0?'open':''}><summary><span>${index+1}</span>${item[0]}<i class="material-symbols-rounded">expand_more</i></summary><div><p>${item[1]}</p></div></details>`).join('')}`;
  }

  function faqItems() { return [
    ['새 현장이 공사일보 필터에 안 보여요.','현장을 개설하면 공사일보 상단 필터가 즉시 갱신됩니다. 보이지 않으면 전체 현장을 누른 뒤 다시 확인하세요.'],
    ['공사일보는 어떻게 작성하나요?','공사일보 탭의 작성 버튼을 누르고 현장·날짜, 공정·인원, 특이사항을 한 화면에서 입력한 뒤 공사일보 등록을 누릅니다. 사진은 없어도 등록할 수 있습니다.'],
    ['사진을 포함해 PDF로 저장하려면?','일보 오른쪽 다운로드 또는 현장별 통합 PDF 내보내기를 누른 뒤 사진 포함 PDF를 선택합니다.'],
    ['현장 담당자는 어떻게 바뀌나요?','해당 현장에 가장 최근 공사일보를 등록한 직원 이름으로 자동 갱신됩니다.'],
    ['현장 상태는 언제 바뀌나요?','개설한 현장은 진행 중으로 표시되며, 준공일 다음 날부터 완료입니다.'],
    ['Google 일정이 보이지 않아요.','회사 구글 계정의 Calendar 연결 상태를 확인하세요. 관리자가 한 번 연결하면 로그인한 모든 직원에게 같은 향후 일정이 표시됩니다.'],
    ['앱은 어떻게 설치하나요?','설정의 앱 설치에서 MIN WORKS 설치를 누르거나 브라우저 메뉴에서 홈 화면에 추가를 선택합니다.'],
    ['폴드 화면이 깨져 보여요.','접거나 펼치면 화면 너비에 맞춰 자동 재배치됩니다. 바뀐 뒤에도 깨져 보이면 화면을 한 번 새로고침해 주세요.'],
    ['뒤로가기는 어떻게 하나요?','휴대폰 또는 브라우저 뒤로가기를 누르면 직전에 보던 앱 화면으로 돌아갑니다. 로고를 누르면 홈으로 이동합니다.'],
    ['다른 직원과 데이터가 다르게 보여요.','서버 동기화 상태를 확인하세요. 서버 미연결 상태의 임시 데이터는 현재 기기에만 저장됩니다.'],
    ['접속코드가 만료됐어요.','활성 접속코드는 5분 동안만 유효합니다. 기존 직원 또는 관리자가 새 코드를 발급해야 합니다.'],
    ['퇴사자는 어떻게 처리하나요?','관리자 계정의 직원 관리에서 해당 직원의 접속을 중지하거나 계정을 삭제합니다.']
  ]; }

  function setupRealGoogleCalendar() {
    localStorage.removeItem('minWorksPersonalGoogleCalendarV1');
    const panel = document.querySelector('.home-calendar-panel');
    const connection = document.querySelector('[data-settings-panel="data"] .connection-card');
    let loading = false;
    let span = 0; // 0 = 오늘부터 2주, 1 = 그다음 2주 …
    const seoulDay = (add = 0, base = Date.now()) => new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul'}).format(new Date(base + add * 86400000));
    // 일정의 첫날과 마지막 날(한국 날짜). 종일 일정의 끝 날짜는 구글이 하루 뒤로 주므로 하루를 뺍니다.
    const eventDays = event => {
      if (!event.start) return [seoulDay(), seoulDay()];
      const first = event.allDay ? String(event.start).slice(0,10) : seoulDay(0, Date.parse(event.start));
      const last = !event.end ? first : event.allDay ? seoulDay(-1, Date.parse(`${String(event.end).slice(0,10)}T00:00:00+09:00`)) : seoulDay(0, Date.parse(event.end) - 1);
      return [first, last < first ? first : last];
    };
    const renderState = (state, events = [], calendarName = '회사 Google Calendar') => {
      if (!panel) return;
      if (state === 'connected') {
        panel.innerHTML = `<div class="panel-head"><div><p class="eyebrow">COMPANY GOOGLE CALENDAR</p><h2>다가오는 회사 일정</h2><small>${escapeHtml(calendarName)} · 직원 공통</small></div><div class="calendar-span"><button type="button" data-step="-1" aria-label="이전 2주"><span class="material-symbols-rounded">chevron_left</span></button><b aria-live="polite"></b><button type="button" data-step="1" aria-label="다음 2주"><span class="material-symbols-rounded">chevron_right</span></button></div><button class="google-calendar-refresh" aria-label="회사 일정 새로고침"><span class="material-symbols-rounded">refresh</span>새로고침</button></div><div class="real-calendar-events"></div>`;
        const [prev, next] = panel.querySelectorAll('.calendar-span button');
        const drawSpan = () => {
          const from = seoulDay(span * 14), to = seoulDay(span * 14 + 13), short = day => day.slice(5).split('-').map(Number).join('. ');
          const list = events.filter(event => { const [first, last] = eventDays(event); return first <= to && (span ? first >= from : last >= from); });
          panel.querySelector('.calendar-span b').textContent = `${short(from)} ~ ${short(to)}`;
          prev.disabled = !span;
          next.disabled = !events.some(event => eventDays(event)[0] > to);
          const box = panel.querySelector('.real-calendar-events');
          box.innerHTML = list.length ? list.map(event => `<article><time>${formatEventDate(event.start,event.allDay)}</time><b>${escapeHtml(event.title || '제목 없는 일정')}</b>${event.location ? `<small>${escapeHtml(event.location)}</small>` : ''}</article>`).join('') : `<p>이 2주 동안 등록된 회사 일정이 없습니다.${next.disabled ? '' : ' 다음 일정은 › 를 눌러 보세요.'}</p>`;
          box.scrollTop = 0;
        };
        prev.addEventListener('click', () => { span -= 1; drawSpan(); });
        next.addEventListener('click', () => { span += 1; drawSpan(); });
        drawSpan();
        panel.querySelector('.google-calendar-refresh').addEventListener('click', () => { span = 0; loadCompanyCalendar(); });
      } else {
        panel.innerHTML = `<div class="panel-head"><div><p class="eyebrow">COMPANY GOOGLE CALENDAR</p><h2>다가오는 회사 일정</h2></div><button class="google-calendar-refresh"><span class="material-symbols-rounded">refresh</span>다시 연결</button></div><div class="google-home-state"><span class="material-symbols-rounded">${state==='loading'?'sync':'link_off'}</span><div><b>${state==='loading'?'회사 일정을 불러오는 중입니다.':'회사 Google Calendar 연결을 확인해주세요.'}</b><p>${state==='loading'?'잠시만 기다려주세요.':'관리자가 회사 계정에서 한 번만 연결하면 모든 직원에게 같은 일정이 표시됩니다.'}</p></div></div>`;
        panel.querySelector('.google-calendar-refresh').addEventListener('click', loadCompanyCalendar);
      }
      if (connection) {
        connection.querySelector('b').textContent = '회사 Google Calendar';
        connection.querySelector('small').textContent = state === 'connected' ? `${calendarName} · 직원 공통 읽기 전용` : '회사 계정 연결 확인 필요';
        connection.querySelector('em').textContent = state === 'connected' ? '연결됨' : '미연결';
        connection.querySelector('em').classList.toggle('waiting', state !== 'connected');
      }
    };
    async function loadCompanyCalendar() {
      if (window.MIN_WORKS_TEST) {
        const item = (title,add,time) => ({title:`[예시] ${title}`,start:seoulDay(add)+(time?`T${time}:00+09:00`:''),allDay:!time});
        renderState('connected', [item('현장 소장 회의',0),item('목공 자재 반입',2),item('공사입찰(정오 마감)',7,'12:00'),item('준공 검사',8),item('직원 연차',10),item('월간 안전 점검',16),item('신년 전체 회의',20,'09:30')], '예시 일정');
        return;
      }
      if (loading) return;
      loading = true;
      renderState('loading');
      try {
        const token = localStorage.getItem('minWorksSessionV1') || '';
        if (!token) throw new Error('login');
        const response = await fetch(`${config.apiBaseUrl}/calendar/events`, { headers:{ Authorization:`Bearer ${token}` } });
        const data = await response.json().catch(()=>({}));
        if (!response.ok || !data.ok) throw new Error(data.error || 'calendar');
        renderState('connected', Array.isArray(data.events)?data.events:[], data.calendarName || '회사 Google Calendar');
      } catch (error) {
        renderState('disconnected');
        if (error.message !== 'login') notify(error.message === 'calendar' ? '회사 일정을 불러오지 못했습니다.' : error.message);
      } finally { loading = false; }
    }
    document.addEventListener('minworks:user-ready', loadCompanyCalendar, { once:true });
    if (window.MIN_WORKS_TEST || localStorage.getItem('minWorksSessionV1')) loadCompanyCalendar(); else renderState('loading');
  }
  function formatEventDate(start,allDay) { if (!start) return '일정'; const date=new Date(allDay?`${start}T00:00:00+09:00`:start); return new Intl.DateTimeFormat('ko-KR',{month:'short',day:'numeric',weekday:'short',hour:allDay?undefined:'2-digit',minute:allDay?undefined:'2-digit',timeZone:'Asia/Seoul'}).format(date); }
  function escapeHtml(value) { const node=document.createElement('span'); node.textContent=value || ''; return node.innerHTML; }

  function setupLiveWelcome() {
    const greeting = document.querySelector('.greeting-wrap');
    if (!greeting) return;
    const live = document.createElement('p'); live.className='live-user-welcome'; live.textContent='접속자 정보를 확인 중입니다.'; greeting.appendChild(live);
    const original = window.setMinWorksUser;
    window.setMinWorksUser = user => {
      original?.(user);
      const name = user?.role === 'admin' ? '관리자' : user?.name;
      live.textContent = name ? `${name}님, MIN WORKS에 오신 것을 환영합니다.` : '로그인 정보가 없습니다.';
      live.classList.toggle('ready', Boolean(name));
    };
    if (window.MIN_WORKS_USER) window.setMinWorksUser(window.MIN_WORKS_USER);
  }
})();


/* SOURCE: revision-22.js */
(() => {
  'use strict';
  const PAYMENT_KEY = 'minWorksPlannedPaymentsV2';
  const RECEIVABLE_KEY = 'minWorksReceivablesV2';
  const roles = ['담당자', '공무부', '관리부', '대표', '이사'];
  let payments = read(PAYMENT_KEY);
  let receivables = read(RECEIVABLE_KEY);
  let selectedMonth = todayKey().slice(0,7);
  let editingPaymentId = null;
  let editingReceivableId = null;

  document.querySelector('.approval-panel')?.remove();
  rebuildFinance();

  function rebuildFinance() {
    const view = document.getElementById('financeView');
    if (!view) return;
    view.innerHTML = `
      <div class="section-title mw-finance-title"><div><p class="eyebrow">FUND EXECUTION</p><h2>공사보고·분석</h2><small>예정 지출과 거래처 수금을 월별로 확인합니다.</small></div></div>
      <div class="mw-month-nav"><button id="mwPrevMonth">‹</button><b id="mwSelectedMonth"></b><button id="mwNextMonth">›</button></div>
      <div class="mw-finance-summary">
        <article class="monthly"><span>월기성 예정</span><b id="mwMonthlyTotal">₩0</b><small id="mwMonthlyCount">0건</small></article>
        <article class="urgent"><span>긴급기성 예정</span><b id="mwUrgentTotal">₩0</b><small id="mwUrgentCount">0건</small></article>
        <article class="receivable"><span>이번 달 수금 예정</span><b id="mwReceivableTotal">₩0</b><small id="mwReceivableCount">0건</small></article>
      </div>
      <div class="mw-finance-tabs"><button class="active" data-mw-finance="payment">예정 지출서</button><button data-mw-finance="receivable">거래처 수금 예정</button></div>
      <section class="mw-money-panel active" data-mw-panel="payment">
        <div class="mw-panel-head"><div><p class="eyebrow">PLANNED PAYMENT</p><h2>예정 지출서</h2><small class="mw-type-guide"><i></i>월기성 <i></i>긴급기성 · 색상으로 구분됩니다.</small><p class="mw-reference-note"><span class="material-symbols-rounded">info</span>이번 달 예상 지출을 미리 공유하는 참고 자료입니다. 실제 지급 및 결재 금액은 사무실에 제출된 서류를 기준으로 합니다.</p></div><button class="mw-write-button" id="mwOpenPayment"><span class="material-symbols-rounded">edit_square</span>예정 지출서 작성</button></div>
        <div class="mw-payment-list" id="mwPaymentList"></div>
      </section>
      <section class="mw-money-panel" data-mw-panel="receivable">
        <div class="mw-panel-head"><div><p class="eyebrow">RECEIVABLE</p><h2>거래처 수금 예정</h2></div><button class="mw-write-button" id="mwOpenReceivable"><span class="material-symbols-rounded">edit_square</span>수금 예정 작성</button></div>
        <div class="mw-receivable-table"><div class="mw-receivable-head"><span>현장명·공사기간</span><span>계약금액</span><span>입금금액</span><span>대갑 기성률</span><span>잔금</span><span>입금 예정일</span></div><div id="mwReceivableList"></div></div>
      </section>`;

    buildPaymentModal();
    buildReceivableModal();
    view.querySelectorAll('[data-mw-finance]').forEach(button => button.addEventListener('click', () => {
      view.querySelectorAll('[data-mw-finance]').forEach(item => item.classList.toggle('active', item === button));
      view.querySelectorAll('[data-mw-panel]').forEach(item => item.classList.toggle('active', item.dataset.mwPanel === button.dataset.mwFinance));
    }));
    document.getElementById('mwOpenPayment').addEventListener('click', () => openModal('paymentFormModal'));
    document.getElementById('mwOpenReceivable').addEventListener('click', () => openModal('receivableFormModal'));
    document.getElementById('mwPrevMonth').addEventListener('click',()=>changeMonth(-1));
    document.getElementById('mwNextMonth').addEventListener('click',()=>changeMonth(1));
    prunePaidItems();
    renderAll();
    if(window.MIN_WORKS_USER)window.applyMinWorksAccess?.(window.MIN_WORKS_USER);
  }

  function buildPaymentModal() {
    const modal = document.getElementById('paymentFormModal');
    if (!modal) return;
    modal.innerHTML = `<div class="money-modal-backdrop"></div><section><header><div><p class="eyebrow">PLANNED PAYMENT</p><h2>예정 지출서 작성</h2><small>금액을 입력하면 금회까지 기성률이 자동 계산됩니다.</small></div><button type="button" data-mw-close>×</button></header><div class="money-form-grid">
      <label>현장명<select id="mwPaymentSite"></select></label><label>작성자<input id="mwPaymentAuthor" readonly></label>
      <label>구분<select id="mwPaymentType"><option value="monthly">월기성</option><option value="urgent">긴급기성</option></select></label><label>공정명<input id="mwProcessName" placeholder="작성자가 공정명을 입력"></label>
      <label>공정별 공사금액<input id="mwProcessTotal" type="number" min="0" placeholder="예: 50000000"></label><label>지출 예정금액<input id="mwPlannedAmount" type="number" min="0" placeholder="예: 10000000"></label>
      <label>금회까지 기성률<input id="mwProgressRate" readonly value="0%"></label><label>지급 요청 예정일<input id="mwRequestDate" type="date"></label>
    </div><button class="primary full" id="mwSavePayment">예정 지출서 저장</button></section>`;
    modal.querySelector('[data-mw-close]').addEventListener('click', () => closeModal(modal));
    modal.querySelector('.money-modal-backdrop').addEventListener('click', () => closeModal(modal));
    ['mwProcessName','mwProcessTotal','mwPlannedAmount'].forEach(id => document.getElementById(id).addEventListener('input', updatePaymentRate));
    document.getElementById('mwPaymentSite').addEventListener('change', updatePaymentRate);
    document.getElementById('mwPaymentType').addEventListener('change',event=>{if(!editingPaymentId)document.getElementById('mwRequestDate').value=defaultPaymentDate(event.target.value)});
    document.getElementById('mwSavePayment').addEventListener('click', savePayment);
  }

  function buildReceivableModal() {
    const modal = document.getElementById('receivableFormModal');
    if (!modal) return;
    modal.innerHTML = `<div class="money-modal-backdrop"></div><section><header><div><p class="eyebrow">RECEIVABLE</p><h2>거래처 수금 예정 작성</h2></div><button type="button" data-mw-close>×</button></header><div class="money-form-grid">
      <label>현장명<select id="mwReceivableSite"></select></label><label>공사기간<input id="mwSitePeriod" readonly></label>
      <label>계약금액<input id="mwContractAmount" type="number" min="0" placeholder="예: 100000000"></label><label>입금금액<input id="mwReceivedAmount" type="number" min="0" placeholder="예: 30000000"></label>
      <label>대갑 기성률<input id="mwReceivableRate" readonly value="0%"></label><label>잔금<input id="mwBalance" readonly value="₩0"></label>
      <label>입금 예정일<input id="mwDueDate" type="date"></label>
    </div><button class="primary full" id="mwSaveReceivable">수금 예정 저장</button></section>`;
    modal.querySelector('[data-mw-close]').addEventListener('click', () => closeModal(modal));
    modal.querySelector('.money-modal-backdrop').addEventListener('click', () => closeModal(modal));
    document.getElementById('mwReceivableSite').addEventListener('change', updateSitePeriod);
    ['mwContractAmount','mwReceivedAmount'].forEach(id => document.getElementById(id).addEventListener('input', updateReceivableMath));
    document.getElementById('mwSaveReceivable').addEventListener('click', saveReceivable);
  }

  function openModal(id) {
    refreshSites();
    const modal = document.getElementById(id);
    if (id === 'paymentFormModal') {
      document.getElementById('mwPaymentAuthor').value = currentName();
      document.getElementById('mwRequestDate').value ||= defaultPaymentDate(value('mwPaymentType'));
      updatePaymentRate();
    } else {
      document.getElementById('mwDueDate').value ||= todayKey();
      updateSitePeriod(); updateReceivableMath();
    }
    modal.classList.add('show');
  }
  function closeModal(modal) { modal.classList.remove('show'); }

  function refreshSites() {
    const sites = [...document.querySelectorAll('.site-table-row')].map(row => row.dataset.siteRow).filter(Boolean);
    ['mwPaymentSite','mwReceivableSite'].forEach(id => {
      const select = document.getElementById(id); const current = select.value;
      select.replaceChildren(...sites.map(site => { const option=document.createElement('option'); option.value=site; option.textContent=site; return option; }));
      if (sites.includes(current)) select.value = current;
    });
  }

  function updatePaymentRate() {
    const total = number('mwProcessTotal'), planned = number('mwPlannedAmount');
    const site=value('mwPaymentSite'), process=value('mwProcessName').trim();
    const previous=payments.filter(item=>item.site===site&&item.process===process).reduce((sum,item)=>sum+item.amount,0);
    document.getElementById('mwProgressRate').value = `${percent(previous+planned,total)}%`;
  }
  function updateReceivableMath() {
    const contract = number('mwContractAmount'), received = number('mwReceivedAmount');
    document.getElementById('mwReceivableRate').value = `${percent(received,contract)}%`;
    document.getElementById('mwBalance').value = won(Math.max(0, contract-received));
  }
  function updateSitePeriod() {
    const site = document.getElementById('mwReceivableSite').value;
    const row = [...document.querySelectorAll('.site-table-row')].find(item => item.dataset.siteRow === site);
    const start = row?.dataset.startDate || '미등록', end = row?.dataset.endDate || '미등록';
    document.getElementById('mwSitePeriod').value = `${start} ~ ${end}`;
  }

  function savePayment() {
    const existing=payments.find(entry=>entry.id===editingPaymentId);
    const item = { id:existing?.id||crypto.randomUUID(), site:value('mwPaymentSite'), author:existing?.author||currentName(), type:value('mwPaymentType'), process:value('mwProcessName').trim(), processTotal:number('mwProcessTotal'), amount:number('mwPlannedAmount'), requestDate:value('mwRequestDate'), confirmations:existing?.confirmations||{}, createdAt:existing?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString() };
    if (!item.site || !item.process || !item.processTotal || !item.amount || !item.requestDate) return notify('현장·공정·금액·예정일을 모두 입력해주세요.');
    if(existing)payments[payments.indexOf(existing)]=item;else payments.unshift(item);editingPaymentId=null;persist(PAYMENT_KEY,payments);closeModal(document.getElementById('paymentFormModal'));clearPaymentForm();renderAll();notify(existing?'예정 지출서를 수정했습니다.':'예정 지출서를 저장했습니다.');
  }
  function saveReceivable() {
    const existing=receivables.find(entry=>entry.id===editingReceivableId);
    const item = { id:existing?.id||crypto.randomUUID(), site:value('mwReceivableSite'), period:value('mwSitePeriod'), contract:number('mwContractAmount'), received:number('mwReceivedAmount'), dueDate:value('mwDueDate'), createdAt:existing?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString() };
    if (!item.site || !item.contract || !item.dueDate) return notify('현장·계약금액·입금 예정일을 입력해주세요.');
    if(existing)receivables[receivables.indexOf(existing)]=item;else receivables.unshift(item);editingReceivableId=null;persist(RECEIVABLE_KEY,receivables);closeModal(document.getElementById('receivableFormModal'));clearReceivableForm();renderAll();notify(existing?'수금 예정 내역을 수정했습니다.':'수금 예정 내역을 저장했습니다.');
  }

  function renderAll() { renderPayments(); renderReceivables(); renderSummary(); }
  function renderPayments() {
    const list = document.getElementById('mwPaymentList'); list.replaceChildren();
    const visible=payments.filter(item=>item.requestDate?.startsWith(selectedMonth));
    if (!visible.length) return list.append(empty('선택한 달의 예정 지출서가 없습니다.'));
    visible.forEach(item => {
      const card=document.createElement('article'); card.className=`mw-payment-card ${item.type}`;
      const cumulative=payments.filter(entry=>entry.site===item.site&&entry.process===item.process&&entry.createdAt<=item.createdAt).reduce((sum,entry)=>sum+entry.amount,0);
      card.innerHTML=`<header><div><span>${item.type==='urgent'?'긴급기성':'월기성'}</span><h3>${escapeHtml(item.site)}</h3><small>작성자 ${escapeHtml(item.author)}</small></div><time>${dateLabel(item.requestDate)} 지급 예정</time></header><div class="mw-payment-values"><div><small>공정명</small><b>${escapeHtml(item.process)}</b></div><div><small>공정별 공사금액</small><b>${won(item.processTotal)}</b></div><div><small>지출 예정금액</small><b>${won(item.amount)}</b></div><div><small>금회까지 기성률</small><b>${percent(cumulative,item.processTotal)}%</b></div></div><div class="mw-confirm-row">${['담당자','공무팀','관리팀','대표이사','상무이사'].map(role => confirmButton(item,role)).join('')}</div><div class="mw-record-actions"><button data-payment-edit>수정</button><button data-payment-complete>지출 완료</button><button class="danger" data-payment-delete>삭제</button></div>`;
      card.querySelectorAll('[data-confirm-role]').forEach(button => button.addEventListener('click', () => confirmPayment(item.id,button.dataset.confirmRole)));
      card.querySelector('[data-payment-edit]').addEventListener('click',()=>editPayment(item));
      card.querySelector('[data-payment-complete]').addEventListener('click',()=>removePayment(item,'지출 완료'));
      card.querySelector('[data-payment-delete]').addEventListener('click',()=>removePayment(item,'삭제'));
      list.appendChild(card);
    });
  }
  function confirmButton(item,role) {
    const person=item.confirmations?.[role];
    return `<button class="${person?'checked':''}" data-confirm-role="${role}"><span class="material-symbols-rounded">${person?'check_circle':'radio_button_unchecked'}</span><b>${role}</b><small>${person?escapeHtml(person):'확인 전'}</small></button>`;
  }
  function confirmPayment(id,role) {
    const item=payments.find(entry=>entry.id===id); if(!item)return;
    const user=window.MIN_WORKS_USER;
    const allowed=user?.role==='admin'||(role==='담당자'&&item.author===currentName())||(role==='공무팀'&&user?.department==='공무팀')||(role==='관리팀'&&user?.department==='관리팀')||(role==='대표이사'&&user?.rank==='대표이사')||(role==='상무이사'&&user?.rank==='상무이사');
    if(!allowed)return notify('해당 확인 권한이 없습니다.');
    item.confirmations ||= {}; item.confirmations[role]=currentName(); persist(PAYMENT_KEY,payments); renderAll(); notify(`${role} 확인을 기록했습니다.`);
  }
  function renderReceivables() {
    const list=document.getElementById('mwReceivableList'); list.replaceChildren();
    const visible=receivables.filter(item=>item.dueDate?.startsWith(selectedMonth));if(!visible.length)return list.append(empty('선택한 달의 수금 예정이 없습니다.'));
    visible.forEach(item=>{const row=document.createElement('article');row.className='mw-receivable-row';row.innerHTML=`<div><b>${escapeHtml(item.site)}</b><small>${escapeHtml(item.period)}</small></div><b>${won(item.contract)}</b><b>${won(item.received)}</b><b>${percent(item.received,item.contract)}%</b><b>${won(Math.max(0,item.contract-item.received))}</b><time>${dateLabel(item.dueDate)}</time><div class="mw-inline-actions"><button data-receivable-edit>수정</button><button data-receivable-delete>삭제</button></div>`;row.querySelector('[data-receivable-edit]').addEventListener('click',()=>editReceivable(item));row.querySelector('[data-receivable-delete]').addEventListener('click',()=>removeReceivable(item));list.appendChild(row)});
  }
  function renderSummary() {
    const monthly=payments.filter(item=>item.type==='monthly'&&item.requestDate?.startsWith(selectedMonth)),urgent=payments.filter(item=>item.type==='urgent'&&item.requestDate?.startsWith(selectedMonth));
    const due=receivables.filter(item=>item.dueDate?.startsWith(selectedMonth));
    setText('mwSelectedMonth',new Intl.DateTimeFormat('ko-KR',{year:'numeric',month:'long'}).format(new Date(`${selectedMonth}-01T00:00:00+09:00`)));
    setText('mwMonthlyTotal',won(sum(monthly,'amount')));setText('mwMonthlyCount',`${monthly.length}건`);
    setText('mwUrgentTotal',won(sum(urgent,'amount')));setText('mwUrgentCount',`${urgent.length}건`);
    setText('mwReceivableTotal',won(due.reduce((total,item)=>total+Math.max(0,item.contract-item.received),0)));setText('mwReceivableCount',`${due.length}건`);
  }

  function changeMonth(delta){const date=new Date(`${selectedMonth}-01T00:00:00+09:00`);date.setMonth(date.getMonth()+delta);selectedMonth=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}`;renderAll()}
  function editPayment(item){editingPaymentId=item.id;openModal('paymentFormModal');document.getElementById('mwPaymentSite').value=item.site;document.getElementById('mwPaymentType').value=item.type;document.getElementById('mwProcessName').value=item.process;document.getElementById('mwProcessTotal').value=item.processTotal;document.getElementById('mwPlannedAmount').value=item.amount;document.getElementById('mwRequestDate').value=item.requestDate;document.querySelector('#paymentFormModal h2').textContent='예정 지출서 수정';document.getElementById('mwSavePayment').textContent='수정 내용 저장';updatePaymentRate()}
  function removePayment(item,label){if(!confirm(`${item.site} · ${item.process}\n\n${label} 처리할까요? 목록과 월 합계에서 제외됩니다.`))return;payments=payments.filter(entry=>entry.id!==item.id);persist(PAYMENT_KEY,payments);renderAll();notify(`예정 지출서를 ${label} 처리했습니다.`)}
  function editReceivable(item){editingReceivableId=item.id;openModal('receivableFormModal');document.getElementById('mwReceivableSite').value=item.site;document.getElementById('mwSitePeriod').value=item.period;document.getElementById('mwContractAmount').value=item.contract;document.getElementById('mwReceivedAmount').value=item.received;document.getElementById('mwDueDate').value=item.dueDate;document.querySelector('#receivableFormModal h2').textContent='수금 예정 수정';document.getElementById('mwSaveReceivable').textContent='수정 내용 저장';updateReceivableMath()}
  function removeReceivable(item){if(!confirm(`${item.site} 수금 예정 내역을 삭제할까요?`))return;receivables=receivables.filter(entry=>entry.id!==item.id);persist(RECEIVABLE_KEY,receivables);renderAll();notify('수금 예정 내역을 삭제했습니다.')}
  function prunePaidItems(){const today=todayKey(),before=payments.length;payments=payments.filter(item=>!item.requestDate||today<=item.requestDate);if(payments.length!==before)persist(PAYMENT_KEY,payments)}
  function defaultPaymentDate(type){const now=new Date(`${todayKey()}T00:00:00+09:00`);if(type==='urgent'){const days=(8-now.getDay())%7||7;now.setDate(now.getDate()+days)}else{now.setMonth(now.getMonth()+1,10)}return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`}

  function clearPaymentForm(){editingPaymentId=null;['mwProcessName','mwProcessTotal','mwPlannedAmount'].forEach(id=>document.getElementById(id).value='');document.querySelector('#paymentFormModal h2').textContent='예정 지출서 작성';document.getElementById('mwSavePayment').textContent='예정 지출서 저장';updatePaymentRate()}
  function clearReceivableForm(){editingReceivableId=null;['mwContractAmount','mwReceivedAmount'].forEach(id=>document.getElementById(id).value='');document.querySelector('#receivableFormModal h2').textContent='거래처 수금 예정 작성';document.getElementById('mwSaveReceivable').textContent='수금 예정 저장';updateReceivableMath()}
  function currentName(){const user=window.MIN_WORKS_USER;return user?.role==='admin'?'관리자':user?.name||'접속 직원'}
  function value(id){return document.getElementById(id)?.value||''} function number(id){return Number(value(id))||0}
  function percent(value,total){return total?Math.min(100,Math.round(value/total*1000)/10):0}
  function sum(items,key){return items.reduce((total,item)=>total+(Number(item[key])||0),0)}
  function won(amount){return `₩${Math.round(Number(amount)||0).toLocaleString('ko-KR')}`}
  function todayKey(){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul'}).format(new Date())}
  function dateLabel(raw){if(!raw)return '미정';return new Intl.DateTimeFormat('ko-KR',{month:'long',day:'numeric',timeZone:'Asia/Seoul'}).format(new Date(`${raw}T00:00:00+09:00`))}
  function read(key){try{const data=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(data)?data:[]}catch{return[]}}
  function persist(key,data){localStorage.setItem(key,JSON.stringify(data))}
  function empty(text){const node=document.createElement('div');node.className='mw-empty';node.textContent=text;return node}
  function setText(id,text){const node=document.getElementById(id);if(node)node.textContent=text}
  function escapeHtml(text){const node=document.createElement('span');node.textContent=String(text||'');return node.innerHTML}
})();


/* SOURCE: security.js */
(() => {
  if(window.MIN_WORKS_TEST)return;
  'use strict';

  const API = window.MIN_WORKS_CONFIG?.apiBaseUrl || 'https://min-works-api.forjaejun.workers.dev';
  const TOKEN_KEY = 'minWorksSessionV1';
  let sessionToken = localStorage.getItem(TOKEN_KEY) || '';
  let currentUser = null;
  let codeTimer = null;

  if(window.minWorksScriptsReady)window.minWorksScriptsReady.then(initSecurity);
  else if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initSecurity,{once:true});else initSecurity();

  async function initSecurity() {
    document.body.classList.add('auth-pending');
    createGate();
    try {
      if (sessionToken) {
        const session = await api('/session');
        if (session.ok && session.user) return unlock(session.user);
        if (session.plusEnabled) { location.replace('./reader.html'); return; }
        if (session.pending) return showPendingApproval();
        if (session.loginRequired) clearToken();
        else return showFatal(session.error || '로그인 상태를 확인하지 못했습니다. 다시 연결해 주세요.');
      }
      const status = await api('/setup-status', { auth: false });
      showSignIn(Boolean(status.setupRequired));
    } catch (error) {
      showFatal('서버에 연결하지 못했습니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.');
    }
  }

  function createGate() {
    if(document.getElementById('authGate'))return;
    const gate = document.createElement('div');
    gate.id = 'authGate';
    gate.className = 'auth-gate';
    gate.innerHTML = `
      <section class="auth-card" aria-live="polite">
        <div class="auth-brand"><span class="auth-logo">MIN</span><div><b>MIN WORKS</b><small>사내 현장관리</small></div></div>
        <div id="authContent"><div class="auth-loading"><div class="auth-spinner"></div><p>안전하게 연결하고 있습니다.</p></div></div>
      </section>`;
    document.body.appendChild(gate);
  }

  function showSignIn(setupRequired) {
    const content = document.getElementById('authContent');
    if (setupRequired) {
      content.innerHTML = `
        <h1>관리자 최초 설정</h1>
        <p class="auth-copy">처음 한 번만 관리자 계정을 만듭니다. 이후에는 이 화면이 다시 열리지 않습니다.</p>
        <form class="auth-form" id="adminSetupForm">
          <label>서버 설정키<input name="setupKey" type="password" autocomplete="off" required placeholder="Cloudflare에 저장한 비밀키"></label>
          <label>관리자 이메일<input name="email" type="email" autocomplete="username" required placeholder="관리자 이메일"></label>
          <label>관리자 비밀번호<input name="password" type="password" autocomplete="new-password" minlength="10" required placeholder="10자 이상"></label>
          <button class="auth-submit">관리자 계정 만들기</button>
        </form>
        <p class="auth-message" id="authMessage"></p>
        <p class="auth-note">설정키는 전송 후 저장하지 않습니다. 관리자 비밀번호와 다르게 지정해도 됩니다.</p>`;
      document.getElementById('adminSetupForm').addEventListener('submit', setupAdmin);
      return;
    }

    content.innerHTML = `
      <h1>회사 계정으로 시작</h1>
      <p class="auth-copy">아이디와 개인 비밀번호로 로그인하세요. 본판·플러스에서 같은 계정을 사용합니다.</p>
      <div class="auth-tabs"><button class="active" data-auth-tab="login">직원 로그인</button><button data-auth-tab="employee">직원 최초 등록</button><button data-auth-tab="connect">처음 설정·복구</button><button data-auth-tab="admin">관리자 로그인</button></div><form class="auth-form" id="employeeLoginForm"><label>아이디<input name="loginId" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="내 아이디" maxlength="20" required></label><label>개인 비밀번호<input name="password" type="password" autocomplete="current-password" maxlength="128" required></label><button class="auth-submit">로그인</button></form>
      <form class="auth-form" id="employeeRegisterForm" hidden>
        <label>6자리 접속코드<input name="code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required placeholder="000000"></label>
        <label>이름(실명)<input name="name" autocomplete="name" minlength="2" maxlength="30" required placeholder="홍길동"></label>
        <label>부서명<select name="department" required><option value="">선택</option><option>임원</option><option>공무팀</option><option>관리팀</option><option>사인팀</option><option>시공팀</option><option>설계팀</option></select></label>
        <label>직급<select name="rank" required><option value="">선택</option><option>대표이사</option><option>상무이사</option><option>실장</option><option>부장</option><option>차장</option><option>과장</option><option>대리</option><option>주임</option><option>사원</option></select></label>
        <button class="auth-submit">이 기기 등록 신청</button>
      </form>
      <form class="auth-form" id="employeeConnectForm" hidden><p class="auth-copy">이미 로그인된 기기가 있다면 계정에서 아이디·비밀번호를 설정하세요. 기기가 없거나 비밀번호를 잊었다면 관리자에게 본인 확인 후 초기화·8자리 연결코드를 요청하세요. 연결 후 개인 비밀번호를 설정합니다.</p><label>8자리 기기 연결코드<input name="code" inputmode="numeric" pattern="[0-9]{8}" maxlength="8" autocomplete="one-time-code" placeholder="8자리 코드" required></label><button class="auth-submit">기존 계정으로 연결</button></form><form class="auth-form" id="adminLoginForm" hidden>
        <label>관리자 이메일<input name="email" type="email" autocomplete="username" required></label>
        <label>비밀번호<input name="password" type="password" autocomplete="current-password" required></label>
        <button class="auth-submit">관리자로 로그인</button>
      </form>
      <p class="auth-message" id="authMessage"></p>
      <p class="auth-note">비밀번호 설정 후에는 기기를 바꿔도 아이디와 비밀번호로 로그인합니다. 최초 등록·복구용 코드는 5분간 유효합니다.</p>`;
    content.querySelectorAll('[data-auth-tab]').forEach(button => button.addEventListener('click', switchAuthTab));
    document.getElementById('employeeLoginForm').addEventListener('submit', loginEmployee);
    document.getElementById('employeeRegisterForm').addEventListener('submit', registerEmployee);
    document.getElementById('employeeConnectForm').addEventListener('submit',connectEmployeeDevice);
    document.getElementById('adminLoginForm').addEventListener('submit', loginAdmin);
  }

  function switchAuthTab(event) {
    const tab = event.currentTarget.dataset.authTab;
    document.getElementById('employeeLoginForm').hidden = tab !== 'login';
    document.querySelectorAll('[data-auth-tab]').forEach(button => button.classList.toggle('active', button.dataset.authTab === tab));
    document.getElementById('employeeRegisterForm').hidden = tab !== 'employee';
    document.getElementById('adminLoginForm').hidden = tab !== 'admin';
    document.getElementById('employeeConnectForm').hidden = tab !== 'connect';
    setMessage('');
  }

  async function loginEmployee(event){
    event.preventDefault();const form=event.currentTarget,button=form.querySelector('button');setBusy(button,true);setMessage('');
    try{const result=await api('/employee/login',{method:'POST',auth:false,body:{...Object.fromEntries(new FormData(form)),app:'main'}});if(!result.ok)throw Error(result.error||'로그인하지 못했습니다.');saveToken(result.token);form.reset();unlock(result.user)}catch(error){setMessage(error.message)}finally{setBusy(button,false)}
  }
  async function setupAdmin(event) {
    event.preventDefault();
    await submitAuth(event.currentTarget, '/admin/setup');
  }

  async function connectEmployeeDevice(event){event.preventDefault();const button=event.currentTarget.querySelector('button');setBusy(button,true);setMessage('');try{const result=await api('/employee/connect-device',{method:'POST',body:Object.fromEntries(new FormData(event.currentTarget)),auth:false});if(!result.ok)throw Error(result.error||'기기를 연결하지 못했습니다.');saveToken(result.token);location.reload()}catch(error){setMessage(error.message)}finally{setBusy(button,false)}}
  async function registerEmployee(event) {
    event.preventDefault();
    const button=event.currentTarget.querySelector('button');setBusy(button,true);setMessage('');
    try{const data=Object.fromEntries(new FormData(event.currentTarget));const result=await api('/employee/register',{method:'POST',body:data,auth:false});if(!result.ok)throw new Error(result.error||'등록하지 못했습니다.');saveToken(result.token);event.currentTarget.reset();showPendingApproval()}catch(error){setMessage(error.message)}finally{setBusy(button,false)}
  }

  async function loginAdmin(event) {
    event.preventDefault();
    await submitAuth(event.currentTarget, '/admin/login');
  }

  function showPendingApproval(){const content=document.getElementById('authContent');content.innerHTML='<h1>관리자 승인 대기</h1><p class="auth-copy">등록 신청이 완료되었습니다. 관리자가 부서와 직급을 확인해 승인하면 이 기기에서 사용할 수 있습니다.</p><button class="auth-submit" id="checkApproval">승인 상태 다시 확인</button><p class="auth-note">관리자 승인 후 위 버튼을 누르거나 앱을 다시 열어주세요.</p>';document.getElementById('checkApproval').addEventListener('click',()=>location.reload())}

  async function submitAuth(form, endpoint) {
    const button = form.querySelector('button');
    setBusy(button, true);
    setMessage('');
    try {
      const data = Object.fromEntries(new FormData(form));
      const result = await api(endpoint, { method: 'POST', body: data, auth: false });
      if (!result.ok) throw new Error(result.error || '로그인하지 못했습니다.');
      saveToken(result.token);
      unlock(result.user);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(button, false);
    }
  }

  function unlock(user) {
    currentUser = user;
    window.MIN_WORKS_USER = user;
    document.body.classList.remove('auth-pending');
    document.getElementById('authGate').hidden = true;
    if (typeof window.setMinWorksUser === 'function') window.setMinWorksUser(user);
    updateProfile(user);
    window.applyMinWorksAccess?.(user);
    addAccountButton(user);
    document.dispatchEvent(new CustomEvent('minworks:user-ready',{detail:{user}}));
  }

  function updateProfile(user) {
    const profile = document.querySelector('.sidebar-profile');
    if (!profile) return;
    const name = user.role === 'admin' ? '관리자' : user.name;
    const rank = user.role === 'admin' ? '시스템 관리자' : user.rank;
    const avatar = profile.querySelector('.avatar');
    const strong = profile.querySelector('strong');
    const small = profile.querySelector('small');
    if (avatar) avatar.textContent = name.slice(0, 1);
    if (strong) strong.textContent = user.role === 'admin' ? name : `${user.department||'부서 미지정'} ${name} ${rank}`;
    if (small) small.textContent = user.role === 'admin' ? rank : `${user.department||'부서 미지정'} · ${rank}`;
  }

  function addAccountButton(user) {
    const actions = document.querySelector('.top-actions');
    if (!actions || document.getElementById('securityUserButton')) return;
    const button = document.createElement('button');
    button.id = 'securityUserButton';
    button.className = `security-user-button ${user.role === 'admin' ? 'admin' : ''}`;
    button.innerHTML = `<span class="material-symbols-rounded">${user.role === 'admin' ? 'admin_panel_settings' : 'account_circle'}</span><span>${user.role === 'admin' ? '직원 관리' : issueEscape(user.name)}</span>`;
    button.addEventListener('click', () => user.role === 'admin' ? openAdminPanel() : window.MIN_WORKS_EMPLOYEE_ACCOUNT?.open({logout:confirmLogout}));
    actions.appendChild(button);
  }

  async function openAdminPanel() {
    let modal = document.getElementById('adminSecurityModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'adminSecurityModal';
      modal.className = 'admin-security-modal';
      modal.innerHTML = `
        <section class="admin-panel">
          <header><div><small>MIN WORKS SECURITY</small><h2>직원 접속 관리</h2><p>신규 직원용 코드를 만들고 퇴사자의 접속을 차단합니다.</p></div><button class="admin-close" aria-label="닫기">×</button></header>
          <div class="access-code-box">
            <div><small>현재 접속코드 · 5분간 유효</small><div class="access-code-value" id="accessCodeValue">------</div><span class="access-code-timer" id="accessCodeTimer">새 코드를 발급하세요.</span></div>
            <div class="access-code-actions"><button id="copyAccessCode" disabled>복사</button><button class="generate-code" id="generateAccessCode">한 번에 새 코드 발급</button></div>
          </div>
          <section class="employee-section"><h3>등록 직원</h3><div class="employee-list" id="employeeList"><div class="admin-empty">직원 목록을 불러오는 중입니다.</div></div></section>
          <div class="admin-footer"><button id="adminLogout">관리자 로그아웃</button></div>
        </section>`;
      document.body.appendChild(modal);
      modal.querySelector('.admin-close').addEventListener('click', () => modal.hidden = true);
      modal.addEventListener('click', event => { if (event.target === modal) modal.hidden = true; });
      document.getElementById('generateAccessCode').addEventListener('click', generateAccessCode);
      document.getElementById('copyAccessCode').addEventListener('click', copyAccessCode);
      document.getElementById('adminLogout').addEventListener('click', logout);
    }
    modal.hidden = false;
    await loadEmployees();
  }

  async function generateAccessCode() {
    const button = document.getElementById('generateAccessCode');
    setBusy(button, true);
    try {
      const result = await api('/admin/access-code', { method: 'POST' });
      if (!result.ok) throw new Error(result.error);
      document.getElementById('accessCodeValue').textContent = result.code;
      document.getElementById('copyAccessCode').disabled = false;
      startCodeTimer(result.expiresAt);
    } catch (error) {
      alert(error.message || '접속코드를 만들지 못했습니다.');
    } finally {
      setBusy(button, false);
    }
  }

  function startCodeTimer(expiresAt) {
    clearInterval(codeTimer);
    const timer = document.getElementById('accessCodeTimer');
    const update = () => {
      const left = Math.max(0, expiresAt - Math.floor(Date.now() / 1000));
      const minutes = Math.floor(left / 60);
      const seconds = String(left % 60).padStart(2, '0');
      timer.textContent = left ? `${minutes}:${seconds} 후 자동 만료` : '만료됨 · 새 코드를 발급하세요.';
      if (!left) {
        clearInterval(codeTimer);
        document.getElementById('copyAccessCode').disabled = true;
      }
    };
    update();
    codeTimer = setInterval(update, 1000);
  }

  async function copyAccessCode() {
    const code = document.getElementById('accessCodeValue').textContent;
    if (!/^\d{6}$/.test(code)) return;
    await navigator.clipboard.writeText(code);
    const button = document.getElementById('copyAccessCode');
    button.textContent = '복사됨';
    setTimeout(() => { button.textContent = '복사'; }, 1200);
  }

  async function loadEmployees() {
    const list = document.getElementById('employeeList');
    try {
      const result = await api('/admin/employees');
      if (!result.ok) throw new Error(result.error);
      list.replaceChildren();
      if (!result.employees.length) {
        list.innerHTML = '<div class="admin-empty">아직 등록된 직원이 없습니다.</div>';
        return;
      }
      result.employees.forEach(employee => list.appendChild(employeeRow(employee)));
    } catch (error) {
      list.innerHTML = `<div class="admin-empty">${escapeHtml(error.message || '목록을 불러오지 못했습니다.')}</div>`;
    }
  }

  function employeeRow(employee) {
    const row = document.createElement('div');
    row.className = `employee-row ${employee.status === 'active' ? '' : 'inactive'} ${employee.status === 'pending' ? 'pending' : ''}`;
    const info = document.createElement('div');
    const name = document.createElement('b');
    const detail = document.createElement('small');
    name.textContent = `${employee.department||'부서 미지정'} ${employee.name} ${employee.rank}`;
    detail.textContent = `민웍스 : ${employee.main_enabled?'승인':'미승인'} · MIN+ : ${employee.reader_enabled?'승인':'미승인'}`;
    detail.style.cssText='display:block;line-height:1.6;margin-top:5px;white-space:normal';
    info.append(name, detail);const login=document.createElement('small');login.textContent=(employee.login_id||'아이디 확인 중')+' · '+(employee.has_password?'비밀번호 설정됨':'비밀번호 미설정');login.style.cssText='display:block;margin-top:5px;font-weight:700';info.append(login);
    const devices=document.createElement('small');devices.className='employee-device-list';devices.textContent='기기 : '+(employee.devices?.length?employee.devices.map(d=>d.type).join(' · '):'확인 대기');devices.title=(employee.devices||[]).map(d=>d.type+' 최근 접속 '+new Date(d.lastSeen*1000).toLocaleString('ko-KR')).join(' / ');devices.style.cssText='display:block;line-height:1.6;margin-top:2px';info.append(devices);
    const actions = document.createElement('div');
    actions.className = 'employee-actions';
    const edit = document.createElement('button');
    edit.textContent = '부서·직급 수정';
    edit.addEventListener('click', () => editEmployeeProfile(employee));
    const toggle = document.createElement('button');
    toggle.textContent = '민웍스 승인';
    toggle.addEventListener('click', () => changeAppAccess(employee, 'main', !employee.main_enabled));
    const plus = document.createElement('button');
    plus.textContent = 'MIN+ 연결승인';
    plus.disabled = Boolean(employee.reader_enabled);
    plus.title = employee.reader_enabled ? 'MIN+ 연결승인 완료' : '이 직원의 민웍스 플러스 접속 승인';
    plus.addEventListener('click', () => changeAppAccess(employee, 'plus', true));
    const device = document.createElement('button'); device.textContent='기기 연결코드';
    device.addEventListener('click',()=>createEmployeeDeviceCode(employee));
    const remove = document.createElement('button');
    remove.className = 'danger';
    remove.textContent = '퇴사자 삭제';
    remove.addEventListener('click', () => employeeAction(employee, 'delete'));
    if (!employee.main_enabled) actions.append(toggle);
    const reset=document.createElement('button');reset.textContent='비밀번호 초기화';reset.addEventListener('click',()=>resetEmployeeLogin(employee));
    actions.append(plus, device, reset, edit, remove);
    row.append(info, actions);
    return row;
  }

  async function resetEmployeeLogin(employee){
    if(!confirm(employee.name+' · '+employee.login_id+'\n\n본인 요청을 확인했나요? 비밀번호를 초기화하고 모든 기기에서 로그아웃합니다. 아이디와 앱 승인은 유지됩니다.'))return;
    try{const result=await api('/admin/employees/'+encodeURIComponent(employee.id)+'/password-reset',{method:'POST'});if(!result.ok)throw Error(result.error);await loadEmployees();alert('초기화 완료. 이 직원의 기기 연결코드를 발급해 본인에게 전달하세요. 연결 후 새 비밀번호를 설정합니다.')}catch(error){alert(error.message)}
  }
  async function changeAppAccess(employee, app, enabled) {
    const title=app==='plus'?'민웍스+':'민웍스';
    if(!confirm(employee.name+' '+employee.rank+'\n\n'+title+' 이용을 '+(enabled?'승인':'해제')+'할까요? 다른 앱의 승인은 유지됩니다.'))return;
    try {const result=await api('/admin/employees/'+encodeURIComponent(employee.id)+'/app-access',{method:'PUT',body:{app,enabled}});if(!result.ok)throw Error(result.error);await loadEmployees();}catch(error){alert(error.message||'권한을 변경하지 못했습니다.');}
  }
  async function createEmployeeDeviceCode(employee) {
    try {const result=await api('/admin/employees/'+encodeURIComponent(employee.id)+'/device-code',{method:'POST'});if(!result.ok)throw Error(result.error);alert(employee.name+' '+employee.rank+' 전용 기기 연결코드\n\n'+result.code+'\n\n5분 동안 1회만 사용할 수 있습니다. 이 직원 본인에게만 전달하세요. 민웍스 또는 민웍스+ → 처음 설정·복구에서 입력하세요. 연결 후 계정에서 아이디·비밀번호를 설정하세요. 새로 가입하거나 다시 승인받을 필요가 없습니다.');}catch(error){alert(error.message||'연결코드를 만들지 못했습니다.');}
  }

  async function employeeAction(employee, action) {
    const labels = { deactivate: '이 직원의 모든 기기 접속을 중지할까요?', activate: '이 직원의 접속을 다시 허용할까요?', delete: '퇴사자 정보를 삭제할까요? 현재 로그인된 모든 기기에서도 즉시 로그아웃됩니다.' };
    if (!confirm(`${employee.name} ${employee.rank}\n\n${labels[action]}`)) return;
    const result = await api(`/admin/employees/${encodeURIComponent(employee.id)}/${action}`, { method: 'POST' });
    if (!result.ok) return alert(result.error || '처리하지 못했습니다.');
    await loadEmployees();
  }

  async function editEmployeeProfile(employee) {
    const departments=['임원','공무팀','관리팀','사인팀','시공팀','설계팀'];
    const ranks=['대표이사','상무이사','실장','부장','차장','과장','대리','주임','사원'];
    const department=prompt(`부서를 입력하세요.\n${departments.join(' / ')}`,employee.department||'시공팀');if(department===null)return;
    const rank=prompt(`직급을 입력하세요.\n${ranks.join(' / ')}`,employee.rank);if(rank===null)return;
    if(!departments.includes(department)||!ranks.includes(rank))return alert('목록에 있는 부서와 직급을 정확히 입력해 주세요.');
    const result=await api(`/admin/employees/${encodeURIComponent(employee.id)}/update`,{method:'POST',body:{department,rank}});
    if(!result.ok)return alert(result.error||'수정하지 못했습니다.');
    await loadEmployees();
  }

  function confirmLogout() {
    if (confirm('이 기기에서 로그아웃할까요? 설정한 아이디와 개인 비밀번호로 다시 로그인할 수 있습니다. 아직 비밀번호를 설정하지 않았다면 먼저 계정에서 설정하세요.')) logout();
  }

  async function logout() {
    try { await api('/logout', { method: 'POST' }); } catch (_) {}
    clearToken();
    location.reload();
  }

  async function api(path, options = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (options.auth !== false && sessionToken) headers.Authorization = `Bearer ${sessionToken}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    let response;
    try {
      response = await fetch(API + path, {
        method: options.method || 'GET',
        headers,
        body: options.body ? JSON.stringify(options.body) : undefined,
        signal: controller.signal,
        cache: 'no-store',
      });
    } catch (error) {
      if (error.name === 'AbortError') throw new Error('서버 응답이 늦습니다. 잠시 후 다시 연결해 주세요.');
      throw error;
    } finally {
      clearTimeout(timeout);
    }
    let result;
    try { result = await response.json(); }
    catch (_) { result = { error: '서버 응답을 확인하지 못했습니다.' }; }
    if(path==='/session' && (response.status>=500 || response.status===429)) throw Error(result.error || '서버 응답을 확인하지 못했습니다.');
    if (response.status === 401 && options.auth !== false && path !== '/session') clearToken();
    return { ...result, ok: response.ok && result.ok !== false };
  }

  function saveToken(token) {
    sessionToken = token;
    localStorage.setItem(TOKEN_KEY, token);window.dispatchEvent(new Event('minworks:session-saved'));
  }

  function clearToken() {
    sessionToken = '';
    localStorage.removeItem(TOKEN_KEY);
  }

  function setMessage(message) {
    const element = document.getElementById('authMessage');
    if (element) element.textContent = message;
  }

  function setBusy(button, busy) {
    if (!button) return;
    button.disabled = busy;
    if (!button.dataset.originalText) button.dataset.originalText = button.textContent;
    button.textContent = busy ? '처리 중…' : button.dataset.originalText;
  }

  function showFatal(message) {
    const content = document.getElementById('authContent');
    content.innerHTML = `<h1>연결 확인 필요</h1><p class="auth-copy">${escapeHtml(message)}</p><button class="auth-submit" id="retrySecurity">다시 연결</button>`;
    document.getElementById('retrySecurity').addEventListener('click', event => {
      event.currentTarget.disabled=true;
      event.currentTarget.textContent='연결 확인 중…';
      initSecurity();
    });
  }

  function formatDate(timestamp) {
    if (!timestamp) return '-';
    return new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium' }).format(new Date(timestamp * 1000));
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>'"]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character]);
  }
})();
