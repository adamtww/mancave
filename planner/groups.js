/* ---------------- object groups: name a set of objects and move them together ----------------
   P.groups=[{id,n,col}], item.g=group id. One group per object. A group with no members is dropped.
   Dragging an object moves just it. Dragging the group's tag or ✥ handle (or any member while the
   group is selected, or Alt-drag) moves the whole set, rigidly, to the nearest spot where it all fits. */
var selG=null,gdrag=null,gAdd=null,gRen=false;
var GCOL=['#2f9e6a','#7c5cd6','#e0701f','#2f7de1','#c2417a','#a16207'];
var GMV='<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>';
// selecting a group drops any other selection (object, floor, zone, outlet, library card)
function gSel(id){selG=id;sel=null;selO=null;selZ=null;selF=null;libV=null}
// switching level or mode drops the group selection
function gClear(){selG=null;gAdd=null;gRen=false;if(gdrag)gdrag=null}
function GR(){if(!P.groups)P.groups=[];return P.groups}
function gBy(id){var g=null;GR().forEach(function(x){if(x.id===id)g=x});return g}
function gMem(id){return P.items.filter(function(it){return it.g===id})}
function gOf(it){return it&&it.g?gBy(it.g):null}
// floors and light zones aren't objects; safety items and auto-placed ones stay where safety puts them
function canGroup(it){var c=it&&defOf(it);return !!c&&!isAutoS(it)&&c.c!=='Safety'}
function trimGroups(){P.items.forEach(function(it){if(it.g&&(!gBy(it.g)||!canGroup(it)))delete it.g});
 if(P.groups)P.groups=P.groups.filter(function(g){return gMem(g.id).length>0});if(selG&&!gBy(selG))selG=null;if(gAdd&&!gBy(gAdd))gAdd=null}
function gTint(col){return col+'1f'}
function gCount(n){return n+' object'+(n===1?'':'s')}
function gBox(ms){var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;ms.forEach(function(m){var b=ibox(m);x0=Math.min(x0,b.x);y0=Math.min(y0,b.y);x1=Math.max(x1,b.x+b.w);y1=Math.max(y1,b.y+b.d)});return {x:x0,y:y0,w:x1-x0,d:y1-y0}}
function gName(base){var used={};GR().forEach(function(g){used[g.n.toLowerCase()]=1});if(base&&!used[base.toLowerCase()])return base;var stem=base?base.replace(/\s+\d+$/,''):'Group';for(var i=base?2:1;;i++)if(!used[(stem+' '+i).toLowerCase()])return stem+' '+i}
function gColor(){var used={};GR().forEach(function(g){used[g.col]=1});for(var i=0;i<GCOL.length;i++)if(!used[GCOL[i]])return GCOL[i];return GCOL[GR().length%GCOL.length]}
function gMake(name){P.gid=(P.gid||0)+1;var g={id:'g'+P.gid,n:gName(name),col:gColor()};GR().push(g);return g}

/* ---- does the whole set fit at these spots? (against everything outside it, and each other) ---- */
function gObs(set,ceil){return P.items.filter(function(o){return !set[o.u]&&isC(o)===ceil&&!isAutoS(o)}).map(function(o){var mo=dims(o,o.rot),bo={x:o.x,y:o.y,w:mo.w,d:mo.d};return {b:bo,c:clr(defOf(o),bo,o.rot),d:defOf(o)}})}
function gFits(ms,pos){var W=P.room.w,D=P.room.d,set={};ms.forEach(function(m){set[m.u]=1});var obs={g:gObs(set,false),c:gObs(set,true)};
 for(var i=0;i<ms.length;i++){var m=ms[i],c=defOf(m),q=pos[m.u],md=dims(m,q.rot),b={x:q.x,y:q.y,w:md.w,d:md.d},cl=c.ceiling,o=cl?obs.c:obs.g;
  if(cl?!okC(c,b,o,W,D):!ok(b,clr(c,b,q.rot),o,W,D,c))return false;o.push({b:b,c:cl?null:clr(c,b,q.rot),d:c})}return true}
// why the set can't go at these spots: the first member that breaks a rule, said the same way as for a single object
function gWhy(ms,pos){var W=P.room.w,D=P.room.d,set={};ms.forEach(function(m){set[m.u]=1});var obs={g:gObs(set,false),c:gObs(set,true)};
 for(var i=0;i<ms.length;i++){var m=ms[i],c=defOf(m),q=pos[m.u],md=dims(m,q.rot),b={x:q.x,y:q.y,w:md.w,d:md.d},cl=c.ceiling,cc=cl?null:clr(c,b,q.rot),o=cl?obs.c:obs.g;
  if(!inside(b,W,D)||(cc&&!inside(cc,W,D)))return c.n+' would end up outside the building'+(cc&&inside(b,W,D)?' (its clearance would)':'');
  if(!cl){var pr=placeRule(c,b,cc);if(pr)return placeMsg(c,pr)}
  if(!wallOK(b,cc,!!cl))return c.n+(cl?' would cross a wall':' (or its clearance) would cross a wall or block a doorway');
  for(var j=0;j<o.length;j++){var p=o[j];if(cl){if(hit(b,p.b)&&!stackOK(c,b,p.d,p.b))return c.n+' would overlap the '+p.d.n.toLowerCase()}
   else if(hit(b,p.b)||(p.c&&hit(b,p.c))||(cc&&hit(cc,p.b)))return c.n+' would '+(hit(b,p.b)?'overlap':'crowd')+' the '+p.d.n.toLowerCase()+(hit(b,p.b)?'':' (clearance)')}
  o.push({b:b,c:cc,d:c})}return ''}
