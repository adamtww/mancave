// ---------------- Walls level: one wall face-on, with the plan underneath to pick walls ----------------
// A wall face is the part of a wall you see from one space. Where a room meets an outside wall, that wall splits;
// a room wall has two faces, one from each side. Wall objects are placed by dragging them along the wall and up or down.
var WV={face:null,off:{},oy:{},z:{},drag:null},WVVIEW=function(){return innerWidth<600?10:16};
function wvDir(f){return f.ax==='x'?(f.vs>0?'North':'South'):(f.vs>0?'West':'East')}
function wvRot(f){return f.ax==='x'?(f.vs>0?0:2):(f.vs>0?3:1)}
function wvLine(f){return f.ext?f.at:f.at+f.vs*WH}
function wvFlip(f){return (f.ax==='x'&&f.vs<0)||(f.ax==='y'&&f.vs>0)}
function wvSpName(sp){if(sp==='o')return 'Open floor';var r=rBy(sp);return r?(r.n||'Room'):'Room'}
// every wall face in the building, split by the space you'd stand in to see it
function wvFaces(){var W=P.room.w,D=P.room.d,H=P.room.h||10,segs=[],out=[],seen={};
 segs.push({ax:'x',at:0,a:0,b:W,vs:[1],ext:1},{ax:'x',at:D,a:0,b:W,vs:[-1],ext:1},{ax:'y',at:0,a:0,b:D,vs:[1],ext:1},{ax:'y',at:W,a:0,b:D,vs:[-1],ext:1});
 RM().forEach(function(r){[['x',r.y,r.x,r.x+r.w],['x',r.y+r.d,r.x,r.x+r.w],['y',r.x,r.y,r.y+r.d],['y',r.x+r.w,r.y,r.y+r.d]].forEach(function(q){var lim=q[0]==='x'?D:W;if(q[1]<=.01||q[1]>=lim-.01)return;segs.push({ax:q[0],at:q[1],a:q[2],b:q[3],vs:[1,-1],ext:0,room:r.id})})});
 segs.forEach(function(s){s.vs.forEach(function(vs){var run=null,flush=function(){if(run&&run.b-run.a>=1){var k=s.ax+'|'+s.at+'|'+vs+'|'+run.a+'|'+run.b;if(!seen[k]){seen[k]=1;out.push(run)}}run=null};
  for(var t=s.a;t<s.b-1e-6;t+=.5){var t2=Math.min(s.b,t+.5),m=(t+t2)/2,o=s.at+vs*1,pt=s.ax==='x'?{x:m,y:o}:{x:o,y:m},r=roomAt(pt.x,pt.y),sp=r?r.id:'o';
   if(run&&run.sp===sp)run.b=t2;else{flush();run={ax:s.ax,at:s.at,a:t,b:t2,vs:vs,ext:s.ext,room:s.room||null,sp:sp}}}flush()})});
 out.forEach(function(f){var r=f.sp==='o'?null:rBy(f.sp),own=f.room?rBy(f.room):null;f.id=f.ax+f.at+'_'+f.vs+'_'+f.a;f.len=f.b-f.a;
  f.h=f.ext?(r?Math.min(r.h||H,H):H):Math.min((own&&own.h)||H,H);f.ceil=r?Math.min(r.h||H,H):H;
  f.nm=f.ext||(own&&f.sp===own.id)?wvDir(f)+' wall':(own?own.n||'Room':'Room')+' wall ('+({North:'south',South:'north',East:'west',West:'east'})[wvDir(f)]+' side)';
  f.sub=(f.ext?'Outside wall':'Room wall')+', '+(f.sp==='o'?'open floor':'inside '+wvSpName(f.sp).toLowerCase())});
 return out.sort(function(a,b){return (a.sp==='o'?1:0)-(b.sp==='o'?1:0)||(a.ext?0:1)-(b.ext?0:1)})}
function wvPos(f,t,len){return wvFlip(f)?f.b-t-len:t-f.a}
function wvT(f,p,len){return wvFlip(f)?f.b-p-len:f.a+p}
// wall objects hanging on this face
function wvOn(f,it){var c=defOf(it);if(!isWM(c)||(it.rot%4)!==wvRot(f))return false;var b=ibox(it),L=wvLine(f),R=wvRot(f),e=.02;
 var back=R===0?b.y:R===2?b.y+b.d:R===3?b.x:b.x+b.w;if(Math.abs(back-L)>e)return false;var t0=f.ax==='x'?b.x:b.y,t1=t0+(f.ax==='x'?b.w:b.d);return t0>=f.a-e&&t1<=f.b+e}
function wvStuff(f){var o={its:[],rects:[]},L=wvLine(f),side=function(lo,hi){return f.vs>0?(lo>=L-.05&&lo<=L+1.6):(hi<=L+.05&&hi>=L-1.6)};
 P.items.forEach(function(it){var c=defOf(it);if(!c||c.ceiling)return;var b=ibox(it);
  if(isWM(c)){if(wvOn(f,it)){var R=wvRot(f),len=R%2?b.d:b.w,t0=f.ax==='x'?b.x:b.y,vr=vRange(c);o.its.push({it:it,c:c,p:wvPos(f,t0,len),len:len,y0:vr[0],y1:vr[1]})}return}
  var lo=f.ax==='x'?b.y:b.x,hi=lo+(f.ax==='x'?b.d:b.w),t0=f.ax==='x'?b.x:b.y,t1=t0+(f.ax==='x'?b.w:b.d);if(!side(lo,hi)||t1<=f.a||t0>=f.b)return;
  var a=Math.max(t0,f.a),bb=Math.min(t1,f.b);o.rects.push({k:'floor',n:agShort(c.n),p:wvPos(f,a,bb-a),len:bb-a,y0:0,y1:topOf(c)})});
 var seg=function(g,y0,y1,k,roll){if(!g)return;var lx=f.ax==='x'?g.a.y:g.a.x;if(Math.abs(lx-f.at)>.05)return;var t0=f.ax==='x'?Math.min(g.a.x,g.b.x):Math.min(g.a.y,g.b.y),t1=f.ax==='x'?Math.max(g.a.x,g.b.x):Math.max(g.a.y,g.b.y);
  if(t1<=f.a||t0>=f.b)return;var a=Math.max(t0,f.a),b=Math.min(t1,f.b);o.rects.push({k:k,roll:roll,p:wvPos(f,a,b-a),len:b-a,y0:y0,y1:y1})};
 EW().forEach(function(w){seg(wGeoOf('B',w),w.sill||0,wTop(w),'win')});RM().forEach(function(r){(r.wins||[]).forEach(function(w){seg(wGeoOf(r.id,w),w.sill||0,wTop(w),'win')});(r.doors||[]).forEach(function(d){seg(dGeo(r,d),0,6.8,'door')})});
 ED().forEach(function(d){seg(eGeo(d),0,d.k==='roll'?eH(d):6.8,'door',d.k==='roll')});return o}
