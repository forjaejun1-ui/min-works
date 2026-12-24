/* 공사일보 화면: PC는 왼쪽 목록·오른쪽 내용 두 칸, 오늘 안 올라온 일보 표시, 폰 인원 +/- 버튼.
   일보 카드(.report-card)는 HTML 그대로 회사 서버에 저장되므로 카드에는 클래스나 속성을 붙이지 않습니다. */
(() => {
  'use strict';
  const view=document.getElementById('dailyView'),list=document.getElementById('dailyListScreen'),viewer=document.getElementById('reportViewer'),main=document.querySelector('main');
  if(!view||!list||!viewer||!main||view.querySelector('.daily-detail'))return;
  const WIDE=960,SHOWN=3;
  const node=(tag,className,text)=>{const item=document.createElement(tag);if(className)item.className=className;if(text)item.textContent=text;return item};

  const detail=node('section','daily-detail');detail.setAttribute('aria-label','선택한 공사일보');
  detail.append(node('p','daily-detail-empty','왼쪽에서 일보를 고르면 내용이 여기에 보입니다.'));
  list.after(detail);
  const home=document.createComment('report-viewer');viewer.before(home);
  const mark=node('style');document.head.append(mark);
  const total=node('div','split-only');total.append(node('span','','현장 누계 출력'),node('b'));
  viewer.querySelector('.viewer-meta').append(total);

  const cards=()=>[...list.querySelectorAll('.report-card')];
  const visible=card=>card.isConnected&&card.style.display!=='none';
  const docked=()=>viewer.classList.contains('docked');
  let selectedId='';

  /* 1. 두 칸 보기 */
  function place(){
    // 다른 화면에 다녀오면 가장 최근 일보부터 보여 줍니다.
    if(!view.classList.contains('active'))selectedId='';
    const listOpen=view.classList.contains('active')&&!list.hidden;
    const split=listOpen&&main.getBoundingClientRect().width>=WIDE*Math.max(1,Math.round((main.currentCSSZoom||1)*100)/110);
    document.body.classList.toggle('daily-split',split);
    if(split&&!docked()){
      viewer.classList.add('docked');detail.append(viewer);
    }else if(!split&&docked()){
      viewer.classList.remove('docked','show');home.after(viewer);
    }
    if(split){document.body.style.setProperty('--daily-bar',list.offsetWidth-list.clientWidth+'px');document.body.style.setProperty('--daily-gap',getComputedStyle(main).paddingBottom);document.body.style.setProperty('--daily-top',Math.round((view.getBoundingClientRect().top+window.scrollY)/(view.currentCSSZoom||1))+'px');}
  }
  function choose(){
    if(!docked())return;
    if(activeReportCard&&visible(activeReportCard)&&viewer.classList.contains('show'))return;
    // 동기화로 목록이 새로 그려지면 보던 일보를 다시 찾습니다.
    const open=cards().filter(visible),next=open.find(card=>recordId(card,'reports')===selectedId)||open[0];
    if(next)next.click();else{viewer.classList.remove('show');mark.textContent='';}
  }
  function selected(card){
    selectedId=recordId(card,'reports');
    const id=selectedId.replace(/[\\"]/g,'\\$&').replace(/\s/g,' ');
    mark.textContent=`body.ui-v54.daily-split #dailyListScreen .report-card[data-record-id="${id}"]{background:#eceeef!important;box-shadow:inset 4px 0 0 #16181a!important}`;
    const until=card.dataset.reportDate||'';
    total.lastChild.textContent=cards().filter(item=>item.dataset.site===card.dataset.site&&(item.dataset.reportDate||'')<=until).reduce((sum,item)=>sum+(Number(item.dataset.totalPeople)||0),0)+'명';
    if(docked())detail.scrollTop=0;
    enlarge(viewer.querySelector('.viewer-photo-slide'));
  }
  function enlarge(slide){
    viewer.querySelectorAll('.viewer-photo-slide').forEach(item=>{item.classList.toggle('big',item===slide);if(docked()){item.tabIndex=0;item.setAttribute('role','button');item.setAttribute('aria-label',(item.querySelector('img')?.alt||'사진')+' 크게 보기')}});
  }
  list.addEventListener('click',event=>{const card=event.target.closest('.report-card');if(card)selected(card)});
  viewer.addEventListener('click',event=>{const slide=docked()&&event.target.closest('.viewer-photo-slide');if(slide)enlarge(slide)});
  viewer.addEventListener('keydown',event=>{const slide=docked()&&event.target.closest('.viewer-photo-slide');if(slide&&(event.key==='Enter'||event.key===' ')){event.preventDefault();enlarge(slide)}});

  /* 2. 오늘 안 올라온 일보 */
  const missing=node('section','daily-missing');missing.hidden=true;
  list.querySelector('.daily-list-tools').after(missing);
  let expanded=false,drawn='';
  function drawMissing(){
    const today=window.MIN_WORKS_BATCH.today(),picked=list.querySelector('.daily-filter select')?.value||'';
    const done=new Set(cards().filter(card=>card.dataset.reportDate===today).map(card=>card.dataset.site));
    const sites=[...new Set([...document.querySelectorAll('.site-table-row')].filter(row=>(row.dataset.projectStatus||'active')==='active').map(row=>row.dataset.siteRow))].filter(site=>site&&!done.has(site)&&(!picked||picked===site));
    const key=JSON.stringify([sites,expanded]);if(key===drawn)return;drawn=key;
    missing.hidden=!sites.length;missing.replaceChildren();if(!sites.length)return;
    missing.append(node('h3','',`오늘 일보 ${sites.length}곳이 아직 안 올라왔습니다`));
    sites.slice(0,expanded?sites.length:SHOWN).forEach(site=>{
      const row=node('div','daily-missing-row'),write=node('button','','쓰기');write.type='button';write.setAttribute('aria-label',site+' 공사일보 쓰기');
      write.addEventListener('click',()=>startReport(site));row.append(node('b','',site),write);missing.append(row);
    });
    if(sites.length>SHOWN){const more=node('button','daily-missing-more',expanded?'접기':`${sites.length-SHOWN}곳 더 보기`);more.type='button';more.addEventListener('click',()=>{expanded=!expanded;drawMissing()});missing.append(more)}
  }
  function askResume(site,pending){
    return new Promise(resolve=>{
      const dialog=node('dialog','daily-resume'),day=pending.date?`${Number(pending.date.slice(5,7))}월 ${Number(pending.date.slice(8,10))}일`:'날짜 없음';
      const go=node('button','primary',pending.edit?'수정 이어 하기':'이어 쓰기'),fresh=node('button','','지우고 새로 쓰기'),close=node('button','daily-resume-close','닫기');
      dialog.append(node('h3','',pending.edit?'고치던 일보가 있습니다':'쓰던 일보가 있습니다'),
        node('p','',`${pending.site||'현장 미선택'} · ${day}${pending.edit?' 일보 수정':' 일보'}`),
        node('p','daily-resume-note',pending.edit?'지우면 고치던 내용만 없어지고, 원래 일보는 그대로 남습니다.':'지우면 쓰던 내용과 사진이 이 기기에서 없어집니다.'),go,fresh,close);
      let answer='close';
      [[go,'resume'],[fresh,'new'],[close,'close']].forEach(([button,value])=>{button.type='button';button.addEventListener('click',()=>{answer=value;dialog.close()})});
      dialog.setAttribute('aria-label',site+' 일보 쓰기');
      dialog.addEventListener('close',()=>{dialog.remove();resolve(answer)});
      document.body.append(dialog);dialog.showModal();
    });
  }
  async function startReport(site){
    const form=document.getElementById('dailyForm');
    openDailyEditor();
    // 보관한 초안을 불러오는 동안 기다립니다. 초안이 있으면 덮어쓰지 않습니다.
    do await new Promise(resolve=>setTimeout(resolve,60));while(form.inert);
    if(window.MIN_WORKS_BATCH.hasDraft()){
      const pending=window.MIN_WORKS_BATCH.pendingDraft();
      // 같은 현장의 오늘 일보를 쓰던 것이면 그대로 잇습니다. 다른 날짜·현장이거나 '수정'이면 먼저 물어봅니다.
      if(!pending.edit&&pending.site===site&&pending.date===window.MIN_WORKS_BATCH.today())return;
      const answer=await askResume(site,pending);
      if(answer!=='new'){if(answer==='close')closeDailyEditor();return}
      await window.MIN_WORKS_BATCH.discardDraft(true);
      if(window.MIN_WORKS_BATCH.hasDraft())return;
      openDailyEditor();
      do await new Promise(resolve=>setTimeout(resolve,60));while(form.inert);
    }
    const select=form.querySelector('select');
    if([...select.options].some(option=>option.value===site))select.value=site;
    form.querySelector('[type=date]').value=window.MIN_WORKS_BATCH.today();
    window.MIN_WORKS_BATCH.updateCumulative();
  }

  /* 3. 폰 인원 +/- */
  const rows=document.getElementById('processRows');
  function addSteps(){
    rows.querySelectorAll('.process-row').forEach(row=>{
      const input=row.querySelector('input[type=number]:not(.cumulative-people)'),label=input?.closest('label');
      if(!label||label.classList.contains('has-step'))return;
      label.classList.add('has-step');
      [['minus','−',-1,'한 명 빼기'],['plus','+',1,'한 명 더하기']].forEach(([name,text,step,title])=>{
        const button=node('button','people-step '+name,text);button.type='button';button.setAttribute('aria-label',title);
        button.addEventListener('click',event=>{
          event.preventDefault();
          const next=Math.max(0,(Number(input.value)||0)+step);if(String(next)===input.value)return;
          input.value=next;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));
        });
        label.append(button);
      });
    });
  }

  let timer;
  const update=()=>{place();drawMissing();choose()};
  const queue=()=>{clearTimeout(timer);timer=setTimeout(update,60)};
  new MutationObserver(queue).observe(list,{childList:true,subtree:true,attributes:true,attributeFilter:['style','hidden']});
  new MutationObserver(place).observe(view,{attributes:true,attributeFilter:['class']});
  new MutationObserver(queue).observe(view,{attributes:true,attributeFilter:['class']});
  new ResizeObserver(queue).observe(main);
  new MutationObserver(addSteps).observe(rows,{childList:true});
  document.addEventListener('minworks:summary-refresh',queue);
  list.querySelector('.daily-filter')?.addEventListener('change',queue);
  [['#refreshDaily','새로고침'],['.all-reports-pdf','현장별 통합 PDF 내보내기']].forEach(([target,title])=>{const button=view.querySelector(target);if(button){button.title=title;button.setAttribute('aria-label',title)}});
  addSteps();queue();
})();