function gFail(id,pos,verb){var g=gBy(id),ms=gMem(id),w=pos?gWhy(ms,pos):'';if(w&&!/[.!]$/.test(w))w+='.';toast((verb||'Couldn\'t move')+' '+(g?g.n:'the group')+(w?'. '+w:'. There isn\'t room for all of it there.'))}
function gShift(ms,base,dx,dy){var o={};ms.forEach(function(m){var q=base[m.u];o[m.u]={x:q.x+dx,y:q.y+dy,rot:q.rot}});return o}
function gHere(ms){var o={};ms.forEach(function(m){o[m.u]={x:m.x,y:m.y,rot:m.rot}});return o}
// nearest offset (from dx,dy, in half-foot steps, within lim ft) where everything fits
function gNear(ms,base,dx,dy,lim){var W=P.room.w,D=P.room.d,bb=gBoxP(ms,base),c=[];
 for(var oy=-lim;oy<=lim+1e-6;oy+=.5)for(var ox=-lim;ox<=lim+1e-6;ox+=.5){var d=Math.hypot(ox,oy);if(d>lim+1e-6)continue;var X=dx+ox,Y=dy+oy;if(bb.x+X<-1e-6||bb.y+Y<-1e-6||bb.x+bb.w+X>W+1e-6||bb.y+bb.d+Y>D+1e-6)continue;c.push([d,X,Y])}
 c.sort(function(a,b){return a[0]-b[0]});for(var i=0;i<c.length;i++){var p=gShift(ms,base,c[i][1],c[i][2]);if(gFits(ms,p))return p}return null}
function gBoxP(ms,pos){var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;ms.forEach(function(m){var q=pos[m.u],md=dims(m,q.rot);x0=Math.min(x0,q.x);y0=Math.min(y0,q.y);x1=Math.max(x1,q.x+md.w);y1=Math.max(y1,q.y+md.d)});return {x:x0,y:y0,w:x1-x0,d:y1-y0}}
function gApply(ms,pos){ms.forEach(function(m){var q=pos[m.u];m.x=q.x;m.y=q.y;m.rot=q.rot;m.placed=1})}
function gCommit(before,msg){if(!relayout({nogrow:true})){P=JSON.parse(before);lastFail=null;toast(msg||'No room for the whole group there, so it went back');render();return false}hist.push(before);if(hist.length>60)hist.shift();fut=[];persist();render();return true}

/* ---- on the plan: dashed outline, grip tag, ✥ handle when it's in play ---- */
function gShown(){return !SUM&&!BLD&&VW.md!=='p'&&VW.lv!=='f'&&!GE}
function drawGroups(k){gDim();if(!gShown()||!P.groups||!P.groups.length)return '';var lv=cv(),selIt=byU(sel),h='';
 GR().forEach(function(g){var ms=gMem(g.id).filter(function(m){return isC(m)===lv});if(!ms.length)return;var bb=gBox(ms),mg=Math.max(.6,10*k),x0=bb.x-mg,y0=bb.y-mg,x1=bb.x+bb.w+mg,y1=bb.y+bb.d+mg,col=g.col,
   act=selG===g.id||(selIt&&selIt.g===g.id)||gAdd===g.id,on=selG===g.id||gAdd===g.id,mem='';
  // the outline and tag only show while the group is in play: one of its objects selected, or the group itself
  if(!act)return;
  ms.forEach(function(m){var b=ibox(m);mem+='<rect x="'+(b.x-.2)+'" y="'+(b.y-.2)+'" width="'+(b.w+.4)+'" height="'+(b.d+.4)+'" rx=".3" fill="'+gTint(col)+'" stroke="'+col+'" stroke-width="'+(1.6*k)+'"/>'});
  var t=g.n,th=24*k,tw=(t.length*7+40)*k,tx=x0,ty=y0-th-4*k,dots='';
  for(var i=0;i<3;i++)for(var j=0;j<2;j++)dots+='<circle cx="'+(tx+(11+j*5)*k)+'" cy="'+(ty+(7+i*5)*k)+'" r="'+(1.3*k)+'" fill="#fff"/>';
  h+='<g class="grp'+(on?' on':'')+(gAdd===g.id?' ants':'')+'" data-g="'+g.id+'" style="--ak:'+(11*k)+'px">'+
   '<rect class="gol" x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'" rx="'+Math.min(1.2,mg*1.5)+'" fill="none" stroke="'+col+'" stroke-width="'+((act?2.2:1.4)*k)+'" stroke-dasharray="'+(7*k)+' '+(4*k)+'" pointer-events="none"/>'+
   '<g class="gmem2" pointer-events="none">'+mem+'</g>'+
   '<g class="gtag" data-gm="'+g.id+'"><title>Drag to move '+esc(g.n)+'</title><rect x="'+tx+'" y="'+ty+'" width="'+tw+'" height="'+th+'" rx="'+(12*k)+'" fill="'+col+'"/>'+dots+'<text x="'+(tx+24*k)+'" y="'+(ty+16.5*k)+'" font-size="'+(12.5*k)+'" font-weight="700" fill="#fff">'+esc(t)+'</text></g>';
  if(act){var r=16*k,cx=x1,cy=y0;if(tx+tw+r+6*k>x1-r){cx=Math.max(x1,tx+tw+r+6*k);cy=ty+th/2}h+='<g class="gmv" data-gm="'+g.id+'"><title>Drag to move '+esc(g.n)+'</title><circle cx="'+cx+'" cy="'+cy+'" r="'+(r+3*k)+'" fill="#fff"/><circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="'+col+'"/><g transform="translate('+(cx-9*k)+' '+(cy-9*k)+') scale('+(18*k/24)+')" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">'+GMV+'</g></g>';
   var lab='Drag to move '+g.n,lw=(lab.length*6.6+20)*k;h+='<g class="gtip" pointer-events="none"><rect x="'+(cx-lw/2)+'" y="'+(cy-r-32*k)+'" width="'+lw+'" height="'+(23*k)+'" rx="'+(7*k)+'" fill="#26251f"/><text x="'+cx+'" y="'+(cy-r-16*k)+'" text-anchor="middle" font-size="'+(12*k)+'" font-weight="600" fill="#fff">'+esc(lab)+'</text></g>'}
  h+='</g>'});return h+drawAddMode(k)}
