/* 홈 '오늘 현장 브리핑'에 이번 주 공정과 오늘 할 일(지난 일보의 '내일 할 일')을 덧붙입니다. */
(() => {
  'use strict';
  const list=document.querySelector('#dashboardView .briefing-list');
  if(!list)return;
  const NEXT=/\n?\[내일 할 일\]\s*/;
  const node=(tag,className,text)=>{const item=document.createElement(tag);if(className)item.className=className;if(text!==undefined)item.textContent=text;return item};
  const korean=(value,options)=>new Intl.DateTimeFormat('ko-KR',{...options,timeZone:'UTC'}).format(new Date(value+'T00:00:00Z'));
  function todo(site){
    const today=window.MIN_WORKS_BATCH.today();
    const last=[...document.querySelectorAll('.report-card')].filter(card=>card.dataset.site===site&&card.dataset.reportDate<today)
      .sort((a,b)=>b.dataset.reportDate.localeCompare(a.dataset.reportDate)||(b.dataset.createdAt||'').localeCompare(a.dataset.createdAt||''))[0];
    return {text:(last?.dataset.note||'').split(NEXT)[1]||'',date:last?.dataset.reportDate||''};
  }
  function fill(){
    if(!window.MIN_WORKS_BATCH)return;
    // 브리핑 목록은 진행 현장 순서 그대로 만들어집니다(app-latest.js refresh).
    const rows=[...document.querySelectorAll('.site-table-row')].filter(row=>(row.dataset.projectStatus||'active')==='active');
    list.querySelectorAll('.briefing-item').forEach((item,index)=>{
      item.querySelectorAll('.briefing-line').forEach(line=>line.remove());
      const row=rows[index];if(!row)return;
      const tasks=window.MIN_WORKS_SCHEDULES?.week(window.MIN_WORKS_SCHEDULES.keyOf(row));
      if(tasks?.length){
        const line=node('span','briefing-line');line.append(node('em','','이번 주'));
        tasks.forEach(task=>{const chip=node('i',task.state,task.name);if(task.state!=='now')chip.append(node('small','',task.state==='next'?korean(task.from,{weekday:'short'})+'부터':'끝남'));line.append(chip)});
        item.append(line);
      }
      const next=todo(row.dataset.siteRow);
      if(next.text){
        const line=node('span','briefing-line'),text=node('span','',next.text);
        text.append(node('small','',korean(next.date,{month:'long',day:'numeric'})+' 일보에 적음'));
        line.append(node('em','','오늘 할 일'),text);item.append(line);
      }
    });
  }
  new MutationObserver(fill).observe(list,{childList:true});
  ['minworks:reports-changed','minworks:schedules-changed'].forEach(name=>window.addEventListener(name,()=>window.refreshMinWorksSummary?.()));
  fill();
  // PC에서는 회사 일정을 요약 카드 오른쪽에, 폰에서는 원래 자리(맨 아래)에 둡니다.
  const calendar=document.querySelector('#dashboardView .home-calendar-panel'),cards=document.querySelector('#dashboardView .summary-grid');
  if(calendar&&cards){
    const home=document.createComment('회사 일정 원래 자리');calendar.before(home);
    const place=()=>{const compact=document.body.classList.contains('mw-compact');if(compact&&calendar.parentNode===cards)home.after(calendar);else if(!compact&&calendar.parentNode!==cards)cards.append(calendar)};
    new MutationObserver(place).observe(document.body,{attributes:true,attributeFilter:['class']});
    place();
  }
})();
