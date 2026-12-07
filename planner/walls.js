// ---------------- Walls level: one wall face-on, with the plan underneath to pick walls ----------------
// A wall face is the part of a wall you see from one space. Where a room meets an outside wall, that wall splits;
// a room wall has two faces, one from each side. Wall objects are placed by dragging them along the wall and up or down.
var WVBAND=3,WV={mode:'map',face:null,off:{},oy:{},z:{},drag:null,win:null,wd:null},WVVIEW=function(){return innerWidth<600?10:16};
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
function wvStuff(f){var o={its:[],rects:[]},L=wvLine(f),side=function(lo,hi){return f.vs>0?(lo>=L-.05&&lo<=L+WVBAND):(hi<=L+.05&&hi>=L-WVBAND)},out=function(lo,hi){return Math.max(0,f.vs>0?lo-L:L-hi)};
 P.items.forEach(function(it){var c=defOf(it);if(!c||c.ceiling)return;var b=ibox(it);
  if(isWM(c)){if(wvOn(f,it)){var R=wvRot(f),len=R%2?b.d:b.w,t0=f.ax==='x'?b.x:b.y,vr=vRange(c);o.its.push({it:it,c:c,p:wvPos(f,t0,len),len:len,y0:vr[0],y1:vr[1]})}return}
  var lo=f.ax==='x'?b.y:b.x,hi=lo+(f.ax==='x'?b.d:b.w),t0=f.ax==='x'?b.x:b.y,t1=t0+(f.ax==='x'?b.w:b.d);if(!side(lo,hi)||t1<=f.a||t0>=f.b)return;
  var a=Math.max(t0,f.a),bb=Math.min(t1,f.b),ds=out(lo,hi);o.rects.push({k:'floor',u:it.u,dist:ds,n:agShort(c.n)+(ds>=1?' · '+fmt(Math.round(ds*2)/2)+' ft out':''),p:wvPos(f,a,bb-a),len:bb-a,y0:0,y1:topOf(c)})});
 var seg=function(g,y0,y1,k,roll,ex){if(!g)return;var lx=f.ax==='x'?g.a.y:g.a.x;if(Math.abs(lx-f.at)>.05)return;var t0=f.ax==='x'?Math.min(g.a.x,g.b.x):Math.min(g.a.y,g.b.y),t1=f.ax==='x'?Math.max(g.a.x,g.b.x):Math.max(g.a.y,g.b.y);
  if(t1<=f.a||t0>=f.b)return;var a=Math.max(t0,f.a),b=Math.min(t1,f.b);o.rects.push(Object.assign({k:k,roll:roll,p:wvPos(f,a,b-a),len:b-a,y0:y0,y1:y1},ex||{}))};
 EW().forEach(function(w,i){seg(wGeoOf('B',w),w.sill||0,wTop(w),'win',0,{h:'B',i:i,w:w})});RM().forEach(function(r){(r.wins||[]).forEach(function(w,i){seg(wGeoOf(r.id,w),w.sill||0,wTop(w),'win',0,{h:r.id,i:i,w:w})});(r.doors||[]).forEach(function(d){seg(dGeo(r,d),0,6.8,'door')})});
 ED().forEach(function(d){seg(eGeo(d),0,d.k==='roll'?eH(d):6.8,'door',d.k==='roll')});return o}
function wvFace(){var F=wvFaces();if(!F.length)return null;var f=WV.face&&F.filter(function(x){return x.id===WV.face})[0];if(!f){f=F.filter(function(x){return x.sp==='o'&&x.ext&&x.ax==='x'&&x.vs>0})[0]||F[0];WV.face=f.id}return f}
function wvLen(f){return wvGeo&&wvGeo.f.id===f.id?wvGeo.vl:Math.min(f.len,WVVIEW())}
// would this wall object fit at p along face f, y0 off the floor? returns the plan spot, or why not
function wvTry(it,f,p,y0){var blk=null,c0=defOf0(it),old=it.y0,R=wvRot(f),m=dims(it,R),len=R%2?m.d:m.w,dep=R%2?m.w:m.d,L=wvLine(f),t=wvT(f,p,len);
 var x=f.ax==='x'?t:(R===3?L:L-dep),y=f.ax==='x'?(R===0?L:L-dep):t;it.y0=y0;var c=defOf(it),b={x:x,y:y,w:m.w,d:m.d},why='';
 if(p<-1e-6||p+len>f.len+1e-6)why='Off the end of the wall';else if(y0<-1e-6||y0+(+c.h||0)>f.h+1e-6)why=y0<0?'Below the floor':'Above the top of this wall';
 else if(!ok(b,clr(c,b,R),others(it),P.room.w,P.room.d,c)){if(wmWinClash(b,c))why='Covers a window';else if(!wallOK(b,null,false,vRange(c)))why=doorHit(b,vRange(c))?'Blocks a door':'Crosses a room wall';else{var bl=wvBlock(it,b,c,R);why=bl?bl.why:'Something else is there at that height';blk=bl&&bl.u}}
 var cb=clr(c,b,R);if(old===undefined)delete it.y0;else it.y0=old;return {x:x,y:y,rot:R,y0:y0,why:why,len:len,blk:blk,b:b,cb:cb}}
// which one object is in the way of wall object it at plan box b, and how
function wvBlock(it,b,c,R){var cb=clr(c,b,R),W=P.room.w,D=P.room.d;if(!ok(b,cb,[],W,D,c))return null;var out=null,vr=vRange(c),front=+(kOf(c)[0]||0);
 P.items.some(function(o){if(o===it||isC(o)||(!isAutoS(it)&&isAutoS(o)))return false;var d=defOf(o);if(!d)return false;var mo=dims(o,o.rot),bo={x:o.x,y:o.y,w:mo.w,d:mo.d};
  if(ok(b,cb,[{b:bo,c:clr(d,bo,o.rot),d:d}],W,D,c))return false;var n=agShort(d.n),ov=vRange(d);if(/^[A-Z][a-z]/.test(n))n=n.charAt(0).toLowerCase()+n.slice(1);var vo=vr[0]<ov[1]&&ov[0]<vr[1];
  out={u:o.u,why:hit(b,bo)&&vo?'Hits the '+n:cb&&hit(cb,bo)?'The '+n+' is in the space in front of it. '+agShort(c.n)+' needs '+fmt(front)+' ft clear to use it':'Too close to the '+n};return true});return out}
function wvSet(it,s){it.x=s.x;it.y=s.y;it.rot=s.rot;var d=+defOf0(it).y0||0;if(Math.abs(s.y0-d)<1e-6)delete it.y0;else it.y0=s.y0;it.placed=1}
// drawing one face
// ---- windows on the wall: they belong to the building (Build adds and removes them) but can be moved, resized and restyled here ----
function wvWinSel(r){return !sel&&WV.win&&WV.win.h===r.h&&WV.win.i===r.i}
function wvWinSvg(r,x,y,w,hh,sc,on,bad,c){var W0=r.w,ty=W0.ty||'fixed',gt=W0.gt||'clear',f=Math.max(2.5,.17*sc),mid=x+w/2,gl=gt==='frost'?'#e9eef2':gt==='tint'?'#7f97a8':'#cfe6f3',fr='#5c6670',s='<g class="wvwin" data-wh="'+r.h+'" data-wi="'+r.i+'"'+(VW.wt==='f'?' pointer-events="none"':'')+'><title>Window: drag to move, select to resize</title>';
 s+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+hh+'" fill="'+fr+'" rx="2"/><rect x="'+(x+f)+'" y="'+(y+f)+'" width="'+Math.max(0,w-2*f)+'" height="'+Math.max(0,hh-2*f)+'" fill="'+gl+'"/>';
 if(gt==='frost'){for(var i=1;i<6;i++){var ly=y+f+i*(hh-2*f)/6;s+='<line x1="'+(x+f)+'" x2="'+(x+w-f)+'" y1="'+ly+'" y2="'+ly+'" stroke="#fff" stroke-opacity=".45" stroke-width="'+(f*.5)+'"/>'}}
 else s+='<path d="M'+(x+f+w*.12)+' '+(y+f+hh*.12)+' l'+(w*.16)+' 0 l'+(-w*.11)+' '+(hh*.33)+'z" fill="#fff" opacity="'+(gt==='tint'?.18:.4)+'"/>';
 var midY=y+hh/2;
 if(ty==='single'||ty==='cross')s+='<rect x="'+x+'" y="'+(midY-f*.9)+'" width="'+w+'" height="'+(f*1.8)+'" fill="'+fr+'"/>'+(ty==='single'?'<rect x="'+(mid-f*1.2)+'" y="'+(y+hh-f-f*.9)+'" width="'+(f*2.4)+'" height="'+(f*.5)+'" rx="'+(f*.25)+'" fill="'+fr+'"/>':'');
 if(ty==='cross')s+='<rect x="'+(mid-f*.9)+'" y="'+y+'" width="'+(f*1.8)+'" height="'+hh+'" fill="'+fr+'"/>';
 if(ty==='slider')s+='<rect x="'+(mid-f*.9)+'" y="'+(y+f)+'" width="'+(f*1.8)+'" height="'+Math.max(0,hh-2*f)+'" fill="'+fr+'"/><rect x="'+(mid+f*1.4)+'" y="'+(y+hh/2-f*1.2)+'" width="'+(f*.5)+'" height="'+(f*2.4)+'" rx="'+(f*.25)+'" fill="'+fr+'"/>';
 s+='<rect x="'+(x-f*.6)+'" y="'+(y+hh-1)+'" width="'+(w+f*1.2)+'" height="'+(f*.9)+'" fill="'+fr+'" rx="1"/>';
 if(on){var col=bad?'#d63031':'#0e7490',cv=c||{sill:W0.sill||0,h:W0.h,len:r.len},hd=function(cx,cy,e,cur){return '<rect class="wvwh" data-e="'+e+'" x="'+(cx-8)+'" y="'+(cy-8)+'" width="16" height="16" rx="4" fill="#fff" stroke="'+col+'" stroke-width="2.2" style="cursor:'+cur+'"/>'};
  s+='<rect x="'+(x-5)+'" y="'+(y-5)+'" width="'+(w+10)+'" height="'+(hh+10)+'" fill="none" stroke="'+col+'" stroke-width="2.2" stroke-dasharray="7 4" rx="5" pointer-events="none"/>';
  s+='<g pointer-events="none"><text x="'+mid+'" y="'+(y-13)+'" font-size="11.5" font-weight="700" text-anchor="middle" fill="'+col+'">'+fi(cv.len)+' wide · top at '+fi(cv.sill+cv.h)+'</text>';
  s+='<line x1="'+(x+w+14)+'" x2="'+(x+w+14)+'" y1="'+(y+hh)+'" y2="'+(y+hh+cv.sill*sc)+'" stroke="'+col+'" stroke-width="1.5" stroke-dasharray="3 3"/><text x="'+(x+w+19)+'" y="'+(y+hh+cv.sill*sc/2+4)+'" font-size="11" font-weight="700" fill="'+col+'">bottom '+fi(cv.sill)+' off floor</text></g>';
  s+=hd(x,y+hh/2,'l','ew-resize')+hd(x+w,y+hh/2,'r','ew-resize')+hd(mid,y,'t','ns-resize')+hd(mid,y+hh,'b','ns-resize')}
 return s+'</g>'}
function wvWinH(h){var r=h==='B'?null:rBy(h),H=P.room.h||10;return r?Math.min(r.h||H,H):H}
// would this window fit at c = {p,len,sill,h} on face f? returns why not, or ''
function wvWinTry(f,h,i,c){var w=wList(h)[i];if(!w)return 'Gone';if(c.len<1.5-1e-6)return 'A window needs to be at least 1 ft 6 in wide';if(c.h<1.5-1e-6)return 'A window needs to be at least 1 ft 6 in tall';
 if(c.sill<-1e-6)return 'The sill can\'t go below the floor';if(c.sill+c.h>wvWinH(h)-.4+1e-6)return 'The top has to stay 5 in under the ceiling';
 var t=wvWinT(f,h,w,c);if(!wFree(h,w.s,t,c.len,{h:h,i:i},[c.sill,c.sill+c.h]))return 'Too close to a door, another window or the corner';
 var keep=JSON.stringify(w),why='';Object.assign(w,{t:t,len:c.len,sill:c.sill,h:c.h});P.items.some(function(it){var d=defOf(it);if(d&&isWM(d)&&wmWinClash(ibox(it),d)){why='Would cover the '+agShort(d.n);return true}});
 Object.assign(w,JSON.parse(keep));return why}
// the window's t (along its own wall side) for a spot p along this face
function wvWinT(f,h,w,c){var g=wGeoOf(h,w),hor=w.s==='n'||w.s==='s',cur=hor?Math.min(g.a.x,g.b.x):Math.min(g.a.y,g.b.y);return w.t+(wvT(f,c.p,c.len)-cur)}
function wvWinApply(f,h,i,c){var w=wList(h)[i];if(!w)return;var before=snapP(),mem=memberOf(),t=wvWinT(f,h,w,c);w.t=t;w.len=c.len;w.sill=c.sill;w.h=c.h;bCommit(before,mem)}
function wvWinCur(f,h,i){var r=wvStuff(f).rects.filter(function(x){return x.k==='win'&&x.h===h&&x.i===i})[0];return r?{p:r.p,len:r.len,sill:r.y0,h:r.y1-r.y0}:null}
// feet and inches for people: 5′ 9″; and the reverse, accepting 5'9, 5 9, 69" or 5.75
function fi(v){var i=Math.round(v*12),f=Math.floor(i/12),r=i-f*12;return r?f+'′ '+r+'″':f+'′'}
function fiParse(s){s=String(s).trim().replace(/[’']/g,"'").replace(/[”"″]/g,'"').replace(/′/g,"'");var m;if(m=s.match(/^(\d+(?:\.\d+)?)\s*"$/))return +m[1]/12;if(m=s.match(/^(\d+)\s*'\s*(\d+(?:\.\d+)?)?\s*"?$/))return +m[1]+(m[2]?+m[2]/12:0);if(m=s.match(/^(\d+)\s+(\d+(?:\.\d+)?)$/))return +m[1]+ +m[2]/12;if(m=s.match(/^\d+(?:\.\d+)?$/))return +s;return null}
var WTXT={fixed:'Doesn\'t open',slider:'One side slides open',single:'Bottom half slides up',cross:'Four panes, doesn\'t open'};
function wvWinCard(){var f=wvGeo&&wvGeo.f,w=WV.win&&wList(WV.win.h)[WV.win.i];if(!f||!w)return '';var c=wvWinCur(f,WV.win.h,WV.win.i);if(!c)return '';var ty=w.ty||'fixed',gt=w.gt||'clear',top=c.sill+c.h,k=Math.min(40/c.len,40/c.h);
 return '<div class="card sel"><span class="wvbld">◫ Part of the building</span><b class="snm">Window · '+esc(f.nm)+'</b>'+
  '<div class="wcl"><span>Type</span><em>'+WTXT[ty]+'</em></div><div class="wtys">'+WTYPES.map(function(t){return '<button type="button" class="wty'+(ty===t[0]?' on':'')+'" data-wty="'+t[0]+'" aria-pressed="'+(ty===t[0])+'">'+wvWinIcon({len:t[0]==='slider'?5:t[0]==='single'?2.6:4,h:t[0]==='slider'?3:t[0]==='single'?5:4,ty:t[0],gt:'clear'},38)+'<span>'+t[1]+'</span></button>'}).join('')+'</div>'+
  '<div class="wsz"><div class="wszh"><span><b class="wszi"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h18M12 3v18"/></svg></b>Size and height</span><em>'+Math.round(c.len*c.h)+' sq ft of glass</em></div>'+
  '<div class="wszb"><svg width="54" height="62" viewBox="0 0 54 62" aria-hidden="true"><line x1="2" x2="52" y1="60" y2="60" stroke="#2c2b27" stroke-width="2"/>'+wvWinSvg({w:w,h:'_',i:-1,len:c.len},(54-c.len*k)/2,58-Math.min(14,c.sill*3)-c.h*k,c.len*k,c.h*k,k,false,'',c).replace(/<title>[^<]*<\/title>/,'')+'</svg>'+
  '<div><b class="wszd">'+fi(c.len)+' × '+fi(c.h)+'</b><small>Bottom '+fi(c.sill)+' off the floor · top at '+fi(top)+'</small><button type="button" class="sb wrsz" id="wv-rsz"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>Resize</button></div></div></div>'+
  '<div class="wcl"><span>Glass</span><em>'+(gt==='frost'?'Lets light in, can\'t see through':gt==='tint'?'Cuts glare and heat':'Clear view both ways')+'</em></div><div class="seg2 dseg">'+[['clear','Clear'],['tint','Tinted'],['frost','Frosted']].map(function(o){return '<label><input type="radio" name="wvgt" value="'+o[0]+'"'+(gt===o[0]?' checked':'')+'><span>'+o[1]+'</span></label>'}).join('')+'</div>'+
  '<div class="sbtns">'+dupBtn('wv-dup')+'<button class="sb red" id="wv-del">Delete</button></div><p class="muted">Drag it on the wall to move it, or its edge handles to resize. Stack windows by dragging one above another.</p></div>'}
