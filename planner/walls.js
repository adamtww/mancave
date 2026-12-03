// ---------------- Walls level: one wall face-on, with the plan underneath to pick walls ----------------
// A wall face is the part of a wall you see from one space. Where a room meets an outside wall, that wall splits;
// a room wall has two faces, one from each side. Wall objects are placed by dragging them along the wall and up or down.
var WV={face:null,off:{},fit:false,drag:null},WVVIEW=function(){return innerWidth<600?10:16};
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
function wvLen(f){return WV.fit?f.len:Math.min(f.len,WVVIEW())}
// would this wall object fit at p along face f, y0 off the floor? returns the plan spot, or why not
function wvTry(it,f,p,y0){var c0=defOf0(it),old=it.y0,R=wvRot(f),m=dims(it,R),len=R%2?m.d:m.w,dep=R%2?m.w:m.d,L=wvLine(f),t=wvT(f,p,len);
 var x=f.ax==='x'?t:(R===3?L:L-dep),y=f.ax==='x'?(R===0?L:L-dep):t;it.y0=y0;var c=defOf(it),b={x:x,y:y,w:m.w,d:m.d},why='';
 if(p<-1e-6||p+len>f.len+1e-6)why='Off the end of the wall';else if(y0<-1e-6||y0+(+c.h||0)>f.h+1e-6)why=y0<0?'Below the floor':'Above the top of this wall';
 else if(!ok(b,clr(c,b,R),others(it),P.room.w,P.room.d,c))why=wmWinClash(b,c)?'Covers a window':!wallOK(b,null,false)?'Blocks a door':'Something else is there at that height';
 if(old===undefined)delete it.y0;else it.y0=old;return {x:x,y:y,rot:R,y0:y0,why:why,len:len}}
function wvSet(it,s){it.x=s.x;it.y=s.y;it.rot=s.rot;var d=+defOf0(it).y0||0;if(Math.abs(s.y0-d)<1e-6)delete it.y0;else it.y0=s.y0;it.placed=1}
// drawing one face
function wvSvg(f,x0,top,sc,gh){var H=P.room.h||10,o=wvStuff(f),X=function(p){return x0+p*sc},Y=function(h){return top+(H-h)*sc},g='',k=function(c){return CATCOLOR[c.c]||'#5b7fb0'};
 g+='<rect x="'+X(0)+'" y="'+Y(f.h)+'" width="'+f.len*sc+'" height="'+f.h*sc+'" fill="#fbfaf7" stroke="#3a3936" stroke-width="2"/>';
 if(f.h<H&&f.sp==='o')g+='<line x1="'+X(0)+'" y1="'+Y(f.ceil)+'" x2="'+X(f.len)+'" y2="'+Y(f.ceil)+'" stroke="#8a867c" stroke-dasharray="5 4"/><text x="'+(X(f.len)-4)+'" y="'+(Y(f.ceil)-5)+'" font-size="10.5" fill="#8a867c" text-anchor="end">ceiling '+fmt(f.ceil)+' ft</text>';
 for(var h=2;h<f.h;h+=2)g+='<line x1="'+X(0)+'" y1="'+Y(h)+'" x2="'+X(f.len)+'" y2="'+Y(h)+'" stroke="#efece5"/>';
 o.rects.forEach(function(r){var x=X(r.p),y=Y(r.y1),w=r.len*sc,hh=(r.y1-r.y0)*sc;
  if(r.k==='win')g+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+hh+'" fill="#d7ecf8" stroke="#6a9fc2" stroke-width="2"/><line x1="'+(x+w/2)+'" y1="'+y+'" x2="'+(x+w/2)+'" y2="'+(y+hh)+'" stroke="#6a9fc2"/><text x="'+(x+w/2)+'" y="'+(y-5)+'" font-size="10.5" text-anchor="middle" fill="#8a867c">window</text>';
  else if(r.k==='door')g+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+hh+'" fill="#fbfaf7" stroke="#8a867c" stroke-width="1.5" stroke-dasharray="6 3"/><text x="'+(x+w/2)+'" y="'+(y-5)+'" font-size="10.5" text-anchor="middle" fill="#8a867c">'+(r.roll?'roll-up door':'door')+'</text>';
  else g+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+hh+'" rx="3" fill="#e4e0d6" stroke="#bdb7aa"><title>'+esc(r.n)+'</title></rect>'});
 g+=wvFloorLabels(o.rects.filter(function(r){return r.k==='floor'}),X,Y,sc);
 o.its.concat(gh&&gh.add?[gh.add]:[]).forEach(function(q){var it=q.it,dr=gh&&gh.u===it.u,p=dr?gh.p:q.p,y0=dr?gh.y0:q.y0,c=q.c,len=q.len,hh=(+c.h||0),x=X(p),y=Y(y0+hh),w=len*sc,hp=hh*sc,on=sel===it.u||dr,bad=dr&&gh.why,col=k(c);
  g+='<g class="wvit" data-u="'+it.u+'"'+(dr?' opacity=".92"':'')+'><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+hp+'" rx="3" fill="'+col+'2e" stroke="'+(bad?'#d63031':on?'#2f7de1':col)+'" stroke-width="'+(on||bad?2.6:1.6)+'"/>'+(w>48&&hp>15?'<text x="'+(x+w/2)+'" y="'+(y+hp/2+4)+'" font-size="11" font-weight="600" text-anchor="middle" fill="#2b2a27" pointer-events="none">'+esc(agShort(c.n).replace(/ \(.*/,''))+'</text>':'')+'</g>';
  if(on)g+='<g pointer-events="none"><g transform="translate('+(x+w/2)+','+(y-15)+')"><rect x="-42" y="-11" width="84" height="22" rx="11" fill="'+(bad?'#d63031':'#1d4f91')+'"/><text y="4" text-anchor="middle" font-size="11.5" font-weight="700" fill="#fff">'+fmt(y0)+'–'+fmt(y0+hh)+' ft</text></g><line x1="'+(x+w/2)+'" y1="'+(y+hp)+'" x2="'+(x+w/2)+'" y2="'+Y(0)+'" stroke="#2f7de1" stroke-dasharray="3 3"/></g>'});
 if(gh&&gh.why)g+='<text x="'+X(f.len/2)+'" y="'+(Y(f.h)-8)+'" font-size="12.5" font-weight="700" fill="#d63031" text-anchor="middle">'+esc(gh.why)+'</text>';
 g+='<line x1="'+(X(0)-24)+'" y1="'+Y(0)+'" x2="'+(X(f.len)+24)+'" y2="'+Y(0)+'" stroke="#3a3936" stroke-width="3"/>';for(var t=0;t<=H;t+=2)g+='<text x="'+(X(0)-6)+'" y="'+(Y(t)+4)+'" font-size="10.5" text-anchor="end" fill="#8a867c">'+t+'</text>';
 var s6=sc;g+='<g fill="#cfcabf"><circle cx="'+(X(0)-16)+'" cy="'+(Y(6)+s6*.42)+'" r="'+s6*.42+'"/><rect x="'+(X(0)-16-s6*.36)+'" y="'+(Y(6)+s6)+'" width="'+s6*.72+'" height="'+s6*5+'" rx="'+s6*.3+'"/></g>';return g}