/* ---- Add objects mode on the plan: a banner with Done, a ✓ / ＋ badge on every object, what can't join faded ---- */
var gHov=null;
function gDim(){var on=!!(gAdd&&gShown());if(!G.obj)return;Array.prototype.forEach.call(G.obj.children,function(el){var it=byU(el.dataset.u);el.classList.toggle('gdim',on&&!!it&&!canGroup(it));el.classList.toggle('gout',on&&!!it&&canGroup(it)&&it.g!==gAdd)});var st=document.querySelector('.stage');if(st)st.classList.toggle('gadding',on)}
// editing a group: wash out the floor outside its outline (the hole follows the group as it changes)
function drawGMask(k){var g=gBy(gAdd);if(!g||!gShown())return '';var lv=cv(),ms=gMem(g.id).filter(function(m){return isC(m)===lv});if(!ms.length)return '';var bb=gBox(ms),m=Math.max(.6,10*k),W=P.room.w,D=P.room.d,x0=bb.x-m,y0=bb.y-m,x1=bb.x+bb.w+m,y1=bb.y+bb.d+m,r=Math.min(1.2,m*1.5),E=0;
 return '<path class="gmask" fill-rule="evenodd" fill="rgba(240,238,232,.55)" pointer-events="none" d="M'+(-E)+' '+(-E)+'H'+(W+E)+'V'+(D+E)+'H'+(-E)+'Z M'+(x0+r)+' '+y0+'H'+(x1-r)+'Q'+x1+' '+y0+' '+x1+' '+(y0+r)+'V'+(y1-r)+'Q'+x1+' '+y1+' '+(x1-r)+' '+y1+'H'+(x0+r)+'Q'+x0+' '+y1+' '+x0+' '+(y1-r)+'V'+(y0+r)+'Q'+x0+' '+y0+' '+(x0+r)+' '+y0+'Z"/>'}
function drawAddMode(k){var g=gBy(gAdd);if(!g||!gShown())return '';var lv=cv(),col=g.col,h='';
 P.items.forEach(function(it){if(isC(it)!==lv||!canGroup(it))return;var b=ibox(it),mem=it.g===g.id,hv=gHov===it.u,r=10*k,cx=b.x+b.w/2,cy=b.y+b.d/2,pad=.25,ic,bf,ink;
  if(mem)h+='<rect x="'+(b.x-pad)+'" y="'+(b.y-pad)+'" width="'+(b.w+2*pad)+'" height="'+(b.d+2*pad)+'" rx=".35" fill="'+col+'26" stroke="'+(hv?'#b42336':col)+'" stroke-width="'+(2*k)+'"/>';
  else h+='<rect x="'+(b.x-pad)+'" y="'+(b.y-pad)+'" width="'+(b.w+2*pad)+'" height="'+(b.d+2*pad)+'" rx=".35" fill="'+(hv?col+'1a':'none')+'" stroke="'+(hv?col:'#8a867c')+'" stroke-width="'+((hv?2:1.4)*k)+'"'+(hv?'':' stroke-dasharray="'+(5*k)+' '+(3.5*k)+'"')+'/>';
  var tick='M'+(cx-4.5*k)+' '+cy+'l'+(3*k)+' '+(3*k)+'l'+(6*k)+' '+(-6.5*k),plus='M'+(cx-5*k)+' '+cy+'h'+(10*k)+'M'+cx+' '+(cy-5*k)+'v'+(10*k),cross='M'+(cx-4*k)+' '+(cy-4*k)+'l'+(8*k)+' '+(8*k)+'M'+(cx+4*k)+' '+(cy-4*k)+'l'+(-8*k)+' '+(8*k);
  if(mem){bf=hv?'#b42336':col;ink='#fff';ic=hv?cross:tick}else{bf=hv?col:'#fff';ink=hv?'#fff':col;ic=hv?tick:plus}
  h+='<circle cx="'+cx+'" cy="'+cy+'" r="'+(r+2*k)+'" fill="rgba(0,0,0,.12)"/><circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="'+bf+'" stroke="'+(bf==='#fff'?col:'#fff')+'" stroke-width="'+(1.8*k)+'"/><path d="'+ic+'" stroke="'+ink+'" stroke-width="'+(2.4*k)+'" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
  if(hv){var t=mem?'Tap to take out':'Tap to add',tw=(t.length*6.6+18)*k;h+='<rect x="'+(cx-tw/2)+'" y="'+(cy-r-30*k)+'" width="'+tw+'" height="'+(22*k)+'" rx="'+(6*k)+'" fill="#26251f"/><text x="'+cx+'" y="'+(cy-r-15*k)+'" text-anchor="middle" font-size="'+(11.5*k)+'" font-weight="600" fill="#fff">'+t+'</text>'}});
 return '<g class="gaddl" pointer-events="none">'+h+'</g>'}