function wvFace(){var F=wvFaces();if(!F.length)return null;var f=WV.face&&F.filter(function(x){return x.id===WV.face})[0];if(!f){f=F.filter(function(x){return x.sp==='o'&&x.ext&&x.ax==='x'&&x.vs>0})[0]||F[0];WV.face=f.id}return f}
function wvLen(f){return wvGeo&&wvGeo.f.id===f.id?wvGeo.vl:Math.min(f.len,WVVIEW())}
// would this wall object fit at p along face f, y0 off the floor? returns the plan spot, or why not
function wvTry(it,f,p,y0){var c0=defOf0(it),old=it.y0,R=wvRot(f),m=dims(it,R),len=R%2?m.d:m.w,dep=R%2?m.w:m.d,L=wvLine(f),t=wvT(f,p,len);
 var x=f.ax==='x'?t:(R===3?L:L-dep),y=f.ax==='x'?(R===0?L:L-dep):t;it.y0=y0;var c=defOf(it),b={x:x,y:y,w:m.w,d:m.d},why='';
 if(p<-1e-6||p+len>f.len+1e-6)why='Off the end of the wall';else if(y0<-1e-6||y0+(+c.h||0)>f.h+1e-6)why=y0<0?'Below the floor':'Above the top of this wall';
 else if(!ok(b,clr(c,b,R),others(it),P.room.w,P.room.d,c))why=wmWinClash(b,c)?'Covers a window':!wallOK(b,null,false)?'Blocks a door':'Something else is there at that height';
 if(old===undefined)delete it.y0;else it.y0=old;return {x:x,y:y,rot:R,y0:y0,why:why,len:len}}