// the plan underneath: every face is a tap target; the one you're on is solid blue, with you standing in front of it
function wvMap(F,f,k){var W=P.room.w,D=P.room.d,pad=2.6,g='<svg width="'+(W+2*pad)*k+'" height="'+(D+2*pad)*k+'" viewBox="'+(-pad)+' '+(-pad)+' '+(W+2*pad)+' '+(D+2*pad)+'">';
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
 wvHead(f);var H=P.room.h||10,vl=wvLen(f),sc=Math.max(6,Math.min((art.clientWidth-100)/vl,(art.clientHeight-88)/H)),x0=50,top=30,pad=Math.max(0,(art.clientWidth-(f.len*sc+x0+50))/2);
 WV.off[f.id]=Math.max(0,Math.min(f.len-vl,WV.off[f.id]||0));wvGeo={f:f,x0:x0+pad,top:top,sc:sc};var keep=WV.off[f.id];wvQuiet=true;
 art.innerHTML='<svg id="wvsvg" width="'+(f.len*sc+x0+50+pad*2)+'" height="'+(H*sc+top+52)+'">'+wvSvg(f,x0+pad,top,sc,WV.drag&&WV.drag.moved?WV.drag:null)+'</svg>';art.scrollLeft=keep*sc;requestAnimationFrame(function(){wvQuiet=false});
 if(!(WV.drag&&WV.drag.moved)){var k=Math.min((mp.clientWidth-10)/(P.room.w+5.2),(mp.clientHeight-10)/(P.room.d+5.2),30);mp.innerHTML=wvMap(F,f,k);wvMapWire(mp,F)}
 wvHead(f)}
function wvHead(f){var o=WV.off[f.id]||0,vl=wvLen(f),all=WV.fit||f.len<=WVVIEW()+1e-6;$('#wvh').innerHTML='<b>'+esc(f.nm)+'</b><span class="wvsp">'+esc(wvSpName(f.sp))+'</span><span class="wvdim">'+fmt(f.len)+' ft long × '+fmt(f.h)+' ft tall</span>'+(all?'':'<span class="wvrng">showing '+fmt(o)+'–'+fmt(o+vl)+' ft · drag the wall to slide</span>')+'<i></i>'+(f.len>WVVIEW()+1e-6?'<button class="btn" id="wv-fit">'+(WV.fit?'Zoom back in':'Fit whole wall')+'</button>':'');
 var b=$('#wv-fit');if(b)b.onclick=function(){WV.fit=!WV.fit;render()}}
