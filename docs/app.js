'use strict';
(() => {
const {kind,rev,items,scores,example}=window.EXAM;
const ale=kind==='audio', short=ale?'ALE':'VLE', name=ale?'Audio':'Vision';
const source=ale?'ciwei6107563/audio-last-exam':'vision-last-exam/vision-last-exam';
const repo='https://github.com/'+source;
const target='https://github.com/'+(SITE.privateReview?SITE.reviewRepo:(SITE.feedbackRepo||source));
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
let english=persistent.get('language','en')!=='zh',refreshReels;
const L=(en,zh)=>english?en:zh;
const titleOf=t=>L(TASK_TEXT[t.id]||t.title,t.title);
const terms={
  '竞技体育':'Sports','日常生活与行为':'Daily life','交通与航空航天':'Transport & aerospace','语言与人机交互':'Language & interaction',
  '安全取证与鉴真':'Forensics','工业制造':'Manufacturing','音乐与声学':'Music & acoustics','棋牌与魔术游艺':'Games & magic',
  '物质科学':'Physical sciences','建筑与地球科学':'Buildings & earth science','生物与农食':'Biology & food','艺术与传媒':'Arts & media','临床医学':'Clinical medicine',
  '掩蔽下的弱声':'Masked sounds','多声源追踪':'Source tracking','密集事件计数':'Rapid event counting','细微差异':'Subtle differences','极短瞬态':'Brief transients',
  '规律与物理推断':'Physical reasoning','跨领域知识关联':'Cross-domain reasoning','跨时间关联':'Temporal reasoning','超解码':'Super-Decoding','微感知':'Micro-Perception','超容量':'Hyper-Capacity',
  '前段画面':'Video preview','纯音频':'Audio only','完整视听':'Audio and video','静帧＋音频':'Still images and audio',
  '静音视频':'Silent video','视听融合':'Audio and video','多图':'Multiple images',
  '未查看':'Unseen','已查看':'Viewed','已收藏':'Saved','待复核':'Needs review',
  '全部领域':'All domains','全部模态':'All formats','全部能力':'All skills','浏览进度':'Progress',
  '探索题':'Exploratory','常规题':'Standard',
  '素材来源记录':'source records','分段标注':'clip annotations','分段时间窗':'segment windows','时间窗':'time windows','逐次鸣叫的时间窗及个体标注':'call times and individual labels',
  '采样时间点':'sample times','原片帧范围':'source frame ranges','原片帧号':'source frames','判分规则':'scoring rules','可用别名':'accepted aliases','分项记录':'item details','原始证据':'evidence',
  '通过阈值':'pass thresholds','可接受的地理区域':'accepted regions','病例标注':'clinical annotations','源文件映射':'source file mappings','样本对应关系':'sample assignments','对照转写文本':'reference transcripts','标本来源编号':'specimen identifiers',
  '判分数据':'Grading data','评分器':'Grader','来源记录':'Provenance','参考解':'Reference solution'
};
const term=s=>L(terms[s]||s,s);
const prLabel=()=>L('Submit a new task via PR','受到启发提交新任务的PR');
const prButton=()=>button('contribute',prLabel(),'git-pull-request','btn btn--primary');
const sceneText={
 'Keyboard acoustics':['键盘声学','从四次击键的声音能听出哪个英文单词？'],
 'Event counting':['事件计数','佩戴相机的球员一共击中了几次羽毛球？'],
 'Collision dynamics':['碰撞运动','撞击目标球后，母球还会继续移动吗？'],
 'Silent performance':['无声演奏','无声视频中，演奏者依次按下了哪些琴键？'],
 'Audiovisual timing':['音画同步','键盘敲击声与画面相差多少时间？'],
 'Motion prediction':['运动预测','每次击球后，台球会往哪里走？'],
 'String tension':['球拍拉线','能按拉线磅数给七支球拍排序吗？']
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
const badge=t=>t.images?t.images+L(t.images===1?' image':' images',' 张'):fmt(t.seconds);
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
  const [displayLabel,displayQuestion]=english?[label,question]:sceneText[label];
  $$('#rail button').forEach((b,k)=>b.setAttribute('aria-pressed',k===i));
  $('#subject').innerHTML=`<a data-action="example" data-id="${id}" class="plate" href="${galleryURL(t)}" aria-label="${displayLabel}">${examDrawing(fig)}</a>
    <div class="question"><a href="${galleryURL(t)}" data-id="${id}" data-action="example">${displayQuestion}</a>
    <a class="caption" href="${galleryURL(t)}" data-action="example" data-id="${id}">${displayLabel} · ${L("View task","查看原题")}</a></div>`;
}
function theme(dark){
  document.documentElement.dataset.theme=dark?'dark':'light';
  const mode=dark?L('Switch to light mode','切换到浅色'):L('Switch to dark mode','切换到深色');
  $('[data-action=theme]').title=mode;
  $('[data-action=theme]').setAttribute('aria-label',mode);
  $('[data-action=theme]').setAttribute('aria-pressed',dark);
}
function moveLens(a=$('#menu [aria-current]')){
  if(!a)return;
  const lens=$('#menu span');
  lens.style.cssText=`width:${a.offsetWidth}px;height:${a.offsetHeight}px;transform:translate(${a.offsetLeft}px, ${a.offsetTop}px)`;
}
function localize(){
  const language=L('en','zh');
  document.documentElement.lang=L('en','zh-CN');
  $('#language').value=language;
  $$('[data-en]').forEach(el=>el.textContent=el.dataset[language]);
  $('meta[name=description]').content=L('Review model inputs, original questions, reference answers and grading evidence.','核对模型输入、原始题面、参考答案和评分依据。');
  $('#menu').setAttribute('aria-label',L('Main navigation','主导航'));
  $('#categories').setAttribute('aria-label',L('Filter by domain','按领域筛选'));
  $('.demonstration').setAttribute('aria-label',L('Featured tasks','精选任务'));
  $('#preview').setAttribute('aria-label',L('View full image','查看大图'));
  $('#repo').title=SITE.privateReview?L('Private review repository','私有评审仓库'):L('GitHub project','GitHub 项目');
  $('#remix').title=L('Shuffle all three rows','同时打乱三排题目的顺序');
  q.placeholder=L('Search by title or ID','搜索题目或任务 ID');
  q.setAttribute('aria-label',q.placeholder);
  theme(persistent.get('dark',false));
  $('#subtitle').textContent=ale?L('Testing AI agents on real-world sound.','用真实场景中的声音，测试 AI 的听觉推理能力。'):L('Testing AI agents on real-world visual reasoning.','用真实场景中的画面，测试 AI 的视觉推理能力。');
  $('#summary').innerHTML=items.length+'<span>'+L(' across '+domains.length+' domains',' 道题 · '+domains.length+' 个领域')+'</span>';
  $('#taskintro').textContent=L(items.length+' tasks across '+domains.length+' domains. Review nine at a time, then draw a fresh set from the same selection.',items.length+' 道任务，覆盖 '+domains.length+' 个领域。每次浏览 9 道，重新抽取时保留当前筛选条件。');
  $('#version').innerHTML=[[L('Project','项目'),short],[L('Tasks',L("Question",'题目')),items.length],[L('Domains','领域'),domains.length],[L('Revision','版本'),link(repo+'/tree/'+rev,rev.slice(0,7))],[L('Status','状态'),SITE.privateReview?L('Private review','内部评审'):L('Public','公开')]].map(([s,v])=>`<div><small>${s}</small>${v}</div>`).join('');
  $('#rail').innerHTML=scenes.map(([,label],i)=>button('scene',L(label,sceneText[label][0]),'','',`data-index="${i}"`)).join('');
  feature(scene);
  $('#categories').innerHTML=['',...domains].map(d=>button('domain',`<span>${esc(term(d||'全部领域'))}</span><span>${countBy(d)}</span>`,'','',`data-domain="${esc(d)}"`)).join('');
  $('#filters').innerHTML=[['domain','全部领域','layers-3',domains],['mode','全部模态',ale?'audio-lines':'monitor-play',modes],['ability','全部能力','focus',abilities],['progress','浏览进度','bookmark',progress]].map(([key,label,g,values])=>
    `<label class="filter">${icon(g)}<span>${term(label)}</span>${icon('chevron-down')}<select aria-label="${term(label)}" id="${key}"><option value="">${term(label)}</option>${values.map(s=>`<option value="${esc(s)}">${esc(term(s))}</option>`).join('')}</select></label>`).join('');
  $$('#filters select').forEach(el=>el.onchange=()=>{control[el.id]=el.value;render(true)});
  initContribution();
  if(view==='tasks')overview();
  render();
  refreshReels?.();
  moveLens();
  document.title=title+' · '+$('#menu a[href="#'+view+'"]').textContent;
}
function setup(){
  const fav=document.createElement('link');fav.rel='icon';fav.href=ale?'data:image/svg+xml,'+encodeURIComponent(audioBrand.replaceAll('currentColor','#0b57d0')):'vle-icon.png';document.head.append(fav);
  $('#brand').innerHTML=logo+'<span>'+name+'’s <br>Last Exam</span>';
  $('#footbrand').innerHTML=logo+title;
  $('#repo').href='https://github.com/'+(SITE.reviewRepo||SITE.feedbackRepo||source);$('#upstream').href=repo;
  $$('[data-glyph]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.glyph)));
  $('.hero h1').textContent=title;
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
  q.oninput=()=>render(true);
  $('#language').onchange=e=>{
    english=e.target.value==='en';
    persistent.set('language',e.target.value);
    localize();
  };
  localize();syncHash();
  refreshReels=window.createTaskReels({items,shuffled,tile:reelTile,L});
}
function overview(){
  const d=control.domain, group=items.filter(t=>!d||d===t.domain),first=group[0];
  const fig=scenes.find(s=>group.some(t=>t.id===s[3]));
  const t=fig?group.find(t=>t.id===fig[3]):first;
  const thumb=fig?examDrawing(fig[0],true):(!ale||COVERS[t.id]?`<img alt="" src="thumbs/${t.id}.webp">`:waves(t));
  $('#overview').innerHTML=`<div><h2>${esc(d?term(d):L('All tasks','全部任务'))}</h2>
    <p>${group.length}${L(" tasks · "," 道任务，涵盖")}${esc(unique(group.map(t=>term(t.mode))).join(L(", ","、")))}${L("","。")}</p>
    <p>${L("Open a task to inspect the model inputs and original prompt. Try an answer, then check the reference answer, grading evidence and results.","点开缩略图，先看原题和模型收到的材料，试答后可核对参考答案、判分依据和评测记录。")}</p>
    <a data-action="example" data-id="${t.id}" href="${galleryURL(t)}" class="link">${L("Example","示例")} · ${esc(titleOf(t))}${icon('arrow-up-right')}</a></div>
    <a data-action="example" data-id="${t.id}" href="${galleryURL(t)}" class="mini" aria-label="${L("Example","示例")} · ${esc(titleOf(t))}">${thumb}</a>`;
  $$('#categories button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.domain===d));
}
function route(){
  const key=location.hash.slice(1);
  view=['tasks','contribute'].includes(key)?key:'benchmark';
  document.body.dataset.view=view;
  for(const el of $$('#benchmark,.view,#tasks'))el.hidden=el.id!==view;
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
function groupInfo(){
  return `<p>${L('Join other contributors on WeChat to discuss task ideas, data collection and grading.','加入微信交流群，和其他出题人讨论选题、素材采集和评分方法。')}</p>
    <span class="group-status">${icon('clock-3')}${L('QR code','入群二维码')} · <span lang="en">Coming soon</span></span>
    <img class="group-code" hidden src="wechat.png" alt="${L('Scan in WeChat to join the group','微信扫码加入交流群')}">`;
}
function initGroup(root){
  const qr=$('.group-code',root);
  if(!qr)return;
  const reveal=()=>{
    if(qr.naturalWidth<=1||qr.naturalHeight<=1)return;
    $('.group-status',root).hidden=true;
    qr.hidden=false;
  };
  if(qr.complete)reveal();
  else qr.onload=reveal;
}
function initContribution(){
  const sample=items.find(t=>t.id===example);
  const specs=ale?[
    [L('Starting files','输入文件'),L('Two eight-second recordings of the same coffee grinder.','同一台咖啡机的两段研磨录音，每段八秒。')],
    [L('The work','任务要求'),L('Identify which recording begins with more whole beans in the hopper.','判断哪段录音开始时，磨豆仓中剩余的整颗咖啡豆更多。')],
    [L('Deliverables','提交内容'),L('A JSON answer identifying the first or second recording.','以 JSON 格式给出所选的录音。')],
    [L('Grading','判分方式'),L('Compare the chosen segment to the recorded starting load.','对照录音开始时记录的豆量判分。')]
  ]:[
    [L('Starting files','输入文件'),L('A video of a covered dice tray with synchronized sound.','一段带有同步声音的骰盅视频。')],
    [L('The work','任务要求'),L('Infer which face of the die is on top after the final shake.','推断最后摇动结束后朝上的点数。')],
    [L('Deliverables','提交内容'),L('A JSON object with a single integer from 1 through 6.','提交一个 JSON 对象，其中包含一个 1 至 6 之间的整数。')],
    [L('Grading','判分方式'),L('Check the predicted value against the verified final face.','将预测值与核验后的点数比对。')]
  ];
  const rules=[
   [L('Complete inputs','材料齐全'),L("Use materials you have permission to share. Record the sample rate, frame rate or time window so the files can be used directly.",'提供授权明确的原始材料，记录采样率、帧率或时间窗，确保模型能直接使用。')],
   [L('A precise question','问题明确'),L("Specify what to observe and what to infer. Define the output format, units, order and tolerances.",'限定观察对象和判断范围，说明提交格式、单位、先后顺序和允许误差。')],
   [L('Checkable grading','判分可复核'),L("Preserve annotations and verifiable evidence. Test the grader with both correct and incorrect answers.",'保留原始标注与可核验证据。用参考答案和错误答案分别验证评分脚本。')]
  ];
  $('#contribute').innerHTML=`<h1>${L("How to contribute","参与方式")}</h1>
    <div class="ways">
      <section>
        <h2>${icon('circle-dot')}${L('Share feedback','通过网页提 Issue')}</h2>
        <p>${L('Open a <a href="#tasks">task</a> and select “Suggest a fix” or “Suggest a task”. Review the prefilled issue on GitHub before submitting.','打开<a href="#tasks">题目详情</a>，选择“修改建议”或“新题建议”。网页会自动填入题号和链接，你在 GitHub 补充说明后提交。')}</p>
        ${link(target+'/issues/new',L('Open a GitHub issue','直接新建 Issue'))}
      </section>
      <section>
        <h2>${icon('git-pull-request')}${L('Submit a new task','通过 PR 提交新任务')}</h2>
        <p>${L('Have a task ready? Open a pull request (PR) directly with the input files, prompt, reference answer and grader.','准备好题目后，可直接发起 Pull Request（PR），附上输入文件、题面、参考答案和评分器。')}</p>
        <div class="inline">${link(pullRequestURL(),L('Open a PR','发起 PR'))}${button('contribute',L('Task guide','出题指南'),'book-open','link')}</div>
      </section>
      <section>
        <h2>${icon('messages-square')}${L('WeChat group','加入微信交流群')}</h2>
        ${groupInfo()}
      </section>
    </div>
    <h2>${L("What makes a good task","好题目应具备什么条件")}</h2><div class="rubric">
    <article><header>${L("Example task","示例任务")} · <a class="link" data-action="example" data-id="${example}" href="${galleryURL(sample)}">${esc(titleOf(sample))}</a></header>
    ${specs.map(([s,v],i)=>`<div>${!i?'<h3>'+(ale?L('Comparing coffee grinder loads','根据研磨声判断豆量差异'):L('A hidden die in a covered tray','判断骰盅里的最终点数'))+'</h3>':''}<b>${s}</b><p>${v}</p>${i!==2?'<span><i>'+['a','b','','c'][i]+'</i></span>':''}</div>`).join('')}</article>
    <div>${rules.map(([head,text],i)=>`<section><i>${'abc'[i]}</i><h3>${head}</h3><p>${text}</p></section>`).join('')}</div></div>
    <h2>${L("Task files","任务文件")}</h2><div class="inline"><a class="btn" href="example.zip" download="${example}.zip">${icon('download')}${L("Download example","下载完整示例")}</a>${button('contribute',L("Build and validate a task",'查看构造与验证说明'),'files','link')}</div>`;
  initGroup($('#contribute'));
}
function waves(t){
  return `<svg viewBox="0 0 495 110" preserveAspectRatio="none" aria-hidden="true">${t.wave.map((y,i)=>`<rect rx="1.4" x="${i*4}" y="${55-y/2}" width="2.8" height="${y}"/>`).join('')}</svg>`;
}
function bookmark(t){
  return ib('save',saved.has(t.id)?L("Remove bookmark",'取消收藏'):L("Save task",'收藏任务'),'bookmark',`data-id="${t.id}" aria-pressed="${saved.has(t.id)}"`);
}
function coverArt(t,eager){
  const photo=!ale||window.COVERS[t.id];
  return photo?`<img class="frame__img" src="thumbs/${t.id}.webp" alt="" draggable="false" decoding="async" width="680" height="340" loading="${eager?'eager':'lazy'}">`:`<div class="wavepic hue${items.indexOf(t)%4}">${waves(t)}</div>`;
}
function reelTile(t){
  return `<a class="reel-tile" href="${galleryURL(t)}" data-action="open" data-id="${t.id}" data-case="${t.id}" tabindex="-1" draggable="false" aria-label="${L("Open task","打开任务")} · ${esc(titleOf(t))}">
    <div class="cover">${coverArt(t,true)}</div>
    ${notes[t.id]?'<span class="reviewflag">'+term('待复核')+'</span>':''}
    <span class="duration">${icon(typeIcon(t))}${badge(t)}</span>
    <span class="reel-title">${esc(titleOf(t))}</span>
  </a>`;
}
function card(t,index){
  const sub=ale?t.ability[0]:t.mode,art=coverArt(t,index<(innerWidth>970?6:3));
  return `<article class="card" data-case="${t.id}">
    <a href="${galleryURL(t)}" data-action="open" data-id="${t.id}" aria-label="${L("Open task","打开任务")} · ${esc(titleOf(t))}">
    <div class="cover">${art}${notes[t.id]?'<span class="reviewflag">'+term('待复核')+'</span>':''}<span class="badge">${icon(typeIcon(t))}${badge(t)}</span>${seen.has(t.id)?'<span class="seen">'+icon('circle-check') +term('已查看')+'</span>':''}</div>
    <div class="info"><div><div class="meta">${icon(domainIcon(t))}${esc(term(t.domain))}<i></i>${esc(term(sub))}</div>
    <h2>${esc(titleOf(t))}</h2></div>${icon('arrow-up-right')}</div></a>
    ${bookmark(t)}</article>`;
}
function match(t){
  const {domain,mode,ability,progress:p}=control;
  if((domain&&domain!==t.domain)||(mode&&mode!==t.mode)||(ability&&!t.ability.includes(ability)))return false;
  if(p==='待复核'&&!notes[t.id])return false;
  if(p===progress[0]&&seen.has(t.id)||p===progress[1]&&!seen.has(t.id)||p===progress[2]&&!saved.has(t.id))return false;
  return !q.value.trim()||[t.id,t.title,TASK_TEXT[t.id],t.domain,t.mode,...t.ability,...[t.domain,t.mode,...t.ability].map(v=>terms[v]),t.prompt].join(' ').toLowerCase().includes(q.value.trim().toLowerCase());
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
  $('#active').innerHTML=active?L(filtered.length+(filtered.length===1?' match':' matches'),'找到 '+filtered.length+' 道任务')+button('reset',L('Clear filters','清除筛选'),'rotate-ccw','link'):'';
  if(!filtered.length)grid.innerHTML='<div class="empty">'+icon('search')+'<h2>'+L('No matching tasks','没有匹配的任务')+'</h2></div>';
  $('#live').textContent=L('Showing '+n+' of '+filtered.length+' tasks. ','共 '+filtered.length+' 道任务，本组 '+n+' 道。')+drawn.map(titleOf).join(L(', ','、'));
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
    $('#media-error').textContent=L("Could not load this file. Check your connection or open the source files.",'材料暂时无法加载，请检查网络或从题目源文件打开。');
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
    content=`<button class="zoomimg" data-action="zoom" data-file="${esc(f)}" title="${L("View original image","查看原图")}"><img ${mediaAttrs(t,f)} alt="${esc(filename)}">${icon('zoom-in')}</button>`;
   }else if(t.textFiles?.[f]){
    content='<pre class="datafile">'+esc(t.textFiles[f])+'</pre>';
  }else if(!f.endsWith('.wav')){
    content=`<div class="filelink">${icon('file-text')}${link(remotePath(t,f),filename)}</div>`;
  }
  if(ale||f.endsWith('.wav')){
    const a=ale?audioFile:f;
    content+=`<div class="sound ${content?'compact':''}">${content?'':ale?waves(t):icon('headphones')}<audio controls preload="metadata" ${mediaAttrs(t,a)} aria-label="${L("Audio input","音频素材")}"></audio></div>`;
  }
  const list=visual.length<=1?'':`<div class="picker">${ib('prevAsset',L("Previous file",'上一份材料'),'chevron-left',asset===0?'disabled':'')}<select aria-label="${L("Choose file","选择材料")}" id="asset">${visual.map((p,i)=>`<option value="${i}" ${i===asset?'selected':''}>${i+1}/${visual.length} · ${esc(p.split('assets/')[1])}</option>`).join('')}</select>${ib('nextAsset',L("Next file",'下一份材料'),'chevron-right',asset===visual.length-1?'disabled':'')}</div>`;
  const fileLink=p=>`<a class="link" href="${esc(ale?filePath(t,p):sourceURL(t,p))}" ${ale?'download':'target="_blank" rel="noopener"'}>${icon(ale?'download':'arrow-up-right')}${esc(p.split('/').pop())}</a>`;
  $('#player').innerHTML=`<div class="eyebrow">${icon('files')}${L("Model input","模型输入")} <span>${esc(term(t.mode))} · ${t.assets.length}${L(t.assets.length===1?" file":" files"," 份")}</span></div>${list}<div class="stage">${content}</div>
  <div id="media-error" role="status"></div><div class="filebar">${fileLink(f)}${ale&&f!==audioFile?fileLink(audioFile):''}</div>
  ${ale&&f.endsWith('.mp4')?'<small>'+L('Use the audio controls for synchronized playback. The recording may continue after the video ends.','用音频控件同步播放。画面结束后，录音可能仍在继续。')+'</small>':''}
  <div class="facts">${[t.domain,...t.ability,...(ale?[t.explore?'探索题':'常规题']:[])].map(v=>'<span>'+esc(term(v))+'</span>').join('')}</div>
  ${link(sourceURL(t),L("Task source files",'题目源文件'))}`;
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
  const hint=simple?L("Enter an answer or paste the full JSON",'填写答案，或粘贴完整 JSON'):L("Enter JSON in the required format",'按题面格式填写 JSON')+(ale?L(" or enter an array directly",'，也可直接填写数组'):'');
  return `<details class="try" ${s.val?'open':''}><summary>${icon('pencil-line')}${L("Try it yourself","自己试答")}${icon('chevron-down')}</summary>
    <textarea id="trial" aria-label="${L("Your answer","我的答案")}" placeholder="${hint}" rows="3" spellcheck="false">${esc(s.val)}</textarea>
    <div class="inline">${button('verify',L("Check answer",'核对答案'),'check','btn btn--primary')}<span role="status" id="verdict">${esc(s.english===english?s.note:"")}</span></div>
    <small>${ale?L("This preliminary check accounts for aliases, ordering and numeric tolerances.",'按题中别名、顺序和数值容差初步核对。'):L("This check compares your JSON with the reference. The original grader determines other valid answers, tolerances and partial credit.",'仅比对参考解的 JSON 内容。其他有效解、容差和部分得分请以原评分器为准。')}${L(' Your attempt stays on this page.','试答只保留在当前页面。')}</small></details>`;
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
    note=equal(v,ans,ale?current.gt:{})?L("Matches the reference answer",'与参考答案一致'):L("Does not match the reference answer",'与参考答案不一致');
  }catch{note=val?L("Check the answer format",'请检查提交格式'):L("Enter an answer first",'请先填写答案')}
  attempts.set(current.id,{val,note,english});$('#verdict').textContent=note;
}
function explanation(t){
  const frames=t.frames.map(([p,time,description],i)=>`<button class="evidence" data-action="zoom" data-file="${esc(p)}"><img ${mediaAttrs(t,p)} alt="${esc(description)}" loading="lazy"><span>${time!=null?time+' s · ':''}${esc(description||L("Figure ","图 ")+(i+1))}</span></button>`).join('');
  const links=[['tests/gt.json','判分数据'],['tests/evaluate.py','评分器'],[ale?'metadata.json':'task.toml','来源记录'],['solution/solve.sh','参考解']].map(([p,s])=>link(sourceURL(t,p),term(s))).join('');
  let answer=ale?esc(Array.isArray(t.answer.answer)?JSON.stringify(t.answer.answer):t.answer.answer):'';
  let evidence=t.method||'';
  if(!ale){
    const keys=Object.keys(t.gt);
    const kinds=[['source_provenance','素材来源记录'],['clips_meta','分段标注'],['segment_windows_s','分段时间窗'],['windows_s','时间窗'],['calls','逐次鸣叫的时间窗及个体标注'],['timestamps_sec','采样时间点'],['source_frame_range','原片帧范围'],['source_frame_ranges_half_open','原片帧范围'],['source_frames','原片帧号'],['scoring','判分规则'],['aliases','可用别名'],['details','分项记录'],['evidence','原始证据'],['thresholds','通过阈值'],['geometry','可接受的地理区域'],['clinical_metadata','病例标注'],['source_files','源文件映射'],['assignments','样本对应关系'],['transcript','对照转写文本'],['source_processids','标本来源编号']];
    const refs=kinds.filter(([k])=>keys.includes(k)).map(x=>term(x[1]));
    if(refs.length)evidence+=L(' Grading records include '+refs.join(', ')+'.',' 判分数据收录了'+refs.join('、')+'。');
    const g=t.gt;
    const count=x=>Object.keys(x||{}).length;
    if(g.reveal_timestamp_sec!=null)evidence+=L(' The original footage reveals the result at '+g.reveal_timestamp_sec+' s.',' 原片在 '+g.reveal_timestamp_sec+' 秒处揭示结果。');
    if(g.clip_start_frame!=null&&g.clip_end_frame!=null)evidence+=L(' Check frames '+g.clip_start_frame+' to '+g.clip_end_frame+' in the source.',' 核验区间为原片第 '+g.clip_start_frame+' 至 '+g.clip_end_frame+' 帧。');
    if(g.timestamps_sec&&Array.isArray(g.timestamps_sec))evidence+=L(' Reference times in seconds are '+g.timestamps_sec.join(', ')+'.',' 对照时间为片内第 '+g.timestamps_sec.join('、')+' 秒。');
    if(g.segment_windows_s)evidence+=L(' Positive offsets indicate delayed sound. Negative offsets indicate sound arriving early.',' 各段按照基准时间窗标注，正值表示声音滞后，负值表示声音超前。');
    if(g.dilate_px)evidence+=L(' The grader expands the reference mask by '+g.dilate_px+' pixels for coordinate checks.',' 原始掩码及评分容差可用于核对坐标，判分时掩码向外扩展 '+g.dilate_px+' 像素。');
    if(g.empty_slot_moves)evidence+=L(' Replay the '+g.num_atomic_moves+' recorded moves of the empty square from the initial board to reconstruct the final layout.',' 从初始布局按记录重放空格的 '+g.num_atomic_moves+' 次移动，可复原最终布局。');
    if(g.source_provenance&&typeof g.source_provenance==='string')evidence+=' '+g.source_provenance;
    if(g.clips_meta)evidence+=L(' Check the original annotations by ID for all '+count(g.clips_meta)+' clips.',' 共 '+count(g.clips_meta)+' 段，可按片段编号查阅原始标注。');
    if(g.clip_window_sec&&Array.isArray(g.clip_window_sec))evidence+=L(' Source window in seconds is '+g.clip_window_sec.join(' to ')+'.',' 原片时间窗为 '+g.clip_window_sec.join(' 至 ')+' 秒。');
    if(!evidence.trim())evidence=L('The grading data include '+Object.keys(g).slice(0,4).join(', ')+'. See the complete annotations below. The source provides no separate derivation.','原项目以 '+Object.keys(g).slice(0,4).join('、')+' 字段记录本题判分数据。下方可核对完整标注。仓库未单列推导说明。');
  }
  return `${notes[t.id]?'<p class="notice">'+icon('info')+'<span><b>'+term('待复核')+'</b> · '+esc(L(t.id==='comm-keyboard-text-001'?'The grader expects five words, but the verification note records only “than”. Check the start and end frames.':'The grader and checklist give F4 on beat three, but the verification note and fourth frame label give E4. Check the source.',notes[t.id]))+'</span></p>':''}<div class="row"><h3>${L("Reference answer","参考答案")}</h3>${button('copy',L("Copy JSON",'复制 JSON'),'copy','link')}</div>
    ${ale?`<p class="answer">${answer}</p>`:code(t.answer)}
    <h3>${L("Evidence","答案依据")}</h3><p>${esc(evidence)}</p>
    ${frames?`<div class="proofs">${frames}</div>`:''}
    ${t.checks?.length?'<ul>'+t.checks.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':''}
    <h3>${L("Passing criteria","通过条件")}</h3><p>${esc(t.rule)}</p>
    <details><summary>${L("Full grading data","完整判分数据")} · gt.json ${icon('chevron-down')}</summary>${code(t.gt)}</details>
    <h3>${L("Sources and verification","来源与复核")}</h3><p class="source">${esc([t.platform,t.source,t.license].filter(Boolean).join(' · '))}</p>
    <div class="inline">${links}</div>`;
}
function results(t){
  const runs=RESULTS[t.id]||[];
  return `<h3>${L("Task results","逐题评测")}</h3>${runs.length?runs.map(r=>`<p><b>${esc(r.model)}</b> · ${r.passed?L("Passed",'通过'):L("Failed",'未通过')}<br>${esc(r.note)}</p>`).join(''):
    '<div class="pending">'+icon('clock-3')+'<div><b>'+L('No per-task scores yet','暂无逐题成绩')+'</b><p>TODO · '+L('Awaiting model responses and grading records.','待补充真实模型的作答与判分记录。')+'</p></div></div>'}
    ${scores.length?'<p>'+L('The published pass rates cover 10 models across 122 tasks. They do not indicate whether a model passed this task.','项目已公布 10 个模型在 122 道任务上的汇总通过率，无法据此判断本题是否通过。')+'</p>':threeChecks()}
    ${button('scores',L("Project results",'查看项目评测'),'chart-no-axes-column','btn btn--secondary')}`;
}
const threeChecks=()=>'<p>'+L('The grading pipeline has been checked with reference answers. Model scores are not available yet.','项目已用标准答案校验评分流程，尚未提供真实模型的评测成绩。')+'</p>';
function drawTab(){
  const t=current;
  $$('#detail .tabs button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===tab)));
  $('#reading').innerHTML=tab===0?`<div class="markdown" lang="${ale?'zh-CN':'en'}">${markdown(t.prompt.replace(/^# 听觉推理\s*/,''))}</div>${trial(t)}<div class="bottomline">${link(sourceURL(t,'instruction.md'),L("Original prompt",'原始题面'))}${button('answer',L("Show answer and evidence",'查看答案与依据')+icon('arrow-right'),'','link')}</div>`:tab===1?explanation(t):results(t);
  $('#reading').scrollTop=0;
  if($('#trial'))$('#trial').oninput=e=>{attempts.set(t.id,{val:e.target.value});$('#verdict').textContent=''};
}
function openTask(t){
  stopMedia();
  if(!modal.open)opener=document.activeElement;
  current=t;tab=0;asset=0;
  seen.add(t.id);persistent.set('seen',[...seen]);
  modal.innerHTML=`<header class="dialoghead"><div><h2 id="task-name">${esc(titleOf(t))}</h2><small>${t.id}</small></div><div class="inline">${bookmark(t)}${ib('close',L("Close task",'关闭题目'),'x')}</div></header>
    <div class="split"><div id="player"></div><div class="reader">
      <div class="tabs">${[L("Question",'题目'),L("Answer & evidence",'答案与依据'),L("Results",'评测结果')].map((v,i)=>button('tab',v,'','',`data-index="${i}"`)).join('')}</div>
      <div id="reading" tabindex="0"></div></div></div>
    <footer class="dialogfoot"><div class="inline feedback">
     ${button('edit',L('Suggest a fix','修改建议'),'pencil-line','btn btn--primary')}${button('new',L('Suggest a task','新题建议'),'lightbulb','btn btn--primary')}
    </div>${prButton()}</footer>`;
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
  panel.innerHTML=`<header class="dialoghead"><h2 id="panel-title">${esc(title)}</h2>${ib('close',L("Close",'关闭'),'x')}</header><div class="panelbody">${html}</div>`;
  if(!panel.open)panel.showModal();$('.panelbody',panel).scrollTop=0;
  initGroup(panel);
}
function scoreboard(){showPanel(L("Model results",'模型评测结果'),scoreContent(),'wide')}
function scoreContent(){
  const has=Object.values(RESULTS).filter(rows=>rows.length).length;
  const board=scores.length?`<p>${L("Pass rates across 122 tasks with high reasoning effort and web search disabled. Timeouts count as failures.","在 122 道任务上使用 High 推理强度，禁用网络搜索。表内数值为通过率，超时按未通过计。")}</p>
    <div class="tablebox"><table><thead><tr><th>${L("Model","模型")}</th><th>${L("Overall","总计")}</th><th>${L("Micro-Perception","微感知")}</th><th>${L("Hyper-Capacity","超容量")}</th><th>${L("Super-Decoding","超解码")}</th></tr></thead><tbody>
    ${scores.map(([model,,...values])=>`<tr><th>${esc(model)}</th>${values.map(s=>'<td>'+esc(s)+'%</td>').join('')}</tr>`).join('')}
    </tbody></table></div><small>${L("Claude-Opus-5-6 timed out on 80 of 122 tasks. These are aggregate results.","Claude-Opus-5-6 的 122 题中有 80 题超时。表格仅展示项目汇总结果。")}</small>
    <div class="inline">${link(repo+'/blob/'+rev+'/README_zh.md',L("Source",'结果出处'))}</div>`:`<div class="pending">${icon('clock-3')}<div><b>${L("No model results yet","暂无模型评测结果")}</b>${threeChecks()}</div></div>${link(repo+'/tree/'+rev,L("Project records",'查看项目记录'))}`;
  return board+`<h3>${L("Task records","逐题记录")}</h3><p>${has?L('Results for '+has+' tasks.','已有 '+has+' 道任务的评测记录。'):L("TODO · Awaiting model outputs and grading records for each task.",'TODO · 待项目提供逐题的模型输出与判分记录。')}</p>`;
}
function suggestion(mode){
  const t=current,edit=mode==='edit',what=edit?'修改建议':'新题建议';
  const title='['+short+']['+what+']['+(edit?'任务':'源自')+':'+t.id+'] '+titleOf(t);
  const body=english?[
    '> Keep the project, suggestion type and task ID in the title.','',
    (edit?'Related task':'Inspired by')+' **'+titleOf(t)+'** ('+short+' / '+t.id+')',sourceURL(t),'',
    ...(edit?['### What needs changing?','Identify the material, time, prompt, answer or scoring condition.','','### Proposed correction and evidence','Describe the change and how to verify it.']:['### New question','Describe the question and the materials the model would receive.','','### Link to this task','Explain what inspired the new idea.','','### Answer and verification','Describe how the answer can be verified and graded.'])
  ].join('\n'):[
    '> 请保留标题中的项目、建议类型和任务 ID，便于自动归类。','',
    (edit?'关联任务':'灵感来源')+' **'+titleOf(t)+'** ('+short+' / '+t.id+')',sourceURL(t),'',
    ...(edit?['### 需要修改的地方','请标出有问题的材料、时间点、题面、答案或评分条件。','','### 修改建议与依据','请写出建议改法和可核验依据。']:['### 新问题','请写出问题、需要提供给模型的材料。','','### 与原题的关系','描述原题引发的新思路。','','### 预期答案与验证方法','说明答案来源和可复核的评分条件。'])
  ].join('\n');
  const url=target+'/issues/new?'+new URLSearchParams({title,body});
  showPanel(L(edit?'Suggest a fix':'Suggest a task',what),`<p class="notice">${icon('info')}<strong>${L("Keep the issue title format, including the category and original task ID. Write your suggestion in the body.","请勿修改 Issue 标题格式。请在正文填写建议，保留标题中的建议类型和原任务 ID。")}</strong></p>
    <h3>${L("Prefilled title","预填标题")}</h3>${code(title)}
    <p>${edit?L("Describe the issue with the input, question, answer or grading rule and explain the correction.",'可以指出输入材料、问题、答案或评分规则中的具体问题，并附上修改理由。'):L("Describe the question this task inspired, the input materials and how to verify the answer.",'请描述这道题引发的新问题，以及可用的材料和核验方法。')}</p>
    <small>${L("Open ","前往 ")}${esc(target.replace('https://github.com/',''))}${SITE.privateReview?L(" (private)",'（私有）'):''}${L('. Review and submit on GitHub.','，由你在 GitHub 确认提交。')}</small>
    <div class="inline end">${button('close',L("Cancel",'取消'),'','btn btn--secondary')}${link(url,L("Continue to GitHub",'前往 GitHub 填写'),'btn btn--primary')}</div>`);
}
function pullRequestURL(task){
  const ref=task?.id;
  const pr=new URLSearchParams({expand:'1',title:'['+short+'][新增任务] '+(ref?'源自 '+ref:'完整任务包'),body:english?'## New task\n\n'+(ref?'Inspired by '+ref+'\n'+sourceURL(task)+'\n':'')+'\n## Sources and permissions\n\n## Evidence and local tests\n':'## 新任务说明\n\n'+(ref?'参考任务 '+ref+'\n'+sourceURL(task)+'\n':'')+'\n## 材料来源与授权\n\n## 核验依据与本地测试结果\n'});
  return target+'/compare?'+pr;
}
function contribute(){
  const branch=target+'/upload/main/tasks',ref=current?.id;
  const tree=english?[
    'tasks/<domain>-<task>-<id>/','├── instruction.md         Prompt and output format','├── task.toml              Harbor settings and sources',...(ale?['├── metadata.json          Time windows, hashes and evidence']:[]),'├── environment/','│   ├── Dockerfile         Runtime','│   └── assets/            Model inputs','├── solution/solve.sh      Reference answer generator','└── tests/','    ├── gt.json            Ground truth and scoring parameters','    ├── evaluate.py        Grader',...(ale?['    ├── evidence/          Verification frames']:[]),'    └── test.sh            Test entry point'
  ].join('\n'):['tasks/<领域>-<任务>-<编号>/','├── instruction.md         模型看到的问题与提交格式','├── task.toml              Harbor 配置和来源信息',...(ale?['├── metadata.json          时间窗、哈希、证据索引']:[]),'├── environment/','│   ├── Dockerfile         运行环境','│   └── assets/            模型输入文件','├── solution/solve.sh      生成参考答案','└── tests/','    ├── gt.json            标准标注与判分参数','    ├── evaluate.py        评分器',...(ale?['    ├── evidence/          核验帧']:[]),'    └── test.sh            评分入口'].join('\n');
  showPanel(L("Submit a task via pull request",'通过 PR 提交完整任务'),`<p>${L("Target repository ","目标仓库为 ")}${link(target,target.replace('https://github.com/',''))} ${SITE.privateReview?L("(private review)",'（私有评审）'):''}${L('.','。')}${ref?L(' Inspired by '+esc(ref)+'.','本次投稿关联 '+esc(ref)+'。'):''}</p>
    <div class="inline"><a class="btn btn--primary" href="example.zip" download="${example}.zip">${icon('download')}${L("Download example","下载完整示例")}</a>${link(repo+'/tree/'+rev+'/tasks/'+example,example)}</div>
    <h3>${L("Task files","任务文件")}</h3>${code(tree)}${current?link(sourceURL(current),L("View all files for this task",'查看当前题完整目录')):''}
    <h3>${L("Build and validate","构造与验证")}</h3><ol>
    <li>${L("Unzip the example. Rename the folder with a new task ID, then update the configuration and scripts. Record the source and permissions for every file you share.","解压示例，使用新的任务 ID 重命名文件夹，并同步修改配置和脚本。只使用允许提交的材料，记录来源和授权。")}</li>
    <li>${ale?L("Use 48 kHz, 16-bit stereo PCM recordings and silent supporting video. Record the cutoff, source window and verification frames in metadata.json.",'保留 48 kHz、16 位双声道 PCM 录音。辅助视频不带音轨，在 metadata.json 中标明画面截止点、原片时间窗和核验帧。'):L("Specify silent video, audiovisual or multi-image input. Record the resolution, frame rate, source, permissions and privacy measures. Remove audio tracks from silent videos.",'明确静音视频、视听融合或多图输入，记录分辨率、帧率、来源、许可及隐私处理。静音任务应移除音轨。')}</li>
    <li>${L("Specify input paths, the question, output type and tolerances. Keep answers and evidence in the tests directory and out of filenames and model inputs.","题面写清输入路径、问题、输出类型与允许误差。答案和证据置于测试目录，避免文件名或模型输入泄露答案。")}</li>
    <li>${L("Run the reference solution with Harbor and Docker. Check that incorrect answers fail and record the commands and output.","在已配置 Harbor 和 Docker 的环境中验证参考解，确认错误答案不能通过。记录命令和输出。")}</li></ol>
    ${code('harbor run -p tasks/<'+L('task-id','任务 ID')+'> -a oracle -n 1')}
    <h3>${L("Submit to GitHub","提交到 GitHub")}</h3><p>${L("Upload the extracted task folder to tasks/ on a new branch, or use an existing branch. Open a pull request with the sources, verification method and test results.","将解压后的题目文件夹上传到 tasks/，选择新分支，随后创建 Pull Request。已有分支可直接发起 PR。请在正文列出来源、核验方式和测试结果。")}</p>
    <div class="inline">${link(branch,L("Upload folder",'上传文件夹'),'btn btn--secondary')}${link(pullRequestURL(current),L("Open pull request",'发起 PR'),'btn btn--primary')}</div>
    <div class="community"><div><h3>${L("WeChat group","微信交流群")}</h3>${groupInfo()}</div></div>`,'wide');
}
async function copyAnswer(){
  const v=JSON.stringify(current.answer,null,2),btn=$('[data-action=copy]');
  try{await navigator.clipboard.writeText(v);btn.textContent=L("Copied",'已复制')}
  catch{
    const tmp=document.createElement('textarea');modal.appendChild(tmp);tmp.value=v;tmp.select();
    if(document.execCommand('copy')){tmp.remove();btn.textContent=L("Copied",'已复制')}else{tmp.readOnly=true;$('#reading').prepend(tmp);tmp.select();btn.textContent=L("Please copy manually",'请手动复制')}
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
    case 'zoom':preview.innerHTML=ib('close',L("Close image",'关闭图片'),'x')+`<img ${mediaAttrs(current,el.dataset.file)} alt="${esc(el.dataset.file)}">`;preview.showModal();break;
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
