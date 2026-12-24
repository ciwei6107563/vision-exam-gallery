// Parametric line drawings for the examples. Diagrams are illustrative, never model inputs.
'use strict';
window.examDrawing = function examDrawing(type, small=false) {
  let ink='',mark,caption, bounds=[Infinity,Infinity,-Infinity,-Infinity];
  const p=(x,y,z=0)=>{
    const a=x-y,b=(x+y)*(type==='keyboard'?.605:.49)-z;
    bounds=[Math.min(bounds[0],a),Math.min(bounds[1],b),Math.max(bounds[2],a),Math.max(bounds[3],b)];
    return [+a.toFixed(2),+b.toFixed(2)];
  };
  const polygon=(pts,cls='')=>ink+='<'+'polygon class="'+cls+'" points="'+pts.join(' ')+'"/>';
  const line=(...pts)=>ink+='<polyline fill="none" points="'+pts.join(' ')+'"/>';
  function side(x,y,z,w,d,h,inset=0){
    const a=p(x,y+d,z),b=p(x+w,y+d,z),c=p(x+w,y,z);
    const A=p(x+inset,y+d-inset,z+h),B=p(x+w-inset,y+d-inset,z+h),C=p(x+w-inset,y+inset,z+h);
    polygon([a,b,B,A]);polygon([b,c,C,B]);
    polygon([A,B,C,p(x+inset,y+inset,z+h)]);
  }
  function circle(x,y,z,r) {
    const [u,v]=p(x,y,z);
    ink+=`<ellipse cx="${u}" cy="${v}" rx="${1.414*r}" ry="${.693*r}"/>`;
  }
  function focus(x,y,z,s){mark=p(x,y,z);caption=document.documentElement.lang==='zh-CN'?({'Key press':'按键','Key attack':'落键','Cue ball':'母球','String bed':'拍面'})[s]:s}
  function keyboard(){
    const W=513,D=210;
    for(const [x,y] of [[25,D-29],[450,D-29],[450,12]])side(x,y,-7,33,17,7,1);
    side(0,0,0,W,D,6,-2);side(-2,-2,6,W+4,D+4,15);side(-2,-2,21,W+4,D+4,6,3);
    side(5,5,27,W-10,D-10,1,1);
    for(const x of [11,W-11])for(const y of [11,D-11]){circle(x,y,28,2.6);line(p(x-1.8,y,28),p(x+1.8,y,28))}
    const captions=['QWERTYUIOP','ASDFGHJKL','ZXCVBNM'];
    const rows=[
      [1,0,1,1,1,1,0,1,1,1,1,0,1,1,1,1],[1,1,1,1,1,1,1,1,1,1,1,1,1,2],
      [1.5,1,1,1,1,1,1,1,1,1,1,1,1,1.5],[1.75,1,1,1,1,1,1,1,1,1,1,1,2.25],
      [2.25,1,1,1,1,1,1,1,1,1,1,2.75],[1.25,1.25,1.25,6.25,1.25,1.25,1.25,1.25]];
    for(let row=0;row<6;row++){
      const y=14+row*32+(row?7:0);
      let x=16;
      rows[row].forEach((units,i)=>{
        if(!units){x+=32;return}
        const w=units*32-2.4,accent=row===2&&i===8;
        if(accent)ink+='<g class="red">';
        side(x,y,28,w,29,3);side(x,y,31,w,29,13,3.8);
        side(x+3.8,y+3.8,44,w-7.6,21.4,1,1.7);
        const key=captions[row-2]?.[i-1]||(row===1&&i>0&&i<=10?i%10:row===0&&i?'F'+(i-Math.ceil(i/5)):'');
        if(key!==''&&!small){
          const [u,v]=p(x+8,y+12,45);
          ink+=`<text transform="matrix(1 .605 -1 .605 ${u} ${v})" font-size="7" stroke="none" fill="currentColor">${key}</text>`;
        }
        if(accent){focus(x+w*.76,y+8,46,'Key press');ink+='</g>'}
        x+=units*32;
      });
    }
    for(let i=0;i<26;i++)line(p(W+2,30+4*i,10),p(W+2,30+4*i,17));
    for(let i=0;i<4;i++)line(p(9,D+2,10+i*2),p(505,D+2,10+i*2));
  }
  function piano(){
    const w=650,d=214;
    for(const x of [12,616]){
      side(x,10,-118,22,189,8,1);
      side(x,16,-110,22,165,111);side(x+3,16,-107,16,165,106);
    }
    side(28,17,-66,594,7,64);
    side(216,20,-109,218,29,16);
    for(let i=0;i<3;i++)side(290+i*30,35,-105,17,40,6,2);
    side(0,0,0,w,d,20);side(0,0,20,w,d,5,2);
    side(0,0,25,w,114,33,3);
    side(4,4,58,w-8,105,2,3);
    for(const x of [24,490]){
      side(x,15,60,136,81,2,1);
      for(let j=0;j<31;j++)line(p(x+4,19+j*2.4,62),p(x+132,19+j*2.4,62));
    }
    for(const x of [181,207,233,409,435,461]){
      for(let y=0;y<3;y++)side(x,16+y*13,60,18,9,2,1);
      circle(x+9,74,60,9);circle(x+9,74,65,9);circle(x+9,74,66,7);
    }
    side(268,15,60,121,64,3,2);side(272,19,63,113,56,1,1);
    for(let j=0;j<10;j++)side(269+j*12,86,60,10,6,3);
    side(0,114,25,25,99,33,2);
    for(let i=0;i<35;i++){
      const x=26+i*17;
      side(x,114,25,16.6,95,15,.6);
      side(x+.3,114,40,16.2,96,2,.3);
    }
    for(let i=0;i<34;i++)if(![2,6].includes(i%7)){
      const x=38+i*17,accent=i===19;
      if(accent)ink+='<g class="red">';
      side(x,114,42,9.7,60,13,1);
      side(x+1,115,55,7.7,58,1,.4);
      if(accent){focus(x+8,136,56,'Key attack');ink+='</g>'}
    }
    side(624,114,25,26,99,33,2);
    for(let i=0;i<4;i++)line(p(8,214,5+3*i),p(642,214,5+3*i));
    for(const x of [8,625]){circle(x+8,198,58,3);circle(x+8,198,58,1.5)}
  }
  function table(){
    const w=510,d=280;
    for(const x of [20,245,454])for(const y of [24,225]){
      side(x-2,y-2,-165,40,40,9,1);
      side(x+4,y+4,-156,28,28,92,-4);
      for(let j=0;j<4;j++)side(x,y,-88+5*j,36,36,4,-2);
      side(x-2,y-2,-67,40,40,22,-4);
      for(let j=0;j<5;j++)line(p(x+8+j*3,y+32,-155),p(x+6+j*4,y+35,-89));
    }
    side(8,8,-54,w-16,d-16,44,-4);
    side(0,0,-10,w,d,10);side(0,0,0,w,d,4,3);
    for(const x of [20,273])side(x,0,4,217,22,12,2);
    for(const x of [0,w-22])side(x,20,4,22,d-40,12,2);
    for(const x of [20,273])side(x,d-22,4,217,22,12,2);
    for(const x of [14,w/2,w-14])for(const y of [14,d-14]){
      for(const r of [14,11,9,8])circle(x,y,15,r);
    }
    for(let i=1;i<8;i++)if(i!==4)for(const y of [10,d-10])circle(i*w/8,y,16,2);
    for(let j=0;j<4;j++)line(p(10,d-3,-15-8*j),p(w-5,d-3,-15-8*j),p(w-5,8,-15-8*j));
    line(p(114,23,5),p(114,d-23,5));
    line(...Array.from({length:41},(_,i)=>p(114-39*Math.sin(i*.07854),d/2+39*Math.cos(i*.07854),5)));
    polygon([p(-67,156,14),p(233,132,14),p(233,134,14),p(-67,162,14)]);
    for(const [x,y] of [[101,65],[411,190],[390,164],[368,184],[344,52],[254,132],[300,126]]){
      if(x===254){ink+='<g class="red">';focus(254,132,13,'Cue ball')}
      const [a,b]=p(x,y,13);
      ink+=`<circle cx="${a}" cy="${b}" r="9"/><ellipse cx="${a+2}" cy="${b-3}" rx="3" ry="2"/>`;
      if(x===254)ink+='</g>';
    }
  }
  function racket(){
    const loop=(rx,ry,z)=>Array.from({length:97},(_,i)=>p(rx*Math.cos(i*Math.PI/48),ry*Math.sin(i*Math.PI/48),z));
    for(const z of [-8,-5,-2,1,4])polygon(loop(158,127,z));
    polygon(loop(149,118,4));
    for(let i=-11;i<=11;i++){
      const x=i*12.4,y=118*Math.sqrt(1-(x/149)**2);
      line(p(x,-y,4),p(x,y,4));
      if(i>0&&i<3)ink+='<g class="red">';
      const v=i*9.9,u=149*Math.sqrt(1-(v/118)**2);
      line(p(-u,v,4),p(u,v,4));
      if(i>0&&i<3)ink+='</g>';
    }
    for(let j=0;j<72;j++)circle(Math.cos(j*Math.PI/36)*154,Math.sin(j*Math.PI/36)*123,4,1.8);
    for(let i=0;i<5;i++)side(152,-4,-4+i*1.5,279,8,1.5);
    side(145,-6,-7,28,12,14,2);side(421,-13,-12,161,26,24,2);
    for(let j=0;j<18;j++)line(p(422+j*8,11,-10),p(422+j*8,11,12),p(434+j*8,-11,12));
    side(579,-16,-14,9,32,28,2);
    const axis=[246,-141];
    for(let j=0;j<16;j++){
      const ring=(r,t,z)=>p(axis[0]+r*Math.cos(t*Math.PI/8),axis[1]+r*Math.sin(t*Math.PI/8),z);
      polygon([ring(15,j,24),ring(46,j-.6,100),ring(50,j,106),ring(46,j+.6,100),ring(15,j+.4,24)]);
      line(ring(15,j,24),ring(48,j,103));
      for(let k=0;k<3;k++)line(ring(25+k*4,j,48+k*10),ring(25+k*4,j+1,48+k*10));
    }
    for(let i=0;i<10;i++)circle(...axis,7+i*2,Math.sqrt(15**2-Math.min(0,i*1.4-13)**2));
    focus(61,15,4,'String bed');
  }
  ({keyboard,piano,table,racket})[type]();
  const [l,t,r,b]=bounds;
  const scale=Math.min(686/(r-l),515/(b-t)),dx=354-(l+r)*scale/2,dy=270-(t+b)*scale/2;
  const [mx,my]=[dx+mark[0]*scale,dy+mark[1]*scale];
  const tx=Math.min(603,mx+35),ty=my-20;
  return `<svg class="draft" viewBox="0 0 708 540" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" fill="var(--sheet-color,var(--bg))">
    <g transform="translate(${dx} ${dy}) scale(${scale})" stroke-width="${(small?1.85:1.12)/scale}">${ink}</g>
    ${small?'':`<g class="red leader" stroke-width="1.65"><path d="M${mx} ${my} L${tx} ${ty+6} L${tx+78} ${ty+6} L713 223 H730" fill="none"/><circle cx="${mx}" cy="${my}" r="3" fill="currentColor"/><text x="${tx}" y="${ty}" fill="currentColor" font-size="16" font-weight="550" stroke="var(--bg)" stroke-width="4" paint-order="stroke">${caption}</text></g>`}
  </svg>`;
};