function wvWinWire(){var f=wvGeo&&wvGeo.f,W=WV.win,w=W&&wList(W.h)[W.i];if(!f||!w)return;
 var re=function(k,v){var before=snapP(),mem=memberOf();w[k]=v;bCommit(before,mem)};
 document.querySelectorAll('[data-wty]').forEach(function(b){b.onclick=function(){if(w.ty!==b.dataset.wty)re('ty',b.dataset.wty)}});document.querySelectorAll('input[name=wvgt]').forEach(function(x){x.onchange=function(){re('gt',x.value)}});
 var rz=$('#wv-rsz');if(rz)rz.onclick=function(){wzOpen()};var dl=$('#wv-del');if(dl)dl.onclick=function(){wvWinDel()};var du=$('#wv-dup');if(du)du.onclick=function(){wvWinDup()}}
/* ---- Resize window: the room resize dialog, for a window. Works in the open wall's own left/right (c = {p,len,sill,h}) ---- */
var WZ=null,WZDOOR=80/12;
function wzTry(c){return wvWinTry(WZ.f,WZ.h,WZ.i,c)}
// how far an edge can move out: step an inch at a time until something is in the way (cap 40 ft)
function wzFree(s){var c=WZ.c,n=0,lo=0,hi=480,t;var mv=function(d){var q=Object.assign({},c);if(s==='w'){q.p-=d;q.len+=d}if(s==='e')q.len+=d;if(s==='n')q.h+=d;if(s==='s'){q.sill-=d;q.h+=d}return q};
 if(wzTry(mv(1/12)))return 0;while(lo<hi){t=Math.ceil((lo+hi)/2);if(wzTry(mv(t/12)))hi=t-1;else lo=t}return lo/12}
function wzStep(s,d){var c=Object.assign({},WZ.c);if(s==='w'){c.p-=d;c.len+=d}if(s==='e')c.len+=d;if(s==='n')c.h+=d;if(s==='s'){c.sill-=d;c.h+=d}var why=wzTry(c);if(why){wzNote(why);return false}WZ.c=c;wzDraw();return true}
function wzSet(k,v){if(v==null||!isFinite(v))return wzDraw();v=Math.round(v*12)/12;var c=Object.assign({},WZ.c);
 if(k==='w'){var m=c.p+c.len/2;c.len=v;c.p=m-v/2}if(k==='h'){if(WZ.keep==='top'){var t=c.sill+c.h;c.h=v;c.sill=t-v}else c.h=v}if(k==='sill')c.sill=v;if(k==='top')c.sill=v-c.h;
 var why=wzTry(c);if(why){wzNote(why);wzDraw(true);return}WZ.c=c;wzDraw()}
function wzNote(t){var n=$('#wz-note');if(n){n.textContent=t;n.classList.add('on')}}
function wzDraw(keepNote){var dl=$('#d-wz');if(!dl||!WZ)return;var c=WZ.c,top=c.sill+c.h;$('#wz-dim').textContent=fi(c.len)+' × '+fi(c.h);
 [['w','len'],['h','h'],['sill','sill'],['top','top']].forEach(function(q){var el=dl.querySelector('#wz-'+q[0]);if(el&&document.activeElement!==el)el.value=fi(q[1]==='top'?top:c[q[1]])});
 dl.querySelector('.wzf-sill').classList.toggle('wzpin',WZ.keep==='bottom');dl.querySelector('.wzf-top').classList.toggle('wzpin',WZ.keep==='top');
 dl.querySelectorAll('[data-wzk]').forEach(function(b){b.classList.toggle('on',b.dataset.wzk===WZ.keep)});
 var lab={n:'to the ceiling',s:'to the floor',w:'free',e:'free'};['n','e','s','w'].forEach(function(s){var fr=wzFree(s),el=dl.querySelector('.rsf.'+s);el.textContent=fr>=1/12-1e-6?fi(fr)+' '+lab[s]:(s==='n'?'ceiling':s==='s'?'floor':'blocked');dl.querySelector('.rsa.out.'+s).classList.toggle('blk',fr<1/12-1e-6);
  dl.querySelector('.rsa.in.'+s).classList.toggle('blk',(s==='n'||s==='s')?c.h<=1.5+1e-6:c.len<=1.5+1e-6)});
 if(!keepNote){var n=$('#wz-note');n.textContent='';n.classList.remove('on')}
 // the wall around the window, face-on, with its neighbours and a person for scale
 var f=WZ.f,H=wvWinH(WZ.h),span=Math.max(c.len+12,16),a=Math.max(0,Math.min(f.len-span,c.p+c.len/2-span/2)),b=Math.min(f.len,a+span),sc=Math.min(300/(b-a),200/H),X=function(p){return (p-a)*sc},Y=function(y){return (H-y)*sc},
  g='<clipPath id="wzclip"><rect x="0" y="0" width="'+(b-a)*sc+'" height="'+H*sc+'"/></clipPath><rect x="0" y="0" width="'+(b-a)*sc+'" height="'+H*sc+'" fill="#fff"/><g clip-path="url(#wzclip)">';
 for(var y=2;y<H;y+=2)g+='<line x1="0" x2="'+(b-a)*sc+'" y1="'+Y(y)+'" y2="'+Y(y)+'" stroke="#efece5"/>';
 g+='<line x1="0" x2="'+(b-a)*sc+'" y1="'+Y(WZDOOR)+'" y2="'+Y(WZDOOR)+'" stroke="#cfcabf" stroke-dasharray="4 4"/>';
 wvStuff(f).rects.forEach(function(r){if(r.p+r.len<a||r.p>b)return;if(r.k==='win'&&r.h===WZ.h&&r.i===WZ.i)return;if(r.k==='win')g+='<g opacity=".45">'+wvWinSvg(r,X(r.p),Y(r.y1),r.len*sc,(r.y1-r.y0)*sc,sc,false,'',{p:r.p,len:r.len,sill:r.y0,h:r.y1-r.y0}).replace(/<title>[^<]*<\/title>/,'')+'</g>';
  else if(r.k==='door')g+='<rect x="'+X(r.p)+'" y="'+Y(r.y1)+'" width="'+r.len*sc+'" height="'+(r.y1-r.y0)*sc+'" fill="#fff" stroke="#9a958b" stroke-dasharray="5 4"/>';
  else if(r.k==='floor')g+='<rect x="'+X(r.p)+'" y="'+Y(r.y1)+'" width="'+r.len*sc+'" height="'+(r.y1-r.y0)*sc+'" fill="#efece6" stroke="#d6d1c6"/>'});
 var px=X(Math.max(a+.6,Math.min(b-1.2,c.p-1.6)));g+='<g opacity=".5"><circle cx="'+px+'" cy="'+Y(5.45)+'" r="'+.38*sc+'" fill="#cfcabf"/><rect x="'+(px-.42*sc)+'" y="'+Y(5.05)+'" width="'+.84*sc+'" height="'+5.05*sc+'" rx="'+.42*sc+'" fill="#cfcabf"/></g>';
 var w=wList(WZ.h)[WZ.i];g+=wvWinSvg({w:w,h:'_',i:-1,len:c.len},X(c.p),Y(top),c.len*sc,c.h*sc,sc,false,'',c).replace(/<title>[^<]*<\/title>/,'');
 g+='<rect x="'+(X(c.p)-3)+'" y="'+(Y(top)-3)+'" width="'+(c.len*sc+6)+'" height="'+(c.h*sc+8)+'" rx="3" fill="none" stroke="#2f7de1" stroke-width="2" stroke-dasharray="5 3"/>';g+='</g><rect x="0" y="0" width="'+(b-a)*sc+'" height="'+H*sc+'" fill="none" stroke="#2c2b27" stroke-width="2.5"/>';
 var sv=$('#wz-wall');sv.setAttribute('viewBox','-6 -6 '+((b-a)*sc+12)+' '+(H*sc+12));sv.innerHTML=g}
function wzOpen(){var f=wvGeo&&wvGeo.f,W=WV.win;if(!f||!W)return;var c=wvWinCur(f,W.h,W.i);if(!c)return;var dl=$('#d-wz');if(!dl){dl=document.createElement('dialog');dl.id='d-wz';dl.className='rsd wzd';document.body.appendChild(dl)}
 var keep='bottom';try{keep=localStorage.getItem('sp-wzkeep')||'bottom'}catch(_){}WZ={f:f,h:W.h,i:W.i,o:Object.assign({},c),c:Object.assign({},c),keep:keep};
 var fld=function(id,lab,sub,cls){return '<div class="wzf wzf-'+cls+'"><span class="wzl">'+lab+(sub?' <em>'+sub+'</em>':'')+'</span><div class="wzdim"><button type="button" data-wzs="'+id+'" data-d="-1" aria-label="'+lab+' less">−</button><input id="wz-'+id+'" inputmode="decimal" aria-label="'+lab+'"><button type="button" data-wzs="'+id+'" data-d="1" aria-label="'+lab+' more">+</button></div></div>'};
 dl.innerHTML='<div class="rsw"><div class="rsh"><b>Resize window</b><button class="x" id="wz-x" aria-label="Close">×</button></div>'+
  '<div class="rsg"><div class="rsp"><div class="rsbox wzbox"><b id="wz-dim"></b></div>'+['n','e','s','w'].map(function(s){return rsArrow(s,true).replace(/wall (out|in)/,'edge $1')+rsArrow(s,false).replace(/wall (out|in)/,'edge $1')+'<span class="rsf '+s+'"></span>'}).join('')+'</div>'+
  '<svg id="wz-wall" class="rsplan" role="img" aria-label="The wall around the window"></svg></div>'+
  '<div class="wzrow">'+fld('w','Width','','w')+fld('h','Height','','h')+fld('sill','Bottom','off the floor','sill')+fld('top','Top','from the floor','top')+'</div>'+
  '<div class="wzopt"><span>When the height changes, keep the</span><div class="seg2 wzkeep"><button type="button" data-wzk="bottom">Bottom</button><button type="button" data-wzk="top">Top</button></div><span>in place.</span>'+
  '<div class="wzchips">'+[[3,4],[4,4],[5,3],[6,4]].map(function(z){return '<button type="button" data-wzz="'+z+'">'+z[0]+' × '+z[1]+'</button>'}).join('')+'<button type="button" id="wz-door">Top in line with doors</button></div></div>'+
  '<div class="rsnote" id="wz-note" role="status"></div><div class="rsbtns"><button class="sb" id="wz-cancel">Cancel</button><button class="sb pri" id="wz-ok">Apply</button></div></div>';
 var t=null,stop=function(){clearInterval(t);clearTimeout(t);t=null};
 // arrows: an inch a tap; hold to repeat, speeding up to 3 inches a step
 dl.querySelectorAll('.rsa').forEach(function(a){a.addEventListener('pointerdown',function(e){e.preventDefault();var s=a.dataset.s,d=+a.dataset.d/12;wzStep(s,d);stop();var n=0;t=setInterval(function(){n++;if(n>3&&!wzStep(s,d*(n>14?3:1)))stop()},90)});
  ['pointerup','pointerleave','pointercancel'].forEach(function(ev){a.addEventListener(ev,stop)});a.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();wzStep(a.dataset.s,+a.dataset.d/12)}}});
 dl.querySelectorAll('[data-wzs]').forEach(function(b){var k=b.dataset.wzs,d=+b.dataset.d/12,val=function(){var c=WZ.c;return k==='w'?c.len:k==='h'?c.h:k==='sill'?c.sill:c.sill+c.h};
  b.addEventListener('pointerdown',function(e){e.preventDefault();wzSet(k,val()+d);stop();var n=0;t=setInterval(function(){n++;if(n>3)wzSet(k,val()+d*(n>14?3:1))},90)});['pointerup','pointerleave','pointercancel'].forEach(function(ev){b.addEventListener(ev,stop)})});
 ['w','h','sill','top'].forEach(function(k){var el=$('#wz-'+k);el.onchange=function(){var v=fiParse(el.value);if(v==null){wzNote('Type a size like 4\'6 or 54"');wzDraw(true);return}wzSet(k,v)};el.onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();el.blur()}};el.onfocus=function(){el.select()}});
 dl.querySelectorAll('[data-wzk]').forEach(function(b){b.onclick=function(){WZ.keep=b.dataset.wzk;try{localStorage.setItem('sp-wzkeep',WZ.keep)}catch(_){}wzDraw()}});
 dl.querySelectorAll('[data-wzz]').forEach(function(b){b.onclick=function(){var z=b.dataset.wzz.split(','),c=Object.assign({},WZ.c),m=c.p+c.len/2;c.len=+z[0];c.p=m-c.len/2;if(WZ.keep==='top'){var tp=c.sill+c.h;c.h=+z[1];c.sill=tp-c.h}else c.h=+z[1];var why=wzTry(c);if(why){wzNote(why);return}WZ.c=c;wzDraw()}});
 $('#wz-door').onclick=function(){var c=Object.assign({},WZ.c);c.sill=WZDOOR-c.h;var why=wzTry(c);if(why){wzNote(why);return}WZ.keep='top';WZ.c=c;wzDraw()};
 var close=function(){stop();dl.close();WZ=null};$('#wz-x').onclick=close;$('#wz-cancel').onclick=close;
 $('#wz-ok').onclick=function(){var c=WZ.c,o=WZ.o,f=WZ.f,h=WZ.h,i=WZ.i;if(c.p===o.p&&c.len===o.len&&c.sill===o.sill&&c.h===o.h){close();return}var why=wzTry(c);if(why){wzNote(why);return}close();wvWinApply(f,h,i,c)};
 dl.addEventListener('cancel',function(){stop();WZ=null},{once:true});dl.showModal();wzDraw()}