// while editing a group, a strip in the library says that what you drag in joins it
function gLibJoin(){var hd=$('#libhd'),j=$('#libjoin'),g=gBy(gAdd),on=!!(g&&gShown()&&!EX.on&&hd&&!hd.hidden);if(!on){if(j)j.remove();return}
 if(!j){j=document.createElement('div');j.id='libjoin';j.className='libjoin';hd.appendChild(j)}j.style.background=g.col;j.innerHTML=edSV(EDI.pen,15)+'<span>Anything you drag in joins <b>'+esc(g.n)+'</b></span>'}
function gBanner(){gLibJoin();var st=document.querySelector('.stage');if(!st)return;var b=$('#gbanner'),g=gBy(gAdd),on=!!(g&&gShown()&&!EX.on);
 if(!b){if(!on)return;b=document.createElement('div');b.id='gbanner';st.appendChild(b)}
 if(on){var key=g.id+'|'+g.n+'|'+g.col;if(b.dataset.k!==key){b.dataset.k=key;b.style.background=g.col;b.innerHTML='<i class="dot"></i><span>Editing <b>'+esc(g.n)+'</b><small title="Tap objects on the plan to add or take them out, or drag new ones in from the left">Tap or drag objects in</small></span><button type="button" class="b2"'+(tok?'':' disabled title="Sign in to save custom groups"')+'>'+edSV(EDI.fd)+'<em>Save as custom group</em></button><button type="button" class="bd" style="color:'+g.col+'">Done</button>';b.querySelector('.bd').onclick=function(){gAdd=null;gHov=null;gNoteOpen=false;render()};b.querySelector('.b2').onclick=function(){gSaveDlg(g.id)}}
  var vb=$('#vbar'),r0=st.getBoundingClientRect(),rv=vb?vb.getBoundingClientRect():null;b.style.top=((rv&&rv.height?rv.bottom-r0.top:56)+10)+'px'}
 if(on&&!b.classList.contains('in'))requestAnimationFrame(function(){b.classList.add('in')});if(!on){b.classList.remove('in');gHov=null}}
function gWire(el){sv.addEventListener('pointermove',function(e){if(!gAdd||drag||gdrag||pan||e.pointerType==='touch')return;var o=e.target.closest&&e.target.closest('g.obj'),u=o?o.dataset.u:null,it=u&&byU(u);if(it&&(!canGroup(it)||isC(it)!==cv()))u=null;if(u!==gHov){gHov=u;G.grp.innerHTML=drawGroups(1/scale())}});
 sv.addEventListener('pointerleave',function(){if(gHov){gHov=null;G.grp.innerHTML=drawGroups(1/scale())}});
el.addEventListener('pointerdown',function(e){var t=e.target.closest('[data-gm]');if(!t)return;e.stopPropagation();gStart(e,t.dataset.gm,null)});
 el.addEventListener('pointerover',function(e){var t=e.target.closest('[data-gm]');if(t&&!gdrag)t.closest('.grp').classList.add('hov')});
 el.addEventListener('pointerout',function(e){var t=e.target.closest('[data-gm]');if(t&&!gdrag)t.closest('.grp').classList.remove('hov')})}

