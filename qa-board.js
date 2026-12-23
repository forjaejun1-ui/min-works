/* Employee Q&A is stored with company state. Gemini answers require the private Worker route.
   Q&A 화면은 의견 카드와 업데이트 계획 카드만 두고, 작성은 창으로 엽니다.
   끝난 항목은 지우지 않고 표시만 바꿔 패치노트 화면에 보여 줍니다.
   - 의견: patchedAt이 있으면 오른쪽 '버그픽스' / 계획: status가 done이면 왼쪽 '공식 업데이트' */
(() => {
  const KEY = 'minWorksQaBoardV1';
  const board = document.getElementById('qaBoard');
  if (!board) return;
  const KINDS = {bug:'버그',request:'개선',question:'질문'};
  const PLAN_STATUS = {planned:'예정',working:'진행 중',done:'완료',none:'계획 없음'};
  const SHOWN = 4, SHOWN_DONE = 5;
  const admin = () => window.MIN_WORKS_USER?.role === 'admin';
  const user = () => window.MIN_WORKS_USER || {};
  const newId = () => crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`;
  const day = value => { const date = new Date(value||''); return isNaN(date) ? '' : date.toLocaleDateString('sv-SE'); };
  const read = () => {
    try {
      const data = JSON.parse(localStorage.getItem(KEY) || '{}');
      return { posts:Array.isArray(data.posts) ? data.posts : [], plans:Array.isArray(data.plans) ? data.plans : [] };
    } catch { return { posts:[], plans:[] }; }
  };
  const el = (tag, className, content) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content != null) node.textContent = content;
    return node;
  };
  const button = (className, label, onClick) => {
    const node = el('button', className, label);
    node.type = 'button';
    if (onClick) node.addEventListener('click', onClick);
    return node;
  };
  const openIds = new Set();
  const mutate = async update => {
    const before = localStorage.getItem(KEY);
    const data = read();
    update(data);
    localStorage.setItem(KEY, JSON.stringify(data));
    if (!window.MIN_WORKS_TEST) {
      try {
        if (!window.MIN_WORKS_CLOUD?.saveNow) throw Error('회사 자료 연결을 확인해 주세요.');
        await window.MIN_WORKS_CLOUD.saveNow();
      } catch (error) {
        if (before == null) localStorage.removeItem(KEY);
        else localStorage.setItem(KEY, before);
        alert(`Q&A를 공유 저장하지 못했습니다. ${error.message}`);
        return false;
      }
    }
    render();
    return true;
  };
  const confirmDelete = title => confirm(`'${title}'을(를) 삭제할까요?\n모든 직원 화면에서 사라지며 되돌릴 수 없습니다.`);

  /* 창: 닫아도 쓰던 글은 그대로 남습니다. */
  const dialogs = [];
  function makeDialog(title, ...content) {
    const dialog = el('dialog','qa-dialog');
    const head = el('header');
    const heading = el('h3','',title);
    heading.id = `qaDialogTitle${dialogs.length}`;
    heading.tabIndex = -1; heading.autofocus = true; // 폰에서 창을 열자마자 자판이 올라오지 않게 제목에 초점을 둡니다.
    dialog.setAttribute('aria-labelledby', heading.id);
    const close = button('qa-dialog-close','×',() => dialog.close());
    close.setAttribute('aria-label','닫기');
    head.append(heading, close);
    dialog.append(head, ...content);
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    board.after(dialog);
    dialogs.push(dialog);
    return dialog;
  }
  const closeAll = () => dialogs.forEach(dialog => dialog.open && dialog.close());
  window.addEventListener('hashchange', closeAll);
  window.addEventListener('popstate', closeAll);

  /* 의견 등록 창 */
  const form = el('form','qa-form');
  const kind = el('select'); kind.name = 'kind'; kind.id = 'qaKind';
  [['bug','버그 신고'],['request','개선 요청'],['question','사용 질문']].forEach(([value,label]) => kind.add(new Option(label,value)));
  const title = el('input'); title.name='title'; title.id='qaTitle'; title.maxLength=100; title.required=true; title.placeholder='제목을 적어 주세요';
  const detail = el('textarea'); detail.name='detail'; detail.id='qaDetail'; detail.maxLength=1500; detail.required=true; detail.placeholder='어떤 화면에서 무엇이 일어났는지 적어 주세요';
  const labelFor = (text, input) => { const node = el('label','',text); node.htmlFor = input.id; return node; };
  const submit = el('button','', '등록하기'); submit.type='submit';
  const aiOption=el('label','qa-ai-option');
  const aiCheck=el('input');aiCheck.type='checkbox';aiCheck.checked=true;
  aiOption.append(aiCheck,document.createTextNode('등록 후 Gemini 자동답변 받기'));
  form.append(labelFor('종류',kind),kind,labelFor('제목',title),title,labelFor('상세 내용',detail),detail,aiOption,el('p','qa-muted','선택하면 제목·상세 내용과 업데이트 계획을 Google Gemini로 전송합니다. 개인정보·기밀은 입력하지 마세요.'),submit);
  const postDialog = makeDialog('버그·개선 의견 등록', el('p','qa-dialog-note','등록한 의견과 개발자 답변은 직원들과 공유됩니다.'), form);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled || !form.reportValidity()) return;
    submit.disabled = true;
    const wantsAi=aiCheck.checked;
    const id = newId();
    const ok = await mutate(next => next.posts.unshift({id,kind:kind.value,title:title.value.trim(),detail:detail.value.trim(),authorId:user().id||'',author:user().name||'직원',createdAt:new Date().toISOString()}));
    submit.disabled=false;
    if (!ok) return;
    form.reset();
    postDialog.close();
    if (wantsAi) await window.MIN_WORKS_QA_AI?.answerPost(id);
  });
  document.addEventListener('minworks:qa-report', event => {
    const text = String(event.detail||'').trim();
    if (text) {
      if (!title.value.trim()) title.value = text.split('\n')[0].slice(0,100);
      if (!detail.value.trim()) detail.value = text;
    }
    closeAll();
    postDialog.showModal();
    detail.focus();
  });

  /* Gemini 질문 창: qa-assistant.js는 로그인 뒤에 실행되므로 칸이 생기면 창으로 옮깁니다. */
  let geminiDialog = null;
  const geminiButton = button('qa-bar-button','Gemini에 질문',()=>geminiDialog?.showModal());
  geminiButton.hidden = true;
  function adoptAssistant() {
    const assistant = !geminiDialog && document.getElementById('qaAssistant');
    if (!assistant) return;
    geminiDialog = makeDialog('Gemini에 질문', assistant);
    geminiButton.hidden = false;
  }

  /* 업데이트 계획 작성 창(관리자) */
  const planForm = el('form','qa-form');
  const planTitle=el('input'); planTitle.id='qaPlanTitle'; planTitle.required=true; planTitle.maxLength=100; planTitle.placeholder='예: 사진 갱신 속도 개선';
  const planStatus=el('select'); planStatus.id='qaPlanStatus';
  [['planned','예정'],['working','진행 중'],['done','완료 (패치노트로 이동)'],['none','현재 계획 없음']].forEach(([value,label])=>planStatus.add(new Option(label,value)));
  const planDetail=el('textarea'); planDetail.id='qaPlanDetail'; planDetail.maxLength=500; planDetail.placeholder='직원에게 보여줄 설명';
  const planSubmit=el('button','', '계획 등록'); planSubmit.type='submit';
  let editingId = '';
  const resetPlan = () => { editingId=''; planForm.reset(); planSubmit.textContent='계획 등록'; };
  planForm.append(labelFor('항목',planTitle),planTitle,labelFor('상태',planStatus),planStatus,labelFor('설명',planDetail),planDetail,planSubmit);
  const planDialog = makeDialog('업데이트 계획', el('p','qa-dialog-note','모든 직원에게 카드로 보이고 Gemini 답변의 참고 자료로도 쓰입니다. 개인정보나 계약 내용은 적지 마세요.'), planForm);
  planForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (planSubmit.disabled || !planForm.reportValidity()) return;
    planSubmit.disabled = true;
    const value={id:editingId||newId(),title:planTitle.value.trim(),status:planStatus.value,detail:planDetail.value.trim(),updatedAt:new Date().toISOString()};
    const ok = await mutate(next=>{const index=next.plans.findIndex(item=>item.id===value.id);if(index>=0)next.plans[index]=value;else next.plans.unshift(value)});
    planSubmit.disabled = false;
    if (!ok) return;
    resetPlan();
    planDialog.close();
    if (value.status==='done') say(`'${value.title}'을(를) 패치노트에 올렸습니다.`);
  });
  const setPlanStatus = (plan,status) => mutate(next=>{const target=next.plans.find(item=>item.id===plan.id);if(target){target.status=status;target.updatedAt=new Date().toISOString()}});
  function makePlanCard(plan) {
    const card=el('article','qa-plan-card');
    card.dataset.state=plan.status;
    const tags=el('span','qa-tags');
    tags.append(el('span','qa-kind','업데이트'),el('span',`qa-state ${plan.status}`,PLAN_STATUS[plan.status]||plan.status));
    card.append(tags,el('b','',plan.title));
    if(plan.detail)card.append(el('p','',plan.detail));
    card.append(el('small','',day(plan.updatedAt)));
    if(admin()){
      const done=button('qa-plan-done','완료 → 패치노트',async()=>{done.disabled=true;if(await setPlanStatus(plan,'done'))say(`'${plan.title}'을(를) 패치노트에 올렸습니다.`);else done.disabled=false});
      const edit=button('qa-plan-edit','수정',()=>{editingId=plan.id;planTitle.value=plan.title;planStatus.value=plan.status;planDetail.value=plan.detail||'';planSubmit.textContent='변경 저장';planDialog.showModal()});
      const remove=button('qa-plan-edit qa-plan-delete','삭제',async()=>{
        if(!confirmDelete(plan.title))return;
        remove.disabled=true;
        const ok=await mutate(next=>{next.plans=next.plans.filter(item=>item.id!==plan.id)});
        if(!ok)remove.disabled=false;
        else if(editingId===plan.id)resetPlan();
      });
      const row=el('div','qa-plan-actions');row.append(done,edit,remove);
      card.append(row);
    }
    return card;
  }

  /* 완료 목록 안내 */
  const notice = el('div','qa-notice');
  const noticeText = el('p');
  noticeText.setAttribute('role','status');
  const NOTICE = '버그 및 업데이트가 완료된 목록은 패치노트에서 확인하세요.';
  noticeText.textContent = NOTICE;
  let noticeTimer;
  const say = text => { noticeText.textContent = text; clearTimeout(noticeTimer); noticeTimer = setTimeout(() => { noticeText.textContent = NOTICE; }, 6000); };
  notice.append(noticeText, button('qa-notice-link','패치노트 확인 →',() => window.showView?.('patch')));
  board.before(notice);

  /* 의견 카드: 4개까지 보이고 나머지는 더보기 */
  const makeBar = (...buttons) => {
    const bar=el('div','qa-bar'), text=el('div'), heading=el('h3'), sub=el('span','qa-progress'), actions=el('div','qa-bar-actions');
    text.append(heading,sub); actions.append(...buttons); bar.append(text,actions);
    return {bar,heading,sub};
  };
  let showAll = false;
  const moreButton = button('qa-bar-button qa-more','',()=>{showAll=!showAll;limitCards()});
  const postBar = makeBar(button('qa-bar-button primary','+ 의견 등록',()=>postDialog.showModal()),geminiButton,moreButton);
  const count = postBar.heading, progress = postBar.sub;
  const cards = el('div','qa-cards');
  board.replaceChildren(postBar.bar,cards);
  function limitCards() {
    const items=[...cards.querySelectorAll('.qa-item')], hidden=items.length-SHOWN;
    items.forEach((item,index)=>{item.hidden=!showAll&&index>=SHOWN});
    moreButton.hidden=hidden<=0;
    moreButton.textContent=showAll?'접기 ▴':`더보기 ${hidden}건 ▾`;
    moreButton.setAttribute('aria-expanded',String(showAll));
  }

  /* 업데이트 계획 카드 */
  const planButton = button('qa-bar-button primary','+ 계획 등록',()=>{if(editingId)resetPlan();planDialog.showModal()});
  const planBar = makeBar(planButton);
  planBar.sub.textContent='앞으로 바뀔 내용입니다. 완료되면 패치노트로 옮겨집니다.';
  const planCards = el('div','qa-cards');
  const planBoard = el('section','qa-board panel');
  planBoard.append(planBar.bar,planCards);
  board.after(planBoard);

  /* 패치노트 화면: 왼쪽은 공식 업데이트(patch-notes-current.js + 완료한 계획), 오른쪽은 버그픽스와 업데이트 예정 */
  const patchList = document.querySelector('#patchView .patch-list');
  const PATCH_PER_PAGE = 6, PATCH_NUMBERS = 5;
  let patchPage = 1;
  const patchPager = el('nav','patch-pager');
  patchPager.setAttribute('aria-label','공식 업데이트 페이지');
  const doneHost = el('aside','qa-done');
  doneHost.setAttribute('aria-label','버그픽스와 업데이트 예정');
  if (patchList) {
    const layout=el('div','patch-layout'), main=el('section','patch-main panel'), head=el('header');
    head.append(el('h3','','공식 업데이트'),el('p','','앱에 적용된 내용입니다.'));
    patchList.before(layout);
    patchList.classList.remove('panel');
    main.append(head,patchList,patchPager);
    layout.append(main,doneHost);
  }
  const doneOpen = {};
  function doneSection(key,title,note,rows,empty) {
    const section=el('section','qa-done-list panel');
    const head=el('header'), text=el('div');
    text.append(el('h3','',`${title} ${rows.length}건`),el('p','',note));
    head.append(text);
    if(rows.length>SHOWN_DONE)head.append(button('qa-bar-button',doneOpen[key]?'접기 ▴':`더보기 ${rows.length-SHOWN_DONE}건 ▾`,()=>{doneOpen[key]=!doneOpen[key];renderDone(read())}));
    section.append(head);
    if(!rows.length)section.append(el('p','qa-done-empty',empty));
    (doneOpen[key]?rows:rows.slice(0,SHOWN_DONE)).forEach(row=>{
      const item=el('article'), body=el('div');
      const heading=el('b'); heading.append(el('span',`qa-done-tag ${row.kind}`,row.tag),document.createTextNode(row.title));
      body.append(heading);
      if(row.text)body.append(el('p','',row.text));
      if(row.by)body.append(el('small','',row.by));
      const time=el('time','',row.date.replaceAll('-','. ')); time.dateTime=row.date;
      item.append(time,body);
      if(row.undo&&admin()){const undo=button('qa-plan-edit','되돌리기',async()=>{undo.disabled=true;if(!await row.undo())undo.disabled=false});undo.title='Q&A 화면으로 되돌립니다';item.append(undo)}
      section.append(item);
    });
    return section;
  }
  function renderDone(data) {
    const newest=(a,b)=>b.at.localeCompare(a.at);
    const fixes=data.posts.filter(post=>post.patchedAt).map(post=>({at:post.patchedAt,date:day(post.patchedAt),kind:post.kind||'',tag:KINDS[post.kind]||'의견',title:post.title,
      text:post.developerAnswer?.text||post.detail,by:`의견 ${post.author||'직원'} · ${day(post.createdAt)}`,
      undo:()=>mutate(next=>{const target=next.posts.find(x=>x.id===post.id);if(target)delete target.patchedAt})})).sort(newest);
    const plans=data.plans.filter(plan=>plan.status==='planned'||plan.status==='working').map(plan=>({date:day(plan.updatedAt),kind:plan.status,tag:PLAN_STATUS[plan.status],title:plan.title,text:plan.detail}));
    doneHost.replaceChildren(
      doneSection('fix','버그픽스','버그·개선 Q&A로 접수되어 반영한 내용입니다.',fixes,'아직 접수된 버그픽스가 없습니다.'),
      doneSection('plan','업데이트 예정','앞으로 바뀔 내용입니다.',plans,'등록된 업데이트 예정이 없습니다.'));
    renderUpdates(data);
  }
  // 완료한 계획을 공식 업데이트 목록의 날짜 순서에 맞춰 끼워 넣습니다.
  function renderUpdates(data) {
    if (!patchList) return;
    patchList.querySelectorAll('.patch-plan').forEach(node=>node.remove());
    data.plans.filter(plan=>plan.status==='done').sort((a,b)=>String(a.updatedAt||'').localeCompare(String(b.updatedAt||''))).forEach(plan=>{
      const date=day(plan.updatedAt);
      const item=el('article','patch-item patch-plan'), body=el('div'), time=el('time','',date.replaceAll('-','. '));
      time.dateTime=date;
      body.append(el('span','','업데이트'),el('h3','',plan.title));
      if(plan.detail)body.append(el('p','',plan.detail));
      if(admin()){const undo=button('qa-plan-edit','되돌리기',async()=>{undo.disabled=true;if(!await setPlanStatus(plan,'working'))undo.disabled=false});undo.title='업데이트 계획으로 되돌립니다';body.append(undo)}
      item.append(time,body);
      const next=[...patchList.querySelectorAll('.patch-item')].find(node=>(node.querySelector('time')?.dateTime||'')<=date);
      patchList.insertBefore(item,next||null);
    });
    showPatchPage();
  }
  // 공식 업데이트를 한 쪽에 6건씩 보여 줍니다.
  function showPatchPage() {
    const items=[...patchList.querySelectorAll('.patch-item')], pages=Math.max(1,Math.ceil(items.length/PATCH_PER_PAGE));
    patchPage=Math.min(patchPage,pages);
    items.forEach((item,i)=>{item.hidden=Math.floor(i/PATCH_PER_PAGE)+1!==patchPage});
    patchPager.hidden=pages<2;
    const go=(label,page,name)=>{
      const b=button('',label,()=>{
        patchPage=page;showPatchPage();
        (patchPager.querySelector('[aria-current]')||patchPager).focus({preventScroll:true});
        patchList.closest('.patch-main').scrollIntoView({block:'start'});
      });
      b.setAttribute('aria-label',name);b.disabled=page<1||page>pages;
      if(label===String(patchPage))b.setAttribute('aria-current','page');
      return b;
    };
    const first=Math.max(1,Math.min(patchPage-Math.floor(PATCH_NUMBERS/2),pages-PATCH_NUMBERS+1));
    const numbers=Array.from({length:Math.min(PATCH_NUMBERS,pages)},(_,i)=>go(String(first+i),first+i,`${first+i}쪽`));
    patchPager.replaceChildren(go('‹',patchPage-1,'이전 쪽'),...numbers,go('›',patchPage+1,'다음 쪽'),el('small','',`전체 ${items.length}건 · ${pages}쪽 중 ${patchPage}쪽`));
  }
  document.addEventListener('minworks:patch-rendered',()=>renderUpdates(read()));

  function render() {
    const data = read();
    // 펼친 카드와 쓰던 답변이 다시 그리면서 사라지지 않게 옮겨 둡니다.
    cards.querySelectorAll('.qa-item').forEach(item => openIds[item.open?'add':'delete'](item.dataset.questionId));
    const drafts = new Map();
    cards.querySelectorAll('.qa-answer-input').forEach(input => { if (input.value !== input.defaultValue) drafts.set(input.closest('.qa-item').dataset.questionId, input.value); });
    const posts=data.posts.filter(post=>!post.patchedAt), plans=data.plans.filter(plan=>plan.status!=='done');
    count.textContent=`등록된 의견 ${posts.length}건`;
    cards.replaceChildren();
    if (!posts.length) cards.append(el('p','', '아직 등록된 의견이 없습니다.'));
    posts.forEach(post => cards.append(makeCard(post, drafts.get(post.id))));
    showProgress(posts);
    limitCards();
    planButton.hidden=!admin();
    if (!admin() && planDialog.open) planDialog.close();
    planBar.heading.textContent=`업데이트 계획 ${plans.length}건`;
    planCards.replaceChildren(...(plans.length?plans.map(makePlanCard):[el('p','','등록된 업데이트 계획이 없습니다.')]));
    renderDone(data);
  }
  function makeCard(post, draft) {
    // 접힌 카드에는 요약을, 누르면 전체 내용과 답변을 보여 줍니다.
    const item=el('details','qa-item');
    item.dataset.questionId=post.id;
    item.open=openIds.has(post.id);
    const head=el('summary','qa-item-head');
    const tags=el('span','qa-tags');
    tags.append(el('span',`qa-kind ${post.kind||''}`,KINDS[post.kind]||'의견'),el('span','qa-state'));
    head.append(tags,el('b','',post.title),el('span','qa-preview',post.detail),el('span','qa-preview qa-preview-answer'),el('small','',`${post.author||'직원'} · ${day(post.createdAt)}`));
    item.append(head,el('p','',post.detail),el('div','qa-ai-reply'));
    if(post.developerAnswer?.text){const answer=el('div','qa-answer developer');answer.append(el('b','',`개발자 답변${post.developerAnswer.at?` · ${day(post.developerAnswer.at)}`:''}`),el('p','',post.developerAnswer.text));item.append(answer)}
    if(admin()){
      const answer=el('textarea','qa-answer-input');answer.placeholder='개발자 답변을 직접 입력';answer.setAttribute('aria-label','개발자 답변');
      answer.defaultValue=post.developerAnswer?.text||'';
      if(draft!=null)answer.value=draft;
      const save=button('qa-answer-save','개발자 답변 저장',async()=>{
        const text=answer.value.trim().slice(0,1500);
        if(!text)return;
        save.disabled=true;
        const ok=await mutate(next=>{const target=next.posts.find(x=>x.id===post.id);if(target)target.developerAnswer={text,at:new Date().toISOString()};answer.defaultValue=answer.value});
        if(!ok){save.disabled=false;answer.defaultValue=post.developerAnswer?.text||''}
      });
      const remove=button('qa-delete','삭제',async()=>{
        if(!confirmDelete(post.title))return;
        remove.disabled=true;
        const ok=await mutate(next=>{next.posts=next.posts.filter(x=>x.id!==post.id)});
        if(ok)openIds.delete(post.id);else remove.disabled=false;
      });
      const patch=button('qa-patch','패치노트 접수',async()=>{
        patch.disabled=true;
        const text=answer.value.trim().slice(0,1500);
        // 저장하지 않은 답변이 있으면 함께 저장한 뒤 옮깁니다.
        const ok=await mutate(next=>{const target=next.posts.find(x=>x.id===post.id);if(!target)return;const now=new Date().toISOString();if(text&&text!==target.developerAnswer?.text)target.developerAnswer={text,at:now};target.patchedAt=now});
        if(ok){openIds.delete(post.id);say(`'${post.title}'을(를) 패치노트 버그픽스에 올렸습니다.`)}
        else patch.disabled=false;
      });
      const row=el('div','qa-item-actions');row.append(save,patch,remove);
      item.append(answer,row);
    }
    updateReply(item,post);
    return item;
  }
  const aiText = post => window.MIN_WORKS_QA_AI?.state.answers[post.id]?.text || '';
  function showProgress(posts) {
    const done=posts.filter(post=>post.developerAnswer?.text).length;
    progress.textContent=posts.length?`개발자 답변완료 ${done} · 남은 의견 ${posts.length-done}`:'';
  }
  function updateReply(item,post) {
    const host=item.querySelector('.qa-ai-reply');
    const service=window.MIN_WORKS_QA_AI;
    const text=aiText(post), developer=post.developerAnswer?.text||'', pending=!!service?.state.pending.has(post.id);
    const status=developer?'done':pending?'wait':text?'ai':'wait';
    const badge=item.querySelector('.qa-state');
    badge.className=`qa-state ${status}`;
    badge.textContent=developer?'✓ 개발자 답변완료':pending?'AI 답변 작성 중':text?'AI 답변완료':'답변 대기 중';
    item.dataset.state=status;
    const preview=item.querySelector('.qa-preview-answer');
    preview.textContent=developer?`개발자: ${developer}`:text?`AI: ${text}`:'';
    preview.hidden=!preview.textContent;
    host.replaceChildren();
    if(text){const box=el('div','qa-answer');box.append(el('b','','AI 답변입니다 · Gemini · 계획은 변경될 수 있습니다'),el('p','',text));host.append(box);}
    if(pending){host.append(el('p','qa-muted','Gemini가 사용법과 업데이트 계획을 확인하고 있어요…'));return;}
    if(service?.state.errors[post.id])host.append(el('p','qa-muted',service.state.errors[post.id]));
    if(!text&&!developer){
      host.append(el('p','qa-muted','개발자 답변 대기 중'));
      if(admin()||String(post.authorId)===String(user().id))host.append(button('qa-ai-retry','Gemini 답변 요청',()=>service?.answerPost(post.id)));
    }
  }
  document.addEventListener('minworks:qa-ai',()=>{
    adoptAssistant();
    const data=read();
    cards.querySelectorAll('.qa-item').forEach(item=>{
      const post=data.posts.find(p=>p.id===item.dataset.questionId);
      if(post)updateReply(item,post);
    });
  });
  document.addEventListener('minworks:user-ready',render);
  adoptAssistant();
  render();
})();
