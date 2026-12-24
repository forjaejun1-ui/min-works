/* test68: a single report source for the editor, list, viewer and home. */
(() => {
  'use strict';

  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = safeText;
  const form = $('#dailyForm');
  const draftStore = window.MIN_WORKS_REPORT_DRAFTS;
  const legacyDraftKeys = ['minWorksDailyDraftV3','minWorksDailyDraftTextV1','minWorksDailyDraftV2'];
  const draftPhotos = new Map(), photoNodes = new Map(), storedPhotos = new Set();
  let editing = null, draft = null, draftLookup, storedDraft, draftSaved = false;
  let editStart = null; // 일보 수정을 연 뒤 아직 고친 것이 없을 때의 사진과 이전 초안
  let dirty = false, saving = false, restoring = false, refreshTimer, writes = 0, photoOrder = 0;
  let photoWork = Promise.resolve();
  const today = () => {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(p=>[p.type,p.value]));
    return `${parts.year}-${parts.month}-${parts.day}`;
  };
  const cards = () => $$('.report-card');
  const entries = card => cardProcessEntries(card).map(p=>({...p,name:String(p.name||'').trim(),today:Math.max(0,Number(p.today)||0),work:String(p.work||'')}));
  const sorted = site => cards().filter(c=>c.dataset.site===site).sort((a,b)=>(b.dataset.reportDate||'').localeCompare(a.dataset.reportDate||'')||(b.dataset.createdAt||'').localeCompare(a.dataset.createdAt||''));
  const processKey=name=>name==='경량'?'경량공사':name;
  function cumulative(site,date,name,exclude=null) {
    return cards().filter(c=>c!==exclude&&c.dataset.site===site&&c.dataset.reportDate&&c.dataset.reportDate<=date)
      .reduce((sum,c)=>sum+entries(c).filter(p=>processKey(p.name)===processKey(name)).reduce((n,p)=>n+p.today,0),0);
  }
  function readRows(preserveInput=false) {
    return $$('#processRows .process-row').map(row=>{
      const name=row.querySelector('.process-name').value,today=row.querySelector('input[type=number]:not(.cumulative-people)').value;
      const work=row.querySelector('input[placeholder="세부 작업내용"]')?.value||'';
      return preserveInput?{name,today,work}:{name:name.trim(),today:Number(today)||0,work:work.trim()};
    });
  }
  function updateCumulative() {
    const rows=readRows(), site=form.querySelector('select').value, date=form.querySelector('[type=date]').value;
    $$('#processRows .process-row').forEach((row,i)=>{
      const p=rows[i];row.querySelector('.cumulative-people').value=p.name?cumulative(site,date,p.name,editing)+rows.filter(v=>processKey(v.name)===processKey(p.name)).reduce((s,v)=>s+v.today,0):0;
    });
    $('#dailyTotalPeople').textContent=rows.filter(p=>p.name).reduce((sum,p)=>sum+p.today,0)+'명';
  }
  function recalculate() {
    cards().forEach(card=>{
      const processes=entries(card);processes.forEach(p=>p.cumulative=cumulative(card.dataset.site,card.dataset.reportDate,p.name));
      card.reportProcesses=processes;card.dataset.cloudProcesses=JSON.stringify(processes);
      if(processes.length)card.dataset.totalPeople=String(processes.reduce((s,p)=>s+p.today,0));
    });
  }
  /* 내일 할 일: 서버가 받는 특이사항(note) 안에 표시를 달아 함께 저장합니다. */
  const NEXT_MARK='[내일 할 일]';
  const splitNote=value=>{const text=String(value||''),at=text.indexOf(NEXT_MARK);return at<0?[text,'']:[text.slice(0,at).trim(),text.slice(at+NEXT_MARK.length).trim()];};
  const readNote=()=>{const note=form.querySelector('textarea').value.trim(),next=$('#dailyNext').value.trim();return [note,next&&NEXT_MARK+' '+next].filter(Boolean).join('\n');};
  const fillNote=value=>{const [note,next]=splitNote(value);form.querySelector('textarea').value=note;$('#dailyNext').value=next;};
  function renderViewer(card) {
    recalculate();
    $('#viewerSite').textContent=card.dataset.site;
    $('#viewerAuthor').textContent=card.querySelector('.report-author b')?.textContent||card.dataset.author||'작성자 미기록';
    $('#reportViewer .viewer-meta>div:nth-child(2)>b').textContent=card.dataset.reportDate?.replaceAll('-','. ')||'작업일 미기록';
    $('#viewerTotalPeople').textContent=(card.dataset.totalPeople||'0')+'명';
    $('#reportViewer table thead').innerHTML='<tr><th>공정</th><th>금일인원</th><th>누계인원</th><th>작업내용</th></tr>';
    $('#reportViewer table tbody').innerHTML=entries(card).map(p=>`<tr><td>${esc(p.name)}</td><td>${p.today}명</td><td>${p.cumulative}명</td><td>${esc(p.work)||'—'}</td></tr>`).join('')||'<tr><td colspan="4">저장된 공정 정보가 없습니다.</td></tr>';
    const [note,next]=splitNote(card.dataset.note);$('#reportViewer .viewer-note p').textContent=note||'등록된 특이사항이 없습니다.';$('#viewerNext').hidden=!next;$('#viewerNext p').textContent=next;
    $('#editOwnReport').classList.toggle('visible',canDeleteReport(card));
    $('#editOwnReport').innerHTML='<span class="material-symbols-rounded">edit</span>일보 수정';
    $('#reportViewer .read-only-mark').textContent='작성자 또는 관리자 수정 가능';
  }
  function recent() {
    $$('.recent-report-link').forEach(link=>{
      const report=sorted(link.dataset.reportSite)[0];link.disabled=!report;
      link.textContent=report?`${report.dataset.reportDate||'최근'} 일보 →`:'일보 없음';
      link.title=report?'최근 공사일보 바로 열기':'등록된 공사일보가 없습니다.';
    });
  }
  function managers() {
    $$('.site-table-row').forEach(row=>{const card=sorted(row.dataset.siteRow)[0];row.querySelector('.site-manager').textContent=card?.querySelector('.report-author b')?.textContent||'일보 미등록';});
  }
  function briefing(site) {
    const work=sorted(site).filter(c=>c.dataset.reportDate===today()).flatMap(c=>entries(c).map(p=>p.work).filter(Boolean));
    return [...new Set(work)].join(' · ')||'오늘 작업내용 미등록';
  }
  function regroup() {
    const screen=$('#dailyListScreen');
    const reports=cards().sort((a,b)=>(b.dataset.reportDate||'').localeCompare(a.dataset.reportDate||'')||(b.dataset.createdAt||'').localeCompare(a.dataset.createdAt||''));
    reports.forEach(card=>{
      let date=card.dataset.reportDate;
      if(!date){const title=card.querySelector('div>b')?.textContent||'';const match=title.match(/(\d+)월\s*(\d+)일/);if(match&&card.dataset.createdAt)date=card.dataset.createdAt.slice(0,4)+'-'+match[1].padStart(2,'0')+'-'+match[2].padStart(2,'0');}
      if(date)card.dataset.reportDate=date;
      const key=date||'unknown';
      let group=[...screen.querySelectorAll('.date-group')].find(g=>g.dataset.reportDate===key);
      if(!group){group=document.createElement('div');group.className='date-group';group.dataset.reportDate=key;group.innerHTML='<h3></h3><div class="completed-reports"></div>';screen.appendChild(group);}
      group.querySelector('h3').innerHTML=date?`${Number(date.slice(0,4))}년 ${Number(date.slice(5,7))}월 ${Number(date.slice(8,10))}일${date===today()?' <em>오늘</em>':''}`:'작업일 미기록';
      group.querySelector('.completed-reports').appendChild(card);
    });
    $$('.date-group').forEach(g=>{if(!g.querySelector('.report-card')){if(g.querySelector('#todayReports')){$('#todayReports').removeAttribute('id');}g.remove();}});
    $$('#dailyListScreen .date-group').sort((a,b)=>b.dataset.reportDate.localeCompare(a.dataset.reportDate)).forEach(g=>screen.appendChild(g));
    if(!$('#todayReports')){const target=document.createElement('div');target.id='todayReports';target.hidden=true;screen.appendChild(target);}
  }
  function refresh() {
    recalculate();regroup();window.rebuildMinWorksReportFilters?.();managers();recent();
    window.syncOperationalSiteOptions?.();window.refreshMinWorksSummary?.();window.refreshMinWorksHomeExtras?.();
    window.enhanceMinWorksReportDownloads?.();
    $$('.report-card').forEach(card=>{
      card.querySelector('.report-record-actions')?.setAttribute('aria-label','일보 다운로드');
    });
    let empty=$('#dailyEmpty');
    if(!empty){empty=document.createElement('div');empty.id='dailyEmpty';empty.className='home-extra-empty';empty.innerHTML='<b>표시할 공사일보가 없습니다.</b><p>현장을 선택하거나 새 공사일보를 작성해 주세요.</p><button type="button" class="primary">공사일보 작성하기</button>';empty.querySelector('button').onclick=()=>openDailyEditor();$('#dailyListScreen').appendChild(empty);}
    empty.hidden=cards().some(c=>c.style.display!=='none');
    updateSuggestions();
  }
  function queueRefresh(){clearTimeout(refreshTimer);refreshTimer=setTimeout(refresh,40);}
  const processRows=$('#processRows');
  const processList=document.createElement('div');
  processList.id='workProcessSuggestions';
  processList.className='report-process-list';
  processList.setAttribute('role','listbox');
  processList.setAttribute('aria-label','공정 목록');
  processList.hidden=true;
  document.body.appendChild(processList);
  let processField=null,processNames=[],activeOption=-1;

  function updateSuggestions(){
    processNames=[...new Set([...workProcessOptions,...cards().flatMap(c=>entries(c).map(p=>p.name))])].filter(Boolean);
  }
  function closeProcessList(){
    processField?.setAttribute('aria-expanded','false');
    processField?.removeAttribute('aria-activedescendant');
    processField=null;activeOption=-1;processList.hidden=true;
  }
  function positionProcessList(){
    if(!processField)return;
    const rect=processField.getBoundingClientRect();
    const viewport=window.visualViewport;
    const top=viewport?.offsetTop||0,bottom=top+(viewport?.height||innerHeight);
    const visible=rect.width>0&&rect.bottom>top&&rect.top<bottom;
    processList.style.visibility=visible?'visible':'hidden';
    processField.setAttribute('aria-expanded',String(visible));
    if(!visible)return;
    const below=bottom-rect.bottom-8,above=rect.top-top-8;
    processList.style.left=rect.left+'px';
    processList.style.width=rect.width+'px';
    processList.style.maxHeight=Math.max(0,Math.min(244,Math.max(below,above)))+'px';
    processList.style.top=(below<160&&above>below?rect.top-processList.offsetHeight-4:rect.bottom+4)+'px';
  }
  function openProcessList(input,showAll=false){
    if(processField&&processField!==input)closeProcessList();
    const query=input.value.toLowerCase().replace(/\s/g,'');
    const matches=processNames.filter(name=>showAll||name.toLowerCase().replace(/\s/g,'').includes(query));
    if(!matches.length){closeProcessList();return;}
    const options=matches.map((name,index)=>{
      const option=document.createElement('button');
      option.type='button';option.tabIndex=-1;option.id='report-process-option-'+index;
      option.setAttribute('role','option');option.setAttribute('aria-selected','false');
      option.textContent=name;
      return option;
    });
    processField=input;
    activeOption=-1;
    input.removeAttribute('aria-activedescendant');
    input.setAttribute('aria-expanded','true');
    processList.replaceChildren(...options);
    processList.hidden=false;
    processList.scrollTop=0;
    positionProcessList();
  }
  function chooseProcess(option){
    const input=processField;
    if(!input||!option)return;
    input.value=option.textContent;
    closeProcessList();
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.dispatchEvent(new Event('change',{bubbles:true}));
    closeProcessList();
  }
  processRows.addEventListener('focusin',event=>{
    if(event.target.matches('.process-name'))openProcessList(event.target,true);
  });
  processRows.addEventListener('click',event=>{
    if(event.target.matches('.process-name')&&!processField)openProcessList(event.target,true);
  });
  processRows.addEventListener('input',event=>{
    if(event.target.matches('.process-name')&&!event.isComposing&&document.activeElement===event.target)openProcessList(event.target);
  });
  processRows.addEventListener('compositionend',event=>{
    if(event.target.matches('.process-name'))openProcessList(event.target);
  });
  processList.addEventListener('mousedown',event=>event.preventDefault());
  processList.addEventListener('click',event=>chooseProcess(event.target.closest('[role=option]')));
  document.addEventListener('pointerdown',event=>{
    if(processField&&event.target!==processField&&!processList.contains(event.target))closeProcessList();
  });
  processRows.addEventListener('keydown',event=>{
    const input=event.target;
    if(!input.matches('.process-name')||event.isComposing)return;
    if(event.key==='Tab'){closeProcessList();return;}
    if(event.key==='Escape'&&processField){closeProcessList();event.preventDefault();return;}
    if(event.key==='Enter'&&processField&&activeOption>=0){
      event.preventDefault();event.stopPropagation();chooseProcess(processList.children[activeOption]);return;
    }
    if(event.key!=='ArrowDown'&&event.key!=='ArrowUp')return;
    if(!processField)openProcessList(input,true);
    if(!processField)return;
    event.preventDefault();
    processList.children[activeOption]?.setAttribute('aria-selected','false');
    const count=processList.children.length;
    activeOption=activeOption<0?(event.key==='ArrowDown'?0:count-1):(activeOption+(event.key==='ArrowDown'?1:-1)+count)%count;
    const option=processList.children[activeOption];
    option.setAttribute('aria-selected','true');
    input.setAttribute('aria-activedescendant',option.id);
    option.scrollIntoView({block:'nearest'});
  });
  window.addEventListener('scroll',positionProcessList,{passive:true});
  window.addEventListener('resize',positionProcessList);
  window.visualViewport?.addEventListener('resize',positionProcessList);
  window.visualViewport?.addEventListener('scroll',positionProcessList);
  $('#closeDailyEditor').addEventListener('click',closeProcessList);
  function isTbm(photo){return photo.type==='TBM 사진';}
  function removePhotoNode(key){
    const node=photoNodes.get(key);
    if(node?.localUrl)URL.revokeObjectURL(node.localUrl);
    node?.el.remove();photoNodes.delete(key);
  }
  function clearPhotos(){
    for(const key of photoNodes.keys())removePhotoNode(key);
    draftPhotos.clear();storedPhotos.clear();photoOrder=0;renderPhotos();
  }
  function renderPhotos(){
    let tbmCount=0;
    for(const photo of draftPhotos.values()){
      const tbm=isTbm(photo);
      if(tbm)tbmCount++;
      let node=photoNodes.get(photo.key);
      if(!node){
        const el=document.createElement('div');el.className='uploaded-photo';el.dataset.draftPhotoKey=photo.key;
        const button=document.createElement('button');button.type='button';button.textContent='×';button.setAttribute('aria-label','사진 삭제');
        button.onclick=()=>removeDraftPhoto(photo.key);
        const caption=document.createElement('small');el.append(button,caption);
        $(tbm?'#tbmPreview':'#progressPreview').appendChild(el);
        node={el,caption};photoNodes.set(photo.key,node);
      }
      const localImage=photo.prepared?photo.file:null;
      if(node.file!==localImage){
        if(node.localUrl)URL.revokeObjectURL(node.localUrl);
        node.file=localImage;node.localUrl=localImage?URL.createObjectURL(localImage):'';
      }
      const src=node.localUrl||photo.server?.src||'';
      if(src!==node.src){node.src=src;node.el.style.backgroundImage=src?`url(${JSON.stringify(src)})`:'';}
      node.el.classList.toggle('draft-photo-placeholder',!src);
      const state=photo.server?'uploaded':photo.attempted?'retry':photo.prepareError?'retry':photo.prepared?'ready':'preparing';
      node.el.dataset.uploadState=state;
      node.el.title=photo.name||photo.type;
      node.caption.textContent={uploaded:'업로드 완료',retry:photo.prepareError?'변환 다시 시도':'이어 올릴 사진',ready:photo.type,preparing:'사진 준비 중'}[state];
    }
    $('#tbmPhotoCount').textContent=tbmCount+'장';
    $('#progressPhotoCount').textContent=(draftPhotos.size-tbmCount)+'장';
  }
  async function prepareDraftPhoto(photo){
    if(photo.prepared||photo.server||!photo.file||!draftPhotos.has(photo.key))return;
    try{
      const file=await preparePhotoFile(photo.file);
      if(!draftPhotos.has(photo.key))return;
      photo.file=file;photo.prepared=true;photo.prepareError='';
      await saveDraft({attachments:[photo]});
    }catch(error){photo.prepareError=error.message;}
    if(draftPhotos.has(photo.key))renderPhotos();
  }
  function queuePhotoPreparation(photos, firstWrite=Promise.resolve()){
    photoWork=photoWork.then(async()=>{
      await firstWrite;
      for(const photo of photos)await prepareDraftPhoto(photo);
    }).catch(error=>console.warn('Report photo preparation failed',error));
  }
  function addPhotos(files,type){
    if(restoring||saving)return;
    const selected=files.map(file=>({key:crypto.randomUUID(),order:++photoOrder,name:file.name,type,file,prepared:false}));
    for(const photo of selected)draftPhotos.set(photo.key,photo);
    dirty=true;renderPhotos();
    queuePhotoPreparation(selected,saveDraft({attachments:selected}));
  }
  async function removeDraftPhoto(key){
    if(restoring||saving||!draftPhotos.has(key))return;
    draftPhotos.delete(key);storedPhotos.delete(key);removePhotoNode(key);dirty=true;renderPhotos();
    await saveDraft({remove:[key]});
  }
  async function photoUploadStarted(key){
    const photo=draftPhotos.get(key);
    if(!photo||photo.attempted)return;
    photo.attempted=true;await saveDraft({attachments:[photo]});
  }
  async function photoUploadFinished(key,data){
    const photo=draftPhotos.get(key);
    if(!photo)return;
    photo.server={id:data.id,src:data.url,size:data.size};
    renderPhotos();await saveDraft({attachments:[photo]});
  }
  function fillRows(processes,preserveRows=false) {
    const last=processes.reduce((count,row,i)=>row.name||row.today||row.work?i+1:count,0);
    resizeProcessRows(Math.max(Number(userSettings.processRows)||1,last,preserveRows?processes.length:0));
    $$('#processRows .process-row').forEach((row,i)=>{const p=processes[i]||{};row.querySelector('.process-name').value=p.name||'';row.querySelector('input[type=number]:not(.cumulative-people)').value=p.today??'';row.querySelector('input[placeholder="세부 작업내용"]').value=p.work||'';});
  }
  async function photoData(){
    await photoWork;
    const selected=[...draftPhotos.values()].sort((a,b)=>Number(isTbm(b))-Number(isTbm(a))||a.order-b.order);
    const ready=[];
    for(const photo of selected){
      if(photo.server){ready.push({...photo.server,type:photo.type});continue;}
      await prepareDraftPhoto(photo);
      if(!photo.prepared||!photo.file)throw Error(`${photo.name||'사진'} · ${photo.prepareError||'사진을 다시 선택해 주세요.'}`);
      ready.push({src:photoNodes.get(photo.key)?.localUrl,type:photo.type,size:photo.file.size,file:photo.file,uploadKey:photo.key,attempted:photo.attempted});
    }
    return ready;
  }
  const saveGauge=$('#reportSaveProgress');
  function showSaveProgress(text,percent) {
    const gauge=saveGauge.querySelector('progress');
    if(Number.isFinite(percent))gauge.value=Math.max(gauge.value,percent);
    saveGauge.querySelector('span').textContent=`${text} ${gauge.value}%`;
    saveGauge.hidden=false;
  }
  window.addEventListener('minworks:save-progress',event=>{
    if(saving)showSaveProgress(event.detail.text,event.detail.percent);
  });
  async function persist(newCard){if(!window.MIN_WORKS_CLOUD)throw Error("회사 자료 연결을 확인해 주세요.");await window.MIN_WORKS_CLOUD.saveNow(newCard);}
  async function submit() {
    if(saving||restoring)return;
    const site=form.querySelector('select').value,date=form.querySelector('[type=date]').value,allRows=readRows(),processes=allRows.filter(p=>p.name);
    if(!site||!date)return notify('현장과 작업일을 입력해주세요.');
    if(!processes.length)return notify('공정을 한 개 이상 입력해주세요.');
    if(allRows.some(p=>!p.name&&(p.today||p.work)))return notify('인원이나 작업내용을 입력한 줄의 공정명을 입력해주세요.');
    if(processes.some(p=>p.today<0||!Number.isInteger(p.today)))return notify('인원은 0 이상의 정수로 입력해주세요.');
    if(processes.some(p=>!p.today&&!p.work))return notify('입력한 공정의 인원 또는 작업내용을 입력해주세요.');
    if(!liveEditing()){
      if(!confirm('수정하던 일보가 이미 삭제되어 수정 내용을 저장할 수 없습니다.\n\n입력한 내용을 새 공사일보로 등록할까요?'))return notify('저장하지 않았습니다. 입력한 내용은 그대로 있습니다.');
      editing=null;dirty=true;editorOpened();
    }
    closeProcessList();
    saving=true;dirty=true;
    const submitButton=$('#reportSubmit');
    const locked=$$('#dailyForm input,#dailyForm textarea,#dailyForm select,#dailyForm button,#closeDailyEditor').filter(control=>!control.disabled);
    locked.forEach(control=>{control.disabled=true;});submitButton.textContent='등록 중…';
    saveGauge.querySelector('progress').value=0;showSaveProgress('등록 준비 중',5);
    const isNew=!editing;
    let committed=false,card=null,backup=null;
    try {
      if(!window.MIN_WORKS_USER)throw Error("로그인이 필요합니다.");if(editing&&!canDeleteReport(editing))throw Error("수정 권한이 없습니다.");
      window.MIN_WORKS_TRANSACTION=true;
      const submitting=ensureDraft();
      const legacy=Boolean(storedDraft?.legacy);
      submitting.started=true;submitting.createdAt ||= new Date().toISOString();
      await saveDraft({attachments:[...draftPhotos.values()].filter(photo=>!storedPhotos.has(photo.key))});
      showSaveProgress('사진 준비 중',5);
      const photos=await photoData();
      showSaveProgress('일보 확인 중',10);
      if(!liveEditing())throw Error('수정하던 일보가 삭제되었습니다.');
      card=editing||document.createElement('button');
      if(!isNew)backup={html:card.innerHTML,data:{...card.dataset},processes:card.reportProcesses,photos:card.reportPhotos};
      card.className='report-card';card.type='button';card.dataset.site=site;card.dataset.reportDate=date;card.dataset.note=readNote();
      if(isNew){card.dataset.author=currentUser||'관리자';card.dataset.authorTitle=currentUserTitle();card.dataset.createdAt=submitting.createdAt;card.dataset.recordId=submitting.id;}
      card.dataset.updatedAt=new Date().toISOString();card.dataset.checks='[]';
      const author=card.dataset.authorTitle||card.querySelector('.report-author b')?.textContent||card.dataset.author;
      card.dataset.authorTitle=author;card.reportProcesses=processes;card.reportPhotos=photos;card.dataset.cloudPhotos=JSON.stringify(photos);
      const total=processes.reduce((sum,p)=>sum+p.today,0);
      card.innerHTML=`<span class="report-file-icon"><span class="material-symbols-rounded">description</span></span><div><small>${esc(site)}</small><b>${Number(date.slice(5,7))}월 ${Number(date.slice(8,10))}일 공사일보</b><p>${processes.map(p=>esc(p.name)+' '+p.today+'명').join(' · ')} · 총출력 ${total}명 · 사진 ${photos.length}장</p></div><div class="report-author"><span>작성자</span><b>${esc(author)}</b><em class="owner-mark">${card.dataset.author===currentUser?'내 일보':''}</em></div><span class="report-status">작성 완료</span>`;
      if(isNew)$('#todayReports').appendChild(card);
      recalculate();await persist(isNew?card:null);committed=true;showSaveProgress('등록 완료',100);
      if(isNew)attachReportCard(card);
      clearTimeout(window.minWorksDraftTimer);
      dirty=false;draft=null;storedDraft=null;draftSaved=false;
      await draftStore.complete(submitting).catch(()=>{});
      if(legacy)removeLegacyDraft();
      editing=null;closeDailyEditor();showView(isNew?'dashboard':'daily');form.reset();fillRows([]);clearPhotos();updateCumulative();refresh();updateDraftAction();
      window.dispatchEvent(new Event('minworks:reports-changed'));
      window.dispatchEvent(new CustomEvent('minworks:new-content',{detail:{view:'daily'}}));
      notify(isNew?'공사일보를 저장했습니다.':'공사일보 수정 내용을 저장했습니다.');

    } catch(error) {
      if(committed){showView(isNew?'dashboard':'daily');notify('공사일보를 저장했습니다.');console.warn('Report UI refresh failed',error);return;}
      if(isNew)card?.remove();else if(backup){card.innerHTML=backup.html;Object.keys(card.dataset).forEach(key=>delete card.dataset[key]);Object.assign(card.dataset,backup.data);card.reportProcesses=backup.processes;card.reportPhotos=backup.photos;}
      recalculate();renderPhotos();
      const message=error instanceof TypeError?'연결을 확인한 뒤 이어 올리기를 눌러주세요.':error.message||'연결을 확인해주세요.';
      notify('저장하지 못했습니다. 입력 내용은 유지됩니다. '+message);console.warn('Report save failed',error);
    } finally {
      window.MIN_WORKS_TRANSACTION=false;saving=false;saveGauge.hidden=true;
      locked.forEach(control=>{control.disabled=false;});editorOpened();updateDraftAction();
    }
  }
  function editorOpened(){
    $('#dailyEditor .editor-head small').textContent='작성자 · '+(editing?.dataset.authorTitle||currentUserTitle());
    $('#dailyEditor .editor-head h3').textContent=editing?'공사일보 수정':'새 공사일보 작성';
    $('#reportSubmit').textContent=editing?(draft?.started?'수정 내용 이어 올리기':'수정 내용 저장'):(draft?.started?'공사일보 이어 올리기':'공사일보 등록');
    const discard=$('#reportDiscard');if(discard)discard.textContent=editing?'수정 취소':'작성 취소';
    updateDraftStatus();
  }
  /* 작성 취소: 이 기기에 보관한 초안과 수정 상태를 비웁니다. 회사 서버에 저장된 일보는 건드리지 않습니다. */
  async function discardDraft(confirmed=false){
    if(saving||restoring)return;
    const active=draft,stored=storedDraft?.draft,legacy=Boolean(storedDraft?.legacy);
    const message=editing
      ?'일보 수정을 취소할까요?\n\n수정 중인 내용은 저장되지 않으며, 원래 공사일보는 그대로 유지됩니다.'
      :'작성 중인 공사일보를 지울까요?\n\n입력한 내용과 아직 등록하지 않은 사진이 이 기기에서 삭제되며 되돌릴 수 없습니다.';
    if(confirmed!==true&&(dirty||editing||active||stored||legacy)&&!confirm(message))return;
    if(saving||restoring)return;
    clearTimeout(window.minWorksDraftTimer);closeProcessList();
    const wasEditing=Boolean(editing);
    dirty=false;draft=null;storedDraft=null;draftSaved=false;editing=null;editStart=null;
    for(const item of new Set([active,stored].filter(Boolean))){
      if(item.account&&item.id)await draftStore.complete(item).catch(error=>console.warn('Report draft discard failed',error));
    }
    if(legacy)removeLegacyDraft();
    form.reset();fillRows([]);clearPhotos();updateCumulative();
    closeDailyEditor();editorOpened();updateDraftAction();
    notify(wasEditing?'일보 수정을 취소했습니다.':'작성 중인 공사일보를 삭제했습니다.');
  }
  // 회사 자료가 새로 오면 일보 카드가 새것으로 바뀝니다. 수정 중인 일보를 번호로 다시 찾고, 삭제됐으면 false를 돌려줍니다.
  function liveEditing(){
    if(!editing||editing.isConnected)return true;
    const fresh=editing.dataset.recordId&&cards().find(card=>card.dataset.recordId===editing.dataset.recordId);
    if(!fresh)return false;
    editing=fresh;return true;
  }
  const formState=()=>JSON.stringify([form.querySelector('select').value,form.querySelector('[type=date]').value,readNote(),readRows().filter(row=>row.name||row.today||row.work),[...draftPhotos.values()].map(photo=>[photo.key,photo.type])]);
  // 열어 보기만 한 일보 수정은 남기지 않습니다. 남기면 다음 '쓰기'에서 그 일보가 열려 덮어쓰게 됩니다.
  function dropUntouchedEdit(){
    if(!editing||dirty||saving||restoring||draft?.started)return;
    if(editStart&&formState()!==editStart.state){dirty=true;saveDraft();return;}
    editing=null;editStart=null;draft=null;storedDraft=null;draftSaved=false;draftLookup=null;
    form.reset();fillRows([]);fillNote('');clearPhotos();updateCumulative();editorOpened();
    lookupDraft();
  }
  // 예전 버전이 남긴 '고친 것 없는 수정' 초안인지 봅니다.
  function untouchedEditDraft(fields,photos){
    if(!fields?.editId||fields.started)return false;
    const card=cards().find(item=>item.dataset.recordId===fields.editId);
    if(!card||fields.site!==card.dataset.site||fields.date!==card.dataset.reportDate)return false;
    const note=value=>String(value||'').replace(/\s+/g,' ').trim();
    if(note(fields.note)!==note(card.dataset.note))return false;
    const rows=list=>JSON.stringify((list||[]).map(p=>[String(p.name||'').trim(),Number(p.today)||0,String(p.work||'').trim()]).filter(p=>p[0]||p[1]||p[2]));
    if(rows(fields.processes)!==rows(entries(card)))return false;
    const kept=(photos||[]).filter(photo=>!fields.photoKeys||fields.photoKeys.includes(photo.key)).sort((a,b)=>a.order-b.order),original=reportPhotos(card);
    return kept.length===original.length&&kept.length===(fields.photoKeys?.length??kept.length)&&kept.every((photo,i)=>photo.server&&photo.server.src===original[i].src&&(photo.type||'')===(original[i].type||'현장사진'));
  }
  function accountKey(){
    const user=window.MIN_WORKS_USER;
    return user?.id?[user.role,user.id].join(':'):'';
  }
  function ensureDraft(){
    if(draft)return draft;
    const account=accountKey();
    if(!account)return null;
    draft={account,id:crypto.randomUUID(),createdAt:null,started:false};
    return draft;
  }
  function collectDraft(){
    const active=ensureDraft();
    if(!active)return null;
    active.savedAt=Math.max(Date.now(),(active.savedAt||0)+1);
    const {replaces,...fields}=active;
    return {...fields,site:form.querySelector('select').value,date:form.querySelector('[type=date]').value,
      note:readNote(),processes:readRows(true),editId:editing?.dataset.recordId||null,
      photoKeys:[...draftPhotos.keys()]};
  }
  function autoSaveEnabled(){
    return userSettings.autosave||draft?.started;
  }
  function updateDraftStatus(){
    if(saving)return;
    const indicator=$('#dailyEditor .draft-state');
    if(writes){indicator.textContent='기기에 저장 중…';return;}
    if(!draft||!dirty){indicator.textContent='작성 중';return;}
    const uploaded=[...draftPhotos.values()].filter(photo=>photo.server).length;
    if(!draftSaved){
      indicator.textContent=autoSaveEnabled()?'기기 임시저장 확인 필요':'자동 임시 저장 꺼짐';
      return;
    }
    indicator.textContent=uploaded?`기기에 보관됨 · 사진 ${uploaded}/${draftPhotos.size}장 업로드`:'기기에 임시저장됨';
  }
  function updateDraftAction(){
    const pending=dirty?draft:storedDraft?.draft||storedDraft?.legacy;
    const editingDraft=dirty?!!editing:!!pending?.editId;
    const action=pending?.started?'공사일보 이어 올리기':editingDraft?'일보 수정 이어 하기':pending?'공사일보 이어 쓰기':'공사일보 작성';
    $('#writeDaily b').textContent=action;
    $('#writeDaily small').textContent=pending?'이 기기에 보관한 일보':'오늘 작업 바로 기록';
    $('#mobileDailyStart').lastChild.textContent=pending?(pending.started?'이어 올리기':editingDraft?'수정 이어 하기':'일보 이어 쓰기'):'일보 작성';
    $('#openDailyEditor').lastChild.textContent=' '+(pending?action:'공사일보 작성하기');
  }
  function saveDraftText(){
    if(restoring||(!dirty&&!draft?.started)||!autoSaveEnabled())return;
    const fields=collectDraft();
    if(fields){
      const saved=draftStore.saveText(fields);
      draftSaved=saved&&fields.photoKeys.every(key=>storedPhotos.has(key));
      updateDraftStatus();updateDraftAction();
    }
  }
  async function saveDraft(options={}){
    if((restoring&&!options.allowRestore)||(!dirty&&!draft?.started)||!autoSaveEnabled())return false;
    const fields=collectDraft();
    if(!fields)return false;
    const active=draft;
    const first=editStart?.draft===active?editStart:null;editStart=null;
    // 수정을 시작하고 처음 저장할 때는 원래 있던 사진도 함께 보관합니다.
    const attachments=[...(first?.photos||[]).filter(photo=>draftPhotos.has(photo.key)&&!options.attachments?.includes(photo)),...(options.attachments||[])];
    // Capture the picker selection before any conversion or upload takes place.
    const snapshots=attachments.map(photo=>({...photo}));
    const textSaved=draftStore.saveText(fields);
    let saved=false;
    writes++;updateDraftStatus();
    try{
      await draftStore.save(fields,{attachments:snapshots,remove:options.remove,replace:active.replaces});
      saved=true;
      if(draft===active){
        active.replaces=null;
        for(const photo of snapshots){if(draftPhotos.has(photo.key))storedPhotos.add(photo.key);}
      }
      if(first?.legacy)removeLegacyDraft();
    }catch(error){console.warn('Local report draft save failed',error);}
    finally{
      writes--;
      if(draft===active){
        draftSaved=(saved||textSaved)&&[...draftPhotos.keys()].every(key=>storedPhotos.has(key));
        updateDraftStatus();updateDraftAction();
      }
    }
    return saved;
  }
  function readLegacyDraft(){
    try{
      let draft=JSON.parse(localStorage.getItem(legacyDraftKeys[0])||'null');
      const text=JSON.parse(localStorage.getItem(legacyDraftKeys[1])||'null');
      if(text?.savedAt>(draft?.savedAt||0)){
        const sameSelection=draft?.accountId===text.accountId&&draft?.editId===text.editId&&draft?.photoSelection===text.photoSelection;
        draft={...text,photos:sameSelection?draft?.photos||[]:[]};
      }
      if(draft?.accountId&&draft.accountId!==window.MIN_WORKS_USER?.id)return null;
      if(draft)return {...draft,id:draft.recordId,started:!!draft.recordId};
      const values=JSON.parse(localStorage.getItem(legacyDraftKeys[2])||'null');
      return Array.isArray(values)&&values.length?{values}:null;
    }catch{return null;}
  }
  function removeLegacyDraft(){
    try{legacyDraftKeys.forEach(key=>localStorage.removeItem(key));}catch{}
  }
  function lookupDraft(){
    const account=accountKey();
    if(!account)return Promise.resolve();
    if(!draftLookup){
      draftLookup=(async()=>{
        const loaded=await draftStore.load(account);
        if(account!==accountKey())return;
        storedDraft=loaded.draft?loaded:{legacy:readLegacyDraft()};
        const pending=storedDraft.draft||storedDraft.legacy;
        if(pending?.id&&!pending.editId&&cards().some(card=>card.dataset.recordId===pending.id&&canDeleteReport(card))){
          if(storedDraft.draft)await draftStore.complete(storedDraft.draft).catch(()=>{});
          else removeLegacyDraft();
          storedDraft=null;
        }else if(untouchedEditDraft(storedDraft.draft,storedDraft.photos)){
          await draftStore.complete(storedDraft.draft).catch(()=>{});
          storedDraft=null;
        }
        updateDraftAction();
      })().catch(error=>console.warn('Local report draft read failed',error));
    }
    return draftLookup;
  }
  async function importLegacyPhotos(photos){
    const result=[];
    for(const item of photos||[]){
      if(typeof item?.src!=='string')continue;
      const photo={key:crypto.randomUUID(),order:++photoOrder,type:item.type||'현장사진'};
      if(/^data:image\//i.test(item.src)){
        try{
          const blob=await fetch(item.src).then(response=>response.blob());
          photo.name='복구 사진';photo.file=new File([blob],'restored-photo',{type:blob.type});photo.prepared=false;
        }catch{continue;}
      }else if(/^https:\/\//i.test(item.src)){
        const id=item.id||new URL(item.src).pathname.match(/^\/files\/([0-9a-f-]{36})\//i)?.[1];
        photo.server={id,src:item.src,size:item.size||0};
      }else continue;
      result.push(photo);
    }
    return result;
  }
  function applyPhotoRecords(photos){
    for(const photo of photos.sort((a,b)=>a.order-b.order)){
      if(photo.file instanceof Blob&&!(photo.file instanceof File)){
        photo.file=new File([photo.file],photo.name||'restored-photo',{type:photo.file.type});
      }
      draftPhotos.set(photo.key,photo);photoOrder=Math.max(photoOrder,photo.order||0);
    }
    renderPhotos();queuePhotoPreparation(photos);
  }
  async function edit(card){
    if(saving||restoring||!card||!canDeleteReport(card))return;
    dropUntouchedEdit();
    await lookupDraft();
    if(saving||restoring)return;
    const previous=draft||storedDraft?.draft||storedDraft?.legacy;
    const legacy=Boolean(storedDraft?.legacy);
    if(previous&&!confirm('작성 중인 초안을 이 일보 수정 내용으로 바꿀까요?'))return;
    restoring=true;form.inert=true;
    try{
      clearPhotos();draft=null;editing=card;storedDraft=null;
      const active=ensureDraft();
      if(active)active.replaces=previous?.id;
      $('#reportViewer').classList.remove('show');showView('daily');openDailyEditor();
      form.querySelector('select').value=card.dataset.site;form.querySelector('[type=date]').value=card.dataset.reportDate;
      fillNote(card.dataset.note);fillRows(entries(card));
      const photos=await importLegacyPhotos(reportPhotos(card));applyPhotoRecords(photos);
      // 아직 고친 것이 없으므로 초안을 만들지 않습니다. 처음 고칠 때 저장합니다.
      dirty=false;editStart={draft:active,photos,legacy,state:formState()};
    }finally{restoring=false;form.inert=false;editorOpened();updateCumulative();}
  }
  async function restoreDraft(){
    dropUntouchedEdit();
    if(restoring||dirty)return;
    restoring=true;form.inert=true;
    try{
      await lookupDraft();
      const saved=storedDraft;
      const fields=saved?.draft||saved?.legacy;
      if(!fields)return;
      editing=fields.editId?cards().find(card=>card.dataset.recordId===fields.editId&&canDeleteReport(card))||null:null;
      draft=saved.draft||{account:accountKey(),id:fields.id||crypto.randomUUID(),createdAt:fields.createdAt,started:!!fields.started};
      form.querySelector('select').value=fields.site||form.querySelector('select').value;
      form.querySelector('[type=date]').value=fields.date||today();fillNote(fields.note);
      if(fields.values){
        const legacyRows=fields.values.filter(item=>item.name==='세부 작업내용').length||5;
        resizeProcessRows(legacyRows);
        const controls=[...form.querySelectorAll('input,select,textarea')];
        fields.values.forEach((item,i)=>{if(controls[i]&&controls[i].type!=='file')controls[i].value=item.value??'';});
      }else fillRows(fields.processes||[],true);
      const photos=saved.draft?(saved.photos||[]).filter(photo=>!fields.photoKeys||fields.photoKeys.includes(photo.key)):await importLegacyPhotos(fields.photos);
      if(fields.started)photos.forEach(photo=>{if(!photo.server)photo.attempted=true;});
      for(const photo of saved.photos||[])storedPhotos.add(photo.key);
      dirty=true;draftSaved=photos.length===(fields.photoKeys?.length??fields.photoCount??photos.length);
      applyPhotoRecords(photos);
      if(saved.legacy&&await saveDraft({attachments:photos,allowRestore:true}))removeLegacyDraft();
      if(fields.editId&&!editing)notify('수정하던 일보가 삭제되었거나 수정할 수 없어, 쓰던 내용을 새 일보로 불러왔습니다.');
      else if(!draftSaved)notify('본문을 복구했습니다. 빠진 사진은 다시 선택해 주세요.');
      else if(draft.started)notify('보관한 일보를 불러왔습니다. 이어 올리기를 눌러주세요.');
    }catch(error){console.warn('Report draft restore failed',error);notify('임시저장한 일보를 확인하지 못했습니다.');}
    finally{restoring=false;form.inert=false;editorOpened();updateCumulative();}
  }
  window.MIN_WORKS_BATCH={submit,edit,refresh,renderViewer,today,briefing,recent,managers,updateCumulative,saveDraft,restoreDraft,editorOpened,queueRefresh,
    addPhotos,photoUploadStarted,photoUploadFinished,hasDraft:()=>dirty||!!editing,discardDraft,
    pendingDraft:()=>({edit:!!editing,started:!!draft?.started,site:form.querySelector('select').value,date:form.querySelector('[type=date]').value}),
    openRecent:link=>{const card=sorted(link.dataset.reportSite)[0];if(card){showView('daily');card.click();}}};
  function initialize(){
    updateSuggestions();fillRows([]);
    if(!$('#reportDiscard')){const discard=document.createElement('button');discard.type='button';discard.id='reportDiscard';discard.className='report-discard';discard.textContent='작성 취소';discard.addEventListener('click',discardDraft);$('#reportSubmit').before(discard);}
    const syncWidth=()=>{const width=$('main').getBoundingClientRect().width;document.body.classList.toggle('mw-compact',width<=820);document.body.style.setProperty('--mw-frame-width',width+'px');};
    new ResizeObserver(syncWidth).observe($('main'));syncWidth();
    $('#reportViewer .record-edit-button')?.remove();
    
    const riskHeading=$('#riskView .sample-page-head>div');
    if(riskHeading&&!riskHeading.querySelector('.sample-badge')){const badge=document.createElement('span');badge.className='sample-badge';badge.textContent='샘플 화면 · 실제 등록 자료 아님';riskHeading.appendChild(badge);}
    $('[data-setting="density"]')?.closest('.setting-row')?.remove();userSettings.density='comfortable';document.body.classList.remove('density-compact');
    const refreshButton=document.createElement('button');refreshButton.type='button';refreshButton.id='refreshDaily';refreshButton.className='refresh-daily';refreshButton.innerHTML='<span class="material-symbols-rounded">refresh</span>새로고침';
    refreshButton.onclick=async()=>{
      if(refreshButton.disabled)return;
      refreshButton.disabled=true;
      try{
        const result=await window.MIN_WORKS_CLOUD?.refresh?.();refresh();
        notify(result==='busy'?'작성 중인 내용을 저장하거나 닫은 뒤 다시 눌러 주세요.':result==='offer'?'새 회사 자료가 있습니다. ‘최신 회사 자료 보기’를 눌러 주세요.':'일보 목록과 현장 정보를 새로고침했습니다.');
      }catch{refresh();notify('회사 자료를 받지 못했습니다. 인터넷 연결을 확인해 주세요.');}
      finally{refreshButton.disabled=false;}
    };$('#openDailyEditor').before(refreshButton);
    const mobileMenu=$('.mobile-menu-grid');if(mobileMenu&&!mobileMenu.querySelector('[data-menu-view="issues"]')){const b=document.createElement('button');b.dataset.menuView='issues';b.innerHTML='<span class="material-symbols-rounded">report_problem</span><b>이슈 관리</b>';b.onclick=()=>{showView('issues');$('.mobile-all-menu')?.classList.remove('show');};mobileMenu.appendChild(b);}
    // Explicit refreshes avoid observing every render and triggering observer loops.
    document.addEventListener('click',event=>{if(event.target.closest('[data-view],[data-menu-view],[data-go],.daily-filter button,#createSite,[data-site-edit],[data-site-delete],#deleteReport,#restoreStorageTrash,#saveIssue,#deleteIssue,#toggleIssueStatus'))queueRefresh();});
    window.addEventListener('minworks:reports-changed',queueRefresh);window.addEventListener('popstate',queueRefresh);
    form.addEventListener('input',()=>{if(!restoring&&!saving){dirty=true;if(editStart)saveDraft();else saveDraftText();}});
    $('#closeDailyEditor').addEventListener('click',()=>{if($('#dailyEditor').hidden)dropUntouchedEdit();});
    form.addEventListener('change',event=>{if(!restoring&&!saving&&event.target.type!=='file'){dirty=true;saveDraft();}});
    document.addEventListener('minworks:user-ready',lookupDraft);
    if(window.MIN_WORKS_USER)lookupDraft();
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&!$('#dailyEditor').hidden)saveDraftText();});
    window.addEventListener('pagehide',()=>{if(!$('#dailyEditor').hidden)saveDraftText();});
    window.addEventListener('beforeunload',e=>{if(dirty&&!draftSaved){saveDraftText();e.preventDefault();e.returnValue='';}});
    const filterNote=$('.daily-list-tools>span');if(filterNote)filterNote.textContent='일보는 작성자 또는 관리자가 수정할 수 있습니다.';
    updateHelp();refresh();editorOpened();
  }
  function updateHelp(){
    const topics=[
      ['home','홈','오늘 작업일 기준의 보고 현황·현장사진·현장명 - 주요 작업내용을 확인합니다. 사진을 누르면 해당 일보를 엽니다.'],
      ['apartment','현장관리','현장 개설에서 이름·착공일·준공일·금액을 등록합니다. 최근 일보를 누르면 해당 현장의 가장 최근 작업일 일보가 열립니다.'],
      ['edit_note','일보 작성','현장과 작업일을 선택하고 공정을 목록에서 고르거나 직접 입력합니다. 자동완성은 표준 공정과 저장된 공정명을 추천합니다. 인원·작업내용·사진·특이사항을 입력한 뒤 등록합니다.'],
      ['groups','인원과 누계','금일인원은 해당 줄의 투입 인원입니다. 누계는 같은 현장·같은 공정의 작업일까지 저장된 인원 합계입니다. 과거 일보 수정·삭제도 누계에 반영됩니다.'],
      ['save','저장과 수정','저장 완료 안내 후 목록과 홈이 자동 갱신됩니다. 일보 상세의 오른쪽 일보 수정에서 기존 내용을 불러와 수정 내용 저장을 누릅니다. 수정 시 기존 확인 기록은 초기화됩니다.'],
      ['photo_library','사진과 내보내기','TBM·진행사진은 선택사항입니다. 일보 저장 후 홈에는 오늘 작업일의 사진이 표시됩니다. 일보 다운로드 또는 현장별 통합 PDF 내보내기에서 저장합니다.'],
      ['report_problem','이슈 관리','메뉴의 이슈 관리에서 현장·유형·긴급도·담당자·내용을 등록하고 처리 상태를 관리합니다. 모바일에서는 하단 이슈관리 탭으로 바로 열 수 있습니다.'],
      ['folder_open','위험성평가·현장서류','해당 메뉴에서 제공되는 화면을 확인합니다. 샘플로 표시된 기능은 테스트용이며, 완료된 실제 서류로 취급하지 않습니다.'],
      ['settings','설정','PC·갤럭시·폴드·아이폰은 같은 색상과 글꼴을 사용하며 폭에 맞춰 배치됩니다. 글자 크기·강조색·사진 품질·임시저장·시작 화면을 조절할 수 있습니다.'],
      ['cloud_done','회사 자료 저장','로그인 후 회사 자료를 불러옵니다. 공사일보는 회사 저장 완료 안내를 확인하세요. 인터넷 연결이나 저장 충돌로 실패하면 작성 화면에 내용을 유지합니다.']
    ];
    if($('.help-grid'))$('.help-grid').innerHTML=topics.map(([icon,title,body],i)=>`<article class="help-card static"><span class="material-symbols-rounded">${icon}</span><div><small>${String(i+1).padStart(2,'0')}</small><h3>${title}</h3><p>${body}</p></div></article>`).join('');
    const faq=[['새 일보가 보이지 않아요.','등록 후 자동으로 표시됩니다. 현장 필터가 다른 현장으로 선택되어 있으면 전체 현장을 선택하세요. 상단 새로고침 버튼은 입력 중인 내용을 지우지 않고 목록과 현장 정보를 갱신합니다.'],['작성 중 나갔어요.','자동 임시저장이 켜져 있으면 입력한 공정·사진·특이사항을 다시 불러옵니다. 저장 공간이 부족하면 안내가 표시되며 입력 내용은 유지됩니다.'],['오늘 사진이 없어요.','일보의 작업일이 오늘인지 확인하세요. 어제 작업을 오늘 등록해도 오늘 현장사진에 포함되지 않습니다.'],['누계는 어떻게 계산하나요?','같은 현장과 동일한 공정명의 인원을 해당 작업일까지 합칩니다. 공정명이 다르면 별도 공정으로 계산하므로 자동완성으로 이름을 통일하세요.'],['다른 기기에 자료가 안 보여요.','같은 직원 계정으로 로그인하고 인터넷 연결을 확인하세요. 다른 직원이 변경한 자료가 있으면 ‘최신 회사 자료 보기’를 눌러 확인하세요.'],['화면 모드는 어떻게 쓰나요?','상단에서 기기를 고르면 해당 폭을 미리 볼 수 있습니다. 실제 기기에서는 화면 폭에 맞춰 자동으로 재배치됩니다.']];
    if($('.help-details'))$('.help-details').innerHTML='<div class="panel-head"><h2>자주 묻는 사용법</h2></div>'+faq.map(([q,a],i)=>`<details${i===0?' open':''}><summary><span>${i+1}</span>${q}<i class="material-symbols-rounded">expand_more</i></summary><div><p>${a}</p></div></details>`).join('');
    if($('.help-start p'))$('.help-start p').textContent='현장 등록 → 일보 작성 → 저장·확인 순서로 시작하세요. 아래 안내에 따라 사용해 주세요.';
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialize,{once:true});else initialize();
})();