/* ---- moving the whole group ---- */
function gStart(e,id,tapU){if(!gBy(id))return;gdrag={id:id,tapU:tapU,sx:e.clientX,sy:e.clientY,p0:toFt(e),moved:false,dx:0,dy:0};try{sv.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault()}
function gMove(e){var d=gdrag;if(!d.moved&&Math.hypot(e.clientX-d.sx,e.clientY-d.sy)<4)return;var ms=gMem(d.id);if(!ms.length)return;
 if(!d.moved){d.base=gHere(ms);d.bb=gBoxP(ms,d.base);var ge=G.grp&&G.grp.querySelector('.grp[data-g="'+d.id+'"]');if(ge)ge.classList.add('hov','drg')}d.moved=true;
 var p=toFt(e),W=P.room.w,D=P.room.d,dx=Math.round((p.x-d.p0.x)*2)/2,dy=Math.round((p.y-d.p0.y)*2)/2;
 dx=Math.max(-d.bb.x,Math.min(W-d.bb.x-d.bb.w,dx));dy=Math.max(-d.bb.y,Math.min(D-d.bb.y-d.bb.d,dy));d.dx=dx;d.dy=dy;
 var fit=gFits(ms,gShift(ms,d.base,dx,dy));
 ms.forEach(function(m){var el=G.obj.querySelector('[data-u="'+m.u+'"]');if(!el)return;var q=d.base[m.u];el.classList.add('drag');el.style.transform='translate('+(q.x+dx)+'px,'+(q.y+dy)+'px)';el.style.opacity=fit?1:.55});
 var ge=G.grp&&G.grp.querySelector('.grp[data-g="'+d.id+'"]');if(ge){ge.setAttribute('transform','translate('+dx+' '+dy+')');ge.classList.toggle('nofit',!fit)}}
function gUp(){var d=gdrag;gdrag=null;var ms=gMem(d.id);ms.forEach(function(m){var el=G.obj.querySelector('[data-u="'+m.u+'"]');if(el){el.classList.remove('drag');el.style.opacity=''}});
 if(!d.moved){if(d.tapU){sel=d.tapU;selG=null}else gSel(d.id);selO=null;render();return}
 if(!sel||!byU(sel)||byU(sel).g!==d.id)gSel(d.id);
 if(!d.dx&&!d.dy){render();return}
 var before=snapP(),pos=gShift(ms,d.base,d.dx,d.dy);if(!gFits(ms,pos))pos=gNear(ms,d.base,d.dx,d.dy,8);
 if(!pos){gFail(d.id,gShift(ms,d.base,d.dx,d.dy));render();return}gApply(ms,pos);gCommit(before)}

/* ---- group actions ---- */
function gCreate(it){if(!canGroup(it))return;push();var g=gMake();it.g=g.id;gSel(g.id);gAdd=g.id;gRen=true;persist();render();var i=$('#g-name');if(i){i.focus();i.select()}}
function gJoin(it,id){var g=gBy(id);if(!g||!canGroup(it))return;push();it.g=id;persist();render();toast('Added to '+g.n)}
function gLeave(it){var g=gOf(it);if(!g)return;push();delete it.g;persist();render();toast('Took it out of '+g.n)}
function gRename(id,v){var g=gBy(id);v=(v||'').trim();if(!g||!v||v===g.n)return;push();g.n=v;persist()}
// tap-to-add mode: tapping an object puts it in (or takes it out of) this group
function gTap(it){var g=gBy(gAdd);if(!g)return false;if(!canGroup(it)){toast('Safety items stay out of groups so they can stay where safety needs them');return true}
 push();if(it.g===g.id){delete it.g;toast('Took '+defOf(it).n+' out of '+g.n)}else{var was=gOf(it);it.g=g.id;toast(was?'Moved '+defOf(it).n+' from '+was.n+' to '+g.n:'Added '+defOf(it).n+' to '+g.n)}persist();render();return true}
// turn the whole arrangement a quarter turn about its middle
function gTurn(id,dir){var ms=gMem(id);if(!ms.length)return;var bb=gBox(ms),cx=bb.x+bb.w/2,cy=bb.y+bb.d/2,pos={};
 ms.forEach(function(m){var m0=dims(m,m.rot),mx=m.x+m0.w/2,my=m.y+m0.d/2,nx=dir>0?cx-(my-cy):cx+(my-cy),ny=dir>0?cy+(mx-cx):cy-(mx-cx),nr=(m.rot+dir+4)%4,m1=dims(m,nr);
  pos[m.u]={x:Math.round((nx-m1.w/2)*2)/2,y:Math.round((ny-m1.d/2)*2)/2,rot:nr}});
 var before=snapP(),p=gFits(ms,pos)?pos:gNear(ms,pos,0,0,10);if(!p){gFail(id,pos,'Couldn\'t turn');return}gApply(ms,p);gCommit(before,'There isn\'t room to turn the whole group here')}
// a copy of the whole set beside it, as a new group
function gDup(id){var g=gBy(id),ms=gMem(id);if(!g||!ms.length)return;var before=snapP(),uid0=P.uid,gid0=P.gid,ng=gMake(g.n),cps=ms.map(function(m){var n=JSON.parse(JSON.stringify(m));n.u=newU();n.n=P.uid;delete n.pin;n.placed=1;n.g=ng.id;return n}),
  base=gHere(cps),bb=gBox(ms),p=null,tries=[[bb.w+1,0],[0,bb.d+1],[-(bb.w+1),0],[0,-(bb.d+1)]];
 for(var i=0;i<tries.length&&!p;i++)p=gNear(cps,base,tries[i][0],tries[i][1],4);if(!p)p=gNear(cps,base,0,0,Math.max(P.room.w,P.room.d));
 if(!p){P.groups=GR().filter(function(x){return x!==ng});P.uid=uid0;P.gid=gid0;toast('No free spot nearby for a copy of the group');return}
 gApply(cps,p);cps.forEach(function(c){P.items.push(c)});gSel(ng.id);if(gCommit(before,'No free spot nearby for a copy of the group'))toast('Made '+ng.n)}

/* ---- side panel ---- */
function gMemChips(ms,x){var by={},order=[];ms.forEach(function(m){var n=defOf(m).n;if(!by[n]){by[n]=[];order.push(n)}by[n].push(m)});
 return order.map(function(n){var l=by[n];return x?l.map(function(m){return '<span>'+esc(n)+'<button class="gx" data-u="'+m.u+'" aria-label="Take '+esc(n)+' out">✕</button></span>'}).join(''):'<span>'+esc(n)+(l.length>1?' ×'+l.length:'')+'</span>'}).join('')}
function groupBox(it){if(!canGroup(it))return '';var g=gOf(it),c=defOf(it);
 if(!g)return '<div class="gsec"><div class="gtop"><b>Group</b><span>Not in a group</span></div><select class="gpick" id="o-grp" aria-label="Add to a group"><option value="" selected>Add to a group…</option>'+
  GR().map(function(x){return '<option value="'+x.id+'">'+esc(x.n)+' · '+gCount(gMem(x.id).length)+'</option>'}).join('')+'<option value="+">＋ Create a group with this</option></select></div>';
 return '<div class="gsec"><div class="gtop"><b><i class="gd" style="background:'+g.col+'"></i>'+esc(g.n)+'</b><span>'+gCount(gMem(g.id).length)+'</span></div>'+
  '<div class="sbtns"><button class="sb" id="o-gsel">Select group</button><button class="sb" id="o-gleave">Leave group</button></div>'+
  '<div class="ghint">Dragging the '+esc(c.n.toLowerCase())+' moves just it. To move the whole group, drag the round <i class="gmvi" style="background:'+g.col+'"><svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'+GMV+'</svg></i> handle or the '+esc(g.n)+' tag on the plan'+(TOUCH?'':' (or hold Alt while you drag)')+'.</div></div>'}
function groupBoxWire(it){var s=$('#o-grp');if(s)s.onchange=function(){var v=s.value;if(v==='+')gCreate(it);else if(v)gJoin(it,v)};
 var a=$('#o-gsel');if(a)a.onclick=function(){gSel(it.g);render()};var b=$('#o-gleave');if(b)b.onclick=function(){gLeave(it)}}
// one editing panel shared by the plan ("Edit group") and the library group editor, so both look and work the same
function edSV(p,w){return '<svg width="'+(w||16)+'" height="'+(w||16)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>'}
var EDI={pen:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',fd:'<path d="M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M7 3v5h8V3"/><rect x="7" y="13" width="10" height="8" rx="1"/>',ck:'<path d="m5 12 5 5 9-10"/>',x:'<path d="M18 6 6 18M6 6l12 12"/>',
 rl:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',rr:'<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',dup:'<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h9"/>',del:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'};
var EDCOL=['#2f9e6a','#7c5cd6','#e0701f','#2f7de1','#c2417a','#a16207','#0f766e','#475569'];
// pieces as a set (relative to their top-left), for the size / cost / power rows
function edSetOf(ms,col){var x0=1e9,y0=1e9,defs={};ms.forEach(function(m){x0=Math.min(x0,m.x);y0=Math.min(y0,m.y);defs[m.r]=defOf(m)});return {n:'',col:col,p:ms.map(function(m){return [m.r,m.x-x0,m.y-y0,m.rot||0]}),defs:defs}}
function edPanel(o){var col=o.col,ms=o.ms,S=edSetOf(ms,col),dm=setDims(S),row=function(k,v){return '<div class="srw"><span>'+k+'</span><b>'+v+'</b></div>'},cost=setCost(S);
 var name=o.ren?'<span class="gname2 ed" style="border-color:'+col+';color:'+col+'"><i class="gd" style="background:'+col+'"></i><input id="ed-nin" value="'+esc(o.name)+'" maxlength="80" aria-label="Group name"><span class="ok">↵</span></span>'
  :'<button class="gname2" id="ed-name" style="background:'+gTint(col)+';color:'+col+'" title="Rename"><i class="gd" style="background:'+col+'"></i><span class="gnt">'+esc(o.name)+'</span><span class="pen">'+edSV(EDI.pen,13)+'</span></button>';
 return '<div class="card sel gcard edp" style="--c:'+col+'"><span class="lab">'+o.lab+'</span><div class="gtopc">'+name+'<span class="muted">'+gCount(ms.length)+'</span></div><p class="gnw" id="ed-warn"'+(o.warn?'':' hidden')+'>'+esc(o.warn||'')+'</p>'+
  '<div class="edcols"><span>Colour</span>'+EDCOL.map(function(c){return '<button type="button" class="'+(c===col?'on':'')+'" data-c="'+c+'" style="background:'+c+'" aria-label="Colour '+c+'"></button>'}).join('')+'</div>'+
  '<div class="srows">'+row('Needs',ms.length?'about '+fmt(Math.ceil(dm.W))+' × '+fmt(Math.ceil(dm.D))+' ft':'—')+(cost?row('Cost',cost):'')+row('Power',setPow(S))+'</div>'+
  '<div class="sbtns"><span class="sgrp"><button class="sb" id="ed-rl">'+edSV(EDI.rl)+'Turn left</button><button class="sb" id="ed-rr">'+edSV(EDI.rr)+'Turn right</button></span></div>'+
  (o.dup?'<div class="sbtns"><button class="sb" id="ed-dup">'+edSV(EDI.dup)+'Duplicate</button><button class="sb red" id="ed-del">'+edSV(EDI.del)+'Delete group</button></div>':'')+
  '<button type="button" class="edprim" id="ed-prim"'+(o.primOff?' disabled title="'+esc(o.primOff)+'"':'')+'>'+edSV(o.prim[1],17)+o.prim[0]+'</button>'+
  (o.sec?'<button type="button" class="edsec" id="ed-sec"'+(o.secOff?' disabled title="'+esc(o.secOff)+'"':'')+'>'+edSV(o.sec[1],17)+o.sec[0]+'</button>':'')+
  (o.extra||'')+'<p class="ghint">'+o.hint+'</p>'+
  (o.noteOpen||o.note?'<label class="gfl">Note<textarea id="ed-note" rows="2" maxlength="400" placeholder="What it\'s for, anything to add separately">'+esc(o.note||'')+'</textarea></label>':'<button type="button" class="lnk ednote" id="ed-addnote">＋ Add a note</button>')+
  '<div class="ssub">In this group</div><div class="spl">'+(ms.length?ms.map(function(m){var c=defOf(m),cc=((CATS.filter(function(x){return x[0]===c.c})[0])||[])[1]||'#8a867c';return '<div class="r"><span class="th">'+libArt(c,cc)+'</span><button class="nm" data-u="'+m.u+'" title="Select just this one">'+esc(c.n)+'</button><button class="x" data-u="'+m.u+'" title="'+esc(o.xTip)+'" aria-label="'+esc(o.xTip)+': '+esc(c.n)+'">'+edSV(EDI.x,14)+'</button></div>'}).join(''):'<p class="muted">Nothing in it yet. Drag objects in from the left.</p>')+'</div></div>'}
// h: {name(v), col(c), turn(dir), dup, del, prim, sec, note(v), noteOpen, x(u), pick(u), renOn, renOff}
function edWire(h){var on=function(s,f){var e=$(s);if(e&&f)e.onclick=f};on('#ed-rl',function(){h.turn(-1)});on('#ed-rr',function(){h.turn(1)});on('#ed-dup',h.dup);on('#ed-del',h.del);on('#ed-prim',h.prim);on('#ed-sec',h.sec);
 on('#ed-name',function(){h.renOn();var i=$('#ed-nin');if(i){i.focus();i.select()}});on('#ed-addnote',function(){h.noteOpen();var t=$('#ed-note');if(t)t.focus()});
 document.querySelectorAll('#side .edcols button').forEach(function(b){b.onclick=function(){h.col(b.dataset.c)}});
 document.querySelectorAll('#side .edp .spl .x').forEach(function(b){b.onclick=function(){h.x(b.dataset.u)}});document.querySelectorAll('#side .edp .spl .nm').forEach(function(b){b.onclick=function(){h.pick(b.dataset.u)}});
 var t=$('#ed-note');if(t)t.oninput=function(){h.note(t.value)};
 var i=$('#ed-nin');if(i){var done=function(){if(!i.isConnected)return;h.name(i.value);h.renOff()};i.onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();done()}if(e.key==='Escape'){e.preventDefault();e.stopPropagation();h.renOff(true)}};i.onblur=done;if(h.nameInput)i.oninput=function(){h.nameInput(i.value)}}}

var gNoteOpen=false;
function groupCard(){var g=gBy(selG);if(!g)return '';var ms=gMem(g.id),editing=gAdd===g.id;
 if(editing)return edPanel({lab:'Editing group',name:g.n,col:g.col,ms:ms,ren:gRen,dup:true,prim:['Done editing',EDI.ck],sec:['Save as custom group',EDI.fd],secOff:tok?'':'Sign in to save custom groups',
  hint:'Tap objects on the plan to add or take them out, or drag new ones in from the left.',note:g.no,noteOpen:gNoteOpen,xTip:'Take it out of the group (it stays on the plan)'});
 var pen=edSV(EDI.pen,13),name=gRen?'<span class="gname2 ed" style="border-color:'+g.col+';color:'+g.col+'"><i class="gd" style="background:'+g.col+'"></i><input id="g-name" value="'+esc(g.n)+'" maxlength="40" aria-label="Group name"><span class="ok">↵</span></span>'
   :'<button class="gname2" id="g-ren" style="background:'+gTint(g.col)+';color:'+g.col+'" title="Rename"><i class="gd" style="background:'+g.col+'"></i><span class="gnt">'+esc(g.n)+'</span><span class="pen">'+pen+'</span></button>';
 return '<div class="card sel gcard" style="--c:'+g.col+'"><span class="lab">Selected group</span><div class="gtopc">'+name+'<span class="muted">'+gCount(ms.length)+'</span></div>'+
  '<div class="sbtns"><span class="sgrp"><button class="sb" id="g-rl">'+edSV(EDI.rl)+'Turn left</button><button class="sb" id="g-rr">'+edSV(EDI.rr)+'Turn right</button></span></div>'+
  '<div class="sbtns"><button class="sb" id="g-dup">'+edSV(EDI.dup)+'Duplicate</button><button class="sb red" id="g-del">'+edSV(EDI.del)+'Delete group</button></div>'+
  '<button type="button" class="edprim" id="g-addm">'+edSV(EDI.pen,17)+'Edit group</button>'+'<button type="button" class="edsec" id="g-save"'+(tok?'':' disabled title="Sign in to save custom groups"')+'>'+edSV(EDI.fd,17)+'Save as custom group</button>'+
  '<div class="ghint">Drag any of them to move the whole group. Edit group lets you add or take out objects, from the plan or the library.</div>'+
  '<div class="ssub">In this group</div><div class="spl">'+ms.map(function(m){var c=defOf(m),cc=((CATS.filter(function(x){return x[0]===c.c})[0])||[])[1]||'#8a867c';return '<div class="r"><span class="th">'+libArt(c,cc)+'</span><button class="nm" data-u="'+m.u+'" title="Select just this one">'+esc(c.n)+'</button><button class="x" data-u="'+m.u+'" title="Take it out of the group (it stays on the plan)" aria-label="Take '+esc(c.n)+' out of the group">'+edSV(EDI.x,14)+'</button></div>'}).join('')+'</div></div>'}
function gDelete(id){var g=gBy(id),ms=gMem(id);if(!g)return;var d=$('#d-gdel');if(!d){d=document.createElement('dialog');d.id='d-gdel';d.className='cfm';document.body.appendChild(d)}
 var by={},order=[];ms.forEach(function(m){var n=defOf(m).n.replace(/\s*\(.*\)$/,'');if(!by[n]){by[n]=0;order.push(n)}by[n]++});
 d.innerHTML='<h3>Delete the '+esc(g.n)+' group?</h3><p>This removes the group and all '+gCount(ms.length)+' in it from the plan.</p><div class="lst">'+esc(order.map(function(n){return by[n]>1?by[n]+' × '+n:n}).join(', '))+'</div><div class="bt"><button id="gd-no">Cancel</button><button class="dz" id="gd-yes">Delete group and '+gCount(ms.length)+'</button></div>';
 $('#gd-no').onclick=function(){d.close()};$('#gd-yes').onclick=function(){d.close();var before=snapP(),set={};ms.forEach(function(m){set[m.u]=1});P.items=P.items.filter(function(i){return !set[i.u]});P.groups=GR().filter(function(x){return x.id!==id});selG=null;gAdd=null;gRen=false;if(sel&&set[sel])sel=null;relayout({nogrow:true});hist.push(before);if(hist.length>60)hist.shift();fut=[];persist();render();toast('Deleted '+g.n+' and its '+gCount(ms.length))};
 d.showModal()}
function gOut(g,u){var it=byU(u);if(!it)return;push();delete it.g;persist();render();toast('Took '+defOf(it).n+' out of '+g.n)}
function groupCardWire(){var g=gBy(selG);if(!g)return;var id=g.id,on=function(s,f){var e=$(s);if(e)e.onclick=f};
 if(gAdd===id){edWire({turn:function(d){gTurn(id,d)},dup:function(){gDup(id)},del:function(){gDelete(id)},prim:function(){gAdd=null;gHov=null;gNoteOpen=false;render()},sec:function(){gSaveDlg(id)},
   col:function(c){push();g.col=c;persist();render()},renOn:function(){gRen=true;render()},renOff:function(){gRen=false;render()},name:function(v){gRename(id,v)},
   note:function(v){g.no=v.slice(0,400);persist()},noteOpen:function(){gNoteOpen=true;render()},x:function(u){gOut(g,u)},pick:function(u){sel=u;selG=null;gAdd=null;render()}});return}
 on('#g-rl',function(){gTurn(id,-1)});on('#g-rr',function(){gTurn(id,1)});on('#g-save',function(){gSaveDlg(id)});on('#g-dup',function(){gDup(id)});on('#g-del',function(){gDelete(id)});
 on('#g-ren',function(){gRen=true;render();var i=$('#g-name');if(i){i.focus();i.select()}});on('#g-addm',function(){gAdd=id;gNoteOpen=false;if(LIBT==='s'){LIBT='o';try{localStorage.setItem('sp-libt','o')}catch(_){}renderLib()}render()});
 document.querySelectorAll('#side .gcard .spl .nm').forEach(function(b){b.onclick=function(){sel=b.dataset.u;selG=null;gAdd=null;render()}});
 document.querySelectorAll('#side .gcard .spl .x').forEach(function(b){b.onclick=function(){gOut(g,b.dataset.u)}});
 var i=$('#g-name');if(i){var done=function(){if(!gRen)return;gRen=false;gRename(id,i.value);render()};i.onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();done()}if(e.key==='Escape'){e.preventDefault();e.stopPropagation();gRen=false;render()}};i.onblur=done}}
