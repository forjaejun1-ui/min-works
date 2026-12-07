/* 내 서명 (v121)
   - 설정 > 내 서명에서 손가락·펜·마우스로 개인 서명을 그려 저장합니다.
   - 저장 위치: 이 기기 브라우저(로그인 계정별). 회사 서버로 보내지 않습니다.
   - 현장서류(위험성평가표·작업허가서·교육서류·TBM 일지)에서 이름 칸에 내 이름이 들어가면
     옆의 (서명)/(인) 자리에 저장한 서명을 자동으로 넣습니다. */
(()=>{'use strict';
const KEY_PREFIX='minWorksMySignatureV1:';
const STYLE_ID='mwMySignStyleV1';
const user=()=>window.MIN_WORKS_USER||null;
const userKey=()=>{const u=user();return u?KEY_PREFIX+(u.id||u.role||'me'):''};
const norm=s=>String(s||'').replace(/\s+/g,'');
function load(){const k=userKey();if(!k)return null;try{const v=JSON.parse(localStorage.getItem(k)||'null');return v&&typeof v.img==='string'&&v.img.startsWith('data:image/png')?v:null}catch{return null}}
function store(v){const k=userKey();if(!k)return false;try{if(v)localStorage.setItem(k,JSON.stringify(v));else localStorage.removeItem(k);return true}catch{return false}}
function toast(m){const t=document.getElementById('toast');if(!t)return;t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2200)}
function defaultName(){const u=user();return u&&u.role!=='admin'?String(u.name||'').trim():''}
function current(){const v=load();if(!v)return null;const name=norm(v.name||defaultName());return name.length>=2&&v.auto!==false?{img:v.img,name}:null}
function matches(text,name){const t=norm(text);return !!t&&!!name&&t.includes(name)}

/* ───────── 서명판 (전체화면) ───────── */
const PAD_CSS=`
.mw-sign-overlay{position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;width:100%;height:100%;height:100dvh;background:#f3f4f1;color:#16181b;font-family:Pretendard,"Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif;overscroll-behavior:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;box-sizing:border-box;padding:max(10px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left))}
.mw-sign-overlay *{box-sizing:border-box}
.mw-sign-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px}
.mw-sign-no{font-size:19px;font-weight:800;white-space:nowrap}
.mw-sign-name{display:flex;align-items:center;gap:6px;flex:1 1 180px;min-width:0;font-size:14px;font-weight:700}
.mw-sign-name input{flex:1;min-width:0;height:44px;border:1.5px solid #b9c1ad;border-radius:10px;padding:0 12px;font:inherit;font-size:18px;font-weight:700;background:#fff;color:#111;-webkit-user-select:text;user-select:text}
.mw-sign-x{height:44px;min-width:64px;border:1px solid #c8cdd4;border-radius:10px;background:#fff;font:inherit;font-size:15px;font-weight:700;color:#444}
.mw-sign-pad{position:relative;flex:1 1 auto;min-height:140px;border:2px solid #9fb07f;border-radius:14px;background:#fff;overflow:hidden;touch-action:none}
.mw-sign-pad canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:crosshair}
.mw-sign-guide{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);text-align:center;color:#b3b9ae;font-size:20px;font-weight:700;pointer-events:none;padding:0 12px}
.mw-sign-line{position:absolute;left:8%;right:8%;bottom:24%;border-bottom:2px dashed #d5dacd;pointer-events:none}
.mw-sign-msg{min-height:22px;margin-top:6px;text-align:center;font-size:14px;font-weight:700;color:#b42318}
.mw-sign-actions{display:flex;gap:8px}
.mw-sign-actions button{flex:1;min-width:0;height:54px;padding:0 6px;white-space:nowrap;border-radius:12px;border:1px solid #c8cdd4;background:#fff;font:inherit;font-size:16px;font-weight:800;color:#333}
.mw-sign-actions [data-act=save]{background:#5e782e;border-color:#5e782e;color:#fff}
@media (orientation:landscape) and (max-height:520px){.mw-sign-top{margin-bottom:6px;flex-wrap:nowrap}.mw-sign-name input,.mw-sign-x{height:38px}.mw-sign-actions button{height:44px;font-size:15px}.mw-sign-msg{min-height:16px;margin-top:3px;font-size:12px}}`;
function openPad({title,name,onSave}){
 if(!document.getElementById('mwMySignPadStyle')){const st=document.createElement('style');st.id='mwMySignPadStyle';st.textContent=PAD_CSS;document.head.append(st)}
 const root=document.createElement('div');root.className='mw-sign-overlay';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label',title);
 root.innerHTML=`<div class="mw-sign-top"><div class="mw-sign-no"></div><label class="mw-sign-name"><span>서류 속 이름</span><input type="text" autocomplete="off" enterkeyhint="done" placeholder="예: 홍길동"></label><button type="button" class="mw-sign-x">닫기</button></div><div class="mw-sign-pad"><div class="mw-sign-line"></div><div class="mw-sign-guide">여기에 서명해 주세요</div><canvas></canvas></div><div class="mw-sign-msg" aria-live="polite"></div><div class="mw-sign-actions"><button type="button" data-act="clear">다시 쓰기</button><button type="button" data-act="save">서명 저장</button></div>`;
 const q=s=>root.querySelector(s),pad=q('.mw-sign-pad'),cv=q('canvas'),ctx=cv.getContext('2d'),guide=q('.mw-sign-guide'),msg=q('.mw-sign-msg'),nameInput=q('.mw-sign-name input');
 q('.mw-sign-no').textContent=title;nameInput.value=name||'';
 let strokes=[],cur=null,active=null,frame={w:0,h:0},dpr=1;
 const lw=()=>Math.max(2.6,Math.min(5,Math.min(frame.w,frame.h)/70));
 const map=s=>{const sc=Math.min(frame.w/s.w,frame.h/s.h),ox=(frame.w-s.w*sc)/2,oy=(frame.h-s.h*sc)/2;return{pts:s.pts.map(p=>[p[0]*sc+ox,p[1]*sc+oy]),lw:s.lw*sc}};
 function path(c,pts,w){c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.strokeStyle='#111';c.fillStyle='#111';if(pts.length===1){c.beginPath();c.arc(pts[0][0],pts[0][1],w/2,0,Math.PI*2);c.fill();return}c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length-1;i++)c.quadraticCurveTo(pts[i][0],pts[i][1],(pts[i][0]+pts[i+1][0])/2,(pts[i][1]+pts[i+1][1])/2);const l=pts[pts.length-1];c.lineTo(l[0],l[1]);c.stroke()}
 function redraw(){ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);ctx.setTransform(dpr,0,0,dpr,0,0);strokes.forEach(s=>{const m=map(s);path(ctx,m.pts,m.lw)});guide.style.display=strokes.length?'none':''}
 function fit(){const r=pad.getBoundingClientRect(),w=Math.max(1,Math.round(r.width)),h=Math.max(1,Math.round(r.height)),d=Math.min(3,window.devicePixelRatio||1);if(w===frame.w&&h===frame.h&&d===dpr)return;frame={w,h};dpr=d;cv.width=Math.round(w*d);cv.height=Math.round(h*d);redraw()}
 const pt=(x,y)=>{const r=cv.getBoundingClientRect();return[x-r.left,y-r.top]};
 function start(p,pr){cur={w:frame.w,h:frame.h,lw:lw()*(pr?Math.max(.75,Math.min(1.25,pr*1.6)):1),pts:[p]};strokes.push(cur);guide.style.display='none';msg.textContent='';path(ctx,cur.pts,cur.lw)}
 function extend(p){if(!cur)return;const a=cur.pts,l=a[a.length-1];if(Math.abs(l[0]-p[0])<.6&&Math.abs(l[1]-p[1])<.6)return;a.push(p);const n=a.length;ctx.lineWidth=cur.lw;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#111';ctx.beginPath();if(n===2){ctx.moveTo(a[0][0],a[0][1]);ctx.lineTo((a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2)}else{const x=a[n-3],y=a[n-2],z=a[n-1];ctx.moveTo((x[0]+y[0])/2,(x[1]+y[1])/2);ctx.quadraticCurveTo(y[0],y[1],(y[0]+z[0])/2,(y[1]+z[1])/2)}ctx.stroke()}
 function end(){if(cur){cur=null;redraw()}}
 if(window.PointerEvent){
  cv.addEventListener('pointerdown',e=>{if(active!==null||(e.pointerType==='mouse'&&e.button!==0))return;e.preventDefault();active=e.pointerId;try{cv.setPointerCapture(e.pointerId)}catch{}start(pt(e.clientX,e.clientY),e.pointerType==='pen'?e.pressure:0)});
  cv.addEventListener('pointermove',e=>{if(e.pointerId!==active)return;e.preventDefault();const list=(typeof e.getCoalescedEvents==='function'&&e.getCoalescedEvents())||[];(list.length?list:[e]).forEach(v=>extend(pt(v.clientX,v.clientY)))});
  const up=e=>{if(e.pointerId!==active)return;active=null;end()};['pointerup','pointercancel','lostpointercapture'].forEach(t=>cv.addEventListener(t,up));
 }else{
  cv.addEventListener('touchstart',e=>{e.preventDefault();if(cur)return;const t=e.changedTouches[0];active=t.identifier;start(pt(t.clientX,t.clientY),0)},{passive:false});
  cv.addEventListener('touchmove',e=>{e.preventDefault();[...e.changedTouches].forEach(t=>{if(t.identifier===active)extend(pt(t.clientX,t.clientY))})},{passive:false});
  const te=e=>{[...e.changedTouches].forEach(t=>{if(t.identifier===active){active=null;end()}})};cv.addEventListener('touchend',te);cv.addEventListener('touchcancel',te);
  let down=false;cv.addEventListener('mousedown',e=>{down=true;start(pt(e.clientX,e.clientY),0)});window.addEventListener('mousemove',e=>{if(down)extend(pt(e.clientX,e.clientY))});window.addEventListener('mouseup',()=>{if(down){down=false;end()}});
 }
 function exportPng(){const ms=strokes.map(map);let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;ms.forEach(m=>m.pts.forEach(p=>{x0=Math.min(x0,p[0]-m.lw);y0=Math.min(y0,p[1]-m.lw);x1=Math.max(x1,p[0]+m.lw);y1=Math.max(y1,p[1]+m.lw)}));const bw=Math.max(1,x1-x0),bh=Math.max(1,y1-y0),sc=Math.min(140/bh,480/bw,2),pd=4,out=document.createElement('canvas');out.width=Math.ceil(bw*sc)+pd*2;out.height=Math.ceil(bh*sc)+pd*2;const c=out.getContext('2d');c.translate(pd,pd);c.scale(sc,sc);c.translate(-x0,-y0);ms.forEach(m=>path(c,m.pts,Math.max(m.lw,2.2/sc)));return out.toDataURL('image/png')}
 const ro=window.ResizeObserver?new ResizeObserver(fit):null,onResize=()=>fit();
 const saved=document.body.style.overflow;
 function close(){ro?.disconnect();window.removeEventListener('resize',onResize);root.remove();document.body.style.overflow=saved}
 q('.mw-sign-x').onclick=close;q('[data-act=clear]').onclick=()=>{strokes=[];redraw();msg.textContent=''};
 q('[data-act=save]').onclick=()=>{const n=nameInput.value.trim();if(norm(n).length<2){msg.textContent='서류에 적히는 내 이름을 2자 이상 입력해 주세요.';nameInput.focus();return}if(!strokes.length){msg.textContent='서명칸에 서명해 주세요.';return}if(onSave(exportPng(),n)!==false)close();else msg.textContent='이 기기 저장공간이 부족해 저장하지 못했습니다.'};
 nameInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();nameInput.blur()}});
 root.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
 document.body.append(root);document.body.style.overflow='hidden';ro?.observe(pad);window.addEventListener('resize',onResize);fit();root.tabIndex=-1;root.focus({preventScroll:true});
}

