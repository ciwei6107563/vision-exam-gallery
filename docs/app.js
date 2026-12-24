'use strict';
(() => {
const {kind,rev,items,scores,example}=window.EXAM;
const ale=kind==='audio', short=ale?'ALE':'VLE', cn=ale?'听觉':'视觉', name=ale?'Audio':'Vision';
const source=ale?'ciwei6107563/audio-last-exam':'vision-last-exam/vision-last-exam';
const repo='https://github.com/'+source;
const target='https://github.com/'+(SITE.privateReview?SITE.reviewRepo:source);
const raw='https://raw.githubusercontent.com/'+source+'/'+rev+'/tasks/';
const $=(q,root=document)=>root.querySelector(q), $$=(q,root=document)=>[...root.querySelectorAll(q)];
const icon=id=>ICONS[id]||'', esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=(url,label,cls='link')=>`<a class="${cls}" target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(label)}${icon('arrow-up-right')}</a>`;
const button=(key,label,glyph,cls='',extra='')=>`<button type="button" class="${cls}" data-action="${key}" ${extra}>${icon(glyph)}${label}</button>`;
const ib=(key,title,g,extra='')=>button(key,'',g,'icon',`title="${esc(title)}" aria-label="${esc(title)}" ${extra}`);
const code=x=>'<pre>'+esc(typeof x==='string'?x:JSON.stringify(x,null,2))+'</pre>';
const unique=values=>[...new Set(values)];
const domainIcons={phys:'flask-conical',med:'heart-pulse',bio:'bird',ind:'factory',geo:'mountain',trans:'car',sport:'trophy',game:'dice-5',music:'music',art:'palette',comm:'messages-square',forensics:'fingerprint',daily:'coffee'};
const domainIcon=t=>domainIcons[t.id.split('-')[0]]||'layers-3';
const modal=$('#detail'),panel=$('#panel'),preview=$('#preview'),grid=$('#grid'),q=$('#q');
const persistent={
 get(k,defaultValue){try{return JSON.parse(localStorage.getItem(short+'.'+k))??defaultValue}catch{return defaultValue}},
 set(k,v){try{localStorage.setItem(short+'.'+k,JSON.stringify(v))}catch{}}
};
const saved=new Set(persistent.get('saved',[])),seen=new Set(persistent.get('seen',[]));
const control={domain:'',mode:'',ability:'',progress:''};
let filtered=[],current=null,tab=0,asset=0,attempts=new Map(),opener=null;
const size=9;
const progress=['未查看','已查看','已收藏'];
const notes=SITE.reviewNotes||{};
if(Object.keys(notes).length)progress.push('待复核');
const domains=unique(items.map(t=>t.domain));
const modes=unique(items.map(t=>t.mode)),abilities=unique(items.flatMap(t=>t.ability));
const fmt=duration=>duration<1?Number(duration.toFixed(2))+' s':[Math.floor(duration/60),Math.floor(duration%60)].map(n=>String(n).padStart(2,'0')).join(':');
const badge=t=>t.images?t.images+' 张':fmt(t.seconds);
const typeIcon=t=>t.images?'images':ale&&t.mode==='纯音频'?'headphones':t.mode==='静帧＋音频'?'images':'video';
const filePath=(t,p)=>'media/'+t.id+'/'+p.split('/').map(encodeURIComponent).join('/');
const remotePath=(t,p)=>raw+t.id+'/'+p.split('/').map(encodeURIComponent).join('/');
const local=ale||location.protocol==='file:'||['localhost','127.0.0.1'].includes(location.hostname);
const mediaURL=(t,p)=>local?filePath(t,p):remotePath(t,p);
const sourceURL=(t,p='')=>repo+(p?'/blob/':'/tree/')+rev+'/tasks/'+t.id+(p?'/'+p:'');
const galleryURL=(t)=>'#task='+encodeURIComponent(t.id);
const title=name+'’s Last Exam';
const audioBrand='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="16" cy="16" r="13"/><path d="M1 16H8L11 11L14 22L18 8L21 19L24 16H31"/></svg>';
const logo=ale?audioBrand:'<img src="vle-icon.png" width="32" height="32" alt="">';
const scenes=(ale?[
 ['keyboard','Keyboard acoustics','Which four-letter word was typed on this keyboard?','comm-keyboard-text-002'],
 ['racket','Event counting','How many times did the player wearing the camera hit the shuttlecock?','sport-badminton-contact-001'],
 ['table','Collision dynamics','Does the cue ball keep moving after impact?','sport-billiards-motion-001']
]:[
 ['piano','Silent performance','Which keys are played in the silent piano video?','music-piano-silent-001'],
 ['keyboard','Audiovisual timing','How far out of sync are the keystrokes and the sound?','art-av-desync-001'],
 ['table','Motion prediction','Where will the balls go after each snooker shot?','sport-snooker-multicushion-001'],
 ['racket','String tension','Can you rank seven rackets by string tension?','sport-badminton-tension-001']
]).filter(s=>items.some(t=>t.id===s[3]));
const countBy=d=>items.filter(t=>!d||t.domain===d).length;
let view='benchmark',scene=0,drawn=[],pool=[];
function feature(i){
  scene=i;
  const [fig,label,question,id]=scenes[scene],t=items.find(t=>t.id===id);
  $$('#rail button').forEach((b,k)=>b.setAttribute('aria-pressed',k===i));
  $('#subject').innerHTML=`<a data-action="example" data-id="${id}" class="plate" href="${galleryURL(t)}" aria-label="${label}">${examDrawing(fig)}</a>
    <div class="question"><a href="${galleryURL(t)}" data-id="${id}" data-action="example">${question}</a>
    <a class="caption" href="${galleryURL(t)}" data-action="example" data-id="${id}">${label} · View task</a></div>`;
}
function theme(dark){
  document.documentElement.dataset.theme=dark?'dark':'light';
  $('[data-action=theme]').title=dark?'切换到浅色':'切换到深色';
  $('[data-action=theme]').setAttribute('aria-pressed',dark);
}
function moveLens(a=$('#menu [aria-current]')){
  if(!a)return;
  const lens=$('#menu span');
  lens.style.cssText=`width:${a.offsetWidth}px;height:${a.offsetHeight}px;transform:translate(${a.offsetLeft}px, ${a.offsetTop}px)`;
}
function setup(){
  document.title=title+' · '+cn+'推理题库';
  const fav=document.createElement('link');fav.rel='icon';fav.href=ale?'data:image/svg+xml,'+encodeURIComponent(audioBrand.replaceAll('currentColor','#0b57d0')):'vle-icon.png';document.head.append(fav);
  $('#brand').innerHTML=logo+'<span>'+name+'’s <br>Last Exam</span>';
  $('#footbrand').innerHTML=logo+title;
  $('#repo').href=target;$('#upstream').href=repo;
  $('#repo').title=SITE.privateReview?'私有评审仓库':'GitHub 项目';
  $$('[data-glyph]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.glyph)));
  theme(persistent.get('dark',false));
  $('.hero h1').textContent=title;
  $('#subtitle').textContent=ale?'Testing AI agents on real-world sound.':'Testing AI agents on real-world visual reasoning.';
  $('#summary').textContent=items.length+' tasks across '+domains.length+' domains, '+(ale?'from individual keystrokes to overlapping sounds in motion.':'from split-second cues to complex sequences of motion.');
  $('#taskintro').textContent=items.length+' tasks across '+domains.length+' domains. Review nine at a time, then draw a fresh set from the same selection.';
  $('#version').innerHTML=[['Project',short],['Tasks',items.length],['Domains',domains.length],['Revision',link(repo+'/tree/'+rev,rev.slice(0,7))],['Status',SITE.privateReview?'Private review':'Public']].map(([s,v])=>`<div><small>${s}</small>${v}</div>`).join('');
  $('#rail').innerHTML=scenes.map(([,label],i)=>button('scene',label,'','',`data-index="${i}"`)).join('');
  feature(0);
  $('#categories').innerHTML=['',...domains].map(d=>button('domain',`<span>${esc(d||'全部领域')}</span><span>${countBy(d)}</span>`,'','',`data-domain="${esc(d)}"`)).join('');
  $$('#menu a').forEach(a=>{
    a.onpointerenter=a.onfocus=()=>moveLens(a);
    a.onclick=e=>{if(a.hash===location.hash){e.preventDefault();route()}};
  });
  $('#menu').onpointerleave=$('#menu').onfocusout=()=>moveLens();
  document.fonts.ready.then(()=>moveLens());
  window.addEventListener('resize',()=>moveLens());
  if(matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)').matches){
    const hero=$('.hero'),haze=$('.haze');
    hero.onpointermove=e=>{
      const b=hero.getBoundingClientRect();
      haze.style.setProperty('--mx',(e.clientX-b.left)/b.width*100+'%');
      haze.style.setProperty('--my',(e.clientY-b.top)/b.height*100+'%');
      haze.classList.add('active');
    };
    hero.onpointerleave=()=>haze.classList.remove('active');
  }
  $('#filters').innerHTML=[['domain','全部领域','layers-3',domains],['mode','全部模态',ale?'audio-lines':'monitor-play',modes],['ability','全部能力','focus',abilities],['progress','浏览进度','bookmark',progress]].map(([key,label,g,values])=>
    `<label class="filter">${icon(g)}<span>${label}</span>${icon('chevron-down')}<select aria-label="${label}" id="${key}"><option value="">${label}</option>${values.map(s=>`<option>${esc(s)}</option>`).join('')}</select></label>`).join('');
  $$('#filters select').forEach(el=>el.onchange=()=>{control[el.id]=el.value;render(true)});
  q.oninput=()=>render(true);
  initPages();render(true);syncHash();
}
function overview(){
  const d=control.domain, group=items.filter(t=>!d||d===t.domain),first=group[0];
  const fig=scenes.find(s=>group.some(t=>t.id===s[3]));
  const t=fig?group.find(t=>t.id===fig[3]):first;
  const thumb=fig?examDrawing(fig[0],true):(!ale||COVERS[t.id]?`<img alt="" src="thumbs/${t.id}.webp">`:waves(t));
  $('#overview').innerHTML=`<div><h2>${esc(d||'All tasks')}</h2>
    <p>${group.length} 道任务，涵盖${esc(unique(group.map(t=>t.mode)).join('、'))}。</p>
    <p>点开缩略图，先看原题和模型收到的材料，试答后可核对参考答案、判分依据和评测记录。</p>
    <a data-action="example" data-id="${t.id}" href="${galleryURL(t)}" class="link">示例 · ${esc(t.title)}${icon('arrow-up-right')}</a></div>
    <a data-action="example" data-id="${t.id}" href="${galleryURL(t)}" class="mini" aria-label="示例 · ${esc(t.title)}">${thumb}</a>`;
  $$('#categories button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.domain===d));
}
function route(){
  const key=location.hash.slice(1);
  view=['tasks','guidelines','leaderboard','contribute'].includes(key)?key:'benchmark';
  document.body.dataset.view=view;
  for(const el of $$('#benchmark,.view,#tasks'))el.hidden=el.id!==view&&!(view==='benchmark'&&el.id==='tasks');
  $$('#menu a').forEach(a=>{
    if(a.hash==='#'+view){
      a.setAttribute('aria-current','page');
      $('#menu').scrollLeft=a.offsetLeft-$('#menu').clientWidth/2+a.offsetWidth/2;
    }else a.removeAttribute('aria-current');
  });
  moveLens();
  if(view==='tasks')overview();
  if(view==='benchmark'&&(q.value||Object.values(control).some(Boolean)))reset();
  document.title=title+' · '+$('#menu [aria-current]').textContent;
  window.scrollTo({top:0,behavior:'instant'});
}
function initPages(){
  const sample=items.find(t=>t.id===example);
  const specs=ale?[
    ['Starting files','Two eight-second recordings of the same coffee grinder.'],
    ['The work','Identify which recording begins with more whole beans in the hopper.'],
    ['Deliverables','A JSON answer identifying the first or second recording.'],
    ['Grading','Compare the chosen segment to the recorded starting load.']
  ]:[
    ['Starting files','A video of a covered dice tray with synchronized sound.'],
    ['The work','Infer which face of the die is on top after the final shake.'],
    ['Deliverables','A JSON object with a single integer from 1 through 6.'],
    ['Grading','Check the predicted value against the verified final face.']
  ];
  const rules=[
   ['Complete inputs','提供授权明确的原始材料，记录采样率、帧率或时间窗，确保模型能直接使用。'],
   ['A precise question','限定观察对象和判断范围，说明提交格式、单位、先后顺序和允许误差。'],
   ['Checkable grading','保留原始标注与可核验证据。用参考答案和错误答案分别验证评分脚本。']
  ];
  $('#contribute').innerHTML=`<h1>Contribute a task</h1>
    <p class="lead">Share a real-world ${ale?'listening':'vision'} problem with its input files, reference answer and grader.</p>
    ${button('contribute','受到启发提交新任务的PR','git-pull-request','btn btn--primary')}
    <h2>What makes a good task</h2><div class="rubric">
    <article><header>Example task · <a class="link" data-action="example" data-id="${example}" href="${galleryURL(sample)}">${esc(sample.title)}</a></header>
    ${specs.map(([s,v],i)=>`<div>${!i?'<h3>'+(ale?'Comparing coffee grinder loads':'A hidden die in a covered tray')+'</h3>':''}<b>${s}</b><p>${v}</p>${i!==2?'<span><i>'+['a','b','','c'][i]+'</i></span>':''}</div>`).join('')}</article>
    <div>${rules.map(([head,text],i)=>`<section><i>${'abc'[i]}</i><h3>${head}</h3><p>${text}</p></section>`).join('')}</div></div>
    <h2>Task files</h2><div class="inline"><a class="btn" href="example.zip" download="${example}.zip">${icon('download')}下载完整示例</a>${button('contribute','查看构造说明和微信群','files','link')}</div>`;
  $('#guidelines').innerHTML=`<h1>Review guidelines</h1><p class="lead">Explore the model inputs, check the grading evidence and suggest improvements to the benchmark.</p>
    <div class="manual"><div><a href="#tasks" class="btn btn--primary">Browse tasks</a></div>
    <div>${aboutContent()}</div></div>`;
  const dims=['Overall','微感知','超容量','超解码'];
  const stats=[['Tasks',items.length+' in '+domains.length+' domains'],['Models',scores.length||'Pending'],['Reasoning',scores[0]?.[1]||'Pending'],['Per-task runs',Object.values(RESULTS).filter(r=>r.length).length||'Pending']];
  $('#leaderboard').innerHTML=`<div class="ranking-tabs">${button('board','Entire set <small>'+items.length+' tasks</small>','','','aria-pressed="true" data-idx="0"')}${scores.length?dims.slice(1).map((s,i)=>button('board',s,'','',`aria-pressed="false" data-idx="${i+1}"`)).join(''):''}</div>
    <h1>${title} Leaderboard</h1>
    <div class="introboard"><p class="lead">${scores.length?'Comparing model pass rates across the full set and the three reasoning abilities.':'Model scores will appear here when benchmark runs are available.'}</p>
    <div class="stats">${stats.map(([s,v])=>`<div><small>${s}</small>${esc(v)}</div>`).join('')}</div></div>
    ${scores.length?`<label class="model">Model<select id="model"><option value="">All models</option>${scores.map(([m])=>`<option>${esc(m)}</option>`).join('')}</select><small>Highlight a model across charts and rankings</small></label>
    <div class="plot"><header><b>Benchmark</b><span></span></header><div class="bars"></div></div>`:''}
    <div id="record">${scoreContent()}</div>`;
  if(scores.length){
    let metric=0;
    function plot(){
      const chosen=$('#model').value;
      $$('.ranking-tabs button').forEach((b,i)=>b.setAttribute('aria-pressed',metric===i));
      $('.plot header span').textContent='Pass rate · '+dims[metric]+' (%)';
      $('.bars').innerHTML=[...scores].sort((a,b)=>b[metric+2]-a[metric+2]).map(r=>{
        const val=+r[metric+2];
        return `<button class="measure" data-model="${esc(r[0])}" aria-pressed="${r[0]===chosen}"><span>${esc(r[0])}</span><span><span style="width:${val}%"></span></span><b>${val}%</b></button>`;
      }).join('');
      $$('.measure').forEach(b=>b.onclick=()=>{$('#model').value=chosen===b.dataset.model?'':b.dataset.model;plot()});
      $$('#record tbody tr').forEach(tr=>tr.classList.toggle('marked',tr.firstChild.textContent===chosen));
    }
    $$('.ranking-tabs button').forEach((b,i)=>b.onclick=()=>{metric=i;plot()});
    $('#model').onchange=plot;plot();
  }
}
function waves(t){
  return `<svg viewBox="0 0 495 110" preserveAspectRatio="none" aria-hidden="true">${t.wave.map((y,i)=>`<rect rx="1.4" x="${i*4}" y="${55-y/2}" width="2.8" height="${y}"/>`).join('')}</svg>`;
}
function bookmark(t){
  return ib('save',saved.has(t.id)?'取消收藏':'收藏任务','bookmark',`data-id="${t.id}" aria-pressed="${saved.has(t.id)}"`);
}
function card(t,index){
  const photo=!ale||window.COVERS[t.id],sub=ale?t.ability[0]:t.mode;
  const art=photo?`<img class="frame__img" src="thumbs/${t.id}.webp" alt="" width="680" height="340" loading="${index<(innerWidth>970?6:3)?'eager':'lazy'}">`:`<div class="wavepic hue${items.indexOf(t)%4}">${waves(t)}</div>`;
  return `<article class="card" data-case="${t.id}">
    <a href="${galleryURL(t)}" data-action="open" data-id="${t.id}" aria-label="打开任务 · ${esc(t.title)}">
    <div class="cover">${art}${notes[t.id]?'<span class="reviewflag">待复核</span>':''}<span class="badge">${icon(typeIcon(t))}${badge(t)}</span>${seen.has(t.id)?'<span class="seen">'+icon('circle-check')+'已查看</span>':''}</div>
    <div class="info"><div><div class="meta">${icon(domainIcon(t))}${esc(t.domain)}<i></i>${esc(sub)}</div>
    <h2>${esc(t.title)}</h2></div>${icon('arrow-up-right')}</div></a>
    ${bookmark(t)}</article>`;
}
function match(t){
  const {domain,mode,ability,progress:p}=control;
  if((domain&&domain!==t.domain)||(mode&&mode!==t.mode)||(ability&&!t.ability.includes(ability)))return false;
  if(p==='待复核'&&!notes[t.id])return false;
  if(p===progress[0]&&seen.has(t.id)||p===progress[1]&&!seen.has(t.id)||p===progress[2]&&!saved.has(t.id))return false;
  return !q.value.trim()||[t.id,t.title,t.domain,t.mode,...t.ability,t.prompt].join(' ').toLowerCase().includes(q.value.trim().toLowerCase());
}
function shuffled(tasks){
  const list=tasks.slice();
  for(let i=list.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}
// Exhaust each selection before starting another round. At a boundary,
// prefer cases outside the last draw and never duplicate one within a draw.
function sample(n,held=[]){
  const next=pool.splice(0,n);
  if(next.length<n){
    const rest=shuffled(filtered.filter(t=>!next.includes(t)&&!held.includes(t)));
    rest.sort((a,b)=>Number(drawn.includes(a))-Number(drawn.includes(b)));
    next.push(...rest.splice(0,n-next.length));
    pool=rest;
  }
  return next;
}
function render(restart=false,again=false){
  filtered=items.filter(match);
  const n=Math.min(size,filtered.length);
  if(restart){drawn=[];pool=shuffled(filtered)}
  else {
    drawn=drawn.filter(t=>filtered.includes(t));
    pool=pool.filter(t=>filtered.includes(t)&&!drawn.includes(t));
  }
  if(again||!drawn.length)drawn=sample(n);
  else if(drawn.length<n)drawn=drawn.concat(sample(n-drawn.length,drawn));
  for(const el of $$('#filters select')){
    el.value=control[el.id];el.parentNode.classList.toggle('selected',!!el.value);
    $('span',el.parentNode).textContent=el.selectedOptions[0].textContent;
  }
  if(view==='tasks'&&(restart||!$('#overview').children.length))overview();
  grid.innerHTML=drawn.map(card).join('');
  const active=Object.values(control).some(Boolean)||q.value.trim();
  $('#active').innerHTML=active?'找到 '+filtered.length+' 道任务'+button('reset','清除筛选','rotate-ccw','link'):'';
  if(!filtered.length)grid.innerHTML='<div class="empty">'+icon('search')+'<h2>没有匹配的任务</h2></div>';
  $('#live').textContent='共 '+filtered.length+' 道任务，本组 '+n+' 道。'+drawn.map(t=>t.title).join('、');
  $('#redraw').hidden=n===0;
  if(again){
    if(!matchMedia('(prefers-reduced-motion:reduce)').matches)grid.animate([{opacity:.4},{opacity:1}],{duration:230});
    if(grid.getBoundingClientRect().top<0)grid.scrollIntoView({block:'start',behavior:'instant'});
  }
}
function save(id){
  if(saved.has(id))saved.delete(id);else saved.add(id);
  persistent.set('saved',[...saved]);
  if(modal.open){$('[data-action=save]',modal).outerHTML=bookmark(current)}
  else{render();$(`[data-case="${id}"] button`)?.focus({preventScroll:true})}
}
function mediaAttrs(t,p){
  return `src="${esc(mediaURL(t,p))}" ${!ale&&local?`data-fallback="${esc(remotePath(t,p))}"`:''}`;
}
document.addEventListener('error',e=>{
  const el=e.target;
  if(el.dataset?.fallback){const url=el.dataset.fallback;delete el.dataset.fallback;el.src=url;return}
  if(el.matches?.('#player video,#player img,#player audio')){
    $('#media-error').textContent='材料暂时无法加载，请检查网络或从题目源文件打开。';
  }
},true);
function stopMedia(){for(const el of $$('#player audio,#player video'))el.pause()}
function drawPlayer(t){
  stopMedia();
  const audioFile=t.assets.find(f=>f.endsWith('.wav'));
  const visual=ale?t.assets.filter(f=>f!==audioFile):t.assets;
  const f=visual[asset]||audioFile, filename=f.split('assets/')[1];
  let content='';
  if(f.endsWith('.mp4')){
    content=`<video ${mediaAttrs(t,f)} ${ale?'muted':'controls'} playsinline preload="metadata" aria-label="${esc(filename)}"></video>`;
  }else if(/\.(png|jpg|jpeg|webp)$/i.test(f)){
    content=`<button class="zoomimg" data-action="zoom" data-file="${esc(f)}" title="查看原图"><img ${mediaAttrs(t,f)} alt="${esc(filename)}">${icon('zoom-in')}</button>`;
   }else if(t.textFiles?.[f]){
    content='<pre class="datafile">'+esc(t.textFiles[f])+'</pre>';
  }else if(!f.endsWith('.wav')){
    content=`<div class="filelink">${icon('file-text')}${link(remotePath(t,f),filename)}</div>`;
  }
  if(ale||f.endsWith('.wav')){
    const a=ale?audioFile:f;
    content+=`<div class="sound ${content?'compact':''}">${content?'':ale?waves(t):icon('headphones')}<audio controls preload="metadata" ${mediaAttrs(t,a)} aria-label="音频素材"></audio></div>`;
  }
  const list=visual.length<=1?'':`<div class="picker">${ib('prevAsset','上一份材料','chevron-left',asset===0?'disabled':'')}<select aria-label="选择材料" id="asset">${visual.map((p,i)=>`<option value="${i}" ${i===asset?'selected':''}>${i+1}/${visual.length} · ${esc(p.split('assets/')[1])}</option>`).join('')}</select>${ib('nextAsset','下一份材料','chevron-right',asset===visual.length-1?'disabled':'')}</div>`;
  const fileLink=p=>`<a class="link" href="${esc(ale?filePath(t,p):sourceURL(t,p))}" ${ale?'download':'target="_blank" rel="noopener"'}>${icon(ale?'download':'arrow-up-right')}${esc(p.split('/').pop())}</a>`;
  $('#player').innerHTML=`<div class="eyebrow">${icon('files')}模型输入 <span>${esc(t.mode)} · ${t.assets.length} 份</span></div>${list}<div class="stage">${content}</div>
  <div id="media-error" role="status"></div><div class="filebar">${fileLink(f)}${ale&&f!==audioFile?fileLink(audioFile):''}</div>
  ${ale&&f.endsWith('.mp4')?'<small>用音频控件同步播放。画面结束后，录音可能仍在继续。</small>':''}
  <div class="facts">${[t.domain,...t.ability,...(ale?[t.explore?'探索题':'常规题']:[])].map(v=>'<span>'+esc(v)+'</span>').join('')}</div>
  ${link(sourceURL(t),'题目源文件')}`;
  if($('#asset'))$('#asset').onchange=e=>{asset=+e.target.value;drawPlayer(t)};
  const audio=$('#player audio'),video=$('#player video');
  if(audio&&video){
    const sync=()=>{
      if(!Number.isFinite(video.duration))return;
      const time=Math.min(audio.currentTime,video.duration);
      if(Math.abs(video.currentTime-time)>.09)video.currentTime=time;
      if(audio.paused||time>=video.duration)video.pause();
      else if(video.paused)video.play().catch(()=>{});
    };
    for(const event of ['playing','seeked','timeupdate','pause','waiting','ended'])audio.addEventListener(event,event==='waiting'?()=>video.pause():sync);
    audio.onratechange=()=>{video.playbackRate=audio.playbackRate};
    video.onloadedmetadata=sync;
  }
}
function markdown(text){
  return DOMPurify.sanitize(marked.parse(text,{breaks:true}),{ALLOWED_TAGS:['h1','h2','h3','h4','p','strong','em','br','ul','li','ol','code','pre','table','th','tr','td','tbody','thead','blockquote','hr','sub','sup'],ALLOWED_ATTR:[]});
}
function trial(t){
  const s=attempts.get(t.id)||{};
  const simple=ale&&!Array.isArray(t.answer.answer);
  const hint=simple?'填写答案，或粘贴完整 JSON':'按题面格式填写 JSON'+(ale?'，也可直接填写数组':'');
  return `<details class="try" ${s.val?'open':''}><summary>${icon('pencil-line')}自己试答${icon('chevron-down')}</summary>
    <textarea id="trial" aria-label="我的答案" placeholder="${hint}" rows="3" spellcheck="false">${esc(s.val)}</textarea>
    <div class="inline">${button('verify','核对答案','check','btn btn--primary')}<span role="status" id="verdict">${esc(s.note)}</span></div>
    <small>${ale?'按题中别名、顺序和数值容差初步核对。':'仅比对参考解的 JSON 内容。其他有效解、容差和部分得分请以原评分器为准。'}试答只保留在当前页面。</small></details>`;
}
function equal(v,x,r={},pos=undefined){
  if(Array.isArray(x)){
    if(!Array.isArray(v)||v.length!==x.length)return false;
    if(!r.unordered)return x.every((e,i)=>equal(v[i],e,r,i));
    const pool=v.slice();
    return x.every((e,i)=>{let index=pool.findIndex(s=>equal(s,e,r,i));if(index<0)return false;pool.splice(index,1);return true});
  }
  if(x&&typeof x==='object')return v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(x).length===Object.keys(v).length&&Object.keys(x).every(k=>Object.hasOwn(v,k)&&equal(v[k],x[k],r,k==='answer'?undefined:k));
  if(ale&&typeof x==='string'&&typeof v==='string'){
    const norm=s=>r.normalization==='digits'?s.replace(/[\s-]/g,''):s.trim().toLowerCase().replace(/\s+/g,' ').replace(/’/g,"'").replace(['phrase','word'].includes(r.normalization)?/[.,!?。！？，]+$/:/$/,'').trim();
    return [x,...(pos===undefined?r.aliases||[]:r.labels?.[pos]||[])].some(e=>norm(e)===norm(v));
  }
  if(ale&&typeof x==='number'&&typeof v==='number'){
    const tol=r.axis_tolerances?.[pos]??(pos===r.position?r.tolerance:0);
    return Number.isFinite(v)&&(tol?Math.abs(v-x)<=tol+Number.EPSILON*Math.max(1,Math.abs(x)):v===x);
  }
  return v===x;
}
function verify(){
  const val=$('#trial').value.trim(),ans=current.answer;
  let note;
  try{
    if(!val)throw Error();
    let v;
    if(ale&&typeof ans.answer==='string'&&!/^[{"\[]/.test(val))v=val;
    else v=JSON.parse(val);
    if(ale&&(typeof v!=='object'||Array.isArray(v)||v===null))v={answer:v};
    note=equal(v,ans,ale?current.gt:{})?'与参考答案一致':'与参考答案不一致';
  }catch{note=val?'请检查提交格式':'请先填写答案'}
  attempts.set(current.id,{val,note});$('#verdict').textContent=note;
}
function explanation(t){
  const frames=t.frames.map(([p,time,description],i)=>`<button class="evidence" data-action="zoom" data-file="${esc(p)}"><img ${mediaAttrs(t,p)} alt="${esc(description)}" loading="lazy"><span>${time!=null?time+' s · ':''}${esc(description||'图 '+(i+1))}</span></button>`).join('');
  const links=[['tests/gt.json','判分数据'],['tests/evaluate.py','评分器'],[ale?'metadata.json':'task.toml','来源记录'],['solution/solve.sh','参考解']].map(([p,s])=>link(sourceURL(t,p),s)).join('');
  let answer=ale?esc(Array.isArray(t.answer.answer)?JSON.stringify(t.answer.answer):t.answer.answer):'';
  let evidence=t.method||'';
  if(!ale){
    const keys=Object.keys(t.gt);
    const kinds=[['source_provenance','素材来源记录'],['clips_meta','分段标注'],['segment_windows_s','分段时间窗'],['windows_s','时间窗'],['calls','逐次鸣叫的时间窗及个体标注'],['timestamps_sec','采样时间点'],['source_frame_range','原片帧范围'],['source_frame_ranges_half_open','原片帧范围'],['source_frames','原片帧号'],['scoring','判分规则'],['aliases','可用别名'],['details','分项记录'],['evidence','原始证据'],['thresholds','通过阈值'],['geometry','可接受的地理区域'],['clinical_metadata','病例标注'],['source_files','源文件映射'],['assignments','样本对应关系'],['transcript','对照转写文本'],['source_processids','标本来源编号']];
    const refs=kinds.filter(([k])=>keys.includes(k)).map(x=>x[1]);
    if(refs.length)evidence+=' 判分数据收录了'+refs.join('、')+'。';
    const g=t.gt;
    const count=x=>Object.keys(x||{}).length;
    if(g.reveal_timestamp_sec!=null)evidence+=' 原片在 '+g.reveal_timestamp_sec+' 秒处揭示结果。';
    if(g.clip_start_frame!=null&&g.clip_end_frame!=null)evidence+=' 核验区间为原片第 '+g.clip_start_frame+' 至 '+g.clip_end_frame+' 帧。';
    if(g.timestamps_sec&&Array.isArray(g.timestamps_sec))evidence+=' 对照时间为片内第 '+g.timestamps_sec.join('、')+' 秒。';
    if(g.segment_windows_s)evidence+=' 各段按照基准时间窗标注，正值表示声音滞后，负值表示声音超前。';
    if(g.dilate_px)evidence+=' 原始掩码及评分容差可用于核对坐标，判分时掩码向外扩展 '+g.dilate_px+' 像素。';
    if(g.empty_slot_moves)evidence+=' 从初始布局按记录重放空格的 '+g.num_atomic_moves+' 次移动，可复原最终布局。';
    if(g.source_provenance&&typeof g.source_provenance==='string')evidence+=' '+g.source_provenance;
    if(g.clips_meta)evidence+=' 共 '+count(g.clips_meta)+' 段，可按片段编号查阅原始标注。';
    if(g.clip_window_sec&&Array.isArray(g.clip_window_sec))evidence+=' 原片时间窗为 '+g.clip_window_sec.join(' 至 ')+' 秒。';
    if(!evidence.trim())evidence='原项目以 '+Object.keys(g).slice(0,4).join('、')+' 字段记录本题判分数据。下方可核对完整标注。仓库未单列推导说明。';
  }
  return `${notes[t.id]?'<p class="notice">'+icon('info')+'<span><b>待复核</b> · '+esc(notes[t.id])+'</span></p>':''}<div class="row"><h3>参考答案</h3>${button('copy','复制 JSON','copy','link')}</div>
    ${ale?`<p class="answer">${answer}</p>`:code(t.answer)}
    <h3>答案依据</h3><p>${esc(evidence)}</p>
    ${frames?`<div class="proofs">${frames}</div>`:''}
    ${t.checks?.length?'<ul>'+t.checks.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':''}
    <h3>通过条件</h3><p>${esc(t.rule)}</p>
    <details><summary>完整判分数据 · gt.json ${icon('chevron-down')}</summary>${code(t.gt)}</details>
    <h3>来源与复核</h3><p class="source">${esc([t.platform,t.source,t.license].filter(Boolean).join(' · '))}</p>
    <div class="inline">${links}</div>`;
}
function results(t){
  const runs=RESULTS[t.id]||[];
  return `<h3>逐题评测</h3>${runs.length?runs.map(r=>`<p><b>${esc(r.model)}</b> · ${r.passed?'通过':'未通过'}<br>${esc(r.note)}</p>`).join(''):
    '<div class="pending">'+icon('clock-3')+'<div><b>暂无逐题成绩</b><p>TODO · 待补充真实模型的作答与判分记录。</p></div></div>'}
    ${scores.length?'<p>项目已公布 10 个模型在 122 道任务上的汇总通过率，无法据此判断本题是否通过。</p>':threeChecks()}
    ${button('scores','查看项目评测','chart-no-axes-column','btn btn--secondary')}`;
}
const threeChecks=()=>'<p>项目已用标准答案校验评分流程，尚未提供真实模型的评测成绩。</p>';
function drawTab(){
  const t=current;
  $$('#detail .tabs button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===tab)));
  $('#reading').innerHTML=tab===0?`<div class="markdown">${markdown(t.prompt.replace(/^# 听觉推理\s*/,''))}</div>${trial(t)}<div class="bottomline">${link(sourceURL(t,'instruction.md'),'原始题面')}${button('answer','查看答案与依据'+icon('arrow-right'),'','link')}</div>`:tab===1?explanation(t):results(t);
  $('#reading').scrollTop=0;
  if($('#trial'))$('#trial').oninput=e=>{attempts.set(t.id,{val:e.target.value});$('#verdict').textContent=''};
}
function openTask(t){
  stopMedia();
  if(!modal.open)opener=document.activeElement;
  current=t;tab=0;asset=0;
  seen.add(t.id);persistent.set('seen',[...seen]);
  modal.innerHTML=`<header class="dialoghead"><div><h2 id="task-name">${esc(t.title)}</h2><small>${t.id}</small></div><div class="inline">${bookmark(t)}${ib('close','关闭题目','x')}</div></header>
    <div class="split"><div id="player"></div><div class="reader">
      <div class="tabs">${['题目','答案与依据','评测结果'].map((v,i)=>button('tab',v,'','',`data-index="${i}"`)).join('')}</div>
      <div id="reading" tabindex="0"></div></div></div>
    <footer class="dialogfoot"><div class="inline feedback">
     ${button('edit','修改建议','pencil-line','btn btn--primary')}${button('new','新题建议','lightbulb','btn btn--primary')}
    </div>${button('contribute','受到启发提交新任务的PR','git-pull-request','btn btn--primary')}</footer>`;
  if(!modal.open)modal.showModal();
  drawPlayer(t);drawTab();$('.split').scrollTop=0;
}
function setHash(h){const url=new URL(location.href);url.hash=h;history.replaceState(null,'',url.href)}
function syncHash(){
  const task=items.find(t=>galleryURL(t)===location.hash);
  if(task){
    if(!$('#menu [aria-current]'))route();
    openTask(task);
  }else{
    if(modal.open)modal.close();
    route();
  }
}
function reset(){Object.keys(control).forEach(k=>control[k]='');q.value='';render(true)}
modal.addEventListener('close',()=>{
  const old=current;
  if(!old)return;
  stopMedia();current=null;modal.innerHTML='';
  if(location.hash.startsWith('#task='))setHash('#'+view);
  render();
  const back=opener?.isConnected?opener:$('.card[data-case="'+old.id+'"] a');
  (back||$('#menu [aria-current]'))?.focus({preventScroll:true});
});
function showPanel(title,html,cls=''){
  stopMedia();
  panel.className=cls;
  panel.innerHTML=`<header class="dialoghead"><h2 id="panel-title">${esc(title)}</h2>${ib('close','关闭','x')}</header><div class="panelbody">${html}</div>`;
  if(!panel.open)panel.showModal();$('.panelbody',panel).scrollTop=0;
  const qr=$('.community img',panel);
  if(qr)qr.onload=()=>{if(qr.naturalWidth>1||SITE.wechatReady){qr.alt='微信交流群二维码';$('.community p',panel).textContent='微信扫码，讨论题目和评测方法。'}};
}
function aboutContent(){
  const counts=values=>values.map(s=>'<span>'+esc(s)+' · '+items.filter(t=>t.mode===s).length+'</span>').join('');
  return `<h3>${name}’s Last Exam</h3>
  <p>${ale?'从磨豆声判断剩余豆量，或从连续击球声还原双打回合。这组题目考察听觉细节、密集事件追踪和逆向推断。':'从赛车画面估计瞬时速度，或从两只乌鸦的动作中找出发声者。这组题目考察微感知、超容量和超解码三种视觉能力。'}</p>
  <div class="facts">${counts(modes)}</div>
  <h3>怎样审题</h3><p>每次抽取 9 题，点击重新抽取即可换一组。先对照模型收到的材料和原始问题尝试作答，再查看参考答案、核验记录与评分条件。${ale?'封面取自场景核验帧或录音波形，只以题目内的文件作为输入。探索题的真实结果可以复核，但给定线索未必能唯一确定答案。':'保留模型收到的原文。部分题目有多个允许的答案，参考解展示其中一种。'}</p>
  <p>收藏和查看进度保存在当前浏览器。${SITE.privateReview?'评审期间，Issue 和 PR 均前往私有展示仓库，只有获得访问权限的成员可以参与。':''}</p>
  <h3>数据来源</h3><p>题目与核验数据取自 ${short} 的 ${link(repo+'/tree/'+rev,rev.slice(0,7))} 版本。${ale?'':'缩略图来自 '+link('https://vision-last-exam.github.io/tasks/','VLE 项目页')+'。'}素材权利归原作者，许可信息见各题来源记录。</p>
  <div class="inline">${link(repo,'GitHub 项目')}${link(target,'反馈仓库')}${button('contribute','参与出题','git-pull-request','link')}</div>`;
}
function scoreboard(){showPanel('模型评测结果',scoreContent(),'wide')}
function scoreContent(){
  const has=Object.values(RESULTS).filter(rows=>rows.length).length;
  const board=scores.length?`<p>在 122 道任务上使用 High 推理强度，禁用网络搜索。表内数值为通过率，超时按未通过计。</p>
    <div class="tablebox"><table><thead><tr><th>模型</th><th>总计</th><th>微感知</th><th>超容量</th><th>超解码</th></tr></thead><tbody>
    ${scores.map(([model,,...values])=>`<tr><th>${esc(model)}</th>${values.map(s=>'<td>'+esc(s)+'%</td>').join('')}</tr>`).join('')}
    </tbody></table></div><small>Claude-Opus-5-6 的 122 题中有 80 题超时。榜单记录的是项目汇总结果。</small>
    <div class="inline">${link(repo+'/blob/'+rev+'/README_zh.md','结果出处')}${link('https://vision-last-exam.github.io/leaderboard/','项目排行榜')}</div>`:`<div class="pending">${icon('clock-3')}<div><b>暂无模型评测结果</b>${threeChecks()}</div></div>${link(repo+'/tree/'+rev,'查看项目记录')}`;
  return board+`<h3>逐题记录</h3><p>${has?'已有 '+has+' 道任务的评测记录。':'TODO · 待项目提供逐题的模型输出与判分记录。'}</p>`;
}
function suggestion(mode){
  const t=current,edit=mode==='edit',what=edit?'修改建议':'新题建议';
  const title='['+short+']['+what+']['+(edit?'任务':'源自')+':'+t.id+'] '+t.title;
  const body=[
    '> 请保留标题中的项目、建议类型和任务 ID，便于自动归类。','',
    (edit?'关联任务':'灵感来源')+' **'+t.title+'** ('+short+' / '+t.id+')',sourceURL(t),'',
    ...(edit?['### 需要修改的地方','请标出有问题的材料、时间点、题面、答案或评分条件。','','### 修改建议与依据','请写出建议改法和可核验依据。']:['### 新问题','请写出问题、需要提供给模型的材料。','','### 与原题的关系','描述原题引发的新思路。','','### 预期答案与验证方法','说明答案来源和可复核的评分条件。'])
  ].join('\n');
  const url=target+'/issues/new?'+new URLSearchParams({title,body});
  showPanel(what,`<p class="notice">${icon('info')}<strong>请勿修改 Issue 标题格式。请在正文填写建议，保留标题中的建议类型和原任务 ID。</strong></p>
    <h3>预填标题</h3>${code(title)}
    <p>${edit?'可以指出输入材料、问题、答案或评分规则中的具体问题，并附上修改理由。':'请描述这道题引发的新问题，以及可用的材料和核验方法。'}</p>
    <small>前往 ${esc(target.replace('https://github.com/',''))}${SITE.privateReview?'（私有）':''}，由你在 GitHub 确认提交。</small>
    <div class="inline end">${button('close','取消','','btn btn--secondary')}${link(url,'前往 GitHub 填写','btn btn--primary')}</div>`);
}
function contribute(){
  const branch=target+'/upload/main/tasks',ref=current?.id;
  const pr=new URLSearchParams({expand:'1',title:'['+short+'][新增任务] '+(ref?'源自 '+ref:'完整任务包'),body:'## 新任务说明\n\n'+(ref?'参考任务 '+ref+'\n'+sourceURL(current)+'\n':'')+'\n## 材料来源与授权\n\n## 核验依据与本地测试结果\n'});
  const tree=['tasks/<领域>-<任务>-<编号>/','├── instruction.md         模型看到的问题与提交格式','├── task.toml              Harbor 配置和来源信息',...(ale?['├── metadata.json          时间窗、哈希、证据索引']:[]),'├── environment/','│   ├── Dockerfile         运行环境','│   └── assets/            模型输入文件','├── solution/solve.sh      生成参考答案','└── tests/','    ├── gt.json            标准标注与判分参数','    ├── evaluate.py        评分器',...(ale?['    ├── evidence/          核验帧']:[]),'    └── test.sh            评分入口'].join('\n');
  showPanel('通过 PR 提交完整任务',`<p>目标仓库为 ${link(target,target.replace('https://github.com/',''))} ${SITE.privateReview?'（私有评审）':''}。${ref?'本次投稿关联 '+esc(ref)+'。':''}</p>
    <div class="inline"><a class="btn btn--primary" href="example.zip" download="${example}.zip">${icon('download')}下载完整示例</a>${link(repo+'/tree/'+rev+'/tasks/'+example,example)}</div>
    <h3>任务文件</h3>${code(tree)}${current?link(sourceURL(current),'查看当前题完整目录'):''}
    <h3>构造与验证</h3><ol>
    <li>解压示例，使用新的任务 ID 重命名文件夹，并同步修改配置和脚本。只使用允许提交的材料，记录来源和授权。</li>
    <li>${ale?'保留 48 kHz、16 位双声道 PCM 录音。辅助视频不带音轨，在 metadata.json 中标明画面截止点、原片时间窗和核验帧。':'明确静音视频、视听融合或多图输入，记录分辨率、帧率、来源、许可及隐私处理。静音任务应移除音轨。'}</li>
    <li>题面写清输入路径、问题、输出类型与允许误差。答案和证据置于测试目录，避免文件名或模型输入泄露答案。</li>
    <li>在已配置 Harbor 和 Docker 的环境中验证参考解，确认错误答案不能通过。记录命令和输出。</li></ol>
    ${code('harbor run -p tasks/<任务 ID> -a oracle -n 1')}
    <h3>提交到 GitHub</h3><p>将解压后的题目文件夹上传到 tasks/，选择新分支，随后创建 Pull Request。已有分支可直接发起 PR。请在正文列出来源、核验方式和测试结果。</p>
    <div class="inline">${link(branch,'上传文件夹','btn btn--secondary')}${link(target+'/compare?'+pr,'发起 PR','btn btn--primary')}</div>
    <div class="community"><img src="wechat.png" alt="${SITE.wechatReady?'微信交流群二维码':'微信群二维码预留空白'}"><div><h3>微信交流群</h3><p>${SITE.wechatReady?'微信扫码，讨论题目和评测方法。':'二维码待补充，可先通过 Issue 讨论。'}</p></div></div>`,'wide');
}
async function copyAnswer(){
  const v=JSON.stringify(current.answer,null,2),btn=$('[data-action=copy]');
  try{await navigator.clipboard.writeText(v);btn.textContent='已复制'}
  catch{
    const tmp=document.createElement('textarea');modal.appendChild(tmp);tmp.value=v;tmp.select();
    if(document.execCommand('copy')){tmp.remove();btn.textContent='已复制'}else{tmp.readOnly=true;$('#reading').prepend(tmp);tmp.select();btn.textContent='请手动复制'}
  }
}
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-action]');if(!el)return;
  const a=el.dataset.action;
  if((a==='open'||a==='example')&&(e.ctrlKey||e.metaKey||e.shiftKey))return;
  e.preventDefault();
  switch(a){
    case 'theme':{const dark=document.documentElement.dataset.theme!=='dark';theme(dark);persistent.set('dark',dark);break}
    case 'reset': reset();break;
    case 'example':case 'open': setHash(el.getAttribute('href'));syncHash();break;
    case 'close': el.closest('dialog').close();break;
    case 'save': save(el.dataset.id);break;
    case 'scores':scoreboard();break;
    case 'scene':feature(+el.dataset.index);break;
    case 'domain':control.domain=el.dataset.domain;render(true);break;
    case 'contribute':contribute();break;
    case 'new':case 'edit':suggestion(a);break;
    case 'shuffle':render(false,true);break;
    case 'prevAsset':case 'nextAsset':asset+=a==='nextAsset'?1:-1;drawPlayer(current);break;
    case 'tab':case 'answer':tab=a==='answer'?1:+el.dataset.index;drawTab();if(matchMedia('(max-width:810px)').matches)$('.reader').scrollIntoView({block:'start'});break;
    case 'copy':copyAnswer();break;
    case 'verify':verify();break;
    case 'zoom':preview.innerHTML=ib('close','关闭图片','x')+`<img ${mediaAttrs(current,el.dataset.file)} alt="${esc(el.dataset.file)}">`;preview.showModal();break;
  }
});
for(const d of [modal,panel,preview]){
  let outside=false;
  const isOutside=e=>{const box=d.getBoundingClientRect();return e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom};
  d.onpointerdown=e=>{outside=e.target===d&&isOutside(e)};
  d.onclick=e=>{if(outside&&e.target===d&&isOutside(e))d.close()};
}
document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||/INPUT|TEXTAREA|SELECT|VIDEO|AUDIO/.test(e.target.tagName)||panel.open||preview.open)return;
  if(!modal.open&&e.key==='/'){
    e.preventDefault();
    if(view!=='tasks'){setHash('#tasks');route()}
    q.focus();
  }
});
window.addEventListener('hashchange',syncHash);
setup();
})();