function wvSet(it,s){it.x=s.x;it.y=s.y;it.rot=s.rot;var d=+defOf0(it).y0||0;if(Math.abs(s.y0-d)<1e-6)delete it.y0;else it.y0=s.y0;it.placed=1}
// drawing one face
function wvSvg(f,x0,top,sc,gh){var H=wvHv(f),o=wvStuff(f),X=function(p){return x0+p*sc},Y=function(h){return top+(H-h)*sc},g='',k=function(c){return CATCOLOR[c.c]||'#5b7fb0'};
 g+='<rect x="'+X(0)+'" y="'+Y(f.h)+'" width="'+f.len*sc+'" height="'+f.h*sc+'" fill="#fbfaf7" stroke="#3a3936" stroke-width="2"/>';
 if(f.ceil>f.h+.01&&f.sp==='o')g+='<text x="'+(X(f.len)-4)+'" y="'+(Y(f.h)-6)+'" font-size="10.5" fill="#8a867c" text-anchor="end">open above · ceiling at '+fmt(f.ceil)+' ft</text>';
 for(var h=2;h<f.h;h+=2)g+='<line x1="'+X(0)+'" y1="'+Y(h)+'" x2="'+X(f.len)+'" y2="'+Y(h)+'" stroke="#efece5"/>';
 o.rects.forEach(function(r){var x=X(r.p),y=Y(r.y1),w=r.len*sc,hh=(r.y1-r.y0)*sc;
  if(r.k==='win')g+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+hh+'" fill="#d7ecf8" stroke="#6a9fc2" stroke-width="2"/><line x1="'+(x+w/2)+'" y1="'+y+'" x2="'+(x+w/2)+'" y2="'+(y+hh)+'" stroke="#6a9fc2"/><text x="'+(x+w/2)+'" y="'+(y-5)+'" font-size="10.5" text-anchor="middle" fill="#8a867c">window</text>';
  else if(r.k==='door')g+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+hh+'" fill="#fbfaf7" stroke="#8a867c" stroke-width="1.5" stroke-dasharray="6 3"/><text x="'+(x+w/2)+'" y="'+(y-5)+'" font-size="10.5" text-anchor="middle" fill="#8a867c">'+(r.roll?'roll-up door':'door')+'</text>';
  else g+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+hh+'" rx="3" fill="#e4e0d6" stroke="#bdb7aa"><title>'+esc(r.n)+'</title></rect>'});
 g+=wvFloorLabels(o.rects.filter(function(r){return r.k==='floor'}),X,Y,sc);
 o.its.concat(gh&&gh.add?[gh.add]:[]).forEach(function(q){var it=q.it,dr=gh&&gh.u===it.u,p=dr?gh.p:q.p,y0=dr?gh.y0:q.y0,c=q.c,len=q.len,hh=(+c.h||0),x=X(p),y=Y(y0+hh),w=len*sc,hp=hh*sc,on=sel===it.u||dr,bad=dr&&gh.why,col=k(c);
  var art=WFRONT[it.r];g+='<g class="wvit" data-u="'+it.u+'"'+(dr?' opacity=".92"':'')+'><title>'+esc(c.n)+'</title>'+(art?'<g transform="translate('+x+','+y+') scale('+sc+')">'+art(len,hh)+'</g><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+hp+'" rx="2" fill="transparent" stroke="'+(bad?'#d63031':on?'#2f7de1':'none')+'" stroke-width="'+(on||bad?2.6:0)+'"/>':'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+hp+'" rx="3" fill="'+col+'2e" stroke="'+(bad?'#d63031':on?'#2f7de1':col)+'" stroke-width="'+(on||bad?2.6:1.6)+'"/>')+(!art&&w>48&&hp>15?'<text x="'+(x+w/2)+'" y="'+(y+hp/2+4)+'" font-size="11" font-weight="600" text-anchor="middle" fill="#2b2a27" pointer-events="none">'+esc(agShort(c.n).replace(/ \(.*/,''))+'</text>':'')+'</g>';
  if(on)g+='<g pointer-events="none"><g transform="translate('+(x+w/2)+','+(y-15)+')"><rect x="-42" y="-11" width="84" height="22" rx="11" fill="'+(bad?'#d63031':'#1d4f91')+'"/><text y="4" text-anchor="middle" font-size="11.5" font-weight="700" fill="#fff">'+fmt(y0)+'–'+fmt(y0+hh)+' ft</text></g><line x1="'+(x+w/2)+'" y1="'+(y+hp)+'" x2="'+(x+w/2)+'" y2="'+Y(0)+'" stroke="#2f7de1" stroke-dasharray="3 3"/></g>'});
 if(gh&&gh.why)g+='<text x="'+X(f.len/2)+'" y="'+(Y(f.h)-8)+'" font-size="12.5" font-weight="700" fill="#d63031" text-anchor="middle">'+esc(gh.why)+'</text>';
 g+='<line x1="'+(X(0)-24)+'" y1="'+Y(0)+'" x2="'+(X(f.len)+24)+'" y2="'+Y(0)+'" stroke="#3a3936" stroke-width="3"/>';for(var t=0;t<=H;t+=2)g+='<text x="'+(X(0)-6)+'" y="'+(Y(t)+4)+'" font-size="10.5" text-anchor="end" fill="#8a867c">'+t+'</text>';
 var s6=sc;g+='<g fill="#cfcabf"><circle cx="'+(X(0)-16)+'" cy="'+(Y(6)+s6*.42)+'" r="'+s6*.42+'"/><rect x="'+(X(0)-16-s6*.36)+'" y="'+(Y(6)+s6)+'" width="'+s6*.72+'" height="'+s6*5+'" rx="'+s6*.3+'"/></g>';return g}
// the plan underneath: every face is a tap target; the one you're on is solid blue, with you standing in front of it
function wvMap(F,f,k,bw,bh){var W=P.room.w,D=P.room.d,pad=2.6,v=wvMV(bw,bh),g='<svg width="'+bw+'" height="'+bh+'" viewBox="'+v.x+' '+v.y+' '+v.w+' '+v.h+'">';
 g+='<rect x="0" y="0" width="'+W+'" height="'+D+'" fill="#fbfaf7" stroke="#3a3936" stroke-width=".4"/>';RM().forEach(function(r){g+='<rect x="'+r.x+'" y="'+r.y+'" width="'+r.w+'" height="'+r.d+'" fill="'+rCol(r)+'" fill-opacity=".09" stroke="#3a3936" stroke-width=".35"/>'+(r.w>6?'<text x="'+(r.x+r.w/2)+'" y="'+(r.y+r.d/2+.5)+'" font-size="'+Math.min(1.6,r.w/6)+'" text-anchor="middle" fill="#7a6fa8" font-weight="600">'+esc(r.n||'')+'</text>':'')});
 P.items.forEach(function(it){var c=defOf(it);if(!c||c.ceiling)return;var b=ibox(it);if(isWM(c))g+='<rect class="wvmi" data-u="'+it.u+'" x="'+b.x+'" y="'+b.y+'" width="'+Math.max(b.w,.4)+'" height="'+Math.max(b.d,.4)+'" fill="'+(CATCOLOR[c.c]||'#5b7fb0')+'" fill-opacity=".7" stroke="'+(sel===it.u?'#2f7de1':'none')+'" stroke-width=".3"/>';else g+='<rect x="'+b.x+'" y="'+b.y+'" width="'+b.w+'" height="'+b.d+'" rx=".15" fill="#e4e0d6" stroke="#bdb7aa" stroke-width=".08" pointer-events="none"/>'});
 F.forEach(function(q){var off=q.vs*(q.ext?.8:.95),l=q.ax==='x'?[q.a+.35,q.at+off,q.b-.35,q.at+off]:[q.at+off,q.a+.35,q.at+off,q.b-.35];g+='<line class="wvpw'+(q===f?' cur':'')+'" data-f="'+q.id+'" x1="'+l[0]+'" y1="'+l[1]+'" x2="'+l[2]+'" y2="'+l[3]+'"><title>'+esc(q.nm+' · '+q.sub)+'</title></line>'});
 if(f){var o=WV.off[f.id]||0,t0=wvT(f,o,wvLen(f)),off=f.vs*(f.ext?.8:.95),bw=1.9;g+=f.ax==='x'?'<rect class="wvbr" x="'+t0+'" y="'+(f.at+off-bw/2)+'" width="'+wvLen(f)+'" height="'+bw+'" rx="'+bw/2+'"/>':'<rect class="wvbr" x="'+(f.at+off-bw/2)+'" y="'+t0+'" width="'+bw+'" height="'+wvLen(f)+'" rx="'+bw/2+'"/>';
  var cx=f.ax==='x'?(f.a+f.b)/2:f.at+f.vs*4,cy=f.ax==='x'?f.at+f.vs*4:(f.a+f.b)/2,ex=f.ax==='x'?cx:cx-f.vs*2.2,ey=f.ax==='x'?cy-f.vs*2.2:cy;
  g+='<g pointer-events="none"><circle cx="'+cx+'" cy="'+cy+'" r="1" fill="#2f7de1"/><line x1="'+cx+'" y1="'+cy+'" x2="'+ex+'" y2="'+ey+'" stroke="#2f7de1" stroke-width=".5" stroke-linecap="round"/></g>'}
 return g+'</svg>'}
var wvGeo=null,wvQuiet=false;
function wvStage(){var st=document.querySelector('.stage'),d=$('#wv'),on=VW.lv==='w'&&st&&!SUM&&!EX.on&&!BLD;$('#sv').style.visibility=on?'hidden':'';
 if(!on){if(d)d.remove();return}if(!d){d=document.createElement('div');d.id='wv';d.innerHTML='<div class="wvtop"><div class="wvart" id="wvart"></div><div class="wvh" id="wvh"></div></div><div class="wvbot"><div class="wvmap" id="wvmap"></div></div>';st.appendChild(d);wvWire()}
 var F=wvFaces(),f=wvFace(),art=$('#wvart'),mp=$('#wvmap');if(!f){$('#wvh').innerHTML='';art.innerHTML='<p class="muted" style="padding:20px">No walls yet.</p>';return}
 wvHead(f);var H=wvHv(f),aw=art.clientWidth,ah=art.clientHeight,sc0=Math.max(6,Math.min((aw-100)/Math.min(f.len,WVVIEW()),(ah-88)/H)),scF=Math.min((aw-100)/f.len,(ah-88)/H),z=WV.z[f.id]||1,sc=Math.max(Math.min(scF,sc0),Math.min(sc0*z,sc0*5)),x0=50,top=30,pad=Math.max(0,(aw-(f.len*sc+x0+50))/2),
  svh=H*sc+top+52,vl=Math.min(f.len,(aw-100)/sc);
 wvGeo={f:f,x0:x0+pad,top:top,sc:sc,H:H,vl:vl,z0:Math.min(scF,sc0)/sc0,svh:svh};WV.off[f.id]=Math.max(0,Math.min(f.len-vl,WV.off[f.id]||0));var keep=WV.off[f.id];wvQuiet=true;
 art.innerHTML='<svg id="wvsvg" width="'+(f.len*sc+x0+50+pad*2)+'" height="'+svh+'">'+wvSvg(f,x0+pad,top,sc,WV.drag&&WV.drag.moved?WV.drag:null)+'</svg>';art.scrollLeft=keep*sc;
 art.scrollTop=WV.oy[f.id]==null?svh:WV.oy[f.id]*sc;requestAnimationFrame(function(){wvQuiet=false});wvZBtns(f);
 if(!(WV.drag&&WV.drag.moved)){var bw=mp.clientWidth-4,bh=mp.clientHeight-4;mp.innerHTML=wvMap(F,f,0,bw,bh)+'<div class="wvzm"><button type="button" data-z="1" aria-label="Zoom in">+</button><button type="button" data-z="-1" aria-label="Zoom out">−</button><button type="button" data-z="0" aria-label="Show the whole building" title="Show the whole building">⤢</button></div>';wvMapWire(mp,F)}
 wvHead(f)}
function wvHead(f){var o=WV.off[f.id]||0,vl=wvLen(f),all=vl>=f.len-1e-6;$('#wvh').innerHTML='<b>'+esc(f.nm)+'</b><span class="wvsp">'+esc(wvSpName(f.sp))+'</span><span class="wvdim">'+fmt(f.len)+' ft long × '+fmt(f.h)+' ft tall</span>'+(all?'':'<span class="wvrng">showing '+fmt(o)+'–'+fmt(o+vl)+' ft · drag the wall to slide</span>')+'';}
// where the pointer is on the wall, in feet
function wvHit(e){var s=$('#wvsvg');if(!s||!wvGeo)return null;var b=s.getBoundingClientRect(),H=wvGeo.H,p=(e.clientX-b.left-wvGeo.x0)/wvGeo.sc,y=H-(e.clientY-b.top-wvGeo.top)/wvGeo.sc;var a=$('#wvart').getBoundingClientRect();
 if(e.clientX<a.left||e.clientX>a.right||e.clientY<a.top||e.clientY>a.bottom)return null;return {p:p,y:y}}
function wvMove(D,e){var f=wvGeo.f,h=wvHit(e);if(!h)return;var it=D.it,c=defOf(it),R=wvRot(f),m=dims(it,R),len=R%2?m.d:m.w,hh=+c.h||0,H=P.room.h||10;
 var p=Math.max(0,Math.min(f.len-len,Math.round((h.p-D.dp)*2)/2)),y0=Math.max(0,Math.min(Math.max(0,f.h-hh),Math.round((h.y-D.dy-hh)*2)/2));var s=wvTry(it,f,p,y0);D.p=p;D.y0=y0;D.why=s.why;D.spot=s;D.u=it.u;
 if(D.isNew)D.add={it:it,c:c,p:p,y0:y0,len:len};wvStage();var a=$('#wvart').getBoundingClientRect();D.edge=e.clientX<a.left+50?-1:e.clientX>a.right-50?1:0}
function wvWire(){var art=$('#wvart');
 art.addEventListener('pointerdown',function(e){if(e.button>0)return;var g=e.target.closest('.wvit'),f=wvGeo&&wvGeo.f;if(!f)return;
  if(!g){WVP[e.pointerId]={x:e.clientX,y:e.clientY};var ids=Object.keys(WVP);if(ids.length===2){var a=WVP[ids[0]],b=WVP[ids[1]];WVPin={d:Math.hypot(a.x-b.x,a.y-b.y),z:WV.z[f.id]||1};return}
   e.preventDefault();var x0=e.clientX,y0=e.clientY,s0=art.scrollLeft,t0=art.scrollTop,moved=false;art.setPointerCapture(e.pointerId);var mv=function(ev){if(WVPin)return;if(Math.hypot(ev.clientX-x0,ev.clientY-y0)>4)moved=true;art.scrollLeft=s0-(ev.clientX-x0);art.scrollTop=t0-(ev.clientY-y0)};art.addEventListener('pointermove',mv);
   art.addEventListener('pointerup',function(){art.removeEventListener('pointermove',mv);if(!moved&&!WVPin&&sel){sel=null;render()}},{once:true});return}
  e.preventDefault();var it=byU(g.dataset.u);if(!it)return;var q=wvStuff(f).its.filter(function(x){return x.it===it})[0],h=wvHit(e);if(!q||!h)return;
  WV.drag={it:it,sx:e.clientX,sy:e.clientY,moved:false,dp:h.p-q.p,dy:h.y-q.y1,u:it.u};art.setPointerCapture(e.pointerId)});
 art.addEventListener('pointermove',function(e){var D=WV.drag;if(!D||D.isNew)return;if(!D.moved&&Math.hypot(e.clientX-D.sx,e.clientY-D.sy)<4)return;D.moved=true;wvMove(D,e)});
 art.addEventListener('pointerup',function(){var D=WV.drag;if(!D||D.isNew)return;WV.drag=null;var it=D.it;if(!D.moved){sel=it.u;render();return}
  if(D.why||!D.spot){toast(D.why+', so it went back');render();return}var before=snapP();wvSet(it,D.spot);if(!relayout({nogrow:true})){P=JSON.parse(before);toast('No room for it there');render();return}hist.push(before);fut=[];sel=it.u;persist();render()});
 // zoom: wheel or pinch on the wall, or the + − ⤢ buttons; the spot under the pointer stays put
 art.addEventListener('wheel',function(e){if(!wvGeo)return;e.preventDefault();wvZoomAt(Math.exp(-e.deltaY*.0015),e.clientX,e.clientY)},{passive:false});
 art.addEventListener('pointermove',function(e){if(!WVP[e.pointerId])return;WVP[e.pointerId]={x:e.clientX,y:e.clientY};var ids=Object.keys(WVP);if(WVPin&&ids.length===2&&wvGeo){var a=WVP[ids[0]],b=WVP[ids[1]],d=Math.hypot(a.x-b.x,a.y-b.y),want=WVPin.z*d/WVPin.d;wvZoomAt(want/(WV.z[wvGeo.f.id]||1),(a.x+b.x)/2,(a.y+b.y)/2)}});
 var pend=function(e){delete WVP[e.pointerId];if(Object.keys(WVP).length<2)WVPin=null};art.addEventListener('pointerup',pend);art.addEventListener('pointercancel',pend);
 art.addEventListener('scroll',function(){if(wvQuiet||!wvGeo)return;var f=wvGeo.f;WV.off[f.id]=Math.max(0,Math.min(f.len-wvLen(f),art.scrollLeft/wvGeo.sc));WV.oy[f.id]=art.scrollTop/wvGeo.sc;var br=document.querySelector('#wvmap .wvbr');if(br){var t0=wvT(f,WV.off[f.id],wvLen(f));br.setAttribute(f.ax==='x'?'x':'y',t0)}wvHead(f)});
 setInterval(function(){var D=WV.drag;if(D&&D.moved&&D.edge&&VW.lv==='w'){art.scrollLeft+=D.edge*10}},30)}
// dragging a wall object in from the library while the Walls level is open
function wvLdOver(e){var a=$('#wvart');if(!a)return false;var r=a.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom}
function wvLdMove(d,e){if(!isWM(LIB[d.r])){d.chip.classList.remove('over');return}if(!wvLdOver(e)){d.chip.classList.remove('over');if(WV.drag){WV.drag=null;wvStage()}return}d.chip.classList.add('over');
 if(!WV.drag){var it={u:'__wv',r:d.r,x:0,y:0,rot:0};P.defs[d.r]=P.defs[d.r]||JSON.parse(JSON.stringify(LIB[d.r]));var c=defOf(it);WV.drag={it:it,isNew:1,moved:true,dp:LIB[d.r].w/2,dy:-(+c.h||0)/2,u:'__wv'}}wvMove(WV.drag,e)}
function wvLdDrop(d,e){var D=WV.drag;WV.drag=null;if(!D||!wvLdOver(e)||!isWM(LIB[d.r])){render();if(!isWM(LIB[d.r]))toast('Only wall objects go here. Switch to Ground to place floor objects.');return}
 if(D.why||!D.spot){toast(D.why||'No room for it there');render();return}var before=snapP(),it={u:newU(),r:d.r,x:0,y:0,rot:0,n:P.uid,placed:1};P.defs[d.r]=JSON.parse(JSON.stringify(LIB[d.r]));wvSet(it,D.spot);P.items.push(it);
 if(!relayout({nogrow:true})){P=JSON.parse(before);toast('No room for it there');render();return}var po=autoPlug(it.u);hist.push(before);fut=[];sel=it.u;persist();render();plugToast(po)}

// picking on the map is forgiving: a tap goes to the nearest wall face on the side you tapped, or to a wall object right by it
function wvMapPt(mp,e){var s=mp.querySelector('svg');if(!s)return null;var b=s.getBoundingClientRect(),vb=s.viewBox.baseVal;return {x:vb.x+(e.clientX-b.left)/b.width*vb.width,y:vb.y+(e.clientY-b.top)/b.height*vb.height}}
function wvNearest(F,p){var best=null,bd=1e9;F.forEach(function(f){var along=f.ax==='x'?p.x:p.y,perp=((f.ax==='x'?p.y:p.x)-f.at)*f.vs;if(perp<-.4)return;var out=along<f.a?f.a-along:along>f.b?along-f.b:0,d=Math.max(perp,0)+out*2;if(d<bd){bd=d;best=f}});return bd<7?best:null}
function wvNearItem(p){var best=null,bd=1.2;P.items.forEach(function(it){var c=defOf(it);if(!isWM(c))return;var b=ibox(it),dx=Math.max(b.x-p.x,0,p.x-b.x-b.w),dy=Math.max(b.y-p.y,0,p.y-b.y-b.d),d=Math.hypot(dx,dy);if(d<bd){bd=d;best=it}});return best}
function wvMapWire(mp,F){var svg=mp.querySelector('svg');if(!svg)return;var pts={},pan=null,moved=false,pinch=null;
 mp.querySelectorAll('.wvzm button').forEach(function(b){b.onclick=function(){var z=+b.dataset.z;if(z)wvZoom(z>0?1.4:1/1.4);else{WVMV=null;render()}}});
 svg.addEventListener('wheel',function(e){e.preventDefault();var p=wvMapPt(mp,e);wvZoom(Math.exp(-e.deltaY*.0015),p.x,p.y)},{passive:false});
 svg.addEventListener('pointerdown',function(e){svg.setPointerCapture(e.pointerId);pts[e.pointerId]={x:e.clientX,y:e.clientY};var ids=Object.keys(pts);
  if(ids.length===2){var a=pts[ids[0]],b=pts[ids[1]];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),w:WVMV.w};pan=null;moved=true;return}
  moved=false;pan={sx:e.clientX,sy:e.clientY,x:WVMV.x,y:WVMV.y}});
 svg.addEventListener('pointermove',function(e){if(pts[e.pointerId])pts[e.pointerId]={x:e.clientX,y:e.clientY};var ids=Object.keys(pts);
  if(pinch&&ids.length===2){var a=pts[ids[0]],b=pts[ids[1]],d=Math.hypot(a.x-b.x,a.y-b.y),r=svg.getBoundingClientRect(),vb=svg.viewBox.baseVal,mx=(a.x+b.x)/2,my=(a.y+b.y)/2,cx=vb.x+(mx-r.left)/r.width*vb.width,cy=vb.y+(my-r.top)/r.height*vb.height;wvZoom(WVMV.w/(pinch.w*pinch.d/Math.max(d,1)),cx,cy);return}
  if(pan){var dx=e.clientX-pan.sx,dy=e.clientY-pan.sy;if(!moved&&Math.hypot(dx,dy)>5)moved=true;if(moved){var r2=svg.getBoundingClientRect(),s=WVMV.w/r2.width;WVMV.x=pan.x-dx*s;WVMV.y=pan.y-dy*s;wvMVset(svg);svg.style.cursor='grabbing'}return}
  var p=wvMapPt(mp,e),it=p&&wvNearItem(p),f=p&&!it&&wvNearest(F,p);mp.querySelectorAll('.wvpw.hv').forEach(function(l){l.classList.remove('hv')});if(f){var l=mp.querySelector('.wvpw[data-f="'+f.id+'"]');if(l)l.classList.add('hv')}svg.style.cursor=it||f?'pointer':'grab'});
 var up=function(e){delete pts[e.pointerId];if(Object.keys(pts).length<2)pinch=null;if(!Object.keys(pts).length){var was=pan;pan=null;svg.style.cursor='';
   if(was&&!moved){var p=wvMapPt(mp,e);if(!p)return;var it=wvNearItem(p);if(it){var g=F.filter(function(q){return wvOn(q,it)})[0];if(g)WV.face=g.id;sel=it.u;render();return}var f=wvNearest(F,p);if(f&&f.id!==WV.face){WV.face=f.id;sel=null;render()}}}};
 svg.addEventListener('pointerup',up);svg.addEventListener('pointercancel',function(e){delete pts[e.pointerId];pan=null;pinch=null})}

