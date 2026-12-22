/* 스크롤 막대를 가는 선 + 짧은 둥근 손잡이로 그립니다(모양은 scroll-line.css).
   - 스크롤은 브라우저가 하던 그대로이고, 투명하게 비워 둔 막대 자리 위에 선과 손잡이만 얹습니다.
   - 스크롤이 생기는 곳을 스스로 찾으므로 새 화면을 만들어도 따로 연결할 필요가 없습니다.
   - 같은 사이트의 안쪽 화면(iframe)에도 이 파일을 넣어 같은 모양이 되게 합니다. */
(() => {
  'use strict';
  if(window.MIN_WORKS_SCROLL_LINE)return;
  window.MIN_WORKS_SCROLL_LINE=true;
  if(!matchMedia('(hover:hover) and (pointer:fine)').matches||!CSS.supports('selector(::-webkit-scrollbar)'))return;
  const here=document.currentScript?.src||'',root=document.scrollingElement||document.documentElement;
  const bars=new Map(),AXES=['y','x'];
  const GRIP=28,GAP=2;
  const scrolls=value=>value==='auto'||value==='scroll';
  const viewport=()=>({left:0,top:0,right:root.clientWidth+(innerWidth-root.clientWidth),bottom:innerHeight});

  /* 막대를 어디에 붙일지: 창(팝업) 안이면 그 창에, 아니면 화면에 붙입니다. */
  function hostOf(box){
    if(box===root)return document.body;
    for(let el=box.parentElement;el&&el!==document.body;el=el.parentElement)
      if(el.matches('dialog[open]')||getComputedStyle(el).position==='fixed')return el;
    return document.body;
  }
  function add(box,axis){
    const bar=document.createElement('div'),grip=document.createElement('i'),host=hostOf(box);
    bar.className='scroll-line '+axis+(host===document.body?' on-page':'');bar.setAttribute('aria-hidden','true');bar.append(grip);
    if(host===document.body&&box!==root){const own=getComputedStyle(box);if(own.position==='fixed')bar.style.zIndex=(parseInt(own.zIndex)||0)+1}
    const line={bar,grip,host,axis,box,hold:0};
    const at=event=>axis==='y'?event.clientY:event.clientX,start=el=>{const r=el.getBoundingClientRect();return axis==='y'?r.top:r.left};
    const drag=event=>{
      const {room,travel}=line;if(travel<=0)return;
      const next=(at(event)-start(bar)-line.hold)/travel*room;
      box.scrollTo({[axis==='y'?'top':'left']:next,behavior:'instant'});
    };
    bar.addEventListener('pointerdown',event=>{
      if(event.button)return;
      event.preventDefault();event.stopPropagation();
      line.hold=event.target===grip?at(event)-start(grip):line.size/2;
      bar.setPointerCapture(event.pointerId);bar.classList.add('drag');drag(event);
    });
    bar.addEventListener('pointermove',event=>{if(bar.classList.contains('drag'))drag(event)});
    for(const name of ['pointerup','pointercancel'])bar.addEventListener(name,()=>bar.classList.remove('drag'));
    bar.addEventListener('click',event=>event.stopPropagation());
    if(box!==root)bar.addEventListener('wheel',event=>{event.preventDefault();box.scrollBy({top:event.deltaY,left:event.deltaX,behavior:'instant'})},{passive:false});
    host.append(bar);
    return line;
  }
  function place(line){
    const {bar,grip,box,axis,host}=line,y=axis==='y',page=box===root;
    const room=y?box.scrollHeight-box.clientHeight:box.scrollWidth-box.clientWidth;
    const locked=page&&[document.documentElement,document.body].some(el=>['hidden','clip'].includes(getComputedStyle(el)[y?'overflowY':'overflowX']));
    const r=page?viewport():box.getBoundingClientRect(),zoom=page?1:box.currentCSSZoom||1;
    let shown=room>1&&!locked&&(page||r.right-r.left>0&&r.bottom-r.top>0&&getComputedStyle(box).visibility!=='hidden');
    let left,top,length;
    if(shown){
      const inL=page?0:box.clientLeft*zoom,inT=page?0:box.clientTop*zoom;
      if(y){
        length=(page?innerHeight:box.clientHeight*zoom)-GAP*2;top=r.top+inT+GAP;
        const gutter=(box.offsetWidth-box.clientWidth)*zoom-inL*2;
        left=box.id==='sideNav'?(r.right+box.closest('.sidebar').getBoundingClientRect().right)/2-7:page?innerWidth-14:r.left+inL+box.clientWidth*zoom+Math.max(0,gutter-14)/2;
        if(!page&&gutter<=0&&box.id!=='sideNav')left=r.right-14;
      }else{
        length=(page?root.clientWidth:box.clientWidth*zoom)-GAP*2;left=r.left+inL+GAP;
        top=page?innerHeight-14:r.top+inT+box.clientHeight*zoom+Math.max(0,(box.offsetHeight-box.clientHeight)*zoom-inT*2-14)/2;
      }
      shown=length>24;
    }
    if(shown&&!page){
      // 바깥 상자에 가려진 만큼 막대도 잘라서 보여 줍니다.
      const w=y?14:length,h=y?length:14;let L=left,T=top,R=left+w,B=top+h;
      for(let el=box.parentElement;el&&el!==host&&el!==document.body&&el!==root;el=el.parentElement){
        const style=getComputedStyle(el);if(style.overflowX==='visible'&&style.overflowY==='visible')continue;
        if(el===box.closest('.sidebar'))continue;
        const c=el.getBoundingClientRect();L=Math.max(L,c.left);T=Math.max(T,c.top);R=Math.min(R,c.right);B=Math.min(B,c.bottom);
      }
      if(R-L<4||B-T<4)shown=false;
      else bar.style.clipPath=L>left||T>top||R<left+w||B<top+h?`inset(${T-top}px ${left+w-R}px ${top+h-B}px ${L-left}px)`:'';
    }
    bar.hidden=!shown;
    if(!shown)return;
    let scale=1;
    if(host!==document.body){
      const h=host.getBoundingClientRect();scale=host.currentCSSZoom||1;
      left=(left-h.left)/scale-host.clientLeft+host.scrollLeft;top=(top-h.top)/scale-host.clientTop+host.scrollTop;
    }
    const size=Math.min(GRIP,length*.45);
    line.size=size;line.room=room;line.travel=length-size;
    bar.style.left=left+'px';bar.style.top=top+'px';bar.style[y?'height':'width']=length/scale+'px';
    grip.style[y?'height':'width']=size/scale+'px';
    const now=Math.min(1,Math.max(0,(y?box.scrollTop:box.scrollLeft)/room))*(length-size)/scale;
    grip.style.transform=y?`translateY(${now}px)`:`translateX(${now}px)`;
  }
  let frame=0;
  const draw=()=>{frame=0;bars.forEach(lines=>AXES.forEach(axis=>lines[axis]&&place(lines[axis])))};
  const later=()=>{frame||=requestAnimationFrame(draw)};

  function drop(box,axis){
    const lines=bars.get(box);lines[axis]?.bar.remove();delete lines[axis];
    if(!lines.y&&!lines.x){bars.delete(box);box.removeAttribute('data-scroll-line')}
  }
  function want(box,axis){
    if(!box.isConnected)return false;
    if(box===root)return true;
    const y=axis==='y';
    if((y?box.scrollHeight-box.clientHeight:box.scrollWidth-box.clientWidth)<2)return false;
    if(!scrolls(getComputedStyle(box)[y?'overflowY':'overflowX']))return false;
    // 일부러 막대를 숨긴 곳(가로로 미는 버튼 줄)은 그대로 둡니다.
    if(box.id!=='sideNav'&&getComputedStyle(box,'::-webkit-scrollbar').display==='none')return false;
    // 창 자체가 스크롤되는 경우는 막대를 얹을 곳이 없어 기본 막대에 같은 모양만 입힙니다.
    return !box.matches('dialog');
  }
  function scan(){
    const found=[root,...bars.keys()];
    for(const el of document.body.querySelectorAll('*'))
      if(el.clientHeight&&(el.scrollHeight-el.clientHeight>1||el.scrollWidth-el.clientWidth>1)&&!bars.has(el))found.push(el);
    for(const box of new Set(found))for(const axis of AXES){
      const line=bars.get(box)?.[axis];
      if(!want(box,axis)){if(line)drop(box,axis);continue}
      if(line&&line.bar.isConnected&&line.host===hostOf(box))continue;
      line?.bar.remove();
      const lines=bars.get(box)||{};lines[axis]=add(box,axis);bars.set(box,lines);box.setAttribute('data-scroll-line','');
      size.observe(box);
    }
    draw();
  }
  let timer=0,last=0;
  const rescan=()=>{if(timer)return;timer=setTimeout(()=>{timer=0;last=performance.now();scan()},Math.max(16,160-(performance.now()-last)))};
  const size=new ResizeObserver(rescan);

  function dress(iframe){
    let doc;try{doc=iframe.contentDocument}catch{return}
    if(!here||!doc?.head||!doc.body||doc.URL==='about:blank'||doc.querySelector('script[data-scroll-line-file]'))return;
    const css=doc.createElement('link'),js=doc.createElement('script');
    css.rel='stylesheet';css.href=here.replace('scroll-line.js','scroll-line.css');js.src=here;js.dataset.scrollLineFile='';
    doc.head.append(css,js);
  }
  function start(){
    scan();size.observe(document.body);
    addEventListener('scroll',later,{capture:true,passive:true});
    addEventListener('resize',()=>{later();rescan()});
    for(const name of ['input','toggle','transitionend','animationend'])document.addEventListener(name,rescan,true);
    document.addEventListener('load',event=>{if(event.target.tagName==='IFRAME')dress(event.target);rescan()},true);
    document.querySelectorAll('iframe').forEach(dress);
    new MutationObserver(records=>{
      if(records.some(({target,addedNodes,removedNodes,type})=>!target.closest?.('.scroll-line')&&(type!=='childList'||[...addedNodes,...removedNodes].some(node=>!node.classList?.contains('scroll-line')))))rescan();
    }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','hidden','open','style']});
    document.fonts?.ready.then(rescan);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
