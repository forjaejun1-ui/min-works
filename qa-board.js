/* Employee Q&A is stored with company state. Gemini answers require the private Worker route.
   첫 화면에는 의견 카드만 두고, 의견 등록·Gemini 질문·업데이트 계획은 버튼을 누르면 창으로 엽니다. */
(() => {
  const KEY = 'minWorksQaBoardV1';
  const board = document.getElementById('qaBoard');
  if (!board) return;
  const KINDS = {bug:'버그',request:'개선',question:'질문'};
  const PLAN_STATUS = {planned:'예정',working:'진행 중',done:'완료',none:'계획 없음'};
  const admin = () => window.MIN_WORKS_USER?.role === 'admin';
  const user = () => window.MIN_WORKS_USER || {};
  const newId = () => crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`;
  const day = value => String(value||'').slice(0,10);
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

  /* 업데이트 계획 창(관리자) */
  const planForm = el('form','qa-form');
  const planTitle=el('input'); planTitle.id='qaPlanTitle'; planTitle.required=true; planTitle.maxLength=100; planTitle.placeholder='예: 사진 갱신 속도 개선';
  const planStatus=el('select'); planStatus.id='qaPlanStatus';
  [['planned','예정'],['working','진행 중'],['done','완료'],['none','현재 계획 없음']].forEach(([value,label])=>planStatus.add(new Option(label,value)));
  const planDetail=el('textarea'); planDetail.id='qaPlanDetail'; planDetail.maxLength=500; planDetail.placeholder='직원에게 보여줄 설명';
  const planSubmit=el('button','', '계획 저장'); planSubmit.type='submit';
  const planList=el('div','qa-plan-list');
  let editingId = '';
  const resetPlan = () => { editingId=''; planForm.reset(); planSubmit.textContent='계획 저장'; };
  planForm.append(labelFor('항목',planTitle),planTitle,labelFor('상태',planStatus),planStatus,labelFor('설명',planDetail),planDetail,planSubmit);
  const planDialog = makeDialog('다음 업데이트·수정 계획', el('p','qa-dialog-note','Gemini 답변의 참고 자료입니다. 직원에게 공개할 내용만 적고, 개인정보나 계약 내용은 적지 마세요.'), planList, planForm);
  planForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (planSubmit.disabled || !planForm.reportValidity()) return;
    planSubmit.disabled = true;
    const value={id:editingId||newId(),title:planTitle.value.trim(),status:planStatus.value,detail:planDetail.value.trim(),updatedAt:new Date().toISOString()};
    const ok = await mutate(next=>{const index=next.plans.findIndex(item=>item.id===value.id);if(index>=0)next.plans[index]=value;else next.plans.unshift(value)});
    planSubmit.disabled = false;
    if (ok) resetPlan();
  });
  function renderPlans(plans) {
    planList.replaceChildren();
    if (!plans.length) planList.append(el('p','qa-muted','등록된 계획이 없습니다.'));
    plans.forEach(plan => {
      const row=el('article');
      const text=el('div');
      text.append(el('b','',PLAN_STATUS[plan.status]||plan.status),el('span','',`${plan.title}${plan.detail?` · ${plan.detail}`:''}`));
      const edit=button('qa-plan-edit','수정',()=>{editingId=plan.id;planTitle.value=plan.title;planStatus.value=plan.status;planDetail.value=plan.detail||'';planSubmit.textContent='변경 저장';planTitle.focus()});
      const remove=button('qa-plan-edit qa-plan-delete','삭제',async()=>{
        if(!confirmDelete(plan.title))return;
        remove.disabled=true;
        const ok=await mutate(next=>{next.plans=next.plans.filter(item=>item.id!==plan.id)});
        if(!ok)remove.disabled=false;
        else if(editingId===plan.id)resetPlan();
      });
      row.append(text,edit,remove);
      planList.append(row);
    });
  }

  /* 첫 화면: 버튼 줄과 의견 카드 */
  const count = el('h3');
  const progress = el('span','qa-progress');
  const planButton = button('qa-bar-button','업데이트 계획',()=>planDialog.showModal());
  const bar = el('div','qa-bar');
  const barTitle = el('div'); barTitle.append(count,progress);
  const actions = el('div','qa-bar-actions');
  actions.append(button('qa-bar-button primary','+ 의견 등록',()=>postDialog.showModal()));
  actions.append(geminiButton,planButton);
  bar.append(barTitle,actions);
  const cards = el('div','qa-cards');
  board.replaceChildren(bar,cards);

  function render() {
    const data = read();
    // 펼친 카드와 쓰던 답변이 다시 그리면서 사라지지 않게 옮겨 둡니다.
    cards.querySelectorAll('.qa-item').forEach(item => openIds[item.open?'add':'delete'](item.dataset.questionId));
    const drafts = new Map();
    cards.querySelectorAll('.qa-answer-input').forEach(input => { if (input.value !== input.defaultValue) drafts.set(input.closest('.qa-item').dataset.questionId, input.value); });
    count.textContent=`등록된 의견 ${data.posts.length}건`;
    planButton.hidden=!admin();
    planButton.textContent=`업데이트 계획 ${data.plans.length}`;
    if (!admin() && planDialog.open) planDialog.close();
    renderPlans(data.plans);
    cards.replaceChildren();
    if (!data.posts.length) cards.append(el('p','', '아직 등록된 의견이 없습니다.'));
    data.posts.forEach(post => cards.append(makeCard(post, drafts.get(post.id))));
    showProgress(data.posts);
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
      const row=el('div','qa-item-actions');row.append(save,remove);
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
