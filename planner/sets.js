/* ---------------- ready-made object groups (Objects | Groups tab on the ground level) ----------------
   p: [object, x, y, turn] in feet from the set's top-left. Spacing is checked against every piece's clearance. */
var SETS=[
 {id:'bed-primary',n:'Primary bedroom',col:'#7c5cd6',no:'King bed with nightstands either side, a dresser across from it and a reading chair in the corner.',p:[['bd-night',0,0,0],['bd-king',4,0,0],['bd-night',12.6,0,0],['bd-dresser',4.8,13,2],['bd-reading',11,11,2]]},
 {id:'bed-guest',n:'Guest bedroom',col:'#c2417a',no:'Queen bed, a nightstand, a tall chest and a wardrobe for a spare room.',p:[['bd-night',0,0,0],['bd-queen',4,0,0],['bd-chest',11.5,0,0],['bd-wardrobe',4.5,12,2]]},
 {id:'lounge-tv',n:'TV lounge',col:'#2f9e6a',no:'L-shaped sectional around a coffee table, facing a TV and media console, with an armchair.',p:[['f-tv',1.25,0,0],['f-coffee',2.5,6,0],['f-sectL',0,9.5,2],['f-chair',11,4.5,1]]},
 {id:'theater',n:'Home theater',col:'#2f7de1',no:'Projector screen wall, two rows of recliners, floor speakers, a subwoofer and an AV rack.',p:[['ht-speaker',0,0,0],['ht-screen',2,0,0],['ht-speaker',14.8,0,0],['ht-sub',14,3,0],['ht-row3',3.5,9,2],['ht-row3',3.5,15.5,2],['ht-rack',14,19,2]]},
 {id:'bar',n:'Home bar',col:'#e0701f',no:'Bar counter with back bar, kegerator and ice maker behind it, and two high-tops in front.',p:[['l-bar',0,0,0],['l-keg',15.5,0,0],['l-ice',17,4.5,1],['f-hightop',1,13,0],['f-hightop',9,13,0]]},
 {id:'game',n:'Game room',col:'#a16207',no:'Pool table with room to shoot all round, foosball, air hockey and a pair of arcade cabinets.',p:[['g-pool',0,0,0],['g-foos',11.5,0,0],['g-airh',18.5,0,0],['g-cab',0,15.5,2],['g-cab',4,15.5,2]]},
 {id:'gym',n:'Home gym',col:'#0f766e',no:'Power rack on its platform, treadmill, bike and rower, plus open floor for free weights.',p:[['f-rack',0,0,0],['f-tread',11,0,0],['f-bike',16,0,0],['f-row',20,0,0],['f-free',0,11,0]]},
 {id:'woodshop',n:'Woodshop',col:'#b45309',no:'Table saw in the middle with the jointer and planer nearby, a bandsaw, drill press, workbench and lumber rack. Add a dust collector on an outside wall.',p:[['w-band',0,0,0],['w-drill',9,0,0],['w-planer',27,0,0],['w-tsaw',5,10,0],['w-jointer',19,11,0],['w-bench',5,27,2],['w-lumber',17,27.5,2]]},
 {id:'auto',n:'Garage service bay',col:'#dc2626',no:'2-post lift with a pro tool chest, compressor and parts washer along the walls.',p:[['a-lift2',0,0,0],['a-chest2',15,0,0],['w-comp',23,0,0],['a-parts',15,8,1]]},
 {id:'office',n:'Home office',col:'#475569',no:'L-shaped desk with a bookshelf wall, filing cabinet, printer and a chair for a visitor.',p:[['o-ldesk',0,0,0],['o-books',8,0,0],['o-books',11.5,0,0],['o-file',15,0,0],['o-copier',15,5.5,1],['f-chair',9,7,2]]},
 {id:'music',n:'Music room',col:'#db2777',no:'Drum kit, guitar and bass rig, keyboard station and a mixing desk, spaced so players are not on top of each other.',p:[['mu-drums',0,0,0],['mu-guitar',10,0,0],['mu-keys',18,0,0],['mu-desk',8,10,2]]},
 {id:'maker',n:'Maker corner',col:'#9333ea',no:'3D print farm, an enclosed multi-colour printer, a desktop CNC, an electronics bench and filament storage. Laser cutters go on an outside wall for their exhaust, so add one separately.',p:[['m-print3',0,0,0],['m-print2',10,3,0],['m-mill',16,3,0],['m-bench',0,9,2],['m-filament',9,13,2]]}];
var LIBT='o';try{LIBT=localStorage.getItem('sp-libt')==='s'?'s':'o'}catch(_){}
var sl=null,USETS=[],GE=null;
/* ---- the pool: the ready-made sets (built in, nobody can change them) plus the shared ones people saved ---- */
function loadSets(){if(!tok)return Promise.resolve();return api('GET','/api/sets').then(function(j){USETS=(j.sets||[]).map(function(r){var d=r.data||{};
  return {id:'s'+r.id,sid:r.id,n:r.name,col:d.col||'#2f9e6a',no:d.no||'',p:d.p||[],defs:d.defs||{},by:r.by||'',mine:!!r.mine,user:true}})}).catch(function(){})}
