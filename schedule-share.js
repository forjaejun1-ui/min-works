/* 공정표를 현장별로 회사 자료에 저장합니다.
   - 쓰는 중인 공정표는 지금처럼 schedule-tool.html이 이 기기(DRAFT_KEY)에 자동저장합니다.
   - '회사 자료에 저장'을 누르면 현장별 보관함(STORE_KEY)에 넣고 회사 자료(schedules)로 올립니다. */
(() => {
  'use strict';
  const DRAFT_KEY='minworks.schedule.beta.v1',STORE_KEY='minWorksSchedulesV1',LINK_KEY='minWorksScheduleLinkV1';
  const read=key=>{try{const value=JSON.parse(localStorage.getItem(key)||'null');return value&&typeof value==='object'?value:null}catch{return null}};
  const rows=()=>[...document.querySelectorAll('.site-table-row')].filter(row=>row.dataset.siteRow);
  const keyOf=row=>row.dataset.siteId||row.dataset.siteRow;
  const rowOf=key=>rows().find(row=>keyOf(row)===key);
  const store=()=>read(STORE_KEY)||{};
  const blankPlan=()=>({name:'',start:'',endDate:'',excludeSunday:false,excludeHolidays:false,holidays:[],restDates:[],sample:false,crew:{day:{},night:{}},tasks:[]});
  // 자동으로 다시 만들어지는 7·8주 초안은 빼고 보관해 회사 자료가 커지지 않게 합니다.
  function compact(state){
    const copy=JSON.parse(JSON.stringify(state));
    for(const week of [7,8])if(copy.active!==week&&!copy.plans[week]?.manualEdited)copy.plans[week]=blankPlan();
    return copy;
  }
  const draft=()=>{const state=read(DRAFT_KEY);return state?.plans?.[6]?compact(state):null};
  // 공정표 화면이 열릴 때 덧붙이는 기본값은 빼고, 사람이 고친 내용만 비교합니다.
  const plain=plan=>[plan.name,plan.start,plan.endDate||'',!!plan.excludeSunday,!!plan.excludeHolidays,plan.holidays||[],plan.restDates||[],plan.tasks,plan.crew||{}];
  const signature=state=>JSON.stringify([6,7,8].map(week=>week===6||state.plans[week].manualEdited?plain(state.plans[week]):0));
  const isSample=state=>!state||(state.plans[6].sample&&!state.plans[6].start);
  const dateOnly=value=>/^\d{4}-\d{2}-\d{2}$/.test(value||'')?value:'';
  const day=value=>Date.parse(value+'T00:00:00Z')/86400000;
  const iso=number=>new Date(number*86400000).toISOString().slice(0,10);

  /* 홈 화면용: 이번 주(월~일)에 걸친 공정 */
  function week(key){
    const saved=store()[key],plan=saved?.state?.plans?.[saved.state.active||6];
    if(!plan)return null;
    if(!dateOnly(plan.start))return [];
    const today=day(window.MIN_WORKS_BATCH.today()),monday=today-(new Date(today*86400000).getUTCDay()+6)%7,start=day(plan.start);
    return plan.tasks.flatMap(task=>{
      const bars=task.bars.map(bar=>[start+bar.start-1,start+bar.end-1]).filter(([from,to])=>from<=monday+6&&to>=monday);
      if(!bars.length)return [];
      const now=bars.some(([from,to])=>from<=today&&to>=today),next=bars.map(bar=>bar[0]).filter(from=>from>today).sort((a,b)=>a-b)[0];
      return [{name:task.name,state:now?'now':next?'next':'done',from:next?iso(next):''}];
    });
  }

  let bar,select,button,status,frame,loaded=false,waiting='';
  const link=()=>read(LINK_KEY)||{};
  const changed=()=>{const state=draft();if(!state)return false;const saved=link().saved;return saved?signature(state)!==saved:!isSample(state)};
  const when=value=>value?new Intl.DateTimeFormat('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Seoul'}).format(new Date(value)):'';
  function refresh(){
    if(!bar)return;
    const current=link().site||'',list=rows(),names=list.map(row=>keyOf(row)+row.dataset.siteRow).join('|');
    if(select.dataset.names!==names){
      select.dataset.names=names;select.replaceChildren(new Option('현장을 선택하세요',''),...list.map(row=>new Option(row.dataset.siteRow,keyOf(row))));
    }
    select.value=rowOf(current)?current:'';
    const saved=store()[select.value];
    button.disabled=!select.value||button.dataset.busy==='1';
    status.classList.toggle('warn',!!select.value&&changed());
    status.textContent=!select.value?'현장을 고르면 그 현장 공정표를 불러오거나 새로 만듭니다.'
      :changed()?'아직 회사 자료에 저장하지 않은 내용이 있습니다.'
      :saved?`${when(saved.updatedAt)} ${saved.updatedBy||''} 저장`:'이 현장은 저장된 공정표가 없습니다.';
  }
  function reload(){loaded=false;frame.contentWindow.location.reload()}
  function put(state,site,base){
    localStorage.setItem(DRAFT_KEY,JSON.stringify(state));
    localStorage.setItem(LINK_KEY,JSON.stringify({site,base,saved:signature(state)}));
    // 여는 중에 새로고침하면 빈 화면이 되므로, 다 열린 뒤에 바꿉니다.
    if(loaded)reload();else if(frame.getAttribute('src'))waiting=localStorage.getItem(DRAFT_KEY);
  }
  function choose(key){
    const row=rowOf(key),current=link();
    if(!row||key===current.site){refresh();return}
    const saved=store()[key],state=draft();
    // 현장을 정하지 않고 쓰던 공정표는, 저장본이 없는 현장을 고르면 그 현장 것으로 이어 씁니다.
    if(!current.site&&!saved&&state&&!isSample(state)){
      localStorage.setItem(LINK_KEY,JSON.stringify({site:key,base:'',saved:'-'}));refresh();
      notify('지금 쓰던 공정표를 이 현장에 연결했습니다. 저장을 눌러주세요.');return;
    }
    if(changed()&&!confirm('회사 자료에 저장하지 않은 공정표가 있습니다.\n\n다른 현장을 열면 지금 내용은 사라집니다. 계속할까요?')){refresh();return}
    if(saved)put(saved.state,key,saved.updatedAt);
    else{
      const plan=blankPlan(),start=dateOnly(row.dataset.startDate),end=dateOnly(row.dataset.endDate);
      plan.name=row.dataset.siteRow.slice(0,80);plan.start=start;
      if(start&&end>=start&&day(end)-day(start)<730)plan.endDate=end;
      put({schema:2,active:6,plans:{6:plan,7:blankPlan(),8:blankPlan()}},key,'');
    }
    refresh();
  }
  async function save(){
    const key=select.value,state=draft(),row=rowOf(key);
    if(!row)return;
    if(!state||isSample(state))return notify('저장할 공정표가 없습니다. 공정을 먼저 입력해 주세요.');
    const before=localStorage.getItem(STORE_KEY),all=store(),existing=all[key];
    if(existing&&existing.updatedAt!==link().base&&!confirm(`${existing.updatedBy||'다른 직원'}이(가) ${when(existing.updatedAt)}에 저장한 공정표가 있습니다.\n\n지금 내용으로 바꿀까요?`))return;
    const user=window.MIN_WORKS_USER,updatedAt=new Date().toISOString();
    all[key]={site:row.dataset.siteRow,state,updatedAt,updatedBy:user?.role==='admin'?'관리자':[user?.name,user?.rank].filter(Boolean).join(' ')};
    button.dataset.busy='1';button.textContent='저장 중…';refresh();
    try{
      localStorage.setItem(STORE_KEY,JSON.stringify(all));
      await window.MIN_WORKS_CLOUD.saveNow();
      // 서버가 공정표를 실제로 받았는지 다시 읽어 확인합니다.
      if(window.MIN_WORKS_CLOUD.hasSaved&&!await window.MIN_WORKS_CLOUD.hasSaved('schedules',all))throw Error('회사 서버에 공정표가 저장되지 않았습니다. 작성 내용은 이 기기에 남아 있습니다.');
      localStorage.setItem(LINK_KEY,JSON.stringify({site:key,base:updatedAt,saved:signature(state)}));
      window.dispatchEvent(new Event('minworks:schedules-changed'));
      notify('공정표를 회사 자료에 저장했습니다.');
    }catch(error){
      if(before===null)localStorage.removeItem(STORE_KEY);else localStorage.setItem(STORE_KEY,before);
      notify(error.name==='QuotaExceededError'?'기기 저장공간이 부족해 공정표를 저장하지 못했습니다.':error.message||'공정표를 저장하지 못했습니다.');
    }finally{button.dataset.busy='';button.textContent='회사 자료에 저장';refresh()}
  }
  function init(){
    const panel=document.getElementById('schedulePanel');
    if(!panel||bar)return;
    frame=panel.querySelector('iframe');
    bar=document.createElement('div');bar.className='schedule-share';
    bar.innerHTML='<label>현장<select aria-label="공정표 현장"></select></label><button type="button">회사 자료에 저장</button><p role="status"></p>';
    [select,button,status]=['select','button','p'].map(tag=>bar.querySelector(tag));
    panel.querySelector('[data-schedule-back]').after(bar);
    frame.addEventListener('load',()=>{
      if(!frame.getAttribute('src')||frame.contentWindow.location.href==='about:blank')return;
      loaded=true;
      if(waiting){localStorage.setItem(DRAFT_KEY,waiting);waiting='';reload()}
      refresh();
    });
    select.addEventListener('change',()=>choose(select.value));button.addEventListener('click',save);
    window.addEventListener('storage',event=>{if(event.key===DRAFT_KEY)refresh()});
    new MutationObserver(refresh).observe(panel,{attributes:true,attributeFilter:['hidden']});
    refresh();
  }
  window.MIN_WORKS_SCHEDULES={week,keyOf};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