// save a group on the plan straight to Custom groups: just a name to confirm
function gSaveDlg(id){var g=gBy(id),ms=gMem(id);if(!g||!ms.length)return;if(!tok){toast('Sign in to save custom groups');return}var d=$('#d-gsave');if(!d){d=document.createElement('dialog');d.id='d-gsave';d.className='cfm';document.body.appendChild(d)}
 var nm=geFree(g.n);d.innerHTML='<h3>Save as custom group</h3><p>Adds '+esc(g.n)+', arranged as it is now, to Custom groups in the Groups tab for everyone. Your plan doesn\'t change.</p><label class="gfl" style="margin:12px 0 4px">Name<input id="gs-n" maxlength="80" value="'+esc(nm)+'"></label><p class="gnw" id="gs-w" hidden></p><div class="bt" style="margin-top:14px"><button id="gs-no">Cancel</button><button class="ok2" id="gs-yes" style="background:'+g.col+';border-color:'+g.col+';color:#fff">'+edSV(EDI.fd)+' Save</button></div>';
 var inp=$('#gs-n'),w=$('#gs-w'),yes=$('#gs-yes'),chk=function(){var c=geClash(inp.value,true);w.hidden=!c;w.textContent=c?'There\'s already a group called "'+c.n+'".':'';yes.disabled=!!c||!inp.value.trim();return !c};inp.oninput=chk;chk();
 $('#gs-no').onclick=function(){d.close()};
 yes.onclick=function(){if(!chk())return;var S=edSetOf(gMem(id),g.col),defs={};S.p.forEach(function(q){var c=S.defs[q[0]];if(c&&(!BY[q[0]]||MINE[q[0]]||EDITED[q[0]]||!LIB[q[0]]))defs[q[0]]=c});yes.disabled=true;
  api('POST','/api/sets',{name:inp.value.trim(),data:{col:g.col,no:g.no||'',p:S.p,defs:defs}}).then(function(){d.close();return loadSets()}).then(function(){renderLib();toast('Saved '+inp.value.trim()+' to Custom groups')}).catch(function(e){yes.disabled=false;w.hidden=false;w.textContent=e.message})};
 d.showModal();inp.focus();inp.select()}
// "What's where": the groups as tiles, or the manage list
// only the groups with something on the level being shown (a ground group doesn't list on Ceiling or Lights)
function groupsCard(){if(VW.lv==='f')return '';var lv=cv(),gs=GR().filter(function(g){return gMem(g.id).some(function(m){return isC(m)===lv})});if(!gs.length)return '';
 return '<div class="card"><span class="lab">Object groups</span>'+gs.map(function(g){var n=gMem(g.id).length;return '<button class="wg" data-g="'+g.id+'"><i class="gd" style="background:'+g.col+'"></i><b>'+esc(g.n)+'</b><span>'+gCount(n)+'</span></button>'}).join('')+'</div>'}
function groupsWire(){document.querySelectorAll('#side .wg[data-g]').forEach(function(b){b.onclick=function(){gSel(b.dataset.g);render()}})}