// where the pointer is on the wall, in feet
function wvHit(e){var s=$('#wvsvg');if(!s||!wvGeo)return null;var b=s.getBoundingClientRect(),H=P.room.h||10,p=(e.clientX-b.left-wvGeo.x0)/wvGeo.sc,y=H-(e.clientY-b.top-wvGeo.top)/wvGeo.sc;var a=$('#wvart').getBoundingClientRect();
 if(e.clientX<a.left||e.clientX>a.right||e.clientY<a.top||e.clientY>a.bottom)return null;return {p:p,y:y}}
function wvMove(D,e){var f=wvGeo.f,h=wvHit(e);if(!h)return;var it=D.it,c=defOf(it),R=wvRot(f),m=dims(it,R),len=R%2?m.d:m.w,hh=+c.h||0,H=P.room.h||10;
 var p=Math.max(0,Math.min(f.len-len,Math.round((h.p-D.dp)*2)/2)),y0=Math.max(0,Math.min(Math.max(0,f.h-hh),Math.round((h.y-D.dy-hh)*2)/2));var s=wvTry(it,f,p,y0);D.p=p;D.y0=y0;D.why=s.why;D.spot=s;D.u=it.u;
 if(D.isNew)D.add={it:it,c:c,p:p,y0:y0,len:len};wvStage();var a=$('#wvart').getBoundingClientRect();D.edge=e.clientX<a.left+50?-1:e.clientX>a.right-50?1:0}
function wvWire(){var art=$('#wvart');
 art.addEventListener('pointerdown',function(e){if(e.button>0)return;var g=e.target.closest('.wvit'),f=wvGeo&&wvGeo.f;if(!f)return;
  if(!g){var x0=e.clientX,s0=art.scrollLeft,moved=false;art.setPointerCapture(e.pointerId);var mv=function(ev){if(Math.abs(ev.clientX-x0)>4)moved=true;art.scrollLeft=s0-(ev.clientX-x0)};art.addEventListener('pointermove',mv);
   art.addEventListener('pointerup',function(){art.removeEventListener('pointermove',mv);if(!moved&&sel){sel=null;render()}},{once:true});return}
  e.preventDefault();var it=byU(g.dataset.u);if(!it)return;var q=wvStuff(f).its.filter(function(x){return x.it===it})[0],h=wvHit(e);if(!q||!h)return;
  WV.drag={it:it,sx:e.clientX,sy:e.clientY,moved:false,dp:h.p-q.p,dy:h.y-q.y1,u:it.u};art.setPointerCapture(e.pointerId)});
 art.addEventListener('pointermove',function(e){var D=WV.drag;if(!D||D.isNew)return;if(!D.moved&&Math.hypot(e.clientX-D.sx,e.clientY-D.sy)<4)return;D.moved=true;wvMove(D,e)});
 art.addEventListener('pointerup',function(){var D=WV.drag;if(!D||D.isNew)return;WV.drag=null;var it=D.it;if(!D.moved){sel=it.u;render();return}
  if(D.why||!D.spot){toast(D.why+', so it went back');render();return}var before=snapP();wvSet(it,D.spot);if(!relayout({nogrow:true})){P=JSON.parse(before);toast('No room for it there');render();return}hist.push(before);fut=[];sel=it.u;persist();render()});
 art.addEventListener('scroll',function(){if(wvQuiet||!wvGeo)return;var f=wvGeo.f;WV.off[f.id]=Math.max(0,Math.min(f.len-wvLen(f),art.scrollLeft/wvGeo.sc));var br=document.querySelector('#wvmap .wvbr');if(br){var t0=wvT(f,WV.off[f.id],wvLen(f));br.setAttribute(f.ax==='x'?'x':'y',t0)}wvHead(f)});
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
function wvMapWire(mp,F){var svg=mp.querySelector('svg');if(!svg)return;
 svg.addEventListener('pointermove',function(e){var p=wvMapPt(mp,e),it=p&&wvNearItem(p),f=p&&!it&&wvNearest(F,p);mp.querySelectorAll('.wvpw.hv').forEach(function(l){l.classList.remove('hv')});if(f){var l=mp.querySelector('.wvpw[data-f="'+f.id+'"]');if(l)l.classList.add('hv')}svg.style.cursor=it||f?'pointer':''});
 svg.addEventListener('click',function(e){var p=wvMapPt(mp,e);if(!p)return;var it=wvNearItem(p);if(it){var g=F.filter(function(q){return wvOn(q,it)})[0];if(g)WV.face=g.id;sel=it.u;render();return}var f=wvNearest(F,p);if(f&&f.id!==WV.face){WV.face=f.id;sel=null;render()}})}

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