/* ───────── 설정 > 내 서명 화면 ───────── */
const SETTINGS_CSS=`
.settings-group .my-sign-preview{display:flex;align-items:center;justify-content:center;min-height:120px;margin:4px 20px 8px;border:1.5px dashed #c9d2bb;border-radius:12px;background:#fff;color:#8a8d87;font-size:13px;font-weight:600}
.my-sign-preview img{max-width:80%;max-height:100px}
.my-sign-name{min-width:0;width:150px;height:38px;border:1px solid var(--line,#d9ddd3);border-radius:9px;padding:0 10px;font:inherit;font-weight:700}
.my-sign-actions{display:flex;gap:8px;padding:12px 20px 4px}
.my-sign-actions button{flex:1;min-height:44px;border-radius:10px;border:1px solid var(--line,#d9ddd3);background:#fff;font:inherit;font-weight:800}
.my-sign-actions .my-sign-draw{background:var(--accent,#5e782e);border-color:var(--accent,#5e782e);color:#fff}
.my-sign-actions .my-sign-delete{flex:0 0 auto;padding:0 14px;color:#b42318;border-color:#f0c4bf}
.settings-group .my-sign-note{margin:8px 20px 16px;color:#7b8075;font-size:12px;line-height:1.5}
@media(max-width:600px){.my-sign-preview,.my-sign-note{margin-left:15px;margin-right:15px}.my-sign-actions{padding-left:15px;padding-right:15px}.my-sign-name{width:130px}}`;
{const st=document.createElement('style');st.textContent=SETTINGS_CSS;document.head.append(st)}
function renderSettings(){
 const body=document.getElementById('mySignatureBody');if(!body)return;
 const u=user(),v=load();
 if(!u){body.innerHTML='<p class="my-sign-note">로그인 후 사용할 수 있어요.</p>';return}
 const name=(v&&v.name)||defaultName();
 body.innerHTML=`<div class="my-sign-preview">${v?'<img alt="저장된 내 서명">':'<span>아직 저장된 서명이 없어요</span>'}</div>
<div class="setting-row"><div><b>서류 속 내 이름</b><small>이 이름이 적힌 서명란에 서명이 들어가요</small></div><input type="text" class="my-sign-name" maxlength="20" placeholder="예: 홍길동"></div>
<label class="setting-row switch-row"><div><b>서류에 자동으로 넣기</b><small>위험성평가표 · 작업허가서 · 교육서류 · TBM 일지</small></div><input type="checkbox" class="my-sign-auto"><i></i></label>
<div class="my-sign-actions"><button type="button" class="my-sign-draw">${v?'서명 다시 그리기':'서명 그리기'}</button>${v?'<button type="button" class="my-sign-delete">서명 삭제</button>':''}</div>
<p class="my-sign-note">서명은 이 기기의 이 계정에만 저장되고 회사 서버로 보내지 않아요. 다른 휴대폰이나 PC에서도 쓰려면 그 기기에서 한 번 더 저장해 주세요.</p>`;
 if(v)body.querySelector('.my-sign-preview img').src=v.img;
 const nameInput=body.querySelector('.my-sign-name'),auto=body.querySelector('.my-sign-auto');
 nameInput.value=name;auto.checked=!v||v.auto!==false;auto.disabled=!v;nameInput.disabled=!v;
 nameInput.addEventListener('change',()=>{const cur=load();if(!cur)return;const n=nameInput.value.trim();if(norm(n).length<2){nameInput.value=cur.name||'';return}cur.name=n;store(cur);refreshAll()});
 auto.addEventListener('change',()=>{const cur=load();if(!cur)return;cur.auto=auto.checked;store(cur);refreshAll()});
 body.querySelector('.my-sign-draw').onclick=()=>openPad({title:'내 서명',name:nameInput.value.trim()||defaultName(),onSave:(img,n)=>{const prev=load();const ok=store({img,name:n,auto:prev?prev.auto!==false:true,updatedAt:Date.now()});if(ok){renderSettings();refreshAll();toast('내 서명을 저장했어요.')}return ok}});
 body.querySelector('.my-sign-delete')?.addEventListener('click',()=>{if(!confirm('저장된 내 서명을 삭제할까요?'))return;store(null);renderSettings();refreshAll()});
}