// names on the grey floor objects: runs of the same thing share one label ("Bar stool ×4"); inside if it fits, sideways if tall and thin, else above it
function wvFloorLabels(R,X,Y,sc){var rs=R.slice().sort(function(a,b){return a.p-b.p}),grp=[],out='',used=[],tw=function(s,fs){return s.length*fs*.56};
 rs.forEach(function(r){var g=grp[grp.length-1];if(g&&g.n===r.n&&r.p-(g.p+g.len)<.75&&Math.abs(g.y1-r.y1)<.3){g.len=r.p+r.len-g.p;g.k++;g.y1=Math.max(g.y1,r.y1)}else grp.push({n:r.n,p:r.p,len:r.len,y0:r.y0,y1:r.y1,k:1})});
 grp.forEach(function(g){var lab=g.n+(g.k>1?' ×'+g.k:''),x=X(g.p),w=g.len*sc,y=Y(g.y1),h=(g.y1-g.y0)*sc,cx=x+w/2,fs=11;
  if(tw(lab,fs)+10<=w&&h>=15){out+='<text x="'+cx+'" y="'+(y+Math.min(h/2+4,18))+'" font-size="'+fs+'" text-anchor="middle" fill="#6f6b62" pointer-events="none">'+esc(lab)+'</text>';return}
  if(tw(lab,fs)+10<=h&&w>=14){out+='<text transform="translate('+(cx+4)+','+(y+h/2)+') rotate(-90)" font-size="'+fs+'" text-anchor="middle" fill="#6f6b62" pointer-events="none">'+esc(lab)+'</text>';return}
  // too small for its name: the label goes in a row under the floor, with a short line up to the object
  fs=10.5;var lw=tw(lab,fs)+8,fl=Y(0),row=0;for(var i=0;i<used.length;i++){var u=used[i];if(u.r===row&&cx-lw/2<u.x1+4&&cx+lw/2>u.x0-4){row++;i=-1}}
  var ly=fl+15+row*15;used.push({x0:cx-lw/2,x1:cx+lw/2,r:row});out+='<g pointer-events="none"><line x1="'+cx+'" y1="'+(ly-10)+'" x2="'+cx+'" y2="'+(y+h-2)+'" stroke="#b9b4a8" stroke-dasharray="2 2"/><rect x="'+(cx-lw/2)+'" y="'+(ly-10)+'" width="'+lw+'" height="14" rx="7" fill="#fff" stroke="#d9d4c8"/><text x="'+cx+'" y="'+ly+'" font-size="'+fs+'" text-anchor="middle" fill="#6f6b62">'+esc(lab)+'</text></g>'});
 return out}