function allSets(){return USETS.concat(SETS)}
function setBy(id){return allSets().filter(function(x){return x.id===id})[0]||null}
function sdef(S,r){return LIB[r]||(S.defs&&S.defs[r])||(P.defs&&P.defs[r])||null}
function setsOn(){return LIBT==='s'&&VW.lv==='g'&&VW.md!=='p'&&!BLD&&!GE}
function setDims(S){var W=0,D=0;S.p.forEach(function(q){var c=sdef(S,q[0]);if(!c)return;var sw=q[3]%2;W=Math.max(W,q[1]+(sw?c.d:c.w));D=Math.max(D,q[2]+(sw?c.w:c.d))});return {W:W,D:D}}
function setCostN(S){var lo=0,hi=0;S.p.forEach(function(q){var c=sdef(S,q[0]);if(c&&c.cost){lo+=c.cost[0];hi+=c.cost[1]}});return [lo,hi]}
function setCost(S){var c=setCostN(S);return c[0]||c[1]?money(c[0])+'–'+money(c[1]):''}
function setPow(S){var W=0,v={};S.p.forEach(function(q){var c=sdef(S,q[0]);if(c&&c.p){W+=c.p[1];v[c.p[0]]=1}});return W?Object.keys(v).sort().join(' / ')+'V · '+fmtW(W):'None'}
function setPrev(S,h){var dm=setDims(S),s='';S.p.forEach(function(q){var c=sdef(S,q[0]);if(!c)return;var sw=q[3]%2,w=sw?c.d:c.w,d=sw?c.w:c.d;
  s+='<g transform="translate('+(q[1]+w/2)+' '+(q[2]+d/2)+') rotate('+(q[3]*90)+')">'+(ICONS[q[0]]?ICONS[q[0]](c.w,c.d):'<rect x="'+(-c.w/2)+'" y="'+(-c.d/2)+'" width="'+c.w+'" height="'+c.d+'" rx=".3" fill="'+S.col+'33" stroke="'+S.col+'" stroke-width=".15"/>')+'</g>'});
 return '<svg viewBox="-1 -1 '+(dm.W+2)+' '+(dm.D+2)+'" height="'+h+'" width="'+Math.min(230,h*(dm.W+2)/(dm.D+2))+'" preserveAspectRatio="xMidYMid meet" aria-hidden="true" pointer-events="none">'+s+'</svg>'}
// the Objects | Groups switch under "Add objects" (ground level only)
function libTabs(){var hd=$('#libhd');if(!hd)return;var t=$('#libtabs'),show=VW.lv==='g'&&VW.md!=='p'&&!BLD&&!GE;
 if(!t){t=document.createElement('div');t.id='libtabs';t.className='ktabs';t.setAttribute('role','group');t.setAttribute('aria-label','Library');hd.insertBefore(t,$('#q'))}
 t.hidden=!show;t.innerHTML='<button type="button" data-t="o" class="'+(LIBT!=='s'?'on':'')+'">Objects</button><button type="button" data-t="s" class="'+(LIBT==='s'?'on':'')+'">Groups <em>'+allSets().length+'</em></button>';
 var nb=$('#b-newobj');if(nb){var cg=show&&LIBT==='s';nb.textContent=cg?'+ Create group':'+ New object';nb.onclick=cg?geNew:aiNew}
 t.querySelectorAll('button').forEach(function(b){b.onclick=function(){if(LIBT===b.dataset.t)return;LIBT=b.dataset.t;try{localStorage.setItem('sp-libt',LIBT)}catch(_){}renderLib()}});
 var so=show&&LIBT==='s';$('#q').placeholder=so?'Search groups…':'Search objects…';var lt=$('#libtip');if(lt)lt.textContent=so?(TOUCH?'Tap a group for details, or hold and drag it':'Click a group for details, or drag it')+' onto the plan.':GE?(TOUCH?'Hold and drag':'Drag')+' objects onto the plan to add them to the group.':(TOUCH?'Tap an object to see its details. Drag it onto the plan to place it.':'Click an object to see its details. Drag it onto the plan to place it.')}
function setTile(S){var dm=setDims(S);return '<div class="kcard" data-s="'+S.id+'" role="button" tabindex="0" style="--c:'+S.col+'" title="'+esc(S.n)+(S.no?': '+esc(S.no):'')+'"><i class="kdot"></i>'+(S.mine?'<i class="kmine">Mine</i>':'')+
  '<div class="kpv">'+setPrev(S,56)+'</div><div class="kov"><b>'+esc(S.n)+'</b><span>'+(S.user&&S.by?esc(S.by)+' · ':'')+S.p.length+' pcs · '+Math.ceil(dm.W)+'×'+Math.ceil(dm.D)+' ft</span></div></div>'}
