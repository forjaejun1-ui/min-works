/* Native document navigation and locally saved safety records. Test only. */
(() => {
  
  /* 서류에서 묻는 창. 버튼 [값, 글자, 강조]를 받아 누른 값을 돌려줍니다. 그냥 닫으면 'close'입니다. */
  window.MIN_WORKS_ASK=(title,lines,buttons)=>new Promise(resolve=>{
    const node=(tag,name,text)=>{const el=document.createElement(tag);if(name)el.className=name;el.textContent=text||'';return el};
    const dialog=node('dialog','daily-resume');let answer='close';
    dialog.setAttribute('aria-label',title);
    dialog.append(node('h3','',title),...lines.map((line,i)=>node('p',i===lines.length-1?'daily-resume-note':'',line)));
    buttons.forEach(([value,text,primary])=>{const button=node('button',primary?'primary':value==='close'?'daily-resume-close':'',text);button.type='button';button.addEventListener('click',()=>{answer=value;dialog.close()});dialog.append(button)});
    dialog.addEventListener('close',()=>{dialog.remove();resolve(answer)});
    document.body.append(dialog);dialog.showModal();
  });

  function init(){
    const view=document.querySelector('#documentsView');
    if(!view||document.querySelector('#safetyEditor'))return;
    const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const editor=document.createElement('section');editor.id='safetyEditor';editor.dataset.docPanel='safety';editor.hidden=true;
    editor.innerHTML=`<header class="safety-editor-header"><button type="button" class="safety-back" data-safety-back>← 서류 목록</button><div class="safety-title-row"><div><h2 data-safety-id="pageTitle"></h2><p data-safety-id="mode"></p></div><div class="safety-primary-actions"><button type="button" data-safety-id="newBtn">새 문서</button></div></div><div class="safety-toolbar"><button type="button" class="primary" data-safety-id="printBtn">인쇄 / PDF</button><button type="button" class="primary" data-safety-id="printAllBtn" hidden>전체 PDF 출력</button><button type="button" data-safety-id="excelBtn">Excel 원본 양식</button><button type="button" data-safety-id="pdfBtn" hidden>PDF 다운로드</button><div hidden><button data-safety-id="exportBtn"></button><button data-safety-id="resetBtn"></button></div><span class="original-status">원본 없음</span><label class="original-upload">원본 파일 등록<input type="file" data-original-upload hidden></label><button type="button" data-original-download disabled>원본 다운로드</button></div><div data-safety-id="status" class="safety-save-status" role="status"></div></header><section class="safety-context-bar" data-safety-context><label><span>현장</span><select data-document-site><option value="">현장 선택</option></select></label><div><span>담당자</span><b data-context-manager>미등록</b></div><div><span>공사기간</span><b data-context-period>미등록</b></div><div><span>발주처</span><b data-context-client>미등록</b></div><div><span>공사금액</span><b data-context-amount>미등록</b></div></section><article class="paper" data-safety-id="paper"></article>`;
    view.append(editor);
    const engine=window.MIN_WORKS_SAFETY_ENGINE(editor);/* 서류는 쓰는 대로 이 기기에 임시저장됩니다. MIN_WORKS_SAFETY_DIRTY는 임시저장에 실패했을 때만 켜집니다. */
    window.safetyEngine73=engine;
    const context=window.MIN_WORKS_DOCUMENT_CONTEXT,siteSelect=editor.querySelector('[data-document-site]');
    const renderContext=site=>{const sites=context?.sites?.()||[],previous=site?.name||siteSelect.value||context?.current?.()?.name||'';siteSelect.innerHTML='<option value="">현장 선택</option>'+sites.map(item=>'<option value="'+esc(item.name)+'">'+esc(item.name)+'</option>').join('');siteSelect.value=previous;const current=sites.find(item=>item.name===siteSelect.value)||null;editor.querySelector('[data-context-manager]').textContent=current?.manager||'미등록';editor.querySelector('[data-context-period]').textContent=current?.start||current?.end?[current?.start||'미등록',current?.end||'미등록'].join(' ~ '):'미등록';editor.querySelector('[data-context-client]').textContent=current?.client||'미등록';editor.querySelector('[data-context-amount]').textContent=context?.formatAmount?.(current?.amount)||'미등록';return current};
    const applyContext=(site,force=false)=>{if(!site||engine.current()==='photo-ledger-pro-v1')return;const frame=editor.querySelector('iframe'),api=frame?.contentWindow?.MIN_WORKS_FORM_TOOL||frame?.contentWindow?.MIN_WORKS_RISK_TOOL||frame?.contentWindow?.MIN_WORKS_TBM_TOOL||frame?.contentWindow?.MIN_WORKS_PRINT_FORM;api?.applyContext?.(site,force);if(frame&&!api){const doc=frame.contentDocument,sheet=doc?.querySelector('article.sheet'),head=sheet?.querySelector('header');if(sheet&&head){let box=sheet.querySelector('[data-linked-site]');if(!box){box=doc.createElement('section');box.dataset.linkedSite='';box.innerHTML='<div><span>현장명</span><b data-linked-name></b></div><div><span>담당자</span><b data-linked-manager></b></div><div><span>공사기간</span><b data-linked-period></b></div><div><span>발주처</span><b data-linked-client></b></div>';head.after(box);const style=doc.createElement('style');style.textContent='[data-linked-site]{display:grid;grid-template-columns:1.3fr .8fr 1.2fr 1fr;border:1px solid #9fa895;border-top:0;margin:0 0 10px}[data-linked-site]>div{min-width:0;padding:5px 7px;border-right:1px solid #c6ccbe}[data-linked-site]>div:last-child{border-right:0}[data-linked-site] span{display:block;color:#747c6c;font-size:12px}[data-linked-site] b{display:block;overflow:hidden;margin-top:2px;font-size:12.5px;text-overflow:ellipsis;white-space:nowrap}';doc.head.append(style)}box.querySelector('[data-linked-name]').textContent=site.name||'';box.querySelector('[data-linked-manager]').textContent=site.manager||'미등록';box.querySelector('[data-linked-period]').textContent=[site.start,site.end].filter(Boolean).join(' ~ ')||'미등록';box.querySelector('[data-linked-client]').textContent=site.client||'미등록'}}if(engine.current()==='safety-cost-statement'){window.MIN_WORKS_COST_SITE?.applyContext(site,force);return}const nativeSite=editor.querySelector('[data-key="site"], [data-key="siteName"]');if(nativeSite&&nativeSite.value!==site.name){nativeSite.value=site.name;nativeSite.dispatchEvent(new Event('change',{bubbles:true}))}};
    /* 서류마다 어느 현장 것인지(owner) 기억합니다. 쓰던 서류와 고른 현장이 다르면 섞지 않고 먼저 물어봅니다. */
    const siteTool=()=>{const w=editor.querySelector('iframe')?.contentWindow,tool=w?w.MIN_WORKS_FORM_TOOL||w.MIN_WORKS_RISK_TOOL||w.MIN_WORKS_TBM_TOOL:engine.current()==='safety-cost-statement'?window.MIN_WORKS_COST_SITE:null;return tool?.owner?tool:null};
    const siteKept=new Map();let siteAsking=false;
    const startFresh=()=>{siteKept.delete(engine.current());engine.fresh();settleSite(context?.current?.())};
    async function settleSite(site,chosen=false){
      if(!site||siteAsking||engine.current()==='photo-ledger-pro-v1'||!editor.offsetParent)return;
      const tool=siteTool();if(!tool){applyContext(site);return}
      const id=engine.current(),owner=tool.owner();
      if(!owner||owner===site.name||!tool.hasContent())applyContext(site,Boolean(owner)&&owner!==site.name);
      else if(chosen||siteKept.get(id)!==owner+'|'+site.name){
        siteAsking=true;
        const answer=await window.MIN_WORKS_ASK('다른 현장 서류를 쓰던 중입니다',['쓰던 현장: '+owner,'고른 현장: '+site.name,'새로 쓰면 이 서류에 쓰던 내용과 사진·서명이 이 기기에서 없어집니다. 필요하면 이어 쓰기를 눌러 먼저 인쇄해 주세요.'],[['keep','쓰던 현장으로 이어 쓰기',true],['new','비우고 새 현장으로 쓰기'],['move','내용은 두고 현장 정보만 바꾸기']]);
        siteAsking=false;
        if(engine.current()!==id)return;
        if(answer==='new'){startFresh();return}
        if(answer==='move')applyContext(site,true);
        else{
          tool.keep?.();
          if(context.sites().some(item=>item.name===owner)){context.select(owner);return}
          /* 목록에서 없어진 현장이면 그 서류를 그대로 두고, 위 칸은 비워 둡니다. */
          siteKept.set(id,owner+'|'+site.name);siteSelect.value='';editor.querySelectorAll('[data-context-manager],[data-context-period],[data-context-client],[data-context-amount]').forEach(el=>el.textContent='미등록');
        }
      }
      settleDay(tool);
    }
    /* TBM은 매일 쓰므로, 지난 날짜 서류가 남아 있으면 오늘 것을 새로 쓸지 물어봅니다. */
    async function settleDay(tool){
      const day=tool.staleDay?.();if(!day||siteAsking)return;
      siteAsking=true;
      const answer=await window.MIN_WORKS_ASK(day+' TBM이 남아 있습니다',[tool.owner()||'현장 미선택','오늘 것으로 바꾸면 '+day+'에 받은 서명은 지워집니다.'],[['renew','공정·이름은 두고 오늘 서명 새로 받기',true],['new','모두 비우고 새로 쓰기'],['keep',day+' 서류 그대로 보기']]);
      siteAsking=false;
      if(answer==='new')startFresh();else if(answer==='renew')tool.renewDay();else tool.keepDay();
    }
    siteSelect.addEventListener('change',()=>context?.select?.(siteSelect.value));
    editor.addEventListener('load',event=>{if(event.target.tagName==='IFRAME')settleSite(renderContext(context?.current?.()))},true);
    window.addEventListener('minworks:document-context-changed',event=>settleSite(renderContext(event.detail),true));
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&engine.current()==='tbm-minutes'&&editor.offsetParent){const tool=siteTool();if(tool)settleDay(tool)}});
    renderContext(context?.current?.());
    window.addEventListener('message',event=>{const frame=editor.querySelector('#riskToolFrame');if(event.origin===location.origin&&event.source===frame?.contentWindow&&event.data?.type==='minworks:risk-height'){const height=Number(event.data.height);if(Number.isFinite(height)&&height>0)frame.style.height=Math.min(60000,Math.max(600,height))+'px';}});
    window.addEventListener('message',event=>{const frame=editor.querySelector('#tbmToolFrame');if(event.origin===location.origin&&event.source===frame?.contentWindow&&event.data?.type==='minworks:tbm-height'){const height=Number(event.data.height);if(Number.isFinite(height)&&height>0)frame.style.height=Math.min(30000,Math.max(600,height))+'px';}});
    window.addEventListener('message',event=>{const frame=editor.querySelector('#photoLedgerFrame');if(event.origin===location.origin&&event.source===frame?.contentWindow&&event.data?.type==='minworks:photo-ledger-height'){const height=Number(event.data.height);if(Number.isFinite(height)&&height>0)frame.style.height=Math.min(60000,Math.max(900,height))+'px';}});
 window.addEventListener('message',event=>{const frame=editor.querySelector('#documentFormFrame');if(event.origin===location.origin&&event.source===frame?.contentWindow&&event.data?.type==='minworks:form-height'){const height=Number(event.data.height);if(Number.isFinite(height)&&height>0)frame.style.height=Math.min(30000,Math.max(600,height+10))+'px';}});
    const costItems=[{page:1,title:'안전관리비 내역'},{page:2,title:'항목별 내역'},{page:4,title:'항목별 사진'},{page:3,title:'세금계산서·거래명세표'}];
    const groups=[
      {title:'위험성평가',items:[{id:'risk-assessment',title:'위험성평가표'}]},
      {title:'교육 서류',items:[{id:'new-hire-training',title:'신규채용자 교육'},{id:'worker-safety-pledge',title:'근로자 안전 서약서'},{id:'ppe-register',title:'개인보호구 지급대장'},{id:'msds-education-result',title:'MSDS 교육'}]},
      {title:'각종 허가서',items:[{id:'hot-work-permit',title:'화기작업허가서'},{id:'height-work-permit',title:'고소작업허가서'},{id:'trestle-permit',title:'말비계 작업허가서'}]},
      {title:'산업안전보건관리비',items:costItems.map(item=>({...item,id:'safety-cost-statement'}))}
    ];
    const glyph=kind=>({
      people:'<svg viewBox="0 0 24 24"><circle cx="8" cy="8" r="2.5"/><circle cx="16" cy="8" r="2.5"/><path d="M3.5 18v-1.5A4.5 4.5 0 0 1 8 12h0a4.5 4.5 0 0 1 4.5 4.5V18M11.5 18v-1.5A4.5 4.5 0 0 1 16 12h0a4.5 4.5 0 0 1 4.5 4.5V18"/></svg>',
      photo:'<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m5 18 5-5 3.5 3 2.5-2 3 4"/></svg>',
      receipt:'<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2Z"/><path d="M9 8h6M9 12h6M9 16h4"/></svg>',
      permit:'<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h4m-4 4 2 2 5-5"/></svg>',
      document:'<svg viewBox="0 0 24 24"><path d="M6 3h8l4 4v14H6Z"/><path d="M14 3v5h5M9 12h6M9 16h6"/></svg>',
      folder:'<svg viewBox="0 0 24 24"><path d="M3 6h7l2 2h9v11H3Z"/></svg>'
    }[kind]||'');
    const icon=id=>id==='tbm-minutes'?'people':id==='photo-ledger-pro-v1'?'photo':id==='safety-cost-statement'?'receipt':id.includes('permit')?'permit':'document';
    const attrs=item=>'data-safety-doc="'+item.id+'"'+(item.page?' data-safety-page="'+item.page+'"':'');
    const gallery=document.querySelector('.document-category-grid');gallery.className='safety-library';
    const card=item=>'<button type="button" '+attrs(item)+'><span class="safety-doc-icon" aria-hidden="true">'+glyph(icon(item.id))+'</span><div><b>'+item.title+'</b><small>'+(item.id==='tbm-minutes'?'바로 작성 · 인쇄':item.id==='photo-ledger-pro-v1'?'사진 편집 · PDF 출력':['new-hire-training','worker-safety-pledge','ppe-register'].includes(item.id)?'담당자 입력 · 인쇄':'작성 · 인쇄')+'</small></div><span class="safety-card-arrow" aria-hidden="true">→</span></button>';
    gallery.innerHTML='<section class="safety-daily-section"><div class="safety-document-grid">'+card({id:'tbm-minutes',title:'TBM 일지'})+card({id:'photo-ledger-pro-v1',title:'사진대지 작성'})+'</div><p>TBM 작성 및 현장 사진대지 제작</p></section>'+groups.map(g=>'<section><h3>'+g.title+'</h3><div class="safety-document-grid">'+g.items.map(card).join('')+'</div></section>').join('');
    const submenu=document.querySelector('.nav-submenu');
    const navItem=item=>'<button class="nav-subgroup" type="button" '+attrs(item)+'><span class="safety-doc-icon" aria-hidden="true">'+glyph(icon(item.id))+'</span><b>'+item.title+'</b></button>';
    const chevron='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m6.5 8 3.5 3.5L13.5 8"/></svg>';
    submenu.innerHTML='<div class="safety-primary-nav">'+navItem({id:'tbm-minutes',title:'TBM 일지'})+navItem({id:'photo-ledger-pro-v1',title:'사진대지 작성'})+'</div>'+groups.map((g,i)=>'<section class="safety-nav-section" data-safety-group="'+i+'"><button type="button" class="safety-nav-group-toggle" aria-expanded="false" aria-controls="safetyNavGroup'+i+'"><span>'+g.title+'</span><i aria-hidden="true">'+chevron+'</i></button><div class="safety-nav-group-items" id="safetyNavGroup'+i+'" hidden>'+g.items.map(navItem).join('')+'</div></section>').join('');
    const navParent=document.querySelector('.nav-parent[data-view="documents"]');
    if(navParent)navParent.innerHTML='<span class="safety-doc-icon" aria-hidden="true">'+glyph('folder')+'</span><b>현장서류</b><span class="safety-nav-chevron" aria-hidden="true">'+chevron+'</span>';
    document.querySelectorAll('.tbm-quick').forEach(b=>b.remove());
    const pageHead=view.querySelector('.sample-page-head');pageHead.querySelector('.sample-badge')?.remove();
    pageHead.querySelector('p:not(.eyebrow)').textContent='서류를 선택하면 바로 작성할 수 있습니다.';
    function hidePanels(){view.querySelectorAll('[data-doc-panel]').forEach(p=>p.hidden=true)}
    function shell(){window.showView('documents');document.querySelector('.nav-cluster')?.classList.add('open');document.querySelector('.nav-parent')?.setAttribute('aria-expanded','true')}
    function syncCost(){
      const isCost=engine.current()==='safety-cost-statement';
      editor.classList.toggle('safety-cost-editor',isCost);
      editor.querySelector('[data-safety-id="printAllBtn"]').hidden=!isCost;editor.querySelector('[data-safety-id="printBtn"]').classList.toggle('primary',!isCost);
      if(isCost){const item=costItems.find(x=>x.page===engine.costPage());editor.querySelector('[data-safety-id="pageTitle"]').textContent=item.title;editor.querySelector('[data-safety-id="paper"]').dataset.printTitle=item.title;}
      document.querySelectorAll('[data-safety-doc]').forEach(b=>b.classList.toggle('selected',b.dataset.safetyDoc===engine.current()&&(!isCost||Number(b.dataset.safetyPage)===engine.costPage())));
    }
    function setNavGroup(section,open){if(!section)return;section.classList.toggle('open',open);section.querySelector('.safety-nav-group-toggle')?.setAttribute('aria-expanded',String(open));const items=section.querySelector('.safety-nav-group-items');if(items)items.hidden=!open}
    function revealNavGroup(id,page){const candidates=[...submenu.querySelectorAll('[data-safety-doc="'+id+'"]')];const selected=id==='safety-cost-statement'?candidates.find(b=>Number(b.dataset.safetyPage)===Number(page||1)):candidates[0];setNavGroup(selected?.closest('.safety-nav-section'),true)}
    function open(id,page){shell();hidePanels();gallery.hidden=true;pageHead.hidden=true;editor.hidden=false;if(engine.current()!==id||!editor.querySelector('[data-safety-id="paper"]').children.length)engine.open(id);if(id==='safety-cost-statement')engine.goCostPage(Number(page)||1);revealNavGroup(id,page);syncCost();const site=renderContext(context?.current?.());setTimeout(()=>settleSite(site),0);window.scrollTo({top:0,behavior:'smooth'});}
    function home(){shell();hidePanels();gallery.hidden=false;pageHead.hidden=false;document.querySelectorAll('[data-safety-doc]').forEach(b=>b.classList.remove('selected'));}
    document.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.dataset.safetyDoc){e.preventDefault();e.stopImmediatePropagation();open(b.dataset.safetyDoc,b.dataset.safetyPage)}
      else if(b.matches('.safety-nav-group-toggle')){e.preventDefault();e.stopImmediatePropagation();const section=b.closest('.safety-nav-section');setNavGroup(section,!section.classList.contains('open'))}
      else if(b.matches('.nav-parent[data-view="documents"]')){e.preventDefault();e.stopImmediatePropagation();const cluster=b.closest('.nav-cluster');const wasOpen=cluster?.classList.contains('open');if(!wasOpen)home();cluster?.classList.toggle('open',!wasOpen);b.setAttribute('aria-expanded',String(!wasOpen));}
      else if(b.matches('[data-view="documents"],[data-safety-back]')){e.preventDefault();e.stopImmediatePropagation();home()}
    },true);
    editor.addEventListener('safety-render',syncCost);
    editor.addEventListener('safety-cost-page',syncCost);
    editor.querySelector('[data-safety-id="newBtn"]').addEventListener('click',async()=>{
      if(siteAsking)return;siteAsking=true;
      const answer=await window.MIN_WORKS_ASK('비우고 새로 쓸까요?',['이 서류에 쓰던 내용과 사진·서명이 이 기기에서 없어집니다. 필요하면 먼저 인쇄하거나 PDF로 저장해 주세요.'],[['new','비우고 새로 쓰기',true],['close','닫기']]);
      siteAsking=false;if(answer!=='new')return;
      try{startFresh();engine.status('새 문서 · 현장을 선택하고 작성해 주세요.')}catch{engine.status('새 문서를 만들지 못했습니다.')}
    });
    const help=document.createElement('article');help.className='help-card static';help.innerHTML='<span class="safety-doc-icon">'+glyph('document')+'</span><div><h3>안전서류 작성·출력</h3><p>현장서류에서 원하는 서류를 바로 선택하세요. 매일 사용하는 TBM 일지는 맨 위에 강조되어 있습니다. 현장명을 선택하면 담당자·공사기간·발주처·공사금액이 연결됩니다. 필요한 내용을 작성한 뒤 인쇄/PDF로 바로 출력하세요. 왼쪽 메뉴는 TBM 일지, 교육 서류, 각종 허가서, 산업안전보건관리비 순서입니다. 안전관리비는 안전관리비 내역·항목별 내역·항목별 사진·세금계산서와 거래명세표의 네 메뉴로 구성되며 모두 A4 가로로 출력됩니다. 사진대지 작성은 프로젝트 기본정보에서 현장을 불러오고 사진을 추가해 A4 가로 4장형 또는 세로 6장형으로 출력합니다.</p></div>';document.querySelector('.help-grid').append(help);
    document.querySelectorAll('.help-card').forEach(card=>{if(card.querySelector('h3')?.textContent==='TBM 일지 작성'){card.querySelector('p').textContent='현장서류 맨 위의 TBM 일지를 열어 공정 이름을 누르거나 검색하세요. 여러 공정을 선택하고 내용을 작성한 뒤 인쇄하기를 누르면 됩니다.'}});
    help.querySelector('p').textContent+=' 신규채용자 교육, 근로자 안전 서약서, 개인보호구 지급대장은 현장 담당자를 입력해 출력하고 근로자 정보와 서명은 수기로 작성합니다. MSDS와 화기·말비계·고소작업허가서는 항목 입력 후 인쇄하거나 PDF로 저장해 보관합니다. 작성 중인 내용은 이 기기에 자동으로 임시저장됩니다. MSDS 사진은 두 장 등록·교체·삭제할 수 있습니다. 출력 미리보기에서 입력 내용을 확인하고 인쇄/PDF를 누르세요. 입력량이 많으면 다음 페이지로 이어질 수 있습니다.';
    hidePanels();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