// front views of wall objects, drawn in feet: (0,0) is the top-left corner, w wide and h tall
function wfR(x,y,w,h,f,o){o=o||{};return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+(o.rx||0)+'" fill="'+f+'"'+(o.s?' stroke="'+o.s+'" stroke-width="'+(o.sw||.04)+'"':'')+(o.op?' opacity="'+o.op+'"':'')+'/>'}
function wfL(x1,y1,x2,y2,s,sw){return '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+s+'" stroke-width="'+(sw||.04)+'" stroke-linecap="round"/>'}
var WFRONT={
 'ba-towel':function(w,h){var s=wfR(.08,0,.1,h,'#c9ccd0',{rx:.05,s:'#8f949a'})+wfR(w-.18,0,.1,h,'#c9ccd0',{rx:.05,s:'#8f949a'});for(var y=.25;y<h-.1;y+=.3)s+=wfR(.12,y,w-.24,.06,'#dfe2e5',{rx:.03,s:'#8f949a',sw:.02});return s+wfR(.3,h*.35,w-.6,h*.4,'#7fb2d9',{rx:.05,op:.9})},
 'ba-tankless':function(w,h){return wfR(0,0,w,h,'#f4f4f2',{rx:.08,s:'#c2c3bf'})+wfR(w*.3,h*.25,w*.4,h*.2,'#2a2d33',{rx:.03})+wfR(w*.36,h*.3,w*.28,h*.1,'#38d0ff',{op:.8})+wfL(w*.25,h,w*.25,h+.5,'#c8743a',.07)+wfL(w*.5,h,w*.5,h+.5,'#c8743a',.07)+wfL(w*.75,h,w*.75,h+.5,'#c8743a',.07)},
 'ba-urinal':function(w,h){return '<path d="M'+(w*.12)+' .1 Q'+(w*.1)+' '+(h*.75)+' '+(w*.5)+' '+(h*.95)+' Q'+(w*.9)+' '+(h*.75)+' '+(w*.88)+' .1z" fill="#f7f7f4" stroke="#bfc1bd" stroke-width=".04"/>'+'<ellipse cx="'+(w/2)+'" cy="'+(h*.55)+'" rx="'+(w*.24)+'" ry="'+(h*.22)+'" fill="#e6e8e6"/>'+wfR(w/2-.05,-.35,.1,.45,'#c9ccd0',{rx:.03})+wfR(w/2-.12,-.05,.24,.08,'#9aa0a6',{rx:.03})},
 'kc-hand':function(w,h){return wfR(.25,.0,.4,.55,'#f4f4f2',{rx:.04,s:'#bfc1bd'})+wfR(w-.65,.05,.45,.75,'#2a2a2a',{rx:.04})+wfR(0,h-.85,w,.25,'#c9ccd0',{s:'#8f949a'})+wfR(.05,h-.6,w-.1,.6,'#d9dcdf',{rx:.04,s:'#8f949a'})+wfL(w/2,h-1.05,w/2,h-.85,'#9aa0a6',.07)+wfL(w/2,h-1.05,w/2+.25,h-1.05,'#9aa0a6',.06)},
 'sf-eye':function(w,h){return wfR(w/2-.4,.1,.8,.5,'#16a34a',{rx:.04})+'<text x="'+(w/2)+'" y=".42" font-size=".13" font-weight="700" text-anchor="middle" fill="#fff">EYE WASH</text>'+'<path d="M'+(w/2-.5)+' '+(h-.6)+' h1 l-.2 .25 h-.6z" fill="#16a34a"/>'+wfR(w/2-.25,h-.72,.12,.14,'#f2c21b',{rx:.03})+wfR(w/2+.13,h-.72,.12,.14,'#f2c21b',{rx:.03})+wfL(w/2,h-.35,w/2,h+2.5,'#cfd3d6',.08)+wfR(w/2+.5,h-.55,.35,.08,'#f2c21b',{rx:.03})},
 'ac-cue':function(w,h){var s=wfR(0,0,w,h,'#b98a55',{rx:.06,s:'#7a5530'})+wfR(.1,h-.55,w-.2,.12,'#7a5530',{rx:.03})+wfR(.1,.25,w-.2,.12,'#7a5530',{rx:.03});for(var i=0;i<7;i++){var x=.22+i*(w-.44)/6;s+=wfL(x,.3,x,h-.5,'#e8d4b0',.07)+wfL(x,h-1.4,x,h-.5,'#3a2615',.08)}return s+'<path d="M'+(w*.3)+' '+(h-.3)+' l.25 -.22 l.25 .22z" fill="#2f2f2f"/>'+wfR(w*.66,h-.3,.12,.12,'#3b82f6')},
 'sf-ext':function(w,h){var cx=w/2;return wfR(cx-.26,.05,.52,.2,'#c8161d',{rx:.03})+'<text x="'+cx+'" y=".19" font-size=".11" font-weight="700" text-anchor="middle" fill="#fff">FIRE</text>'+wfR(cx-.17,.42,.34,1.12,'#d42a1f',{rx:.12,s:'#8f1710'})+wfR(cx-.06,.33,.12,.12,'#2a2a2a')+wfR(cx-.2,.3,.34,.06,'#3a3a3a',{rx:.02})+'<circle cx="'+(cx-.02)+'" cy=".55" r=".06" fill="#f5f5f0" stroke="#2a2a2a" stroke-width=".02"/>'+'<path d="M'+(cx+.12)+' .38 q .16 .3 .02 .95" fill="none" stroke="#1b1b1b" stroke-width=".05"/>'+wfR(cx-.2,.82,.4,.06,'#555',{rx:.02})},
 'sf-extk':function(w,h){var cx=w/2;return wfR(cx-.26,.05,.52,.2,'#c8161d',{rx:.03})+'<text x="'+cx+'" y=".19" font-size=".11" font-weight="700" text-anchor="middle" fill="#fff">CLASS K</text>'+wfR(cx-.17,.42,.34,1.12,'#c9ccd0',{rx:.12,s:'#80858c'})+wfR(cx-.06,.33,.12,.12,'#2a2a2a')+wfR(cx-.2,.3,.34,.06,'#3a3a3a',{rx:.02})+'<circle cx="'+cx+'" cy=".95" r=".1" fill="#fff" stroke="#2a2a2a" stroke-width=".02"/><text x="'+cx+'" y="1" font-size=".13" font-weight="700" text-anchor="middle" fill="#2a2a2a">K</text>'+wfR(cx-.2,.82,.4,.06,'#555',{rx:.02})},
 'sf-panel':function(w,h){return wfR(0,0,w,h,'#c7cbd0',{rx:.05,s:'#8a9097'})+wfR(.12,.12,w-.24,h-.24,'#d6d9dd',{rx:.03,s:'#a3a8ae',sw:.03})+wfR(w-.34,h/2-.25,.08,.5,'#6b7077',{rx:.03})+wfR(.3,.3,.7,.28,'#fff',{s:'#a3a8ae',sw:.02})+'<path d="M.55 .34 l-.08 .12 h.07 l-.05 .1 l.12 -.14 h-.07 l.05 -.08z" fill="#e0a400"/>'+wfL(w/2,0,w/2,-1.2,'#9aa0a6',.12)},
 'wl-fak':function(w,h){return wfR(0,0,w,h,'#f8f8f6',{rx:.06,s:'#b9bcbf'})+wfR(w/2-.07,h/2-.32,.14,.64,'#16a34a')+wfR(w/2-.32,h/2-.07,.64,.14,'#16a34a')+wfR(w-.18,h/2-.12,.05,.24,'#9a9da1',{rx:.02})},
 'wl-aed':function(w,h){return wfR(0,0,w,h,'#2fa86a',{rx:.06,s:'#1f7a4b'})+wfR(.1,.24,w-.2,h-.36,'#d8f5e6',{rx:.04,op:.85})+wfR(w/2-.3,.5,.6,.6,'#e9b21a',{rx:.08})+'<path d="M'+(w/2)+' .98 l-.16 -.15 a.08 .08 0 0 1 .16 -.1 a.08 .08 0 0 1 .16 .1z" fill="#d42a1f"/>'+'<text x="'+(w/2)+'" y=".17" font-size=".12" font-weight="700" text-anchor="middle" fill="#fff">AED</text>'},
 'wl-tv':function(w,h){return wfR(0,0,w,h,'#17181b',{rx:.06})+'<defs><linearGradient id="wftv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b4f86"/><stop offset=".6" stop-color="#14223b"/><stop offset="1" stop-color="#0b1220"/></linearGradient></defs>'+wfR(.08,.08,w-.16,h-.16,'url(#wftv)',{rx:.02})+'<path d="M'+(w*.12)+' '+(h*.2)+' L'+(w*.3)+' '+(h*.2)+' L'+(w*.16)+' '+(h*.55)+'z" fill="#fff" opacity=".08"/>'},
 'wl-sign':function(w,h){var n='#ff4fb4',c='#3ee6ff';return wfR(0,0,w,h,'#222326',{rx:.08,op:.35})+'<path d="M'+(w*.12)+' '+(h*.62)+' q '+(w*.12)+' -'+(h*.5)+' '+(w*.24)+' 0 t '+(w*.24)+' 0 t '+(w*.24)+' 0" fill="none" stroke="'+n+'" stroke-width=".08" stroke-linecap="round"/>'+wfL(w*.2,h*.82,w*.8,h*.82,c,.07)+'<circle cx="'+(w*.85)+'" cy="'+(h*.3)+'" r=".14" fill="none" stroke="'+c+'" stroke-width=".07"/>'},
 'wl-split':function(w,h){var s='';for(var i=1;i<6;i++)s+=wfL(.25,h-.12-i*.04,w-.25,h-.12-i*.04,'#d3d4d1',.02);return wfR(0,0,w,h,'#f4f4f2',{rx:.2,s:'#c9cac6'})+wfR(.2,h-.3,w-.4,.2,'#e6e7e4',{rx:.05})+s+'<circle cx="'+(w-.3)+'" cy=".3" r=".04" fill="#3cd070"/>'},
 'wl-peg':function(w,h){var s='';for(var x=.25;x<w;x+=.25)for(var y=.25;y<h;y+=.25)s+='<circle cx="'+x+'" cy="'+y+'" r=".025" fill="#8a6a43"/>';var tl='#3a3d42',rd='#c8161d';
  return wfR(0,0,w,h,'#d8b98c',{s:'#a98457'})+s+wfR(w*.12,h*.18,.1,1.1,tl,{rx:.03})+wfR(w*.12-.18,h*.18,.46,.16,tl,{rx:.04})+wfR(w*.3,h*.2,.08,1.2,rd,{rx:.03})+wfR(w*.3-.06,h*.2+1.2,.2,.35,'#222',{rx:.04})+
   '<path d="M'+(w*.48)+' '+(h*.22)+' l.12 .9 l-.24 0z" fill="'+tl+'"/>'+wfR(w*.62,h*.25,1.2,.08,tl,{rx:.03})+'<circle cx="'+(w*.62)+'" cy="'+(h*.25+.04)+'" r=".16" fill="none" stroke="'+tl+'" stroke-width=".06"/>'+wfR(w*.8,h*.55,.8,.5,'#e0a400',{rx:.06})},
 'wl-shelf':function(w,h){var b='';[[.2,.35,.75,'#7a4a2a'],[.58,.28,.9,'#2f6fb0'],[.9,.32,.7,'#d9a520'],[1.6,.4,.6,'#4a7a3a'],[2.1,.3,.85,'#9a3b3b'],[2.5,.34,.8,'#3b5a7a'],[3.2,.5,.5,'#8a867c']].forEach(function(q){if(q[0]+q[1]<w-.1)b+=wfR(q[0],h-.1-q[2],q[1],q[2],q[3],{rx:.03})});
  return b+wfR(0,h-.1,w,.1,'#9c6b3c')+wfL(.35,h,.35,h+.4,'#2b2b2b',.05)+wfL(w-.35,h,w-.35,h+.4,'#2b2b2b',.05)},
 'wl-upper':function(w,h){var n=Math.max(1,Math.round(w/2)),s=wfR(0,0,w,h,'#f1ece2',{s:'#cfc6b4'});for(var i=0;i<n;i++){var x=i*w/n;s+=wfR(x+.05,.05,w/n-.1,h-.1,'#e9e1d1',{rx:.03,s:'#cfc6b4',sw:.03})+wfR(x+(i%2?.14:w/n-.2),h-.65,.06,.4,'#8a8f96',{rx:.03})}return s}};

var WVMV=null;
function wvMV(bw,bh){var W=P.room.w,D=P.room.d,pad=2.6,fw=W+2*pad,fh=D+2*pad,a=bw/bh;if(!WVMV||WVMV.W!==W||WVMV.D!==D){var w=Math.max(fw,fh*a),h=w/a;WVMV={W:W,D:D,x:W/2-w/2,y:D/2-h/2,w:w,full:w}}
 WVMV.a=a;var w=WVMV.w,h=w/a;return {x:WVMV.x,y:WVMV.y,w:w,h:h}}
function wvMVset(s){var v=s.querySelector?s:null;if(!WVMV)return;var w=WVMV.w,h=w/WVMV.a;(v||$('#wvmap svg')).setAttribute('viewBox',WVMV.x+' '+WVMV.y+' '+w+' '+h)}
function wvZoom(f,cx,cy){if(!WVMV)return;var nw=Math.max(6,Math.min(WVMV.full*1.6,WVMV.w/f)),h=WVMV.w/WVMV.a,nh=nw/WVMV.a;if(cx==null){cx=WVMV.x+WVMV.w/2;cy=WVMV.y+h/2}
 WVMV.x=cx-(cx-WVMV.x)*(nw/WVMV.w);WVMV.y=cy-(cy-WVMV.y)*(nh/h);WVMV.w=nw;wvMVset($('#wvmap svg'))}

function wvHv(f){var m=f.h,o=wvStuff(f);o.rects.forEach(function(r){if(r.y1>m)m=r.y1});o.its.forEach(function(q){if(q.y1>m)m=q.y1});return Math.ceil(m+.5)}

var WVP={},WVPin=null;
function wvZoomAt(k,cx,cy){var g=wvGeo,art=$('#wvart');if(!g||!art)return;var f=g.f,r=art.getBoundingClientRect();if(cx==null){cx=r.left+r.width/2;cy=r.top+r.height/2}
 var p=(art.scrollLeft+cx-r.left-g.x0)/g.sc,y=(art.scrollTop+cy-r.top-g.top)/g.sc,z=WV.z[f.id]||1,nz=Math.max(g.z0,Math.min(5,z*k));if(Math.abs(nz-z)<1e-4)return;WV.z[f.id]=nz;wvStage();
 var n=wvGeo;wvQuiet=true;art.scrollLeft=n.x0+p*n.sc-(cx-r.left);art.scrollTop=n.top+y*n.sc-(cy-r.top);WV.off[f.id]=Math.max(0,Math.min(f.len-n.vl,art.scrollLeft/n.sc));WV.oy[f.id]=art.scrollTop/n.sc;requestAnimationFrame(function(){wvQuiet=false});wvHead(f)}
function wvZBtns(f){var top=document.querySelector('#wv .wvtop');if(!top)return;var z=$('#wvzv');if(!z){z=document.createElement('div');z.className='wvzm';z.id='wvzv';z.innerHTML='<button type="button" data-z="1" aria-label="Zoom in">+</button><button type="button" data-z="-1" aria-label="Zoom out">−</button><button type="button" data-z="0" aria-label="Fit the whole wall" title="Fit the whole wall">⤢</button>';top.appendChild(z);
  z.querySelectorAll('button').forEach(function(b){b.onclick=function(){var v=+b.dataset.z;if(!wvGeo)return;if(v)wvZoomAt(v>0?1.4:1/1.4);else{WV.z[wvGeo.f.id]=wvGeo.z0;WV.off[wvGeo.f.id]=0;WV.oy[wvGeo.f.id]=null;render()}}})}}