function wvWinDel(){var W=WV.win;if(!W||!wList(W.h)[W.i])return;var before=snapP(),mem=memberOf();wList(W.h).splice(W.i,1);WV.win=null;bCommit(before,mem);toast('Window deleted. Undo brings it back.')}
// another one just like it: next free spot along the same wall at the same height, either side
function wvWinDup(){var W=WV.win,w=W&&wList(W.h)[W.i];if(!w)return;var L=sideLen(wHost(W.h),w.s),vr=[w.sill||0,wTop(w)],t=null;
 for(var k=0;k<400&&t==null;k++){[w.t+w.len+1+k/2,w.t-w.len-1-k/2].some(function(c){c=Math.round(c*2)/2;if(c>=.5&&c+w.len<=L-.5&&wFree(W.h,w.s,c,w.len,null,vr)){t=c;return true}})}
 if(t==null){toast('No room on this wall for another one this size');return}var before=snapP(),mem=memberOf(),c=JSON.parse(JSON.stringify(w));c.t=t;wList(W.h).push(c);WV.win={h:W.h,i:wList(W.h).length-1};bCommit(before,mem)}
// a floor object drawn on face f wherever it is, for showing what's in the way
function wvProj(f,u){var it=byU(u);if(!it)return null;var c=defOf(it),b=ibox(it),t0=f.ax==='x'?b.x:b.y,t1=t0+(f.ax==='x'?b.w:b.d),lo=f.ax==='x'?b.y:b.x,hi=lo+(f.ax==='x'?b.d:b.w),L=wvLine(f);if(t1<=f.a||t0>=f.b)return null;
 var a=Math.max(t0,f.a),bb=Math.min(t1,f.b),ds=Math.max(0,f.vs>0?lo-L:L-hi);return {k:'floor',u:u,dist:ds,n:agShort(c.n)+' · '+fmt(Math.round(ds*2)/2)+' ft out',p:wvPos(f,a,bb-a),len:bb-a,y0:0,y1:topOf(c)}}
// on the map under the wall: the dragged object's clear space, and what's in the way
function wvMapOv(D){var s=document.querySelector('#wvmap svg');if(!s)return;var old=s.querySelector('#wvmov');if(old)old.remove();if(!D||!D.moved||!D.spot||!D.spot.b)return;
 var bad=!!D.why,col=bad?'#d63031':'#2f7de1',r=function(b,f,o,sw,dash){return b?'<rect x="'+b.x+'" y="'+b.y+'" width="'+b.w+'" height="'+b.d+'" fill="'+f+'" fill-opacity="'+o+'" stroke="'+col+'" stroke-width="'+sw+'"'+(dash?' stroke-dasharray=".4 .25"':'')+'/>':''},
  g=document.createElementNS('http://www.w3.org/2000/svg','g');g.id='wvmov';g.setAttribute('pointer-events','none');
 var h=r(D.spot.cb,col,.15,.12,1)+r(D.spot.b,col,.55,.12);if(D.blk){var bi=byU(D.blk);if(bi){var bb=ibox(bi);h+='<rect x="'+bb.x+'" y="'+bb.y+'" width="'+bb.w+'" height="'+bb.d+'" fill="#d63031" fill-opacity=".45" stroke="#d63031" stroke-width=".18"/>'}}g.innerHTML=h;s.appendChild(g)}
