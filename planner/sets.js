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
 {id:'auto',n:'Garage service bay',col:'#dc2626',no:'2-post lift with a pro tool chest, compressor, parts washer and a shop welder along the walls.',p:[['a-lift2',0,0,0],['a-chest2',15,0,0],['w-comp',23,0,0],['a-parts',15,8,1],['a-mig2',21,8,0]]},
 {id:'office',n:'Home office',col:'#475569',no:'L-shaped desk with a bookshelf wall, filing cabinet, printer and a chair for a visitor.',p:[['o-ldesk',0,0,0],['o-books',8,0,0],['o-books',11.5,0,0],['o-file',15,0,0],['o-copier',15,5.5,1],['f-chair',9,7,2]]},
 {id:'music',n:'Music room',col:'#db2777',no:'Drum kit, guitar and bass rig, keyboard station and a mixing desk, spaced so players are not on top of each other.',p:[['mu-drums',0,0,0],['mu-guitar',10,0,0],['mu-keys',18,0,0],['mu-desk',8,10,2]]},
 {id:'maker',n:'Maker corner',col:'#9333ea',no:'3D print farm, an enclosed multi-colour printer, a desktop CNC, an electronics bench and filament storage. Laser cutters go on an outside wall for their exhaust, so add one separately.',p:[['m-print3',0,0,0],['m-print2',10,3,0],['m-mill',16,3,0],['m-bench',0,9,2],['m-filament',9,13,2]]}];
var LIBT='o';try{LIBT=localStorage.getItem('sp-libt')==='s'?'s':'o'}catch(_){}
var sl=null;
function setsOn(){return LIBT==='s'&&VW.lv==='g'&&VW.md!=='p'&&!BLD}
function setDims(S){var W=0,D=0;S.p.forEach(function(q){var c=LIB[q[0]];if(!c)return;var sw=q[3]%2;W=Math.max(W,q[1]+(sw?c.d:c.w));D=Math.max(D,q[2]+(sw?c.w:c.d))});return {W:W,D:D}}
function setCost(S){var lo=0,hi=0;S.p.forEach(function(q){var c=LIB[q[0]];if(c&&c.cost){lo+=c.cost[0];hi+=c.cost[1]}});return lo?'$'+(Math.round(lo/100)*100).toLocaleString()+'–'+(Math.round(hi/100)*100).toLocaleString():''}
function setPrev(S,h){var dm=setDims(S),s='';S.p.forEach(function(q){var c=LIB[q[0]];if(!c)return;var sw=q[3]%2,w=sw?c.d:c.w,d=sw?c.w:c.d;
  s+='<g transform="translate('+(q[1]+w/2)+' '+(q[2]+d/2)+') rotate('+(q[3]*90)+')">'+(ICONS[q[0]]?ICONS[q[0]](c.w,c.d):'<rect x="'+(-c.w/2)+'" y="'+(-c.d/2)+'" width="'+c.w+'" height="'+c.d+'" rx=".3" fill="'+S.col+'33" stroke="'+S.col+'" stroke-width=".15"/>')+'</g>'});
 return '<svg viewBox="-1 -1 '+(dm.W+2)+' '+(dm.D+2)+'" height="'+h+'" width="'+Math.min(230,h*(dm.W+2)/(dm.D+2))+'" preserveAspectRatio="xMidYMid meet" aria-hidden="true" pointer-events="none">'+s+'</svg>'}
// the Objects | Groups switch under "Add objects" (ground level only)
function libTabs(){var hd=$('#libhd');if(!hd)return;var t=$('#libtabs'),show=VW.lv==='g'&&VW.md!=='p'&&!BLD;
 if(!t){t=document.createElement('div');t.id='libtabs';t.className='ktabs';t.setAttribute('role','group');t.setAttribute('aria-label','Library');hd.insertBefore(t,$('#q'))}
 t.hidden=!show;t.innerHTML='<button type="button" data-t="o" class="'+(LIBT!=='s'?'on':'')+'">Objects</button><button type="button" data-t="s" class="'+(LIBT==='s'?'on':'')+'">Groups <em>'+SETS.length+'</em></button>';
 t.querySelectorAll('button').forEach(function(b){b.onclick=function(){if(LIBT===b.dataset.t)return;LIBT=b.dataset.t;try{localStorage.setItem('sp-libt',LIBT)}catch(_){}renderLib()}});
 var so=show&&LIBT==='s';$('#q').placeholder=so?'Search groups…':'Search objects…';var lt=$('#libtip');if(lt)lt.textContent=so?(TOUCH?'Hold and drag':'Drag')+' a group onto the plan. It arrives as one group you can move together.':(TOUCH?'Tap an object to see its details. Drag it onto the plan to place it.':'Click an object to see its details. Drag it onto the plan to place it.')}
function setsLib(s){var list=SETS.filter(function(S){if(!s)return true;var t=(S.n+' '+S.no+' '+S.p.map(function(q){return (LIB[q[0]]||{}).n||''}).join(' ')).toLowerCase();return t.indexOf(s)>=0});
 if(!list.length)return '<p class="muted">No groups match.</p>';
 return '<div class="lgrp2">Ready-made groups</div><div class="ksets">'+list.map(function(S){var dm=setDims(S),cost=setCost(S);return '<div class="kcard" data-s="'+S.id+'" role="button" tabindex="0" title="Drag '+esc(S.n)+' onto the plan">'+
  '<div class="kpv"><span class="kb" style="background:'+S.col+'">⠿ Group</span>'+setPrev(S,96)+'</div><div class="kbd"><b>'+esc(S.n)+'</b><span>'+esc(S.no)+'</span><span>'+S.p.length+' pieces · about '+fmt(Math.ceil(dm.W))+' × '+fmt(Math.ceil(dm.D))+' ft</span>'+
  '<div class="kft"><span>'+(cost?cost:'')+'</span><i>Drag onto the plan →</i></div></div></div>'}).join('')+'</div>'}
