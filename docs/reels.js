'use strict';
// Three independent, disjoint queues. Keep only the visible cards and a
// small buffer in the document, including for the waveform previews.
window.createTaskReels = function createTaskReels({items,shuffled,tile,L}){
  const root=document.getElementById('reels');
  const toggle=document.getElementById('motion-control');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const rows=[28,-23,31].map((speed,i)=>{
    const lane=document.createElement('div'),track=document.createElement('div');
    lane.className='reel';
    lane.setAttribute('role','group');
    track.className='reel-track';
    lane.append(track);
    root.append(lane);
    return {lane,track,speed,queue:[],step:0,offset:[.12,.61,.33][i],start:0,
      hover:false,keyboard:false,drag:null,hold:0};
  });
  let paused=reduce.matches,visible=false,frame=0,previous=0;
  const mod=(i,n)=>(i%n+n)%n;
  const at=(r,i)=>r.queue[mod(r.start+i,r.queue.length)];
  const interactive=()=>!!document.querySelector('dialog[open]');
  function draw(r){
    r.track.style.transform='translate3d('+(-(1+r.offset)*r.step)+'px,0,0)';
  }
  function measure(r){
    if(!r.lane.clientWidth||!r.track.firstChild)return;
    const el=r.track.firstElementChild;
    r.step=el.getBoundingClientRect().width+parseFloat(getComputedStyle(r.track).columnGap);
    draw(r);
  }
  function fill(r){
    r.track.innerHTML=Array.from({length:9},(_,j)=>tile(at(r,j))).join('');
    r.track.children[2].tabIndex=0;
  }
  function mix(){
    const deck=shuffled(items);
    const prior=new Set([...root.querySelectorAll('.reel-tile')].map(a=>a.dataset.id));
    rows.forEach((r,i)=>{
      r.queue=shuffled(deck.filter((_,pos)=>pos%rows.length===i));
      // Keep tasks from the last draw away from the starting positions.
      if(prior.size){
        const fresh=r.queue.filter(t=>!prior.has(t.id)).slice(0,9);
        r.queue=fresh.concat(shuffled(r.queue.filter(t=>!fresh.includes(t))));
      }
      r.start=0;
      r.keyboard=false;
      fill(r);
      measure(r);
    });
  }
  // Move the window by a card at the boundary. Keeping the fractional part
  // of the translation avoids a jump even when the device width changes.
  function advance(r,px){
    if(!r.step)return;
    r.offset+=px/r.step;
    if(r.offset>=1||r.offset<0){
      const track=r.track;
      while(r.offset>=1){
        r.start=mod(r.start+1,r.queue.length);
        track.firstElementChild.remove();
        track.insertAdjacentHTML('beforeend',tile(at(r,track.children.length)));
        r.offset--;
      }
      while(r.offset<0){
        r.start=mod(r.start-1,r.queue.length);
        track.lastElementChild.remove();
        track.insertAdjacentHTML('afterbegin',tile(at(r,0)));
        r.offset++;
      }
      track.querySelector('[tabindex="0"]')?.setAttribute('tabindex','-1');
      track.children[2].tabIndex=0;
    }
    draw(r);
  }
  function update(){
    if(visible&&!rows[0].queue.length)mix();
    const active=visible&&!paused&&!document.hidden&&!interactive();
    if(active&&!frame){previous=performance.now();frame=requestAnimationFrame(tick)}
    if(!active&&frame){cancelAnimationFrame(frame);frame=0}
  }
  function tick(now){
    const dt=Math.max(0,Math.min(64,now-previous))/1000;
    previous=now;
    for(const r of rows){
      if(!r.hover&&!r.keyboard&&!r.drag&&now>r.hold)advance(r,r.speed*dt);
    }
    frame=requestAnimationFrame(tick);
  }
  function setPause(value){
    paused=value;
    const label=paused?L('Resume scrolling','继续滚动'):L('Pause scrolling','暂停滚动');
    toggle.title=label;
    toggle.setAttribute('aria-label',label);
    toggle.innerHTML=`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${paused?'M7 4L20 12L7 20Z':'M5 4H10V20H5ZM14 4H19V20H14Z'}"/></svg>`;
    update();
  }
  rows.forEach(r=>{
    const {lane,track}=r;
    new ResizeObserver(()=>measure(r)).observe(lane);
    lane.onpointerenter=e=>{if(e.pointerType==='mouse')r.hover=true};
    lane.onpointerleave=()=>{r.hover=false};
    lane.onfocusin=e=>{
      r.keyboard=e.target.matches(':focus-visible');
      if(r.keyboard&&e.target===track.children[2]&&r.step){
        r.offset=Math.max(r.offset,Math.min(.98,1.85-lane.clientWidth/r.step));
        draw(r);
      }
    };
    lane.onfocusout=()=>{r.keyboard=false};
    lane.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key)||!r.step)return;
      e.preventDefault();
      r.keyboard=true;
      const i=Array.from(track.children).indexOf(e.target);
      const dir=e.key==='ArrowRight'?1:-1;
      // Keep the keyboard selection in the viewport, including on phones.
      r.start=mod(r.start+i+dir-2,r.queue.length);
      fill(r);
      r.offset=Math.max(0,1.5-lane.clientWidth/(2*r.step));
      draw(r);
      track.children[2].focus({preventScroll:true});
    };
    let dragged=false;
    lane.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      dragged=false;
      r.drag={id:e.pointerId,origin:e.clientX,x:e.clientX};
    });
    lane.onpointermove=e=>{
      const d=r.drag;
      if(!d||d.id!==e.pointerId)return;
      if(!dragged){
        if(Math.abs(d.origin-e.clientX)<7)return;
        dragged=true;
        lane.setPointerCapture(d.id);
        lane.classList.add('dragging');
      }
      advance(r,d.x-e.clientX);
      d.x=e.clientX;
    };
    function release(e){
      if(!r.drag||r.drag.id!==e.pointerId)return;
      r.drag=null;
      lane.classList.remove('dragging');
      if(e.pointerType!=='mouse')r.hold=performance.now()+850;
    }
    window.addEventListener('pointerup',release);
    window.addEventListener('pointercancel',release);
    lane.addEventListener('click',e=>{
      if(dragged&&e.detail){e.preventDefault();e.stopPropagation()}
      dragged=false;
    },true);
    lane.addEventListener('wheel',e=>{
      if(e.ctrlKey||Math.abs(e.deltaX)<=Math.abs(e.deltaY))return;
      e.preventDefault();advance(r,e.deltaX);
      r.hold=performance.now()+800;
    },{passive:false});
  });
  const observer=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    update();
  });
  observer.observe(root);
  const dialogs=new MutationObserver(update);
  document.querySelectorAll('dialog').forEach(d=>dialogs.observe(d,{attributes:true,attributeFilter:['open']}));
  document.addEventListener('visibilitychange',update);
  reduce.addEventListener('change',e=>setPause(e.matches));
  toggle.onclick=()=>setPause(!paused);
  document.getElementById('remix').onclick=()=>{
    mix();
    if(!reduce.matches)root.animate([{opacity:.45},{opacity:1}],{duration:270});
    if(root.getBoundingClientRect().top<0)root.scrollIntoView({block:'start',behavior:'instant'});
  };
  function localize(){
    rows.forEach((r,i)=>{
      r.lane.setAttribute('aria-label',L('Row '+(i+1)+'. Browse with left and right arrows.','第 '+(i+1)+' 行，使用左右方向键浏览题目'));
      if(r.queue.length)fill(r);
    });
    setPause(paused);
  }
  localize();
  if(root.getClientRects().length)mix();
  return localize;
};