function wvSvg(f,x0,top,sc,gh){var H=wvHv(f),o=wvStuff(f),blk=gh&&gh.why&&gh.blk,_b=blk&&!o.rects.some(function(r){return r.u===blk})&&!o.its.some(function(q){return q.it.u===blk})&&wvProj(f,blk);if(_b)o.rects.push(_b);var X=function(p){return x0+p*sc},Y=function(h){return top+(H-h)*sc},g='',k=function(c){return CATCOLOR[c.c]||'#5b7fb0'};
 g+='<rect x="'+X(0)+'" y="'+Y(f.h)+'" width="'+f.len*sc+'" height="'+f.h*sc+'" fill="#fbfaf7" stroke="#3a3936" stroke-width="2"/>';
 if(f.ceil>f.h+.01&&f.sp==='o')g+='<text x="'+(X(f.len)-4)+'" y="'+(Y(f.h)-6)+'" font-size="10.5" fill="#8a867c" text-anchor="end">open above · ceiling at '+fmt(f.ceil)+' ft</text>';
 for(var h=2;h<f.h;h+=2)g+='<line x1="'+X(0)+'" y1="'+Y(h)+'" x2="'+X(f.len)+'" y2="'+Y(h)+'" stroke="#efece5"/>';g+=wfLayer(f,X,Y,sc,o.rects);
 o.rects.forEach(function(r){var x=X(r.p),y=Y(r.y1),w=r.len*sc,hh=(r.y1-r.y0)*sc;
  if(r.k==='win'){var D=WV.wd&&WV.wd.moved&&WV.wd.h===r.h&&WV.wd.i===r.i?WV.wd:null;if(D){x=X(D.c.p);y=Y(D.c.sill+D.c.h);w=D.c.len*sc;hh=D.c.h*sc}g+=wvWinSvg(r,x,y,w,hh,sc,wvWinSel(r)||!!D,D&&D.why,D?D.c:null)}
  else if(r.k==='door')g+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+hh+'" fill="#fbfaf7" stroke="#8a867c" stroke-width="1.5" stroke-dasharray="6 3"/><text x="'+(x+w/2)+'" y="'+(y-5)+'" font-size="10.5" text-anchor="middle" fill="#8a867c">'+(r.roll?'roll-up door':'door')+'</text>';
  else{var isB=blk&&r.u===blk;g+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+hh+'" rx="3" fill="'+(isB?'#f7d4d0':'#e4e0d6')+'" stroke="'+(isB?'#d63031':'#bdb7aa')+'" stroke-width="'+(isB?2.4:1)+'"'+(!isB&&r.dist>1.5?' opacity=".5"':'')+(isB&&r.dist>1.5?' stroke-dasharray="6 3"':'')+'><title>'+esc(r.n)+'</title></rect>'+(isB?'<text x="'+(x+w/2)+'" y="'+(y+14)+'" font-size="11" font-weight="700" text-anchor="middle" fill="#d63031">in the way</text>':'')}});
 g+=wvFloorLabels(o.rects.filter(function(r){return r.k==='floor'}),X,Y,sc);
 if(wvWG&&wvWG.f===f.id){var gc=wvWG.c;g+='<g pointer-events="none" opacity=".9">'+wvWinSvg({w:wvWG.w,h:'_',i:-1,len:gc.len},X(gc.p),Y(gc.sill+gc.h),gc.len*sc,gc.h*sc,sc,true,wvWG.bad,gc)+(wvWG.bad?'<text x="'+(X(gc.p)+gc.len*sc/2)+'" y="'+(Y(gc.sill)+20)+'" font-size="12" font-weight="700" text-anchor="middle" fill="#d63031">'+esc(wvWG.bad)+'</text>':'')+'</g>'}
 o.its.concat(gh&&gh.add?[gh.add]:[]).forEach(function(q){var it=q.it,dr=gh&&gh.u===it.u,p=dr?gh.p:q.p,y0=dr?gh.y0:q.y0,c=q.c,len=q.len,hh=(+c.h||0),x=X(p),y=Y(y0+hh),w=len*sc,hp=hh*sc,on=sel===it.u||dr,bad=dr&&gh.why,col=k(c);
  var art=WFRONT[it.r];if(blk&&it.u===blk)bad=true;g+='<g class="wvit" data-u="'+it.u+'"'+(VW.wt==='f'?' pointer-events="none" opacity=".45"':'')+(dr?' opacity=".92"':'')+'><title>'+esc(c.n)+'</title>'+(art?'<g transform="translate('+x+','+y+') scale('+sc+')">'+art(len,hh)+'</g><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+hp+'" rx="2" fill="transparent" stroke="'+(bad?'#d63031':on?'#2f7de1':'none')+'" stroke-width="'+(on||bad?2.6:0)+'"/>':'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+hp+'" rx="3" fill="'+col+'2e" stroke="'+(bad?'#d63031':on?'#2f7de1':col)+'" stroke-width="'+(on||bad?2.6:1.6)+'"/>')+(!art&&w>48&&hp>15?'<text x="'+(x+w/2)+'" y="'+(y+hp/2+4)+'" font-size="11" font-weight="600" text-anchor="middle" fill="#2b2a27" pointer-events="none">'+esc(agShort(c.n).replace(/ \(.*/,''))+'</text>':'')+'</g>';
  if(on)g+='<g pointer-events="none"><g transform="translate('+(x+w/2)+','+(y-15)+')"><rect x="-42" y="-11" width="84" height="22" rx="11" fill="'+(bad?'#d63031':'#1d4f91')+'"/><text y="4" text-anchor="middle" font-size="11.5" font-weight="700" fill="#fff">'+fmt(y0)+'–'+fmt(y0+hh)+' ft</text></g><line x1="'+(x+w/2)+'" y1="'+(y+hp)+'" x2="'+(x+w/2)+'" y2="'+Y(0)+'" stroke="#2f7de1" stroke-dasharray="3 3"/></g>'});
 if(gh&&gh.why)g+='<text x="'+X(Math.min(f.len,(WV.off[f.id]||0)+wvLen(f)/2))+'" y="'+(Y(f.h)-8)+'" font-size="12.5" font-weight="700" fill="#d63031" text-anchor="middle">'+esc(gh.why.split('. ')[0])+'</text>';
 g+='<line x1="'+(X(0)-24)+'" y1="'+Y(0)+'" x2="'+(X(f.len)+24)+'" y2="'+Y(0)+'" stroke="#3a3936" stroke-width="3"/>';for(var t=0;t<=H;t+=2)g+='<text x="'+(X(0)-6)+'" y="'+(Y(t)+4)+'" font-size="10.5" text-anchor="end" fill="#8a867c">'+t+'</text>';
 var s6=sc;g+='<g fill="#cfcabf"><circle cx="'+(X(0)-16)+'" cy="'+(Y(6)+s6*.42)+'" r="'+s6*.42+'"/><rect x="'+(X(0)-16-s6*.36)+'" y="'+(Y(6)+s6)+'" width="'+s6*.72+'" height="'+s6*5+'" rx="'+s6*.3+'"/></g>';g+=wfTop(f,X,Y,sc);return g}
// the plan underneath: every face is a tap target; the one you're on is solid blue, with you standing in front of it
// the map for picking a wall: the building drawn like the Ground plan but faded right back, the walls strong.
// Each wall you can pick is a line just inside it; the one you point at turns blue and pulses.
function wvMap(F,f,k,bw,bh){var W=P.room.w,D=P.room.d,v=wvMV(bw,bh),K=bw/v.w,g='<svg width="'+bw+'" height="'+bh+'" viewBox="'+v.x+' '+v.y+' '+v.w+' '+v.h+'">',pl='<g class="wvplan" opacity=".3">';
 pl+='<rect x="0" y="0" width="'+W+'" height="'+D+'" fill="#fff"/>';for(var x=10;x<W;x+=10)pl+='<line x1="'+x+'" x2="'+x+'" y1="0" y2="'+D+'" stroke="#e4e0d6" stroke-width="'+(1/K)+'"/>';for(var y=10;y<D;y+=10)pl+='<line x1="0" x2="'+W+'" y1="'+y+'" y2="'+y+'" stroke="#e4e0d6" stroke-width="'+(1/K)+'"/>';
 RM().forEach(function(r){pl+='<rect x="'+r.x+'" y="'+r.y+'" width="'+r.w+'" height="'+r.d+'" fill="'+rCol(r)+'" fill-opacity=".22"/>'+(r.w>6?'<text x="'+(r.x+r.w/2)+'" y="'+(r.y+r.d/2)+'" font-size="'+(15/K)+'" text-anchor="middle" dominant-baseline="middle" fill="'+rCol(r)+'" font-weight="700">'+esc(r.n||'')+'</text>':'')});
 WF().forEach(function(a){var o=a.at+a.vs*.55,c=a.c||wmat(a.m)[2];pl+=a.ax==='x'?'<line x1="'+a.t+'" x2="'+(a.t+a.w)+'" y1="'+o+'" y2="'+o+'" stroke="'+c+'" stroke-width=".55"/>':'<line y1="'+a.t+'" y2="'+(a.t+a.w)+'" x1="'+o+'" x2="'+o+'" stroke="'+c+'" stroke-width=".55"/>'});
 P.items.forEach(function(it){var c=defOf(it);if(!c||c.ceiling)return;var b=ibox(it),col=CATCOLOR[c.c]||'#5b7fb0';pl+='<rect x="'+b.x+'" y="'+b.y+'" width="'+Math.max(b.w,.4)+'" height="'+Math.max(b.d,.4)+'" rx="'+Math.min(.5,b.w/4,b.d/4)+'" fill="'+col+'" fill-opacity=".25" stroke="'+col+'" stroke-width="'+(1.4/K)+'"/>'+(b.w*K>70&&b.d*K>18?'<text x="'+(b.x+b.w/2)+'" y="'+(b.y+b.d/2)+'" font-size="'+(11/K)+'" text-anchor="middle" dominant-baseline="middle" fill="'+col+'" font-weight="700">'+esc(agShort(c.n))+'</text>':'')});
 if(WVGROUND){var s0=$('#sv');if(s0){var cp='';['g-room','g-floor','g-rooms','g-ext','g-obj'].forEach(function(id){var e=s0.querySelector('#'+id);if(e)cp+='<g>'+e.innerHTML.replace(/id="/g,'id="wvg-').replace(/url\(#/g,'url(#wvg-')+'</g>'});pl='<g class="wvplan" opacity="'+WVGOP+'"><rect x="0" y="0" width="'+W+'" height="'+D+'" fill="#fff"/>'+cp}}
 g+=pl+'</g>';
 // the walls themselves
 g+='<rect x="0" y="0" width="'+W+'" height="'+D+'" fill="none" stroke="#2c2b27" stroke-width="'+(7/K)+'"/>';RM().forEach(function(r){g+='<rect x="'+r.x+'" y="'+r.y+'" width="'+r.w+'" height="'+r.d+'" fill="none" stroke="#2c2b27" stroke-width="'+(5/K)+'"/>'});
 // wall objects stay tappable (they open their wall with that object picked)
 P.items.forEach(function(it){var c=defOf(it);if(!c||c.ceiling||!isWM(c))return;var b=ibox(it);g+='<rect class="wvmi" data-u="'+it.u+'" x="'+b.x+'" y="'+b.y+'" width="'+Math.max(b.w,.4)+'" height="'+Math.max(b.d,.4)+'" fill="transparent"/>'});
 // one line per wall face, laid over the inner half of the wall itself (invisible until hovered)
 F.forEach(function(q){var hw=(q.ext?3.5:2.5)/K,off=q.vs*hw/2,e=0,l=q.ax==='x'?[q.a+e,q.at+off,q.b-e,q.at+off]:[q.at+off,q.a+e,q.at+off,q.b-e],ln='x1="'+l[0]+'" y1="'+l[1]+'" x2="'+l[2]+'" y2="'+l[3]+'"';
  // ripples: three waves roll off the wall into the room (clipped to the room side)
  var R=40/K,l0=q.ax==='x'?[q.a,q.at,q.b,q.at]:[q.at,q.a,q.at,q.b],ln0='x1="'+l0[0]+'" y1="'+l0[1]+'" x2="'+l0[2]+'" y2="'+l0[3]+'"',lo=q.vs>0?q.at:q.at-R,cid='wvc'+q.id.replace(/[^\w]/g,'_'),
   cr=q.ax==='x'?'x="'+q.a+'" y="'+lo+'" width="'+(q.b-q.a)+'" height="'+R+'"':'y="'+q.a+'" x="'+lo+'" height="'+(q.b-q.a)+'" width="'+R+'"',hs='style="--w0:'+(4/K)+'px;--w1:'+(70/K)+'px"',halo='';
  for(var hi=0;hi<3;hi++)halo+='<line class="halo h'+hi+'" '+ln0+' '+hs+'/>';
  g+='<g class="wvface'+(f&&q.id===f.id?' cur':'')+(q.id===WVHOV?' hv':'')+'" data-f="'+q.id+'"><clipPath id="'+cid+'"><rect '+cr+'/></clipPath><g clip-path="url(#'+cid+')">'+halo+'</g><line class="base" '+ln+' stroke-width="'+hw+'"/></g>'});
 // you, in front of the wall you last looked at
 if(f){var d=Math.min(8,wvReach(F,f)+2),cx=f.ax==='x'?(f.a+f.b)/2:f.at+f.vs*d,cy=f.ax==='x'?f.at+f.vs*d:(f.a+f.b)/2;g+='<circle cx="'+cx+'" cy="'+cy+'" r="'+(7/K)+'" fill="#2f7de1" stroke="#fff" stroke-width="'+(2.5/K)+'" pointer-events="none"/>'}
 return g+'</svg>'}
// how far in front of a wall the pointer can be and still pick it: about 6 ft, but never more than
// halfway to the wall facing it, so the walls of a small room split it fairly
var WVGROUND=true,WVGOP=.35,WVREACH=6.2,WVHOV=null;
function wvReach(F,f){var g=1e9;F.forEach(function(q){if(q===f||q.ax!==f.ax||q.vs!==-f.vs)return;var d=(q.at-f.at)*f.vs;if(d<=.1)return;if(Math.min(f.b,q.b)-Math.max(f.a,q.a)<.5)return;g=Math.min(g,d)});return Math.min(WVREACH,g/2+.05)}
function wvPickAt(F,p){var best=null,bd=1e9;F.forEach(function(f){var along=f.ax==='x'?p.x:p.y,d=((f.ax==='x'?p.y:p.x)-f.at)*f.vs;if(along<f.a-.5||along>f.b+.5||d<-1||d>wvReach(F,f))return;var dd=Math.max(0,d);if(dd<bd){bd=dd;best=f}});return best}
// the wall's name in a small tag by the pointer
function wvTip(f,e){var t=$('#wvtip');if(t)t.remove();var pv=$('#wvprev');if(pv)delete pv.dataset.stay;wvPrev(f||null,e)}
function wvHov(f){var id=f?f.id:null;if(id===WVHOV)return;WVHOV=id;document.querySelectorAll('#wvmap .wvface').forEach(function(g){g.classList.toggle('hv',g.dataset.f===id)});var s=document.querySelector('#wvmap svg');if(s)s.style.cursor=id?'pointer':''}
var wvGeo=null,wvQuiet=false;
// ---- two views: pick a wall on the big map, or work on one wall with the map as a corner card ----
function WVTOP(){return 86}
function wvTagTxt(q,short){var d=q.nm.match(/^(North|South|East|West)/),side=/side\)$/.test(q.nm),c=side?q.nm.match(/\(([a-z])/)[1].toUpperCase():d?d[1]:'';if(short)return side?c+' side':d?d[1].charAt(0):q.nm.slice(0,4);if(side)return q.nm.replace(/ \(([a-z])[a-z]+ side\)$/,function(m,x){return ' · '+x.toUpperCase()});var n=q.nm.replace(/ wall$/,'');return q.sp==='o'?n:wvSpName(q.sp)+' · '+n}
function wvPickHead(pick){var h=$('#wvpick');if(!pick){if(h)h.remove();var pv=$('#wvtip');if(pv)pv.remove();pv=$('#wvprev');if(pv)pv.remove();WVPV=null;WVHOV=null;return}var bot=document.querySelector('#wv .wvbot');if(!bot)return;
 if(!h){h=document.createElement('div');h.id='wvpick';h.className='wvpick';bot.appendChild(h)}h.innerHTML='<b>Pick a wall</b><span>'+(matchMedia('(hover:none)').matches?'Tap a wall to look at it face-on':'Click any wall to look at it face-on')+'</span>'}
// a tap on the map: on a touch screen the first tap previews, the second opens; with a mouse, a click opens
function wvPickTap(id,e){var touch=e&&e.pointerType==='touch';if(touch&&WVPV!==id){var f=wvFaces().filter(function(q){return q.id===id})[0];wvPrev(f,e,true);return}wvOpen(id)}
var WVPV=null;
function wvPrev(f,e,stay){var bot=document.querySelector('#wv .wvbot'),pv=$('#wvprev');if(!f||!bot){if(pv&&!pv.dataset.stay)pv.remove();if(!f)WVPV=null;return}
 if(!pv){pv=document.createElement('div');pv.id='wvprev';pv.className='wvprev';bot.appendChild(pv)}if(stay)pv.dataset.stay='1';
 if(WVPV!==f.id){WVPV=f.id;var o=wvStuff(f),H=wvHv(f),sc=Math.min(196/f.len,74/H),x0=(212-f.len*sc)/2,X=function(t){return x0+t*sc},Y=function(y){return 82-y*sc},g='<rect x="'+X(0)+'" y="'+Y(f.h)+'" width="'+f.len*sc+'" height="'+f.h*sc+'" fill="#e9eaec" stroke="#3a3936"/>';
  wfOnFace(f).forEach(function(a){var r=wfRect(f,a);g+='<rect x="'+X(r.p)+'" y="'+Y(r.y+r.h)+'" width="'+r.w*sc+'" height="'+r.h*sc+'" fill="'+(a.c||wmat(a.m)[2])+'"/>'});
  o.rects.forEach(function(r){g+='<rect x="'+X(r.p)+'" y="'+Y(r.y1)+'" width="'+r.len*sc+'" height="'+(r.y1-r.y0)*sc+'" fill="'+(r.k==='win'?'#cfe6f3':r.k==='floor'?'#e4e0d6':'#efe9dc')+'" stroke="'+(r.k==='floor'?'#bdb7aa':'#8a867c')+'" stroke-width=".8"/>'});
  o.its.forEach(function(q){var c=defOf(q.it),y0=+(q.it.y0!=null?q.it.y0:c.y0)||0;g+='<rect x="'+X(q.p)+'" y="'+Y(y0+(+c.h||1))+'" width="'+q.len*sc+'" height="'+(+c.h||1)*sc+'" rx="1.5" fill="'+(CATCOLOR[c.c]||'#5b7fb0')+'" opacity=".8"/>'});
  g+='<line x1="'+(X(0)-4)+'" x2="'+(X(f.len)+4)+'" y1="'+Y(0)+'" y2="'+Y(0)+'" stroke="#3a3936" stroke-width="2"/>';
  pv.innerHTML='<b>'+esc(f.nm)+'</b><span>'+esc(wvSpName(f.sp))+' · '+fmt(f.len)+' × '+fmt(f.h)+' ft · '+(e&&e.pointerType==='touch'?'tap again to open':'click to open')+'</span><svg width="212" height="88">'+g+'</svg>'}
 if(e){var r=bot.getBoundingClientRect(),x=e.clientX-r.left+16,y=e.clientY-r.top+16;if(x+240>r.width)x-=262;if(y+140>r.height)y-=150;pv.style.left=Math.max(6,x)+'px';pv.style.top=Math.max(6,y)+'px'}}
// where a wall's middle is on screen, inside #wv
function wvFacePx(f){var s=document.querySelector('#wvmap svg'),d=$('#wv');if(!s||!d||!f)return null;var vb=s.viewBox.baseVal,b=s.getBoundingClientRect(),r=d.getBoundingClientRect(),mx=f.ax==='x'?(f.a+f.b)/2:f.at,my=f.ax==='x'?f.at:(f.a+f.b)/2;
 return {x:b.left-r.left+(mx-vb.x)/vb.width*b.width,y:b.top-r.top+(my-vb.y)/vb.height*b.height}}
function wvAnimOK(){return !(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)&&!!Element.prototype.animate}
// open a wall: the map zooms into it and the wall grows out of that spot
function wvOpen(id){var F=wvFaces(),f=F.filter(function(q){return q.id===id})[0];if(!f)return;var d=$('#wv'),pt=wvFacePx(f),ghost=null;WVPV=null;
 if(d&&pt&&wvAnimOK()){var s=document.querySelector('#wv .wvbot');if(s){ghost=s.cloneNode(true);ghost.className='wvbot wvghost';ghost.style.cssText='position:absolute;inset:0;height:auto;z-index:6;pointer-events:none';d.appendChild(ghost)}}
 WV.face=id;WV.mode='wall';WVMV=null;WV.win=null;if(!sel||!byU(sel))sel=null;render();
 if(ghost){var o=pt.x+'px '+pt.y+'px';ghost.style.transformOrigin=o;ghost.animate([{transform:'scale(1)',opacity:1},{transform:'scale(2.4)',opacity:0}],{duration:380,easing:'cubic-bezier(.2,.7,.2,1)'}).onfinish=function(){ghost.remove()};
  var top=document.querySelector('#wv .wvtop');if(top){top.style.transformOrigin=o;top.animate([{transform:'scale(.35)',opacity:0},{transform:'scale(1)',opacity:1}],{duration:380,easing:'cubic-bezier(.2,.7,.2,1)'})}}}
// back to the map: the wall shrinks into its spot and the building zooms back out around it
// switching-walls hints: the pill under the wall name shows for the first 3 switches, the pointer at the map until dismissed
var WVHINT=(function(){var v=null;try{v=JSON.parse(localStorage.getItem('sp-wvhint')||'null')}catch(_){}return v&&typeof v.n==='number'?v:{n:0,coach:false}})();
function wvHintSave(){try{localStorage.setItem('sp-wvhint',JSON.stringify(WVHINT))}catch(_){}}
function wvHintWire(){var t=$('#wvfmap');if(t)t.classList.toggle('coach',!WVHINT.coach);var ok=$('#wvcoachok');if(ok)ok.onclick=function(e){e.stopPropagation();WVHINT.coach=true;wvHintSave();var c=$('#wvcoach');if(c)c.remove();if(t)t.classList.remove('coach')};
 var h=$('#wvhint');if(h)h.onclick=function(){wvBack()}}
function wvBack(){WVHINT.n++;WVHINT.coach=true;wvHintSave();var d=$('#wv'),top=document.querySelector('#wv .wvtop'),f=wvFace(),ghost=null;
 if(d&&top&&wvAnimOK()){ghost=top.cloneNode(true);ghost.style.cssText='position:absolute;inset:0;z-index:6;pointer-events:none;background:#fff';ghost.querySelectorAll('[id]').forEach(function(x){x.removeAttribute('id')});d.appendChild(ghost)}
 WV.mode='map';WVMV=null;sel=null;WV.win=null;selWF=null;render();
 var pt=f&&wvFacePx(f),bot=document.querySelector('#wv .wvbot');if(ghost){if(pt){var o=pt.x+'px '+pt.y+'px';ghost.style.transformOrigin=o;if(bot){bot.style.transformOrigin=o;bot.animate([{transform:'scale(2.4)',opacity:0},{transform:'scale(1)',opacity:1}],{duration:380,easing:'cubic-bezier(.2,.7,.2,1)'})}}
  ghost.animate([{transform:'scale(1)',opacity:1},{transform:'scale(.35)',opacity:0}],{duration:340,easing:'cubic-bezier(.2,.7,.2,1)'}).onfinish=function(){ghost.remove()}}}
// the corner card in the wall view: the whole building, the wall you're on, you
function wvThumb(F,f){var top=$('#wvfmap');if(!top)return;var c=document.createElement('button');c.type='button';c.id='wvthumb';c.className='wvthumb';c.title='Back to all the walls';c.onclick=function(e){e.stopPropagation();wvBack()};top.appendChild(c);
 var W=P.room.w,D=P.room.d,pad=3,bw=104,bh=70,k=Math.min(bw/(W+2*pad),bh/(D+2*pad)),g='<svg width="'+bw+'" height="'+bh+'" viewBox="'+(W/2-bw/k/2)+' '+(D/2-bh/k/2)+' '+bw/k+' '+bh/k+'"><rect width="'+W+'" height="'+D+'" fill="#fbfaf7" stroke="#3a3936" stroke-width="'+(1.2/k)+'"/>';
 RM().forEach(function(r){g+='<rect x="'+r.x+'" y="'+r.y+'" width="'+r.w+'" height="'+r.d+'" fill="'+rCol(r)+'" fill-opacity=".12" stroke="#3a3936" stroke-width="'+(.9/k)+'"/>'});
 P.items.forEach(function(it){var c=defOf(it);if(!c||c.ceiling||isWM(c))return;var b=ibox(it);g+='<rect x="'+b.x+'" y="'+b.y+'" width="'+b.w+'" height="'+b.d+'" fill="#e4e0d6"/>'});
 if(f){var off=f.vs*(f.ext?.8:.95)*1.6,l=f.ax==='x'?[f.a,f.at+off,f.b,f.at+off]:[f.at+off,f.a,f.at+off,f.b],mx=f.ax==='x'?(f.a+f.b)/2:f.at,my=f.ax==='x'?f.at:(f.a+f.b)/2,dd=Math.min(Math.max(W,D)*.18,Math.max(4,f.len*.45)),ex=mx+(f.ax==='y'?f.vs*dd:0),ey=my+(f.ax==='x'?f.vs*dd:0),hw=f.len/2;
  g+='<path d="M'+ex+' '+ey+' L'+(f.ax==='x'?(mx-hw)+' '+(my+off):(mx+off)+' '+(my-hw))+' L'+(f.ax==='x'?(mx+hw)+' '+(my+off):(mx+off)+' '+(my+hw))+'Z" fill="#2f7de1" fill-opacity=".16"/>';
  g+='<line x1="'+l[0]+'" y1="'+l[1]+'" x2="'+l[2]+'" y2="'+l[3]+'" stroke="#2f7de1" stroke-width="'+(4/k)+'" stroke-linecap="round"/><circle cx="'+ex+'" cy="'+ey+'" r="'+(5/k)+'" fill="#2f7de1" stroke="#fff" stroke-width="'+(1.5/k)+'"/>'}
 c.innerHTML=g+'</svg><span>⤢ All walls</span>'}

function wvStage(){var st=document.querySelector('.stage'),d=$('#wv'),on=VW.lv==='w'&&st&&!SUM&&!EX.on&&!BLD;$('#sv').style.visibility=on?'hidden':'';
 if(!on){if(d)d.remove();return}if(!d){d=document.createElement('div');d.id='wv';d.innerHTML='<div class="wvtop"><div class="wvart" id="wvart"></div><div class="wvh" id="wvh"></div></div><div class="wvbot"><div class="wvmap" id="wvmap"></div></div>';st.appendChild(d);wvWire()}
 var pick=WV.mode!=='wall';d.classList.toggle('pick',pick);
 var F=wvFaces(),f=wvFace(),art=$('#wvart'),mp=$('#wvmap');wvPickHead(pick);
 if(pick){if(!(WV.drag&&WV.drag.moved)){var bw0=mp.clientWidth-4,bh0=mp.clientHeight-4;mp.innerHTML=wvMap(F,f,0,bw0,bh0)+'<div class="wvzm"><button type="button" data-z="1" aria-label="Zoom in">+</button><button type="button" data-z="-1" aria-label="Zoom out">−</button><button type="button" data-z="0" aria-label="Show the whole building" title="Show the whole building">⤢</button></div>';wvMapWire(mp,F)}return}if(!f){$('#wvh').innerHTML='';art.innerHTML='<p class="muted" style="padding:20px">No walls yet.</p>';return}
 wvHead(f);var H=wvHv(f),aw=art.clientWidth,ah=art.clientHeight,TOP=WVTOP(),sc0=Math.max(6,Math.min((aw-100)/Math.min(f.len,WVVIEW()),(ah-58-TOP)/H)),scF=Math.min((aw-100)/f.len,(ah-58-TOP)/H),z=WV.z[f.id]||1,sc=Math.max(Math.min(scF,sc0),Math.min(sc0*z,sc0*5)),x0=50,top=TOP,pad=Math.max(0,(aw-(f.len*sc+x0+50))/2),
  svh=H*sc+top+52,vl=Math.min(f.len,(aw-100)/sc);
 wvGeo={f:f,x0:x0+pad,top:top,sc:sc,H:H,vl:vl,z0:Math.min(scF,sc0)/sc0,svh:svh};WV.off[f.id]=Math.max(0,Math.min(f.len-vl,WV.off[f.id]||0));var keep=WV.off[f.id];wvQuiet=true;
 art.innerHTML='<svg id="wvsvg" width="'+(f.len*sc+x0+50+pad*2)+'" height="'+svh+'">'+wvSvg(f,x0+pad,top,sc,WV.drag&&WV.drag.moved?WV.drag:null)+'</svg>';art.scrollLeft=keep*sc;
 art.scrollTop=WV.oy[f.id]==null?svh:WV.oy[f.id]*sc;requestAnimationFrame(function(){wvQuiet=false});wvZBtns(f);
 if(false){var bw=mp.clientWidth-4,bh=mp.clientHeight-4;mp.innerHTML=wvMap(F,f,0,bw,bh)+'<div class="wvzm"><button type="button" data-z="1" aria-label="Zoom in">+</button><button type="button" data-z="-1" aria-label="Zoom out">−</button><button type="button" data-z="0" aria-label="Show the whole building" title="Show the whole building">⤢</button></div>';wvMapWire(mp,F)}
 wvHead(f)}
function wvHead(f){var o=WV.off[f.id]||0,vl=wvLen(f),all=vl>=f.len-1e-6,why=WV.drag&&WV.drag.moved&&WV.drag.why&&WV.drag.why.indexOf('. ')>0?'<span class="wvwhy">'+esc(WV.drag.why)+'.</span>':'';
 $('#wvh').innerHTML='<div class="wvfmap" id="wvfmap"></div><div class="wvcap"><b>'+esc(f.nm.toUpperCase())+'</b><span>'+esc(wvSpName(f.sp))+' · '+fmt(f.len)+' × '+fmt(f.h)+' ft'+(all?'':' · showing '+fmt(o)+'–'+fmt(o+vl)+' ft')+'</span>'+(all?'':'<div class="wvstrip" id="wvstrip" title="Tap or drag to slide along the wall">'+wvStrip(f,o,vl)+'</div>')+(WVHINT.n<3?'<button type="button" class="wvhint" id="wvhint">&#8592; Tap the map to switch walls</button>':'')+'</div>'+
  (WVHINT.coach?'':'<div class="wvcoach" id="wvcoach" role="dialog">Tap here to pick a different wall.<button type="button" id="wvcoachok">Got it</button></div>')+
  '<div class="wvfz"><button type="button" data-fz="-1" aria-label="Zoom out">−</button><button type="button" class="pct" data-fz="0" title="Fit the whole wall">'+(all?'Fit':Math.round(100*(WV.z[f.id]||1))+'%')+'</button><button type="button" data-fz="1" aria-label="Zoom in">+</button></div>'+why;
 document.querySelectorAll('#wvh [data-fz]').forEach(function(b){b.onclick=function(){var v=+b.dataset.fz;if(!wvGeo)return;if(v)wvZoomAt(v>0?1.4:1/1.4);else{WV.z[wvGeo.f.id]=wvGeo.z0;WV.off[wvGeo.f.id]=0;WV.oy[wvGeo.f.id]=null;render()}}});
 wvThumb(null,f);wvHintWire();var s=$('#wvstrip');if(s){var on=false,jump=function(e){var r=s.getBoundingClientRect(),p=(e.clientX-r.left)/r.width*f.len;WV.off[f.id]=Math.max(0,Math.min(f.len-vl,p-vl/2));wvStage()};
  s.onpointerdown=function(e){on=true;s.setPointerCapture(e.pointerId);jump(e)};s.onpointermove=function(e){if(on)jump(e)};s.onpointerup=s.onpointercancel=function(){on=false}}}
// the whole wall in miniature, with a window over the part on screen
function wvStrip(f,o,vl){var st=wvStuff(f),H=Math.max(f.h,8),g='<rect width="'+f.len+'" height="'+H+'" fill="#d8d9d6"/>';
 wfOnFace(f).forEach(function(a){var r=wfRect(f,a);g+='<rect x="'+r.p+'" y="'+(H-r.y-r.h)+'" width="'+r.w+'" height="'+r.h+'" fill="'+(a.c||wmat(a.m)[2])+'"/>'});
 st.rects.forEach(function(r){g+='<rect x="'+r.p+'" y="'+(H-r.y1)+'" width="'+r.len+'" height="'+(r.y1-r.y0)+'" fill="'+(r.k==='win'?'#cfe6f3':r.k==='floor'?'#bcb6a9':'#efe9dc')+'"/>'});
 st.its.forEach(function(q){var c=defOf(q.it),y0=+(q.it.y0!=null?q.it.y0:c.y0)||0,h=+c.h||1;g+='<rect x="'+q.p+'" y="'+(H-y0-h)+'" width="'+q.len+'" height="'+h+'" fill="'+(CATCOLOR[c.c]||'#5b7fb0')+'"/>'});
 return '<svg viewBox="0 0 '+f.len+' '+H+'" preserveAspectRatio="none">'+g+'</svg><i style="left:'+(o/f.len*100)+'%;width:'+(vl/f.len*100)+'%"></i>'}
// where the pointer is on the wall, in feet
function wvHit(e){var s=$('#wvsvg');if(!s||!wvGeo)return null;var b=s.getBoundingClientRect(),H=wvGeo.H,p=(e.clientX-b.left-wvGeo.x0)/wvGeo.sc,y=H-(e.clientY-b.top-wvGeo.top)/wvGeo.sc;var a=$('#wvart').getBoundingClientRect();
 if(e.clientX<a.left||e.clientX>a.right||e.clientY<a.top||e.clientY>a.bottom)return null;return {p:p,y:y}}
function wvMove(D,e){var f=wvGeo.f,h=wvHit(e);if(!h)return;var it=D.it,c=defOf(it),R=wvRot(f),m=dims(it,R),len=R%2?m.d:m.w,hh=+c.h||0,H=P.room.h||10;
 var p=Math.max(0,Math.min(f.len-len,Math.round((h.p-D.dp)*2)/2)),y0=Math.max(0,Math.min(Math.max(0,f.h-hh),Math.round((h.y-D.dy-hh)*2)/2));var s=wvTry(it,f,p,y0);D.p=p;D.y0=y0;D.why=s.why;D.blk=s.blk;D.spot=s;D.u=it.u;
 if(D.isNew)D.add={it:it,c:c,p:p,y0:y0,len:len};wvStage();wvMapOv(D);var a=$('#wvart').getBoundingClientRect();D.edge=e.clientX<a.left+50?-1:e.clientX>a.right-50?1:0}
function wvWire(){var art=$('#wvart');
 art.addEventListener('pointerdown',function(e){if(e.button>0)return;var g=e.target.closest('.wvit'),f=wvGeo&&wvGeo.f;if(!f)return;if(wfDown(e))return;
  var wg=e.target.closest('.wvwin');if(!g&&wg&&!WVP[e.pointerId]){var hh=wg.dataset.wh==='B'?'B':wg.dataset.wh,wi=+wg.dataset.wi,cur=wvWinCur(f,hh,wi),pt=wvHit(e);if(!cur||!pt)return;e.preventDefault();
   var hd=e.target.closest('.wvwh'),edge=hd&&WV.win&&WV.win.h===hh&&WV.win.i===wi?hd.dataset.e:'m';WV.wd={h:hh,i:wi,e:edge,sx:e.clientX,sy:e.clientY,moved:false,p0:pt,o:cur,c:Object.assign({},cur),why:''};art.setPointerCapture(e.pointerId);return}
  if(!g){WVP[e.pointerId]={x:e.clientX,y:e.clientY};var ids=Object.keys(WVP);if(ids.length===2){var a=WVP[ids[0]],b=WVP[ids[1]];WVPin={d:Math.hypot(a.x-b.x,a.y-b.y),z:WV.z[f.id]||1};return}
   e.preventDefault();var x0=e.clientX,y0=e.clientY,s0=art.scrollLeft,t0=art.scrollTop,moved=false;art.setPointerCapture(e.pointerId);var mv=function(ev){if(WVPin)return;if(Math.hypot(ev.clientX-x0,ev.clientY-y0)>4)moved=true;art.scrollLeft=s0-(ev.clientX-x0);art.scrollTop=t0-(ev.clientY-y0)};art.addEventListener('pointermove',mv);
   art.addEventListener('pointerup',function(){art.removeEventListener('pointermove',mv);var tp=WFTAP;WFTAP=null;if(!moved&&!WVPin&&tp!=null&&VW.wt==='f'){sel=null;WV.win=null;selWF=tp;render();return}if(!moved&&!WVPin&&(sel||WV.win||selWF)){sel=null;WV.win=null;selWF=null;render()}},{once:true});return}
  e.preventDefault();var it=byU(g.dataset.u);if(!it)return;var q=wvStuff(f).its.filter(function(x){return x.it===it})[0],h=wvHit(e);if(!q||!h)return;WV.win=null;
  WV.drag={it:it,sx:e.clientX,sy:e.clientY,moved:false,dp:h.p-q.p,dy:h.y-q.y1,u:it.u};art.setPointerCapture(e.pointerId)});
 art.addEventListener('pointermove',function(e){var D=WV.wd;if(!D)return;if(!D.moved&&Math.hypot(e.clientX-D.sx,e.clientY-D.sy)<4)return;D.moved=true;var f=wvGeo.f,pt=wvHit(e);if(!pt)return;
  var q=function(v){return Math.round(v*4)/4},dp=pt.p-D.p0.p,dy=pt.y-D.p0.y,o=D.o,c=Object.assign({},o);
  if(D.e==='m'){c.p=Math.max(0,Math.min(f.len-o.len,q(o.p+dp)));c.sill=q(o.sill+dy)}else if(D.e==='l'){var np=Math.max(0,q(o.p+dp));c.len=o.len+(o.p-np);c.p=np}else if(D.e==='r')c.len=Math.min(f.len-o.p,q(o.len+dp));
  else if(D.e==='t')c.h=q(o.h+dy);else{var ns=q(o.sill+dy);c.h=o.h-(ns-o.sill);c.sill=ns}
  D.c=c;D.why=wvWinTry(f,D.h,D.i,c);sel=null;WV.win={h:D.h,i:D.i};wvStage();var a=$('#wvart').getBoundingClientRect();D.edge=e.clientX<a.left+50?-1:e.clientX>a.right-50?1:0});
 art.addEventListener('pointerup',function(){var D=WV.wd;if(!D)return;WV.wd=null;sel=null;WV.win={h:D.h,i:D.i};if(!D.moved){render();return}if(D.why){toast(D.why+', so it went back');render();return}wvWinApply(wvGeo.f,D.h,D.i,D.c)});
 art.addEventListener('pointermove',function(e){var D=WV.drag;if(!D||D.isNew)return;if(!D.moved&&Math.hypot(e.clientX-D.sx,e.clientY-D.sy)<4)return;D.moved=true;wvMove(D,e)});
 art.addEventListener('pointerup',function(){var D=WV.drag;if(!D||D.isNew)return;WV.drag=null;var it=D.it;if(!D.moved){sel=it.u;WV.win=null;render();return}
  if(D.why||!D.spot){toast(D.why?(D.why.length>40?D.why+'. It went back.':D.why+', so it went back'):'No room for it there');render();return}WV.win=null;var before=snapP();wvSet(it,D.spot);if(!relayout({nogrow:true})){P=JSON.parse(before);toast('No room for it there');render();return}hist.push(before);fut=[];sel=it.u;persist();render()});
 // zoom: wheel or pinch on the wall, or the + − ⤢ buttons; the spot under the pointer stays put
 art.addEventListener('wheel',function(e){if(!wvGeo)return;e.preventDefault();wvZoomAt(Math.exp(-e.deltaY*.0015),e.clientX,e.clientY)},{passive:false});
 art.addEventListener('pointermove',function(e){if(!WVP[e.pointerId])return;WVP[e.pointerId]={x:e.clientX,y:e.clientY};var ids=Object.keys(WVP);if(WVPin&&ids.length===2&&wvGeo){var a=WVP[ids[0]],b=WVP[ids[1]],d=Math.hypot(a.x-b.x,a.y-b.y),want=WVPin.z*d/WVPin.d;wvZoomAt(want/(WV.z[wvGeo.f.id]||1),(a.x+b.x)/2,(a.y+b.y)/2)}});
 var pend=function(e){delete WVP[e.pointerId];if(Object.keys(WVP).length<2)WVPin=null};art.addEventListener('pointerup',pend);art.addEventListener('pointercancel',pend);
 art.addEventListener('scroll',function(){if(wvQuiet||!wvGeo)return;var f=wvGeo.f;WV.off[f.id]=Math.max(0,Math.min(f.len-wvLen(f),art.scrollLeft/wvGeo.sc));WV.oy[f.id]=art.scrollTop/wvGeo.sc;var br=document.querySelector('#wvmap .wvbr');if(br){var t0=wvT(f,WV.off[f.id],wvLen(f));br.setAttribute(f.ax==='x'?'x':'y',t0)}wvHead(f)});
 setInterval(function(){var D=WV.drag||WV.wd;if(D&&D.moved&&D.edge&&VW.lv==='w'){art.scrollLeft+=D.edge*10}},30)}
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
   if(was&&!moved){var p=wvMapPt(mp,e);if(!p)return;var it=wvNearItem(p);if(it){var g=F.filter(function(q){return wvOn(q,it)})[0];if(g){sel=it.u;wvTip(null);wvOpen(g.id);return}}var f=wvPickAt(F,p);if(f){wvTip(null);wvOpen(f.id)}}}};
 svg.addEventListener('pointermove',function(e){if(WV.mode==='wall'||e.buttons||e.pointerType==='touch')return;var p=wvMapPt(mp,e),f=p&&wvPickAt(F,p);wvHov(f);wvTip(f,e)});svg.addEventListener('pointerleave',function(){wvHov(null);wvTip(null)});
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

/* ---------- wall-object shape kit: one short description per object draws its plan icon, its front view and its 3D model ----------
   Each part is in fractions of the object's own size. Front view: x across, y down from the top. dep / z0: how far it sticks out from the wall.
   ['r',x,y,w,h,colour,dep,z0,round]  a block      ['c',cx,cy,r,colour,dep,z0]  a disc (r is a share of the smaller side)
   ['t',cx,cy,size,text,colour]       a label (front view only)                    ['e',...] like 'r' but it glows in 3D */
var WSPEC=(function(){var W='#f4f4f2',S='#c9ccd0',K='#2a2b2e',WD='#9c6b3c',DK='#6b3f22',G='#16a34a',RD='#d42a1f';return {
 'g-dartb':[['r',0,0,1,1,DK,.35],['r',.03,.03,.94,.94,'#3b2414',.3],['c',.5,.5,.33,'#1b1b1b',.55],['c',.5,.5,.27,'#c8161d',.6],['c',.5,.5,.21,'#e8e0c8',.65],['c',.5,.5,.12,'#1b1b1b',.7],['c',.5,.5,.05,'#2a8a3a',.75],['c',.5,.5,.02,'#c8161d',.8]],
 'ac-score':[['r',0,0,1,1,WD,.6],['r',.06,.08,.88,.84,'#2d3b33',.7],['r',.48,.12,.02,.76,'#e8e8e0',.75],['t',.27,.25,.11,'ME','#e8e8e0'],['t',.73,.25,.11,'YOU','#e8e8e0'],['r',.15,.4,.2,.03,'#e8e8e0',.75],['r',.6,.45,.25,.03,'#e8e8e0',.75],['r',.15,.55,.15,.03,'#e8e8e0',.75]],
 'wl-jersey':[['r',0,0,1,1,K,1],['r',.05,.04,.9,.92,'#f3efe6',.6],['r',.25,.15,.5,.65,'#1d4f91',.8],['r',.12,.15,.15,.25,'#1d4f91',.8],['r',.73,.15,.15,.25,'#1d4f91',.8],['t',.5,.5,.2,'23','#fff']],
 'ac-balls':[['r',0,0,1,1,WD,.3],['r',.1,.1,.35,.55,RD,.8,.3,.4],['r',.55,.1,.35,.55,'#1b1b1b',.8,.3,.4],['r',.05,.75,.9,.08,DK,1],['c',.25,.88,.08,'#ff9a1f',1],['c',.5,.88,.08,'#fff',1],['c',.75,.88,.08,'#ff9a1f',1]],
 'ac-ctrl':[['r',0,0,1,1,K,.3],['r',.08,.15,.36,.3,'#3a3d42',.9],['r',.56,.15,.36,.3,'#3a3d42',.9],['r',.15,.55,.7,.12,'#3a3d42',.6],['r',.2,.7,.25,.25,'#e5e7ea',.9],['r',.55,.7,.25,.25,'#e5e7ea',.9]],
 'wl-bottle':[['r',0,0,1,1,'#3b2414',.2],['r',0,.3,1,.04,WD,1],['r',0,.64,1,.04,WD,1],['r',0,.97,1,.03,WD,1],
   ['r',.04,.08,.04,.22,'#2e7d32',.5,.2],['r',.1,.12,.04,.18,'#b5651d',.5,.2],['r',.16,.06,.04,.24,'#ddd',.5,.2],['r',.22,.1,.04,.2,'#6a1b9a',.5,.2],['r',.3,.08,.04,.22,'#b5651d',.5,.2],['r',.5,.1,.04,.2,'#2e7d32',.5,.2],['r',.62,.06,.04,.24,'#c62828',.5,.2],['r',.8,.1,.04,.2,'#b5651d',.5,.2],
   ['r',.06,.42,.04,.22,'#b5651d',.5,.2],['r',.18,.44,.04,.2,'#2e7d32',.5,.2],['r',.4,.4,.04,.24,'#ddd',.5,.2],['r',.55,.44,.04,.2,'#b5651d',.5,.2],['r',.7,.42,.04,.22,'#6a1b9a',.5,.2],['r',.86,.44,.04,.2,'#c62828',.5,.2],
   ['r',.1,.76,.04,.21,'#2e7d32',.5,.2],['r',.3,.78,.04,.19,'#b5651d',.5,.2],['r',.5,.75,.04,.22,'#ddd',.5,.2],['r',.66,.78,.04,.19,'#c62828',.5,.2],['r',.9,.76,.04,.21,'#b5651d',.5,.2]],
 'wl-opener':[['r',0,0,1,.45,WD,.4],['r',.3,.12,.4,.2,'#9aa0a6',.8,.4],['r',.05,.5,.9,.5,'#3a3d42',1],['r',.12,.55,.76,.12,'#1b1b1b',.6,.4]],
 'wl-ledge':[['r',0,0,1,1,WD,1],['r',.02,.6,.96,.4,DK,.9]],
 'wl-fire':[['r',0,0,1,1,K,1],['r',.06,.15,.88,.6,'#121212',.3,.7],['e',.12,.45,.76,.25,'#ff7a1a',.2,.75],['e',.2,.35,.6,.15,'#ffb347',.15,.75],['r',.06,.82,.88,.08,'#3a3d42',.2,.8]],
 'wl-mirror':[['r',0,0,1,1,'#b08d57',1],['r',.05,.03,.9,.94,'#cfe3ee',.4,.6],['r',.15,.08,.12,.6,'#e9f4fa',.3,.7]],
 'wl-art':[['r',0,0,1,1,'#2b2b2b',1],['r',.07,.07,.86,.86,'#f3efe6',.5,.5],['r',.15,.15,.7,.7,'#e0a400',.3,.7],['c',.38,.42,.18,'#d94f2b',.2,.8],['r',.5,.5,.3,.3,'#1d4f91',.2,.8]],
 'wl-clock':[['c',.5,.5,.5,'#2b2b2b',1],['c',.5,.5,.44,'#f7f6f2',.3,.7],['r',.48,.2,.04,.32,'#1b1b1b',.1,1],['r',.48,.48,.24,.04,'#1b1b1b',.1,1]],
 'wl-pulls':[['r',0,0,1,.06,'#e8e8e6',1],['r',.03,.06,.94,.88,'#fbfbfa',.15,.4],['r',.03,.06,.94,.04,'#1b1b1b',.16,.4],['r',.03,.92,.94,.03,'#1b1b1b',.2,.4],['r',.47,.95,.06,.05,'#1b1b1b',.2,.4]],
 'wl-hood':[['r',.32,0,.36,.55,'#bfc3c8',.45],['r',0,.55,1,.45,'#cfd3d6',1],['r',.05,.9,.9,.08,'#5a5f66',1],['e',.2,.96,.15,.03,'#fff3c4',.9],['e',.65,.96,.15,.03,'#fff3c4',.9]],
 'wl-oshelf':[['r',0,.45,1,.06,WD,1],['r',0,.94,1,.06,WD,1],['r',.05,.1,.12,.35,'#f4f4f2',.6,.2],['r',.2,.2,.1,.25,'#5aa7c9',.6,.2],['r',.5,.15,.2,.3,'#e8e0c8',.6,.2],['r',.08,.6,.18,.34,'#ffffff',.7,.15],['r',.35,.65,.1,.29,'#b5651d',.5,.2],['r',.6,.6,.3,.34,'#d6d9dd',.6,.2]],
 'wl-knife':[['r',0,0,.55,.3,'#2b2b2b',.2],['r',.05,.3,.04,.6,S,.15,.2],['r',.13,.3,.04,.5,S,.15,.2],['r',.21,.3,.04,.65,S,.15,.2],['r',.29,.3,.04,.55,S,.15,.2],['r',.37,.3,.04,.5,S,.15,.2],['r',.65,.05,.3,.9,'#f7f6f2',1],['r',.62,.4,.36,.08,S,1]],
 'wl-spice':[['r',0,0,1,1,WD,.25],['r',0,.3,1,.04,DK,1],['r',0,.63,1,.04,DK,1],['r',0,.96,1,.04,DK,1],['r',.05,.12,.12,.18,'#c0392b',.8,.2],['r',.22,.12,.12,.18,'#e0a400',.8,.2],['r',.4,.12,.12,.18,'#5d4037',.8,.2],['r',.6,.12,.12,.18,'#2e7d32',.8,.2],['r',.8,.12,.12,.18,'#c0392b',.8,.2],['r',.1,.45,.12,.18,'#e0a400',.8,.2],['r',.3,.45,.12,.18,'#2e7d32',.8,.2],['r',.55,.45,.12,.18,'#5d4037',.8,.2],['r',.75,.45,.12,.18,'#c0392b',.8,.2],['r',.05,.78,.12,.18,'#5d4037',.8,.2],['r',.45,.78,.12,.18,'#e0a400',.8,.2],['r',.7,.78,.12,.18,'#2e7d32',.8,.2]],
 'wl-otr':[['r',0,0,1,1,'#2b2d31',1],['r',.05,.12,.65,.76,'#111214',.1,.95],['r',.74,.12,.21,.6,'#3a3d42',.05,.98],['e',.78,.18,.13,.08,'#38d0ff',.03,1],['r',.05,.9,.9,.05,'#3a3d42',.2,.8]],
 'ac-hose':[['r',.4,0,.2,1,'#3a3d42',.2],['c',.5,.5,.45,'#e0a400',.5,.2],['c',.5,.5,.3,'#c62828',.55,.25],['c',.5,.5,.12,'#3a3d42',.85,.2]],
 'wl-cord':[['r',.4,0,.2,1,'#3a3d42',.2],['c',.5,.5,.45,'#ffb000',.5,.2],['c',.5,.5,.32,'#1b1b1b',.55,.25],['c',.5,.5,.1,'#3a3d42',.85,.2]],
 'ac-clamp':[['r',0,0,1,.18,WD,1],['r',.05,.18,.04,.6,RD,.6,.3],['r',.15,.18,.04,.7,'#2f6fb0',.6,.3],['r',.25,.18,.04,.6,RD,.6,.3],['r',.35,.18,.04,.8,'#e0a400',.6,.3],['r',.45,.18,.04,.7,'#2f6fb0',.6,.3],['r',.55,.18,.04,.6,RD,.6,.3],['r',.65,.18,.04,.8,'#e0a400',.6,.3],['r',.75,.18,.04,.7,'#2f6fb0',.6,.3],['r',.85,.18,.04,.6,RD,.6,.3]],
 'wl-vac':[['r',.1,0,.8,.12,'#3a3d42',.3],['r',.05,.1,.9,.75,'#e0a400',1,0,.3],['r',.15,.2,.7,.2,'#2a2b2e',.3,.8],['r',.4,.85,.2,.15,'#2a2b2e',.6,.2]],
 'wl-toolcab':[['r',0,0,1,1,RD,1],['r',.03,.04,.46,.92,'#c8161d',.05,.97],['r',.51,.04,.46,.92,'#c8161d',.05,.97],['r',.42,.45,.04,.15,S,.08,1],['r',.54,.45,.04,.15,S,.08,1]],
 'wl-cleat':[['r',0,0,1,1,'#d8b98c',.3],['r',0,.1,1,.04,WD,.6,.3],['r',0,.35,1,.04,WD,.6,.3],['r',0,.6,1,.04,WD,.6,.3],['r',0,.85,1,.04,WD,.6,.3],['r',.1,.14,.15,.18,'#3a3d42',.9,.3],['r',.4,.39,.25,.16,'#2f6fb0',.9,.3],['r',.75,.14,.12,.4,RD,.9,.3],['r',.2,.64,.3,.18,'#e0a400',.9,.3]],
 'wl-hooks':[['r',0,0,1,.1,'#3a3d42',.2],['r',.1,.08,.02,.2,S,.6,.1],['r',.42,.08,.02,.2,S,.6,.1],['r',.75,.08,.02,.2,S,.6,.1],['c',.11,.6,.38,'#1b1b1b',.08,.5],['r',.1,.3,.03,.6,'#2f6fb0',.08,.5],['c',.43,.6,.38,'#1b1b1b',.08,.5],['r',.42,.3,.03,.6,'#c62828',.08,.5],['r',.65,.12,.2,.08,'#c9ccd0',.8,.15],['r',.65,.12,.02,.8,'#c9ccd0',.8,.15],['r',.83,.12,.02,.8,'#c9ccd0',.8,.15]],
 'wl-foldb':[['r',0,0,1,1,'#c8a171',1],['r',0,.7,.05,.3,'#3a3d42',.9],['r',.95,.7,.05,.3,'#3a3d42',.9]],
 'wl-dust':[['r',.1,0,.8,.35,'#3a3d42',1,0,.2],['c',.5,.18,.18,'#2a2b2e',1.05],['r',.15,.35,.7,.55,'#e8e8e6',.8,.1,.3],['r',.2,.88,.6,.1,'#2a2b2e',.6,.2]],
 'ac-weld':[['r',0,0,1,1,'#3a3d42',.15],['r',.15,.05,.7,.45,'#1b1b1b',.9,.1,.4],['r',.3,.18,.4,.1,'#2a8a3a',.1,1],['r',.1,.6,.3,.35,'#b5651d',.5,.15],['r',.6,.6,.3,.35,'#b5651d',.5,.15]],
 'wl-lumber':[['r',0,0,.04,1,'#3a3d42',.2],['r',.48,0,.04,1,'#3a3d42',.2],['r',.96,0,.04,1,'#3a3d42',.2],['r',0,.15,1,.08,'#d8b98c',1,0],['r',0,.42,1,.08,'#c8a171',1],['r',0,.7,1,.08,'#d8b98c',1],['r',0,.95,1,.05,'#c8a171',1]],
 'wl-gymmirror':[['r',0,0,1,1,'#6b7077',1],['r',.01,.01,.32,.98,'#cfe3ee',.6,.4],['r',.34,.01,.32,.98,'#cfe3ee',.6,.4],['r',.67,.01,.32,.98,'#cfe3ee',.6,.4],['r',.05,.05,.04,.6,'#e9f4fa',.3,.7]],
 'wl-dbrack':[['r',0,0,.04,1,'#2a2b2e',.6],['r',.96,0,.04,1,'#2a2b2e',.6],['r',0,.3,1,.04,'#2a2b2e',1],['r',0,.65,1,.04,'#2a2b2e',1],['r',.1,.18,.12,.12,'#1b1b1b',.9],['r',.3,.18,.12,.12,'#1b1b1b',.9],['r',.5,.16,.14,.14,'#1b1b1b',.9],['r',.72,.15,.16,.15,'#1b1b1b',.9],['c',.2,.88,.12,'#1b1b1b',.6,.2],['c',.5,.86,.14,'#1b1b1b',.6,.2],['c',.8,.84,.16,'#1b1b1b',.6,.2]],
 'wl-pullup':[['r',0,0,.04,1,'#2a2b2e',1],['r',.96,0,.04,1,'#2a2b2e',1],['r',0,.4,1,.3,S,.1,.9]],
 'wl-foldrack':[['r',0,0,.08,1,'#2a2b2e',1],['r',.92,0,.08,1,'#2a2b2e',1],['r',0,0,1,.04,'#2a2b2e',1],['r',.05,.45,.9,.02,S,.4,.6],['r',-.15,.42,1.3,.02,'#9aa0a6',.2,.7],['c',-.08,.43,.08,'#1b1b1b',.15,.75],['c',1.08,.43,.08,'#1b1b1b',.15,.75]],
 'wl-anchor':[['r',.1,.1,.8,.8,'#3a3d42',.4],['c',.5,.5,.25,S,1,.2]],
 'wl-towel':[['r',0,0,1,1,'#e5e7ea',.6],['r',.05,.1,.4,.5,'#5aa7c9',1,.1],['r',.55,.1,.15,.4,'#3ddc97',.8,.2],['r',.75,.1,.15,.4,'#3ddc97',.8,.2],['r',.05,.7,.9,.25,'#c9ccd0',.9]],
 'ac-guitar':[['r',.1,.05,.04,.08,'#3a3d42',.4],['r',.35,.05,.04,.08,'#3a3d42',.4],['r',.6,.05,.04,.08,'#3a3d42',.4],['r',.85,.05,.04,.08,'#3a3d42',.4],
   ['r',.11,.1,.02,.45,'#5d4037',.15,.4],['c',.12,.7,.14,'#d94f2b',.3,.3],['c',.12,.82,.17,'#d94f2b',.3,.3],['r',.36,.1,.02,.45,'#3b2414',.15,.4],['c',.37,.72,.14,'#1d4f91',.3,.3],['c',.37,.84,.16,'#1d4f91',.3,.3],['r',.61,.1,.02,.42,'#5d4037',.15,.4],['c',.62,.7,.15,'#c8a171',.35,.3],['c',.62,.84,.19,'#c8a171',.35,.3],['r',.86,.1,.02,.45,'#3b2414',.15,.4],['c',.87,.72,.14,'#1b1b1b',.3,.3],['c',.87,.84,.16,'#1b1b1b',.3,.3]],
 'wl-acoustic':[['r',0,0,.32,.48,'#4a5b6c',1],['r',.34,0,.32,.48,'#6c7cff',1],['r',.68,0,.32,.48,'#4a5b6c',1],['r',0,.52,.32,.48,'#6c7cff',1],['r',.34,.52,.32,.48,'#4a5b6c',1],['r',.68,.52,.32,.48,'#6c7cff',1]],
 'wl-bass':[['r',0,0,1,1,'#3b3f4a',1,0,.05],['r',.08,.04,.84,.92,'#4a5060',.2,.8]],
 'wl-backdrop':[['r',0,0,1,.5,'#2a2b2e',1,0,.3],['r',.05,.45,.9,.55,'#e8e6e0',.3,.3],['r',.02,.1,.04,.3,'#3a3d42',1],['r',.94,.1,.04,.3,'#3a3d42',1]],
 'wl-ring':[['r',.45,.45,.1,.55,'#2a2b2e',.5],['c',.5,.4,.45,'#f7f6f2',.4,.5],['c',.5,.4,.36,'#2a2b2e',.42,.5],['r',.44,.34,.12,.14,'#1b1b1b',.6,.5]],
 'wl-monshelf':[['r',0,.82,.35,.08,'#2a2b2e',1],['r',.65,.82,.35,.08,'#2a2b2e',1],['r',.05,0,.25,.82,'#1b1b1b',.8,.1],['c',.175,.25,.1,'#3a3d42',.85,.1],['c',.175,.6,.14,'#3a3d42',.85,.1],['r',.7,0,.25,.82,'#1b1b1b',.8,.1],['c',.825,.25,.1,'#3a3d42',.85,.1],['c',.825,.6,.14,'#3a3d42',.85,.1]],
 // base cabinet with a drawer and a pull-out for bins (white shaker, bar pulls); one with a butcher-block top, one with white quartz
 'kr-base2':[['r', 0, 0, 1, 0.042, '#c4925e', 1], ['r', 0.042, 0.042, 0.916, 0.847, '#f3f1ec', 0.97], ['r', 0.063, 0.889, 0.875, 0.111, '#2b2a27', 0.83], ['r', 0.052, 0.056, 0.896, 0.167, '#f3f1ec', 0.03, 0.97], ['r', 0.052, 0.229, 0.896, 0.653, '#f3f1ec', 0.03, 0.97], ['r', 0.14, 0.085, 0.72, 0.012, '#d6d0c3', 0.01, 0.995], ['r', 0.14, 0.186, 0.72, 0.012, '#d6d0c3', 0.01, 0.995], ['r', 0.14, 0.085, 0.012, 0.113, '#d6d0c3', 0.01, 0.995], ['r', 0.848, 0.085, 0.012, 0.113, '#d6d0c3', 0.01, 0.995], ['r', 0.14, 0.262, 0.72, 0.012, '#d6d0c3', 0.01, 0.995], ['r', 0.14, 0.846, 0.72, 0.012, '#d6d0c3', 0.01, 0.995], ['r', 0.14, 0.262, 0.012, 0.596, '#d6d0c3', 0.01, 0.995], ['r', 0.848, 0.262, 0.012, 0.596, '#d6d0c3', 0.01, 0.995], ['r', 0.375, 0.133, 0.25, 0.014, '#3a3d42', 0.03, 1, 1], ['r', 0.375, 0.3, 0.25, 0.014, '#3a3d42', 0.03, 1, 1]],
 'kr-base2w':[['r', 0, 0, 1, 0.042, '#eeece7', 1], ['r', 0.042, 0.042, 0.916, 0.847, '#f3f1ec', 0.97], ['r', 0.063, 0.889, 0.875, 0.111, '#2b2a27', 0.83], ['r', 0.052, 0.056, 0.896, 0.167, '#f3f1ec', 0.03, 0.97], ['r', 0.052, 0.229, 0.896, 0.653, '#f3f1ec', 0.03, 0.97], ['r', 0.14, 0.085, 0.72, 0.012, '#d6d0c3', 0.01, 0.995], ['r', 0.14, 0.186, 0.72, 0.012, '#d6d0c3', 0.01, 0.995], ['r', 0.14, 0.085, 0.012, 0.113, '#d6d0c3', 0.01, 0.995], ['r', 0.848, 0.085, 0.012, 0.113, '#d6d0c3', 0.01, 0.995], ['r', 0.14, 0.262, 0.72, 0.012, '#d6d0c3', 0.01, 0.995], ['r', 0.14, 0.846, 0.72, 0.012, '#d6d0c3', 0.01, 0.995], ['r', 0.14, 0.262, 0.012, 0.596, '#d6d0c3', 0.01, 0.995], ['r', 0.848, 0.262, 0.012, 0.596, '#d6d0c3', 0.01, 0.995], ['r', 0.375, 0.133, 0.25, 0.014, '#3a3d42', 0.03, 1, 1], ['r', 0.375, 0.3, 0.25, 0.014, '#3a3d42', 0.03, 1, 1]],
 'wl-medcab':[['r',0,0,1,1,'#e8e6e0',1],['r',.05,.04,.9,.92,'#cfe3ee',.1,.9],['r',.12,.1,.1,.5,'#e9f4fa',.05,.95]],
 'wl-grab':[['r',0,.1,1,.12,S,1],['r',0,.05,.05,.22,'#9aa0a6',.4],['r',.95,.05,.05,.22,'#9aa0a6',.4],['r',.05,.45,.12,.55,S,1],['r',.03,.42,.16,.06,'#9aa0a6',.4],['r',.03,.94,.16,.06,'#9aa0a6',.4]],
 'wl-disp':[['r',.05,0,.6,.45,'#f4f4f2',1,0,.2],['r',.1,.3,.5,.08,'#9aa0a6',.4,.6],['r',.6,.55,.35,.45,'#e5e7ea',.8,0,.2],['r',.7,.85,.15,.08,'#3a3d42',.3,.8]],
 'wl-dryer':[['r',0,0,1,1,'#c9ccd0',1,0,.2],['r',.1,.1,.8,.4,'#9aa0a6',.05,.95],['r',.3,.8,.4,.15,'#3a3d42',1.2,0]],
 'wl-coat':[['r',0,0,1,.3,WD,.3],['r',.1,.3,.04,.35,'#2b2b2b',1,.1],['r',.35,.3,.04,.35,'#2b2b2b',1,.1],['r',.6,.3,.04,.35,'#2b2b2b',1,.1],['r',.85,.3,.04,.35,'#2b2b2b',1,.1],['r',.05,.35,.2,.65,'#3b5a7a',.8,.2],['r',.55,.35,.2,.6,'#9a3b3b',.8,.2]],
 'wl-exit':[['r',0,0,1,1,'#f4f4f2',1],['e',.06,.12,.88,.76,'#d42a1f',.1,.95],['t',.5,.65,.5,'EXIT','#fff']],
 'wl-elight':[['r',0,.3,1,.7,'#f4f4f2',1],['e',.05,.05,.35,.3,'#fff6cf',.9,.1],['e',.6,.05,.35,.3,'#fff6cf',.9,.1],['r',.42,.5,.16,.15,RD,.05,.95]],
 'wl-pull':[['r',0,0,1,1,'#d42a1f',1,0,.1],['t',.5,.22,.18,'FIRE','#fff'],['r',.25,.4,.5,.35,'#b8160e',.4,.8],['r',.3,.48,.4,.1,'#fff',.1,1]],
 'wl-thermo':[['r',0,0,1,1,'#f4f4f2',1,0,.2],['c',.5,.5,.32,'#2a2b2e',.2,.8],['t',.5,.6,.3,'72','#7ee0ff']],
 'wl-cam':[['r',.3,0,.4,.25,'#f4f4f2',.3],['r',.42,.2,.16,.25,'#f4f4f2',.5],['r',.15,.4,.7,.45,'#f4f4f2',1,.1,.4],['c',.5,.62,.16,'#1b1b1b',.05,.95]],
 'wl-ap':[['c',.5,.5,.5,'#f4f4f2',1],['c',.5,.5,.08,'#3cd070',.1,.95]],
 'wl-bell':[['r',0,0,1,1,'#2a2b2e',1,0,.3],['c',.5,.3,.2,'#1b1b1b',.1,.95],['c',.5,.72,.22,'#7ee0ff',.1,.95]],
 'wl-netrack':[['r',0,0,1,1,'#2a2b2e',1],['r',.05,.05,.9,.9,'#1b1b1b',.05,.95],['r',.1,.12,.8,.12,'#3a3d42',.06,.96],['e',.15,.16,.3,.04,'#3cd070',.02,1],['r',.1,.3,.8,.12,'#3a3d42',.06,.96],['e',.15,.34,.5,.04,'#ffb000',.02,1],['r',.1,.48,.8,.2,'#3a3d42',.06,.96]],
 'wl-subpanel':[['r',0,0,1,1,'#c7cbd0',1],['r',.08,.06,.84,.88,'#d6d9dd',.1,.9],['r',.82,.4,.06,.2,'#6b7077',.1,1]],
 'wl-filter':[['r',0,.05,1,.08,'#3a3d42',.3],['r',.08,.13,.22,.8,'#cfe3ee',1,.1,.3],['r',.39,.13,.22,.8,'#e8e8e6',1,.1,.3],['r',.7,.13,.22,.8,'#5aa7c9',1,.1,.3],['r',.05,.02,.9,.05,'#c8743a',.5,.4]],
 'wl-ev':[['r',0,0,1,.7,'#f4f4f2',1,0,.15],['e',.25,.1,.5,.06,'#3cd070',.05,.95],['r',.2,.25,.6,.3,'#1b1b1b',.05,.95],['r',.4,.7,.2,.3,'#1b1b1b',.6,.2]],
 'wl-exfan':[['r',0,0,1,1,'#c9ccd0',1],['c',.5,.5,.42,'#2a2b2e',.2,.8],['r',.1,.48,.8,.04,'#9aa0a6',.1,.98],['r',.48,.1,.04,.8,'#9aa0a6',.1,.98]],
 'wl-timer':[['r',0,0,1,1,'#e5e7ea',1],['r',.15,.12,.7,.3,'#1b1b1b',.05,.95],['e',.2,.18,.4,.1,'#3cd070',.03,.98],['c',.3,.7,.1,'#3a3d42',.15,.9],['c',.7,.7,.1,'#3a3d42',.15,.9]],
 'wl-hosereel':[['r',.4,0,.2,1,'#2e7d32',.2],['c',.5,.5,.45,'#2e7d32',.5,.2],['c',.5,.5,.3,'#43a047',.55,.25],['c',.5,.5,.1,'#1b5e20',.85,.2]]
}})();
function wsFront(sp){return function(w,h){var m=Math.min(w,h),s='';sp.forEach(function(p){if(p[0]==='t'){s+='<text x="'+(p[1]*w)+'" y="'+(p[2]*h)+'" font-size="'+(p[3]*h)+'" font-weight="700" text-anchor="middle" fill="'+p[5]+'" font-family="system-ui,sans-serif">'+p[4]+'</text>';return}
  if(p[0]==='c'){s+='<circle cx="'+(p[1]*w)+'" cy="'+(p[2]*h)+'" r="'+(p[3]*m)+'" fill="'+p[4]+'"/>';return}
  var rr=p[8]?p[8]*Math.min(p[3]*w,p[4]*h)/2:0;s+=wfR(p[1]*w,p[2]*h,p[3]*w,p[4]*h,p[5],{rx:rr})});return s}}
function wsPlan(sp){return function(W,D){var pr=sp.filter(function(p){return p[0]!=='t'}).map(function(p){var c=p[0]==='c';return {x:c?p[1]-p[3]:p[1],w:c?2*p[3]:p[3],dep:(c?p[5]:p[6])||1,z0:(c?p[6]:p[7])||0,col:c?p[4]:p[5]}}).sort(function(a,b){return (b.z0+b.dep)-(a.z0+a.dep)}),
  s='<rect x="'+(-W/2)+'" y="'+(-D/2)+'" width="'+W+'" height="'+D+'" fill="'+(pr[0]?pr[0].col:'#ccc')+'" opacity=".35"/>';
  pr.forEach(function(q){var x=Math.max(-W/2,-W/2+q.x*W),x1=Math.min(W/2,-W/2+(q.x+q.w)*W);if(x1<=x)return;s+='<rect x="'+x+'" y="'+(-D/2+q.z0*D)+'" width="'+(x1-x)+'" height="'+Math.max(.04,Math.min(1,q.dep)*D)+'" fill="'+q.col+'" stroke="rgba(0,0,0,.25)" stroke-width=".02"/>'});return s}}
function exSpec(T,g,k,r,w,d,h){var sp=WSPEC[r];if(!sp)return false;var bk=-d/2,m=Math.min(w,h),built=[],eps=Math.max(.015,d*.04);
 // the flat front drawing paints later parts over earlier ones; in 3D a part sitting wholly inside an earlier, deeper part
 // would be buried in it, so bring its front just proud of whatever it sits inside
 var lift=function(x0,x1,y0,y1,z0,dep){var cov=-1e9;built.forEach(function(q){if(q.x0<=x0+1e-6&&q.x1>=x1-1e-6&&q.y0<=y0+1e-6&&q.y1>=y1-1e-6)cov=Math.max(cov,q.f)});
  if(cov>-1e8&&z0+dep<cov+eps-1e-6)z0=cov+eps-dep;built.push({x0:x0,x1:x1,y0:y0,y1:y1,f:z0+dep});return z0};
 sp.forEach(function(p){if(p[0]==='t')return;if(p[0]==='c'){var rad=p[3]*m,dep=(p[5]||1)*d,z0=(p[6]||0)*d,cy=h-p[2]*h;z0=lift(p[1]*w-rad,p[1]*w+rad,cy-rad,cy+rad,z0,dep);var cyl=k.cyl(p[1]*w-w/2,0,0,rad,rad,dep,exMat(T,parseInt(p[4].slice(1),16),{r:.55}),24);cyl.rotation.x=Math.PI/2;cyl.position.set(p[1]*w-w/2,cy,bk+z0+dep/2);return}
  var bw=p[3]*w,bh=p[4]*h,dep=(p[6]||1)*d,z0=(p[7]||0)*d,col=parseInt(p[5].slice(1),16);z0=lift(p[1]*w,p[1]*w+bw,h-(p[2]+p[4])*h,h-p[2]*h,z0,dep);var mt=p[0]==='e'?exMat(T,col,{e:col,ei:1.6,r:.4}):exMat(T,col,{r:.6});
  k.box(p[1]*w+bw/2-w/2,h-(p[2]+p[4])*h,bk+z0+dep/2,bw,bh,dep,mt)});return true}
// the throw lane that comes with a dartboard: a mat with the throw line, on the floor
function exDartLane(T,k,w,d){k.box(0,0,0,w,.03,d,exMat(T,0x24262a,{r:.9}));k.box(0,.03,-d/2+7.77,w,.01,.12,exMat(T,0xf2f2ee,{r:.6}));return true}
Object.keys(WSPEC).forEach(function(r){var sp=WSPEC[r];if(!sp)return;if(!WFRONT[r])WFRONT[r]=wsFront(sp);if(typeof ICONS!=='undefined'&&!ICONS[r])ICONS[r]=wsPlan(sp)});
if(typeof ICONS!=='undefined'&&!ICONS['ac-dartlane'])ICONS['ac-dartlane']=function(W,D){return '<rect x="'+(-W/2)+'" y="'+(-D/2)+'" width="'+W+'" height="'+D+'" fill="#3a3d42" rx=".1"/><rect x="'+(-W/2)+'" y="'+(-D/2+Math.min(D-.3,7.77))+'" width="'+W+'" height=".12" fill="#f2f2ee"/><text x="0" y="'+(D/2-.6)+'" font-size=".5" text-anchor="middle" fill="#d0d0cc">THROW</text>'};

// Esc in the wall view, with nothing selected, goes back to the map
addEventListener('keydown',function(e){if(RDX||e.key!=='Escape'||VW.lv!=='w'||WV.mode!=='wall'||sel||selWF||WV.win||BLD||SUM||(typeof EX!=='undefined'&&EX.on))return;var a=document.activeElement;if(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))return;wvBack()});
// ---- Windows live in Walls: the Windows block on top of the Walls library; drag one onto the open wall to add it
// the four kinds of window (glass is a separate choice on all of them)
var WTYPES=[['fixed','Fixed'],['slider','Sliding'],['single','Single-hung'],['cross','4-panel']];
var WPRE=[{id:'fixed',n:'Fixed (picture)',len:6,h:5,sill:2.5,ty:'fixed',gt:'clear'},{id:'slider',n:'Sliding',len:5,h:3,sill:4,ty:'slider',gt:'clear'},
 {id:'single',n:'Single-hung',len:3,h:5,sill:2.5,ty:'single',gt:'clear'},{id:'cross',n:'4-panel cross',len:4,h:4,sill:3,ty:'cross',gt:'clear'}],wvWG=null;
function wvWinIcon(p,sz){var k=sz/7,w=p.len*k,h=p.h*k,f=Math.max(2,k*.35),gl=p.gt==='frost'?'#e9eef2':p.gt==='tint'?'#7f97a8':'#cfe6f3',x=(sz-w)/2,y=(sz*.9-h)/2+2;
 return '<svg width="'+sz+'" height="'+sz*.9+'" viewBox="0 0 '+sz+' '+sz*.9+'" aria-hidden="true"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="1.5" fill="#5c6670"/><rect x="'+(x+f)+'" y="'+(y+f)+'" width="'+(w-2*f)+'" height="'+(h-2*f)+'" fill="'+gl+'"/>'+(p.ty==='slider'||p.ty==='cross'?'<rect x="'+(x+w/2-f*.5)+'" y="'+(y+f)+'" width="'+f+'" height="'+(h-2*f)+'" fill="#5c6670"/>':'')+(p.ty==='single'||p.ty==='cross'?'<rect x="'+(x+f)+'" y="'+(y+h/2-f*.5)+'" width="'+(w-2*f)+'" height="'+f+'" fill="#5c6670"/>':'')+(p.ty==='slider'?'<path d="M'+(x+w*.82)+' '+(y+h/2)+'h'+(-w*.22)+'m4 -3l-4 3l4 3" stroke="#2f7de1" stroke-width="1.6" fill="none"/>':p.ty==='single'?'<path d="M'+(x+w/2)+' '+(y+h-f-3)+'v'+(-(h/2-f-6))+'m-3 4l3 -4l3 4" stroke="#2f7de1" stroke-width="1.6" fill="none"/>':'')+'<rect x="'+(x-f*.5)+'" y="'+(y+h-1)+'" width="'+(w+f)+'" height="'+f+'" fill="#5c6670"/></svg>'}
function winLibCard(){return '<div class="wlib"><div class="wlhd"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M12 3v18M4 12h16"/></svg><div><b>Windows</b><span>Drag one onto the wall. Change its size, height and glass after.</span></div></div>'+
  '<div class="wlgrid">'+WPRE.map(function(p){return '<div class="wlt" data-wp="'+p.id+'" role="button" tabindex="0" title="Drag the '+p.n.toLowerCase()+' window onto the wall">'+wvWinIcon(p,46)+'<b>'+p.n+'</b><span>'+fmt(p.len)+' × '+fmt(p.h)+' ft · sill '+fmt(p.sill)+'</span></div>'}).join('')+'</div></div>'}
// which wall owns face f at plan position t: the building's outside wall, or a room's wall (the room on this side first)
function wvHostAt(f,t){var W=P.room.w,D=P.room.d,at=f.at,hor=f.ax==='x';
 if(hor&&Math.abs(at)<1e-6)return {h:'B',sd:'n',o:0};if(hor&&Math.abs(at-D)<1e-6)return {h:'B',sd:'s',o:0};if(!hor&&Math.abs(at)<1e-6)return {h:'B',sd:'w',o:0};if(!hor&&Math.abs(at-W)<1e-6)return {h:'B',sd:'e',o:0};
 var best=null;RM().forEach(function(r){var sd=null;if(hor){if(Math.abs(r.y-at)<1e-6)sd='n';else if(Math.abs(r.y+r.d-at)<1e-6)sd='s';if(sd&&(t<r.x-1e-6||t>r.x+r.w+1e-6))sd=null}
  else{if(Math.abs(r.x-at)<1e-6)sd='w';else if(Math.abs(r.x+r.w-at)<1e-6)sd='e';if(sd&&(t<r.y-1e-6||t>r.y+r.d+1e-6))sd=null}
  if(sd&&(!best||r.id===f.sp))best={h:r.id,sd:sd,o:hor?r.x:r.y}});return best}
// a new window from preset pre, centred on (p, y) on face f; slides along the wall to the nearest free spot (within 3 ft)
function wvWinFit(f,pre,p,y){var c={len:pre.len,h:pre.h,p:p-pre.len/2,sill:Math.round((y-pre.h/2)*2)/2},hs=wvHostAt(f,wvT(f,p,0));if(Math.abs(c.sill-pre.sill)<.75)c.sill=pre.sill;
 if(!hs)return {c:c,why:'No wall to put a window in here'};var H=wvWinH(hs.h);if(pre.h>H-.4)return {c:c,why:'Too tall for this '+fmt(H)+' ft wall'};c.sill=Math.max(0,Math.min(H-.4-pre.h,c.sill));
 var L=sideLen(wHost(hs.h),hs.sd),want=wvT(f,c.p,c.len)-hs.o,vr=[c.sill,c.sill+c.h],ok=function(t){return wFree(hs.h,hs.sd,t,c.len,null,vr)},t=nearT(L,c.len,want,ok);
 if(t==null||Math.abs(t-want)>3)return {c:c,why:L<c.len+1?'This wall is too short for it':'Too close to a door, another window or the corner'};
 var w={s:hs.sd,t:t,len:c.len,h:c.h,sill:c.sill,ty:pre.ty,gt:pre.gt},Lw=wList(hs.h),why='';Lw.push(w);P.items.some(function(it){var d=defOf(it);if(d&&isWM(d)&&wmWinClash(ibox(it),d)){why='Would cover the '+agShort(d.n);return true}});Lw.pop();
 c.p=wvPos(f,hs.o+t,c.len);return {c:c,why:why,h:hs.h,w:w}}
function wvWinAdd(r){var before=snapP(),mem=memberOf(),L=wList(r.h);L.push(r.w);WV.win={h:r.h,i:L.length-1};sel=null;selWF=null;bCommit(before,mem)}
function winLibWire(){document.querySelectorAll('#lib .wlt').forEach(function(c){var pre=WPRE.filter(function(q){return q.id===c.dataset.wp})[0],d=null;if(!pre)return;
 c.onpointerdown=function(e){if(e.button>0)return;d={sx:e.clientX,sy:e.clientY,on:false};c.setPointerCapture&&c.setPointerCapture(e.pointerId)};
 c.onpointermove=function(e){if(!d)return;if(!d.on){if(Math.hypot(e.clientX-d.sx,e.clientY-d.sy)<6)return;d.on=true;c.classList.add('lifted');document.body.classList.add('ldragging');var ch=document.createElement('div');ch.className='ldchip';ch.innerHTML='<div class="lart">'+wvWinIcon(pre,40)+'</div><span>'+pre.n+' window</span>';document.body.appendChild(ch);d.chip=ch}
  d.chip.style.transform='translate('+(e.clientX+14)+'px,'+(e.clientY+14)+'px)';var f=WV.mode==='wall'&&wvGeo&&wvGeo.f,q=f?wvHit(e):null;d.chip.classList.toggle('over',!!q);
  d.r=q?wvWinFit(f,pre,q.p,q.y):null;wvWG=d.r?{f:f.id,c:d.r.c,w:{ty:pre.ty,gt:pre.gt},bad:d.r.why}:null;wvStage()};
 c.onpointerup=c.onpointercancel=function(e){var s=d;d=null;if(!s)return;c.classList.remove('lifted');document.body.classList.remove('ldragging');if(s.chip)s.chip.remove();wvWG=null;
  if(!s.on){toast(WV.mode==='wall'?'Drag the window onto the wall':'Open a wall first, then drag the window onto it');return}
  if(e.type==='pointerup'&&s.r&&!s.r.why&&s.r.w)wvWinAdd(s.r);else{if(e.type==='pointerup'){if(s.r&&s.r.why)toast(s.r.why);else if(WV.mode!=='wall')toast('Open a wall first, then drag the window onto it')}wvStage()}};
 c.onkeydown=function(e){if(e.key!=='Enter'&&e.key!==' ')return;e.preventDefault();var f=WV.mode==='wall'&&wvGeo&&wvGeo.f;if(!f){toast('Open a wall first');return}var p0=(WV.off[f.id]||0)+wvGeo.vl/2,r=wvWinFit(f,pre,p0,pre.sill+pre.h/2);if(r.why||!r.w){toast(r.why||'No room here');return}wvWinAdd(r)}})}
// from Build (or anywhere): open the wall a window is on, scrolled to it and selected
function wvGoWin(h,i){var w=wList(h)[i];if(!w)return;if(EX.on)setExplore(false);if(SUM)setSummary(false);if(BLD)setBuild(false);VW.lv='w';VW.wt='o';try{localStorage.setItem('sp-view',JSON.stringify(VW))}catch(_){}
 var best=null;wvFaces().forEach(function(f){var r=wvStuff(f).rects.filter(function(x){return x.k==='win'&&x.h===h&&x.i===i})[0];if(r&&(!best||f.sp===h))best={f:f,r:r}});renderLib();
 if(!best){render();return}WV.off[best.f.id]=Math.max(0,best.r.p+best.r.len/2-WVVIEW()/2);wvOpen(best.f.id);WV.win={h:h,i:i};sel=null;render()}
/*WFIN*/
/*OPEN*/