function setsLib(s){var f=function(S){if(!s)return true;var t=(S.n+' '+S.no+' '+(S.by||'')+' '+S.p.map(function(q){return (sdef(S,q[0])||{}).n||''}).join(' ')).toLowerCase();return t.indexOf(s)>=0},us=USETS.filter(f),bs=SETS.filter(f);
 if(!us.length&&!bs.length)return '<p class="muted">No groups match.</p>';
 return (us.length?'<div class="lgrp2">Custom groups</div><div class="ksets">'+us.map(setTile).join('')+'</div><div style="height:12px"></div>':(!s&&!tok?'<p class="muted" style="margin:0 2px 12px">Sign in to see custom groups, and to save your own.</p>':''))+
  (bs.length?'<div class="lgrp2">Ready-made groups</div><div class="ksets">'+bs.map(setTile).join('')+'</div>':'')}
function setsLibWire(){document.querySelectorAll('#lib .kcard[data-s]').forEach(function(c){var S=setBy(c.dataset.s);if(!S)return;var dm=setDims(S);c.classList.toggle('pick',!!(libV&&libV.set===S.id));
 var tip=function(on,x,y){var t=document.getElementById('fltip');if(!on){if(t)t.remove();return}if(!t){t=document.createElement('div');t.id='fltip';t.className='fltip';document.body.appendChild(t)}t.textContent='Let go to place '+S.n;t.style.transform='translate('+(x-90)+'px,'+(y-58)+'px)'};
 c.onpointerdown=function(e){if(e.button>0)return;sl={sx:e.clientX,sy:e.clientY,on:false};c.setPointerCapture&&c.setPointerCapture(e.pointerId)};
 c.onpointermove=function(e){if(!sl)return;if(!sl.on){if(Math.hypot(e.clientX-sl.sx,e.clientY-sl.sy)<6)return;sl.on=true;c.classList.add('lifted');document.body.classList.add('ldragging');var ch=document.createElement('div');ch.className='ldchip';ch.innerHTML='<div class="lart">'+setPrev(S,40)+'</div><span>'+esc(S.n)+'</span>';document.body.appendChild(ch);sl.chip=ch}
  sl.chip.style.transform='translate('+(e.clientX+14)+'px,'+(e.clientY+14)+'px)';var r=sv.getBoundingClientRect(),over=e.clientX>r.left&&e.clientX<r.right&&e.clientY>r.top&&e.clientY<r.bottom,k=1/scale();sl.chip.classList.toggle('over',over);
  if(!over){G.ghost.innerHTML='';sl.p=null;tip(false);return}var p=toFt(e),o=setOrigin(dm,p.x,p.y);sl.p=p;tip(true,e.clientX,e.clientY);var h='';
  S.p.forEach(function(q){var c2=sdef(S,q[0]);if(!c2)return;var sw=q[3]%2,w=sw?c2.d:c2.w,d=sw?c2.w:c2.d;h+='<rect x="'+(o.x+q[1])+'" y="'+(o.y+q[2])+'" width="'+w+'" height="'+d+'" rx=".25" fill="'+S.col+'33" stroke="'+S.col+'" stroke-width="'+(1.6*k)+'"/>'});
  G.ghost.innerHTML='<g pointer-events="none"><rect x="'+(o.x-.6)+'" y="'+(o.y-.6)+'" width="'+(dm.W+1.2)+'" height="'+(dm.D+1.2)+'" rx=".8" fill="none" stroke="'+S.col+'" stroke-width="'+(1.6*k)+'" stroke-dasharray="'+(6*k)+' '+(4*k)+'"/>'+h+'</g>'};
 c.onpointerup=c.onpointercancel=function(e){var s=sl;sl=null;if(!s)return;G.ghost.innerHTML='';tip(false);c.classList.remove('lifted');document.body.classList.remove('ldragging');if(s.chip)s.chip.remove();
  if(!s.on){if(e.type==='pointerup')viewLib({set:S.id});return}if(e.type==='pointerup'&&s.p)setPlace(S,s.p.x,s.p.y)};
 c.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();viewLib({set:S.id})}}})}