function setsLibWire(){document.querySelectorAll('#lib .kcard[data-s]').forEach(function(c){var S=SETS.filter(function(x){return x.id===c.dataset.s})[0];if(!S)return;var dm=setDims(S);
 var tip=function(on,x,y){var t=document.getElementById('fltip');if(!on){if(t)t.remove();return}if(!t){t=document.createElement('div');t.id='fltip';t.className='fltip';document.body.appendChild(t)}t.textContent='Let go to place '+S.n;t.style.transform='translate('+(x-90)+'px,'+(y-58)+'px)'};
 c.onpointerdown=function(e){if(e.button>0)return;sl={sx:e.clientX,sy:e.clientY,on:false};c.setPointerCapture&&c.setPointerCapture(e.pointerId)};
 c.onpointermove=function(e){if(!sl)return;if(!sl.on){if(Math.hypot(e.clientX-sl.sx,e.clientY-sl.sy)<6)return;sl.on=true;c.classList.add('lifted');document.body.classList.add('ldragging');var ch=document.createElement('div');ch.className='ldchip';ch.innerHTML='<div class="lart">'+setPrev(S,40)+'</div><span>'+esc(S.n)+'</span>';document.body.appendChild(ch);sl.chip=ch}
  sl.chip.style.transform='translate('+(e.clientX+14)+'px,'+(e.clientY+14)+'px)';var r=sv.getBoundingClientRect(),over=e.clientX>r.left&&e.clientX<r.right&&e.clientY>r.top&&e.clientY<r.bottom,k=1/scale();sl.chip.classList.toggle('over',over);
  if(!over){G.ghost.innerHTML='';sl.p=null;tip(false);return}var p=toFt(e),o=setOrigin(dm,p.x,p.y);sl.p=p;tip(true,e.clientX,e.clientY);var h='';
  S.p.forEach(function(q){var c2=LIB[q[0]];if(!c2)return;var sw=q[3]%2,w=sw?c2.d:c2.w,d=sw?c2.w:c2.d;h+='<rect x="'+(o.x+q[1])+'" y="'+(o.y+q[2])+'" width="'+w+'" height="'+d+'" rx=".25" fill="'+S.col+'33" stroke="'+S.col+'" stroke-width="'+(1.6*k)+'"/>'});
  G.ghost.innerHTML='<g pointer-events="none"><rect x="'+(o.x-.6)+'" y="'+(o.y-.6)+'" width="'+(dm.W+1.2)+'" height="'+(dm.D+1.2)+'" rx=".8" fill="none" stroke="'+S.col+'" stroke-width="'+(1.6*k)+'" stroke-dasharray="'+(6*k)+' '+(4*k)+'"/>'+h+'</g>'};
 c.onpointerup=c.onpointercancel=function(e){var s=sl;sl=null;if(!s)return;G.ghost.innerHTML='';tip(false);c.classList.remove('lifted');document.body.classList.remove('ldragging');if(s.chip)s.chip.remove();
  if(!s.on){toast((TOUCH?'Hold and drag ':'Drag ')+S.n+' onto the plan to add it');return}if(e.type==='pointerup'&&s.p)setPlace(S,s.p.x,s.p.y)};
 c.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();setPlace(S,P.room.w/2,P.room.d/2)}}})}
function setOrigin(dm,cx,cy){var W=P.room.w,D=P.room.d,h=function(v){return Math.round(v*2)/2};return {x:Math.max(0,Math.min(Math.max(0,W-dm.W),h(cx-dm.W/2))),y:Math.max(0,Math.min(Math.max(0,D-dm.D),h(cy-dm.D/2)))}}
// drop a set: every piece goes in as a new object in a new group, at the nearest spot (to where it was let go) where the whole set fits
function setPlace(S,cx,cy){var dm=setDims(S),o=setOrigin(dm,cx,cy),before=snapP(),uid0=P.uid;
 S.p.forEach(function(q){if(LIB[q[0]]&&!P.defs[q[0]])P.defs[q[0]]=JSON.parse(JSON.stringify(LIB[q[0]]))});
 var cps=S.p.filter(function(q){return LIB[q[0]]}).map(function(q){return {u:newU(),r:q[0],x:o.x+q[1],y:o.y+q[2],rot:q[3],n:P.uid,placed:1}}),base=gHere(cps),pos=gFits(cps,base)?base:gNear(cps,base,0,0,8);
 if(!pos){var W=P.room.w,D=P.room.d,best=null,bd=1e9;for(var y=0;y+dm.D<=D+1e-6;y+=1)for(var x=0;x+dm.W<=W+1e-6;x+=1){var dd=Math.hypot(x-o.x,y-o.y);if(dd>=bd)continue;var t=gShift(cps,base,x-o.x,y-o.y);if(gFits(cps,t)){bd=dd;best=t}}pos=best}
 if(!pos){P=JSON.parse(before);P.uid=uid0;toast('No room for '+S.n+' here. It needs about '+fmt(Math.ceil(dm.W))+' × '+fmt(Math.ceil(dm.D))+' ft of open floor.');render();return}
 var used={};GR().forEach(function(g){used[g.col]=1});var g=gMake(S.n);if(!used[S.col])g.col=S.col;
 cps.forEach(function(c){c.g=g.id;P.items.push(c)});gApply(cps,pos);gSel(g.id);if(gCommit(before,'No room for '+S.n+' there'))toast('Added '+g.n+' · '+gCount(cps.length))}