/* ───────── 서류에 자동으로 넣기 ───────── */
const DOC_CSS=`
.mw-mysign-host{position:relative!important}
.mw-mysign-img{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);height:2.7em;max-height:34px;width:auto;max-width:96px;object-fit:contain;pointer-events:none;z-index:2}
td.mw-mysign-host>.mw-mysign-img{max-height:90%;height:2.4em}
.signline .mw-mysign-img{left:auto;right:-3px;transform:translateY(-50%);height:2.4em;max-width:72px}
@media print{.mw-mysign-img{-webkit-print-color-adjust:exact;print-color-adjust:exact}}`;
function nameOf(el){if(!el)return'';return el.matches('input,select,textarea')?el.value:el.textContent}
/* 서류마다 "이름 자리 → 서명 자리" 짝을 찾습니다. */
function slots(doc){
 const out=[];
 // 위험성평가표: 결재란 (이름 선택/입력 + (서명))
 doc.querySelectorAll('.signline').forEach(line=>{const mark=line.querySelector('.sign');if(mark)out.push([line.querySelector('select,input,.common-value'),mark])});
 // 위험성평가표: 실행·점검 담당자 + (인)
 doc.querySelectorAll('td.sign').forEach(td=>{const prev=td.previousElementSibling;if(prev)out.push([prev.querySelector('input,select,.common-value')||prev,td])});
 // 작업허가서·교육서류: 이름 입력 + (서명)
 doc.querySelectorAll('.signcell').forEach(cell=>{const mark=cell.querySelector('small');if(mark)out.push([cell.querySelector('[data-key]'),mark])});
 return out;
}
function applyDoc(doc){
 if(!doc||!doc.body)return;
 const sig=current();
 if(sig&&!doc.getElementById(STYLE_ID)){const st=doc.createElement('style');st.id=STYLE_ID;st.textContent=DOC_CSS;doc.head.append(st)}
 for(const [src,mark] of slots(doc)){
  const want=!!sig&&matches(nameOf(src),sig.name);
  let img=mark.querySelector(':scope>.mw-mysign-img');
  if(want){
   if(!img){img=doc.createElement('img');img.className='mw-mysign-img';img.alt='서명';mark.classList.add('mw-mysign-host');mark.append(img)}
   if(img.getAttribute('src')!==sig.img)img.src=sig.img;
  }else if(img){img.remove();mark.classList.remove('mw-mysign-host')}
 }
 // TBM 일지: 참석자 명단에 내 이름이 있고 서명칸이 비어 있으면 채움
 const tbm=doc.defaultView?.MIN_WORKS_TBM_TOOL;
 if(sig&&tbm?.applyMySignature)tbm.applyMySignature(sig.name,sig.img);
}
const watched=new WeakSet();
function watchFrame(frame){
 let doc;try{doc=frame.contentDocument}catch{return}
 if(!doc||!doc.body||watched.has(doc))return;
 watched.add(doc);
 let t=0;const later=()=>{clearTimeout(t);t=setTimeout(()=>applyDoc(doc),120)};
 new MutationObserver(muts=>{if(muts.some(m=>[...m.addedNodes,...m.removedNodes].some(n=>!(n.classList&&n.classList.contains('mw-mysign-img')))))later()}).observe(doc.body,{childList:true,subtree:true});
 doc.addEventListener('input',later,true);doc.addEventListener('change',later,true);
 doc.defaultView?.addEventListener('beforeprint',()=>applyDoc(doc));
 applyDoc(doc);
}
function scanFrames(){document.querySelectorAll('iframe').forEach(f=>{if(!f.dataset.mySignBound){f.dataset.mySignBound='1';f.addEventListener('load',()=>watchFrame(f))}watchFrame(f)})}
function refreshAll(){document.querySelectorAll('iframe').forEach(f=>{try{applyDoc(f.contentDocument)}catch{}})}
let scanTimer=0;
new MutationObserver(()=>{clearTimeout(scanTimer);scanTimer=setTimeout(scanFrames,150)}).observe(document.body,{childList:true,subtree:true});
document.addEventListener('minworks:user-ready',()=>{renderSettings();refreshAll()});
window.addEventListener('storage',e=>{if(e.key&&e.key.startsWith(KEY_PREFIX)){renderSettings();refreshAll()}});
window.MIN_WORKS_MY_SIGNATURE={current,openSettings:renderSettings,refresh:refreshAll};
renderSettings();scanFrames();
})();