function setOrigin(dm,cx,cy){var W=P.room.w,D=P.room.d,h=function(v){return Math.round(v*2)/2};return {x:Math.max(0,Math.min(Math.max(0,W-dm.W),h(cx-dm.W/2))),y:Math.max(0,Math.min(Math.max(0,D-dm.D),h(cy-dm.D/2)))}}
// drop a set: every piece goes in as a new object in a new group, at the nearest spot (to where it was let go) where the whole set fits
function setPlace(S,cx,cy){var dm=setDims(S),o=setOrigin(dm,cx,cy),before=snapP(),uid0=P.uid;
 S.p.forEach(function(q){var c=sdef(S,q[0]);if(c&&!P.defs[q[0]])P.defs[q[0]]=JSON.parse(JSON.stringify(c))});
 var wms=S.p.filter(function(q){var c=sdef(S,q[0]);return c&&isWM(c)}),cps=S.p.filter(function(q){var c=sdef(S,q[0]);return c&&!isWM(c)}).map(function(q){var nw={u:newU(),r:q[0],x:o.x+q[1],y:o.y+q[2],rot:q[3],n:P.uid,placed:1};if(q[4]!=null)nw.y0=q[4];return nw}),base=gHere(cps),pos=gFits(cps,base)?base:gNear(cps,base,0,0,8);
 if(!pos){var W=P.room.w,D=P.room.d,best=null,bd=1e9;for(var y=0;y+dm.D<=D+1e-6;y+=1)for(var x=0;x+dm.W<=W+1e-6;x+=1){var dd=Math.hypot(x-o.x,y-o.y);if(dd>=bd)continue;var t=gShift(cps,base,x-o.x,y-o.y);if(gFits(cps,t)){bd=dd;best=t}}pos=best}
 if(!pos){P=JSON.parse(before);P.uid=uid0;toast('No room for '+S.n+' here. It needs about '+fmt(Math.ceil(dm.W))+' × '+fmt(Math.ceil(dm.D))+' ft of open floor.');render();return}
 var used={};GR().forEach(function(g){used[g.col]=1});var g=gMake(S.n);if(!used[S.col])g.col=S.col;libV=null;
 cps.forEach(function(c){c.g=g.id;P.items.push(c)});gApply(cps,pos);var hung=[],miss=[];
 wms.forEach(function(q){var nw={u:newU(),r:q[0],x:0,y:0,rot:0,n:P.uid,placed:1};if(q[4]!=null)nw.y0=q[4];var sp=nearestFree(nw,o.x+q[1],o.y+q[2],others(nw),null);if(sp){nw.x=sp.x;nw.y=sp.y;nw.rot=sp.rot;P.items.push(nw);hung.push(nw)}else miss.push(agShort(sdef(S,q[0]).n))});
 gSel(g.id);if(gCommit(before,'No room for '+S.n+' there'))toast('Added '+g.n+' · '+gCount(cps.length)+(hung.length?'. '+(hung.length===1?agShort(defOf(hung[0]).n)+' went':hung.length+' wall objects went')+' on the nearest wall':'')+(miss.length?'. No free wall for: '+agList(miss,3):''))}
// add from the details pane: as near the middle of what's on screen as it fits
function setAddMid(S){var r=sv.getBoundingClientRect(),p=toFt({clientX:r.left+r.width/2,clientY:r.top+r.height/2});setPlace(S,Math.max(0,Math.min(P.room.w,p.x)),Math.max(0,Math.min(P.room.d,p.y)))}

/* ---- the details pane for a group picked in the library ---- */
function setCard(S){var dm=setDims(S),cnt={},ord=[],SV=function(p,w){return '<svg width="'+(w||16)+'" height="'+(w||16)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>'},
  row=function(k,v){return '<div class="srw"><span>'+k+'</span><b>'+v+'</b></div>'};
 S.p.forEach(function(q){if(!cnt[q[0]]){cnt[q[0]]=0;ord.push(q[0])}cnt[q[0]]++});
 return '<div class="card sel lv sdet" style="--c:'+S.col+'"><span class="lab">'+(S.user?'Custom group'+(S.by?' · by '+esc(S.by):''):'Ready-made group')+'</span><div class="hero">'+setPrev(S,110)+'</div><b class="snm">'+esc(S.n)+'</b>'+(S.no?'<p class="sdesc">'+esc(S.no)+'</p>':'')+
  '<p class="sor" style="text-align:left;margin:0">'+(TOUCH?'Hold and drag':'Drag')+' the tile from the left onto the plan to add it.</p>'+
  '<div class="srows">'+row('Pieces',S.p.length)+row('Needs','about '+fmt(Math.ceil(dm.W))+' × '+fmt(Math.ceil(dm.D))+' ft of floor')+(setCost(S)?row('Cost',setCost(S)):'')+row('Power',setPow(S))+'</div>'+
  '<button class="saddb" id="st-edit">'+SV('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',17)+(S.mine?'Edit this group':'Edit a copy')+'</button>'+
  (S.mine?'<div class="sbtns"><button type="button" class="sb red sdel" id="st-del">'+SV('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>')+'Delete this group</button></div>':'<p class="sor" style="margin-top:-4px">'+(S.user?'Only '+esc(S.by||'the person who made it')+' can change this group, so editing':'Ready-made groups can\'t be changed, so editing')+' makes your own copy to save.</p>')+
  '<div class="ssub">What\'s in it</div><div class="spl">'+ord.map(function(r){var c=sdef(S,r)||{n:r,w:1,d:1,c:''},col=((CATS.filter(function(x){return x[0]===c.c})[0])||[])[1]||'#8a867c';return '<div class="r"><span class="th">'+libArt(c,col)+'</span><span class="nm">'+esc(c.n)+(cnt[r]>1?' ×'+cnt[r]:'')+'</span><em>'+fmt(c.w)+'×'+fmt(c.d)+' ft</em></div>'}).join('')+'</div></div>'}
function setCardWire(S){var on=function(s,f){var e=$(s);if(e)e.onclick=f};on('#st-edit',function(){geOpen({src:S,edit:S.mine?S.sid:null,n:S.mine?S.n:geFree(S.n+' (my version)'),col:S.col,no:S.no,p:S.p,defs:S.defs||{}})});
 on('#st-del',function(){if(!confirm('Delete the custom group "'+S.n+'"? Nobody will be able to add it any more. Copies already on plans stay.'))return;api('DELETE','/api/sets/'+S.sid).then(function(){libV=null;return loadSets()}).then(function(){toast('Deleted '+S.n);renderLib();render()}).catch(function(e){toast(e.message)})})}

/* ---- the group editor: a scratch room just big enough for the group, where you add and arrange, then save to the pool ---- */
function geFree(base){var k=function(x){return String(x||'').replace(/\s+/g,' ').trim().toLowerCase()},used={};allSets().forEach(function(S){used[k(S.n)]=1});if(!used[k(base)])return base;for(var i=2;;i++)if(!used[k(base+' '+i)])return base+' '+i}
function geOpen(m){var pad=GEPAD,src={n:m.n,col:m.col,p:m.p,defs:m.defs},dm=setDims(src);
 GE={back:snapP(),hist:hist,fut:fut,V:JSON.parse(JSON.stringify(V)),lv:VW.lv,libt:LIBT,edit:m.edit||null,based:m.src?m.src.id:(m.based||null),from:m.from||'set',sg:selG,n:m.n,col:m.col,no:m.no||'',dirty:false};
 var h=P.room.h||15,mn=m.p.length?16:26;P=blank();P.room={w:Math.max(mn,Math.ceil(dm.W)+2*pad),d:Math.max(mn,Math.ceil(dm.D)+2*pad),h:h};P.dyn=false;P.ge=1;hist=[];fut=[];
 m.p.forEach(function(q){var c=sdef(src,q[0]);if(c)P.defs[q[0]]=JSON.parse(JSON.stringify(c))});var g=gMake(m.n);g.col=m.col;GE.gid=g.id;
 m.p.forEach(function(q){if(!P.defs[q[0]]||isWM(P.defs[q[0]]))return;var nw={u:newU(),r:q[0],x:pad+q[1],y:pad+q[2],rot:q[3],n:P.uid,placed:1,g:g.id};if(q[4]!=null)nw.y0=q[4];P.items.push(nw)});
 sel=null;selG=null;selF=null;selZ=null;libV=null;gAdd=null;VW.lv='g';LIBT='o';document.body.classList.add('gedit');fitView(true);V.z=.8;V.cx=P.room.w/2;V.cy=P.room.d*.42;renderLib();render()}
var GECOL=['#2563eb','#16a34a','#9333ea','#ea580c','#0d9488','#db2777','#ca8a04','#dc2626'];
function geNew(){if(!tok){toast('Sign in to create custom groups');return}geOpen({n:geFree('My group'),col:GECOL[USETS.length%GECOL.length],p:[],defs:{},from:'new'})}
function geEmpty(){var st=document.querySelector('.stage'),e=$('#geempty'),on=GE&&!geItems().length;if(!on){if(e)e.remove();return}if(e||!st)return;
 e=document.createElement('div');e.id='geempty';e.className='geempty';e.innerHTML='<b>Start your group</b><span>'+(TOUCH?'Hold and drag':'Drag')+' objects in from the left and arrange them here.</span>';st.appendChild(e)}
function geClose(){if(!GE)return;var b=GE;P=JSON.parse(b.back);hist=b.hist;fut=b.fut;V=b.V;VW.lv=b.lv;LIBT=b.libt;GE=null;geEmpty();sel=null;selG=b.from==='plan'&&gBy(b.sg)?b.sg:null;libV=null;gAdd=null;document.body.classList.remove('gedit');var bar=$('#gebar');if(bar)bar.remove();renderLib();render()}
// the editor's workspace grows with what's in it: there's always room around the group to drop and arrange more
var GEPAD=8;
function geFit(){if(!GE||!P.items.length)return;var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;P.items.forEach(function(it){var c=defOf(it);if(!c)return;var b=ibox(it),cc=c.ceiling?null:clr(c,b,it.rot)||b;[b,cc].forEach(function(q){if(!q)return;x0=Math.min(x0,q.x);y0=Math.min(y0,q.y);x1=Math.max(x1,q.x+q.w);y1=Math.max(y1,q.y+q.d)})});
 var dx=x0<GEPAD?Math.ceil(GEPAD-x0):0,dy=y0<GEPAD?Math.ceil(GEPAD-y0):0;if(dx||dy){P.items.forEach(function(it){it.x+=dx;it.y+=dy});if(V.cx!=null){V.cx+=dx;V.cy+=dy}}
 var W=Math.max(P.room.w+dx,Math.ceil(x1+dx+GEPAD)),D=Math.max(P.room.d+dy,Math.ceil(y1+dy+GEPAD));if(W!==P.room.w||D!==P.room.d){P.room.w=W;P.room.d=D}}
function geItems(){return GE?P.items.filter(function(it){return it.g===GE.gid}):[]}
// anything dropped in while editing joins the group
function geAdopt(){if(!GE)return;if(!gBy(GE.gid)){P.groups=GR();P.groups.push({id:GE.gid,n:GE.n,col:GE.col})}P.items.forEach(function(it){if(!it.g&&canGroup(it))it.g=GE.gid})}
function geData(){var ms=geItems(),x0=1e9,y0=1e9,defs={};ms.forEach(function(m){x0=Math.min(x0,m.x);y0=Math.min(y0,m.y)});
 var p=ms.slice().sort(function(a,b){return a.y-b.y||a.x-b.x}).map(function(m){var c=defOf(m);if(c&&(!BY[m.r]||MINE[m.r]||EDITED[m.r]||!LIB[m.r]))defs[m.r]=c;var q=[m.r,Math.round((m.x-x0)*100)/100,Math.round((m.y-y0)*100)/100,m.rot||0];if(m.y0!=null)q.push(m.y0);return q});
 return {col:GE.col,no:GE.no,p:p,defs:defs}}
// the name a new (or renamed) custom group can't use: any other custom group's or any ready-made group's, ignoring case and spaces
function geClash(nm,asNew){var k=function(x){return String(x||'').replace(/\s+/g,' ').trim().toLowerCase()},n=k(nm);if(!n)return null;
 return allSets().filter(function(S){return k(S.n)===n&&!(S.user&&!asNew&&GE&&GE.edit&&S.sid===GE.edit)})[0]||null}
function geSave(asNew){if(!GE)return;var cl=geClash(GE.n,asNew);if(cl){toast('There\'s already a group called "'+cl.n+'". Pick a different name.');var i=$('#ge-n');if(i){i.focus();i.select()}return}if(!tok){toast('Sign in to save custom groups');return}var d=geData();if(!d.p.length){toast('Add at least one object first');return}
 var nm=(GE.n||'').trim()||'My group',edit=!asNew&&GE.edit,req=edit?api('PUT','/api/sets/'+GE.edit,{name:nm,data:d}):api('POST','/api/sets',{name:nm,data:d,based_on:GE.based});
 var bt=document.querySelectorAll('#gebar button, .gecard .gesave');bt.forEach(function(b){b.disabled=true});
 req.then(function(j){var id=edit?GE.edit:j.id;geClose();LIBT='s';try{localStorage.setItem('sp-libt','s')}catch(_){}return loadSets().then(function(){libV={set:'s'+id};renderLib();render();toast((edit?'Saved changes to ':'Saved ')+nm+(edit?'':'. It\'s in Custom groups for everyone.'))})})
  .catch(function(e){bt.forEach(function(b){b.disabled=false});toast(e.message)})}
function geBar(){var st=document.querySelector('.stage'),b=$('#gebar');if(!GE||!st){if(b)b.remove();return}
 if(!b){b=document.createElement('div');b.id='gebar';b.className='gebar';st.appendChild(b)}var k=GE.n+'|'+GE.col+'|'+!!GE.edit+'|'+!!tok;if(b.dataset.k===k)return;b.dataset.k=k;b.style.setProperty('--c',GE.col);
 b.innerHTML='<i class="d"></i><div class="gt"><b>'+(GE.edit?'Editing ':'New custom group: ')+esc(GE.n)+'</b><span>Drag objects in from the left, move them where they go, then save.</span></div><i class="sp"></i><button type="button" id="ge-cancel">Cancel</button>'+
  '<button type="button" class="sv" id="ge-save"'+(!tok?' disabled title="Sign in to save"':geClash(GE.n,!GE.edit)?' disabled title="Pick a name no other group has"':'')+'>'+(GE.edit?'Save changes':'Save group')+'</button>';
 $('#ge-cancel').onclick=geCancel;$('#ge-save').onclick=function(){geSave(false)}}
function geCard(){var cl=geClash(GE.n,!GE.edit);
 return edPanel({lab:GE.edit?'Editing custom group':'New custom group',name:GE.n,col:GE.col,ms:geItems(),ren:GE.ren,dup:false,prim:[GE.edit?'Save changes':'Save group',EDI.fd],primOff:!tok?'Sign in to save custom groups':cl?'Pick a name no other group has':'',sec:['Cancel',EDI.x],
  warn:cl?'There\'s already a group called "'+cl.n+'".':'',hint:'Drag objects in from the left and arrange them. '+(GE.edit?'Saving updates it for everyone.':'Saving adds it to Custom groups for everyone.'),note:GE.no,noteOpen:GE.noteOpen,xTip:'Remove from the group',
  extra:GE.edit&&tok?'<button type="button" class="lnk" id="ge-s2" style="align-self:center;font-size:12.5px">Save as a new group instead</button>':''})}
function geCancel(){if(geItems().length&&(GE.dirty||hist.length)&&!confirm('Leave without saving this group?'))return;geClose()}
function geCardWire(){var g=function(){return gBy(GE.gid)};edWire({turn:function(d){GE.dirty=true;gTurn(GE.gid,d)},prim:function(){geSave(false)},sec:geCancel,
  col:function(c){GE.col=c;var x=g();if(x)x.col=c;GE.dirty=true;geBar();render()},renOn:function(){GE.ren=true;render()},renOff:function(){GE.ren=false;geBar();render()},name:function(v){v=v.replace(/\s+/g,' ').trim();if(v){GE.n=v;var x=g();if(x)x.n=v;GE.dirty=true}},
  nameInput:function(v){var c=geClash(v,!GE.edit),w=$('#ed-warn'),pb=$('#ed-prim');if(w){w.hidden=!c;w.textContent=c?'There\'s already a group called "'+c.n+'".':''}if(pb)pb.disabled=!tok||!!c},
  note:function(v){GE.no=v.slice(0,400);GE.dirty=true},noteOpen:function(){GE.noteOpen=true;render()},x:function(u){push();P.items=P.items.filter(function(i){return i.u!==u});GE.dirty=true;relayout({nogrow:true});render()},pick:function(u){sel=u;render()}});
 var s2=$('#ge-s2');if(s2)s2.onclick=function(){geSave(true)}}

/* ---------------- Room Designer: its own screen, opened from the button beside Ground / Walls / Ceiling (Design only).
   Drag a theme onto a room or open floor and Claude fills it in across every level. For now this is the interface only:
   the screen, the theme tiles and the list of themed areas. ---------------- */
var RDM=false,RDPREV=null;
function rdOpen(){if(RDM||BLD)return;RDPREV={lv:VW.lv,wt:VW.wt};RDM=true;VW.lv='g';VW.wt=undefined;sel=null;selG=null;selF=null;selZ=null;selO=null;libV=null;if(typeof WV!=='undefined')WV.win=null;document.body.classList.add('rdm');renderLib();render()}
function rdClose(){if(!RDM)return;RDM=false;document.body.classList.remove('rdm');if(RDPREV){VW.lv=RDPREV.lv;VW.wt=RDPREV.wt}RDPREV=null;renderLib();render()}
var RD_SKIP=['Rooms & Zones','Storage & Utility','Accessories','Safety','My objects','My Objects'];
var RD_HINT={'Lounge':'Sofas, TV wall, coffee tables','Game Room':'Pool, arcade, darts, foosball','Music':'Instruments, amps, recording desk','Kitchen':'Counters, appliances, island','Bedroom':'Bed, storage, reading chair','Bathroom':'Toilet, vanity, shower','Gym':'Rack, cardio, mats','Sport':'Golf sim, batting cage, hoops','Workshop':'Tools, benches, machines','Office':'Desk, shelves, meeting spot','Grow Room':'Racks, tents, tables, water'};
var RD_ICO={'Lounge':'<rect x="3" y="14" width="24" height="9" rx="2"/><rect x="3" y="9" width="4" height="10" rx="1.5"/><rect x="23" y="9" width="4" height="10" rx="1.5"/>',
 'Game Room':'<rect x="4" y="6" width="22" height="18" rx="2"/><circle cx="8" cy="10" r="1.6"/><circle cx="22" cy="20" r="1.6"/><circle cx="15" cy="15" r="2.2"/>',
 'Music':'<path d="M11 22V7l12-3v15"/><circle cx="8" cy="22" r="3"/><circle cx="20" cy="19" r="3"/>',
 'Kitchen':'<rect x="4" y="8" width="22" height="16" rx="2"/><circle cx="10" cy="14" r="2.5"/><circle cx="20" cy="14" r="2.5"/><path d="M6 20h18"/>',
 'Bedroom':'<rect x="5" y="6" width="20" height="18" rx="2"/><rect x="8" y="8" width="6" height="4" rx="1"/><rect x="16" y="8" width="6" height="4" rx="1"/>',
 'Bathroom':'<path d="M6 15h18v3a6 6 0 0 1-6 6h-6a6 6 0 0 1-6-6z"/><path d="M9 15V8a3 3 0 0 1 6 0"/>',
 'Gym':'<path d="M5 15h20"/><rect x="5" y="9" width="4" height="12" rx="1"/><rect x="21" y="9" width="4" height="12" rx="1"/>',
 'Sport':'<circle cx="15" cy="15" r="9"/><path d="M6 15h18M15 6c4 3 4 15 0 18M15 6c-4 3-4 15 0 18"/>',
 'Workshop':'<path d="M8 22l9-9M17 13l3-3a3 3 0 0 0-4-4l-3 3 4 4z"/><path d="M6 24l3-3"/>',
 'Office':'<rect x="4" y="12" width="22" height="3" rx="1"/><path d="M7 15v9M23 15v9"/><rect x="11" y="5" width="9" height="6" rx="1"/>',
 'Grow Room':'<path d="M15 25V12"/><path d="M15 15c-5 0-7-3-7-7 5 0 7 3 7 7zM15 13c4 0 6-3 6-6-4 0-6 3-6 6z"/>'};
function rdThemes(){return CATS.filter(function(c){return RD_SKIP.indexOf(c[0])<0&&CEILCATS.indexOf(c[0])<0&&RD_HINT[c[0]]})}
function rdIcon(n){return '<svg viewBox="0 0 30 30" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(RD_ICO[n]||'')+'</svg>'}
function rdLib(){return '<div class="rdhow"><b>Let Claude design a space</b><ol><li>Drag a theme onto a room, or onto open floor.</li><li>On open floor, drag its edges to size it and move it where you want it.</li><li>Claude fills it in: furniture, wall items, flooring, wall finishes and lights. Pick the draft you like, then change anything you want.</li></ol></div>'+
 '<div class="lgrp2">Themes</div><div class="rdgrid">'+rdThemes().map(function(c){return '<div class="rdth" data-th="'+esc(c[0])+'" role="button" tabindex="0" style="--c:'+c[1]+'" title="Drag '+esc(c[0])+' onto a room or open floor"><div class="rdsw">'+rdIcon(c[0])+'</div><b>'+esc(c[0])+'</b><span>'+esc(RD_HINT[c[0]])+'</span></div>'}).join('')+'</div>'}
// tiles lift and follow the pointer like any library card; letting go on the plan doesn't place anything yet
function rdLibWire(){document.querySelectorAll('#lib .rdth').forEach(function(c){var n=c.dataset.th,col=c.style.getPropertyValue('--c'),d=null;
 c.onpointerdown=function(e){if(e.button>0)return;d={sx:e.clientX,sy:e.clientY,on:false};c.setPointerCapture&&c.setPointerCapture(e.pointerId)};
 c.onpointermove=function(e){if(!d)return;if(!d.on){if(Math.hypot(e.clientX-d.sx,e.clientY-d.sy)<6)return;d.on=true;c.classList.add('lifted');document.body.classList.add('ldragging');var ch=document.createElement('div');ch.className='ldchip';ch.innerHTML='<div class="lart rdchip" style="background:'+col+'">'+rdIcon(n)+'</div><span>'+esc(n)+'</span>';document.body.appendChild(ch);d.chip=ch}
  d.chip.style.transform='translate('+(e.clientX+14)+'px,'+(e.clientY+14)+'px)';var r=sv.getBoundingClientRect();d.over=e.clientX>r.left&&e.clientX<r.right&&e.clientY>r.top&&e.clientY<r.bottom;d.chip.classList.toggle('over',d.over)};
 c.onpointerup=c.onpointercancel=function(e){var s=d;d=null;if(!s)return;c.classList.remove('lifted');document.body.classList.remove('ldragging');if(s.chip)s.chip.remove();
  if(e.type==='pointerup'&&(s.over||!s.on))toast('Room Designer is coming soon: placing '+n+' isn\'t switched on yet')};
 c.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();toast('Drag '+n+' onto a room or open floor (coming soon)')}}})}
// side panel, nothing selected, Room Designer open: the themed areas on this plan
function TH(){return P.themes||[]}
function themesCard(){var ts=TH();return '<div class="card rdlist"><span class="lab">Themed areas on this plan <em>'+ts.length+'</em></span>'+
 (ts.length?ts.map(function(t){var c=(CATS.filter(function(q){return q[0]===t.th})[0]||[0,'#8a8fa8'])[1];return '<button type="button" class="rdarea" data-t="'+esc(t.id)+'" style="--c:'+c+'"><i></i><span><b>'+esc(t.th)+'</b><small>'+esc(t.where||'')+(t.sqft?' · '+Math.round(t.sqft)+' sq ft':'')+'</small></span><em class="'+(t.done?'done':'rdy')+'">'+(t.done?'Filled':'Ready to fill')+'</em></button>'}).join('')+'<p class="muted" style="margin:8px 2px 0">Tap one to select it on the plan.</p>'
  :'<div class="rdempty">No themed areas yet.<br>Drag a theme from the left onto a room or open floor.</div>')+'</div>'}
