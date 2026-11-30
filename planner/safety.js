/* ================= Safety =================
   One table for every number the safety checks use, with where it comes from. Nothing else in the app
   should hard-code a safety distance: add a rule here and point items at it.
   Kinds of rule (see the plan in the project doc "Safety in Design mode"):
     clear  - space around an item that nothing may sit in; a fixed minimum under the editable clearance (phase 1)
     place  - where an item may go (exterior wall, floor surface, out of doorways)               (phase 2)
     apart  - item A not within n ft of item B unless a wall or barrier is between them        (phase 3)
     near   - item A needs a safety item B within n ft (placed automatically)                   (phase 4)
   Hard blocks: clear, place. Warnings with a fix: apart, near. */
var SAFE={
 spray:{k:'clear',n:3,t:'Spray booth clear space',why:'A spray or powder booth needs 3 ft clear on every side, free of storage and anything combustible, so it can be cleaned.',src:'Cal/OSHA 5446(h) · CFC 2404.3.3.5 · NFPA 33',note:'A booth may go against a wall only if that wall is 1-hour fire rated.'},
 elec:{k:'clear',n:3,t:'Electrical working space',why:'Electrical panels and disconnects need 36 in clear in front (at least 30 in wide, 6.5 ft high), with no storage in it.',src:'NEC 110.26 · OSHA 1910.303(g)'},
 appl:{k:'clear',n:2.5,t:'Appliance service space',why:'A water heater needs a level 30 × 30 in working space in front of its controls.',src:'CPC 508 · IMC 306.1'},
 oper:{k:'clear',n:3,t:'Operator space',why:'Someone stands here to run the machine and handle the work, out of the way of people walking past.',src:'Shop layout practice (OSHA 1910.22 / 1910.176 require clear working and walking space but set no number)'},
 feed:{k:'clear',n:3,t:'Stock feed space',why:'Boards come off this side of the machine; nobody should be walking or standing in their path.',src:'Shop layout practice'},
 kiln:{k:'clear',n:1.5,t:'Kiln heat clearance',why:'Kilns get hot on the outside. Makers ask for at least 12 in, ideally 18 in, to walls and anything combustible.',src:'Kiln manufacturer installation guides'},
 comp:{k:'clear',n:1,t:'Compressor cooling air',why:'Compressors need air moving around them to stay cool.',src:'Compressor manufacturer guides (12–18 in)'},
 cook:{k:'clear',n:3,t:'Cooking line aisle',why:'Room to work hot pots, fryers and oven doors safely.',src:'Commercial kitchen layout practice'},
 flam:{k:'clear',n:3,t:'Flammable storage access',why:'Keep 3 ft clear in front of flammable storage so the doors open fully and nothing piles up against it.',src:'OSHA 1910.106(d)(5)'},
 lift:{k:'clear',n:2,t:'Lift walk-around',why:'Room to walk all the way around a raised vehicle and reach the lift controls and arms.',src:'Lift manufacturer installation guides'},
 duct:{k:'place',t:'Outside wall',why:'Its exhaust has to be ducted outside, so it goes on an outside wall to keep the duct run short.',src:'NFPA 33 (spray) · maker install guides (lasers, kilns, plasma)'},
 dustc:{k:'place',t:'Outside wall',why:'A dust collector this size (over 500 CFM) belongs outdoors, or right at an outside wall with the indoor exceptions met.',src:'Cal/OSHA 8 CCR 4324(c) · NFPA 660 (was 664)'},
 hotfloor:{k:'place',t:'Non-combustible floor',why:'Sparks, spatter or heat land on the floor here, so it needs bare or sealed concrete, epoxy or tile, not wood, carpet, rubber, sport tile, turf or rink flooring.',src:'OSHA 1910.252(a)(2)(ii) · 1910.107(b)(3)'},
 door:{k:'place',t:'Doorway',why:'Nothing may stand in front of a door or in its swing.',src:'OSHA 1910.37 · CFC egress'},
 hotwork:{k:'apart',n:35,t:'Hot-work separation',why:'Welding and cutting sparks travel up to 35 ft. Keep anything combustible that far away, or put fire curtains or a wall between.',src:'OSHA 1910.252(a) · NFPA 51B'}
};
/* ---------- safety tags ----------
   Every rule reads an object's tags, never its id. Built-in items get their tags from the lists below; an object you make
   or edit (or one Claude adds later) carries its own in c.hz, set in the object editor. Category defaults are added on top. */
var STAG=[
 ['spark','e','Sparks, hot work','Welding, cutting or grinding'],['flame','e','Open flame',''],['heat','e','Hot surface',''],['dust','e','Combustible dust',''],
 ['vapor','e','Flammable vapor',''],['laser','e','Open laser beam',''],['fume','e','Fumes',''],['noise','e','Loud',''],['water','e','Water',''],
 ['comb','s','Combustible','Wood, fabric, dust, stored stock'],['flam','s','Flammable liquid',''],['veh','s','Vehicle with fuel',''],['elec','s','Electronics, screens',''],['quiet','s','Quiet space',''],
 ['weld','n','Welding or cutting','Counts toward welding ventilation'],['duct','n','Exhaust ducted outside','Has to sit at an outside wall'],['dustc','n','Large dust collector','Has to sit at an outside wall'],
 ['hotfloor','n','Non-combustible floor',''],['barrier','n','Stops sparks','Fire curtain or screen'],
 ['booth','k','3 ft all around (booth)',''],['oper','k','3 ft operator space in front',''],['feed','k','3 ft stock space behind',''],['kiln','k','1.5 ft heat clearance',''],
 ['comp','k','1 ft cooling air',''],['appl','k','2.5 ft service space in front',''],['cook','k','3 ft cooking aisle',''],['flamst','k','3 ft access in front',''],['lift','k','2 ft walk-around','']];
var STAGG={e:'Gives off',s:'Sensitive to',n:'Needs',k:'Safety minimum clearance'};
// role tag -> fixed minimum clearance [front, back, left, right] and the rule behind it
var ROLEK={booth:[[3,3,3,3],'spray'],oper:[[3,0,0,0],'oper'],feed:[[0,3,0,0],'feed'],kiln:[[1.5,1.5,1.5,1.5],'kiln'],comp:[[1,1,1,1],'comp'],appl:[[2.5,0,0,0],'appl'],cook:[[3,0,0,0],'cook'],flamst:[[3,0,0,0],'flam'],lift:[[2,2,2,2],'lift']};
var TAGS={},TG=function(ids,t){ids.split(' ').forEach(function(id){var a=TAGS[id]=TAGS[id]||[];t.split(',').forEach(function(x){if(a.indexOf(x)<0)a.push(x)})})};
TG('mf-spray mf-pcbooth','booth');
TG('mf-water1 mf-water2 mf-plasma1 mf-plasma2 mf-fiber mf-brake mf-shear mf-finger mf-roll mf-lathe mf-mill mf-hband mf-grind mf-table mf-pcoven m-weld2 w-tsawj w-band w-router w-miter w-jointer w-cnc w-lathe w-panel a-press a-tire','oper');
TG('w-tsaw w-planer','oper,feed');TG('cr-kiln1 cr-kiln2','kiln');TG('m-comp w-comp','comp');TG('s-heater','appl');
TG('kc-range kc-griddle kc-broiler kc-fryer kc-pizza kc-conv','cook');TG('s-flam','flamst');TG('a-lift2 a-lift4 a-scissor','lift');
TG('a-mig1 a-mig2 m-weld1 m-weld2 m-weld3 mf-plasma1 mf-plasma2 mf-grind mf-table','spark');
TG('a-mig1 a-mig2 m-weld1 m-weld2 m-weld3 mf-plasma1 mf-plasma2','weld');
TG('kc-range kc-griddle kc-broiler kc-pizza kr-gasrange','flame');
TG('cr-kiln1 cr-kiln2 mf-pcoven m-tunnel f-sauna kc-fryer kc-conv l-pizza m-dtf cc-irtube cc-unith','heat');
TG('w-tsaw w-tsawj w-band w-router w-miter w-jointer w-planer w-sander w-cnc w-lathe w-panel w-scroll w-drill w-dust w-cyclone m-mill mf-pcbooth','dust');
TG('mf-spray s-flam a-parts m-resin','vapor');TG('m-weld1 m-weld2 m-weld3 m-fiber','laser');
TG('m-laser1 m-laser2 m-laser3 mf-fiber mf-plasma1 mf-plasma2 a-mig1 a-mig2 m-weld1 m-weld2 m-weld3 m-bench m-resin m-dtf m-uvflat a-parts cr-kiln1 cr-kiln2 mf-pcoven m-tunnel mf-spray m-print3 kc-range kc-griddle kc-broiler kc-fryer kc-pizza','fume');
TG('mf-wpump mf-water2 mf-shear mf-brake m-comp w-comp w-dust w-cyclone w-planer w-tsaw w-tsawj w-cnc w-miter w-router mf-plasma1 mf-plasma2 mf-grind a-blast','noise');
TG('mf-water1 mf-water2 mf-chiller cr-wheel f-plunge','water');
// combustible: wood and stock, collected dust, booths full of overspray, fabric, the woodworking machines themselves (sawdust in and around them)
TG('w-lumber s-sheet w-dust w-cyclone mf-spray mf-pcbooth m-filament cr-quilt cr-sew cr-serger cr-cut s-pack s-pallet w-tsaw w-tsawj w-band w-router w-miter w-jointer w-planer w-sander w-cnc w-lathe w-panel w-scroll','comb');
TG('s-flam mf-spray a-parts','flam');TG('a-car a-pickup a-evbay a-lift2 a-lift4 a-moto r-truck','veh,flam');TG('r-office ht-row3 mu-booth mu-desk','quiet');
TG('m-laser1 m-laser2 m-laser3 mf-fiber mf-plasma1 mf-plasma2 mf-spray mf-pcbooth mf-pcoven cr-kiln1 cr-kiln2','duct');TG('w-dust w-cyclone','dustc');
TG('a-mig1 a-mig2 m-weld1 m-weld2 m-weld3 mf-plasma1 mf-plasma2 mf-grind mf-table cr-kiln1 cr-kiln2 mf-pcoven m-tunnel mf-spray mf-pcbooth','hotfloor');
TG('mf-curtain','barrier');
var TAGCAT={'Arcade & Gaming':['elec'],'Home Theater & Music':['elec','quiet'],'Bedroom':['quiet']};
var TAGC={};
function tagsOf(c){if(!c)return [];var own=Array.isArray(c.hz)?c.hz:null,key=(c.r||'')+'|'+(c.c||'')+'|'+(own?own.join(','):'~');var h=TAGC[key];if(h)return h;
 var a=(own||TAGS[c.r]||[]).slice();(TAGCAT[c.c]||[]).forEach(function(v){if(a.indexOf(v)<0)a.push(v)});return TAGC[key]=a}
function hasTag(c,t){return tagsOf(c).indexOf(t)>=0}
function hzOf(c){var a=tagsOf(c),g={};STAG.forEach(function(q){g[q[0]]=q[1]});return {e:a.filter(function(t){return g[t]==='e'}),s:a.filter(function(t){return g[t]==='s'})}}
/* library defaults never sit below the minimum */
Object.keys(BY).forEach(function(r){var o=BY[r];if(!o||o.z)return;var m=kMinOf(o);if(!m)return;var k=Array.isArray(o.k)?o.k:kFrom(o);o.k=k.map(function(v,i){return Math.max(v,m[i])});normObj(o)});
function kMinOf(c){var a=tagsOf(c),m=null;a.forEach(function(t){var q=ROLEK[t];if(!q)return;m=m||[0,0,0,0];for(var i=0;i<4;i++)m[i]=Math.max(m[i],q[0][i])});return m}
function kMinRules(c){var seen={},o=[];tagsOf(c).forEach(function(t){var q=ROLEK[t];if(q&&!seen[q[1]]&&SAFE[q[1]]){seen[q[1]]=1;o.push(SAFE[q[1]])}});return o}
var KCLAMP=typeof WeakMap!=='undefined'?new WeakMap():null;
function kSafe(c,k){var m=kMinOf(c);if(!m)return k;if(!(k[0]<m[0]||k[1]<m[1]||k[2]<m[2]||k[3]<m[3]))return k;
 var e=KCLAMP&&KCLAMP.get(k);if(e)return e;var v=k.map(function(x,i){return Math.max(x,m[i])});if(KCLAMP)KCLAMP.set(k,v);return v}
// "front 3 ft", "3 ft all around"
function kMinTxt(c){var m=kMinOf(c);if(!m)return '';var n=['front','back','left','right'];if(m[0]&&m[0]===m[1]&&m[1]===m[2]&&m[2]===m[3])return fmt(m[0])+' ft all around';return m.map(function(v,i){return v?n[i]+' '+fmt(v)+' ft':''}).filter(Boolean).join(', ')}
// raw clearance of a placed object below its minimum (saved before the minimums existed)?
function belowMin(it){var c=defOf0(it),m=kMinOf(c);if(!m)return false;var k=it.k||(Array.isArray(c.k)?c.k:kFrom(c));return k.some(function(v,i){return v<m[i]-1e-9})}
// bring an opened layout up to the safety minimums: write the raised values and re-fit anything that now clashes
function safetyLift(say){if(!P||!P.items)return 0;var n=0;P.items.forEach(function(it){if(!belowMin(it))return;n++;var c=defOf0(it),m=kMinOf(c);if(it.k)it.k=it.k.map(function(v,i){return Math.max(v,m[i])});
  if(P.defs&&P.defs[it.r]&&Array.isArray(P.defs[it.r].k))P.defs[it.r].k=P.defs[it.r].k.map(function(v,i){return Math.max(v,m[i])})});
 var pv=P.items.filter(function(it){return !!itPlaceRule(it)}).length;n+=pv;if(!n)return 0;relayout({nogrow:true});persist();if(say)toast(n+' object'+(n>1?'s were':' was')+' moved or given more clearance to meet safety rules');return n}
var SHIELD='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 4 6v6c0 4.5 3.4 8.2 8 9 4.6-.8 8-4.5 8-9V6z"/><path d="m9 12 2 2 4-4"/></svg>';
// the "why" under a clearance editor: which sides are locked and the rule behind them
function kMinNote(c){var R=kMinRules(c);if(!R.length)return '';return '<div class="kmnote">'+SHIELD+'<div><b>Safety minimum: '+esc(kMinTxt(c))+'</b>'+R.map(function(r){return '<small>'+esc(r.why)+(r.note?' '+esc(r.note):'')+' <i>'+esc(r.src)+'</i></small>'}).join('')+'</div></div>'}
// typing a value under the minimum snaps it back up and points at the reason
function kMinWire(d){d.querySelectorAll('input[data-min]').forEach(function(x){x.addEventListener('change',function(){var v=parseFloat(x.value),m=+x.dataset.min;if(!(v>=m-1e-9)){x.value=fmt(m);x.classList.add('kbump');var n=d.querySelector('.kmnote');if(n){n.classList.remove('kflash');void n.offsetWidth;n.classList.add('kflash')}setTimeout(function(){x.classList.remove('kbump')},900)}})})}

/* ---------- placement rules (phase 2): hard blocks, checked wherever an object is placed ---------- */
var PLACET=['duct','dustc','hotfloor'];
var BADFLOOR={wood:1,carpet:1,rubber:1,sport:1,turf:1,rink:1};
// near an outside wall: the object's clear zone (or body) reaches the building's edge
function onExt(b,cc){var z=cc||b,W=P.room.w,D=P.room.d,T=.75;return z.x<=T||z.y<=T||z.x+z.w>=W-T||z.y+z.d>=D-T}
function onBadFloor(b){var a=P.floors||[];for(var i=0;i<a.length;i++)if(BADFLOOR[a[i].m]&&hit(b,a[i]))return a[i];return null}
// the first placement rule this spot breaks, or null
function placeRule(c,b,cc){if(!c||c.ceiling)return null;var R=tagsOf(c).filter(function(t){return PLACET.indexOf(t)>=0});if(!R.length)return null;for(var i=0;i<R.length;i++){var r=R[i];
  if((r==='duct'||r==='dustc')&&!onExt(b,cc))return SAFE[r];if(r==='hotfloor'&&onBadFloor(b))return SAFE[r]}return null}
function itPlaceRule(it){var c=defOf(it);if(!c||c.ceiling)return null;var b=ibox(it);return placeRule(c,b,clr(c,b,it.rot))}
function placeMsg(c,r){return c.n+': '+(r===SAFE.duct||r===SAFE.dustc?'needs an outside wall':r===SAFE.hotfloor?'can\'t sit on that flooring':'not allowed there')+'. '+r.why}
function placeRules(c){return tagsOf(c).filter(function(t){return PLACET.indexOf(t)>=0}).map(function(r){return SAFE[r]})}
// the Safety section of the object editor: tick what the object gives off, what it's sensitive to and what it needs.
// The rules (minimum clearance, placement, separation, ventilation) follow from these, so a new object gets them too.
function hzPick(on){var g={};STAG.forEach(function(q){(g[q[1]]=g[q[1]]||[]).push(q)});
 return '<div class="hzpick">'+['e','s','n','k'].map(function(k){return '<div class="hzg"><b>'+STAGG[k]+'</b><div class="tgs">'+g[k].map(function(q){return '<label class="tg"'+(q[3]?' title="'+esc(q[3])+'"':'')+'><input type="checkbox" name="hz_'+q[0]+'"'+(on.indexOf(q[0])>=0?' checked':'')+'><span>'+esc(q[2])+'</span></label>'}).join('')+'</div></div>'}).join('')+
  '<small class="muted">The safety checks use these: clearances, where it can go, what has to stay away from it.</small></div>'}

/* ---------- separation and ventilation (phase 3): warnings, each with a way to fix it ---------- */
var HOTR=35;
function rdist(a,b){var dx=Math.max(0,a.x-(b.x+b.w),b.x-(a.x+a.w)),dy=Math.max(0,a.y-(b.y+b.d),b.y-(a.y+a.d));return Math.hypot(dx,dy)}
function spaceOf(b){return rid({x:b.x+b.w/2-.01,y:b.y+b.d/2-.01,w:.02,d:.02})}
// does the line from (x0,y0) to (x1,y1) pass through box b?
function segBox(x0,y0,x1,y1,b){var t0=0,t1=1,dx=x1-x0,dy=y1-y0,p=[-dx,dx,-dy,dy],q=[x0-b.x,b.x+b.w-x0,y0-b.y,b.y+b.d-y0];
 for(var i=0;i<4;i++){if(Math.abs(p[i])<1e-9){if(q[i]<0)return false}else{var r=q[i]/p[i];if(p[i]<0){if(r>t1)return false;if(r>t0)t0=r}else{if(r<t0)return false;if(r<t1)t1=r}}}return t0<=t1}
// a barrier blocks the pair if it cuts the straight line between their centres and the lines between their near corners
function shielded(a,b,bars){var ax=a.x+a.w/2,ay=a.y+a.d/2,bx=b.x+b.w/2,by=b.y+b.d/2;return bars.some(function(B){return segBox(ax,ay,bx,by,B)})}
var SAFEMEMO={k:null,v:null};
// every warning in the layout, worked out once per change
function safeIssues(){var k=JSON.stringify([P.items.map(function(it){return [it.u,it.r,it.x,it.y,it.rot]}),RM().map(function(r){return [r.id,r.x,r.y,r.w,r.d,r.h]}),P.room.w,P.room.d,P.room.h,P.defs&&Object.keys(P.defs).length]);
 if(SAFEMEMO.k===k)return SAFEMEMO.v;var out=[],hot=[],sens=[],bars=[],weld={};
 P.items.forEach(function(it){var c=defOf(it);if(!c||c.ceiling)return;var t=tagsOf(c),b=ibox(it),o={it:it,c:c,b:b,sp:spaceOf(b)};
  if(t.indexOf('spark')>=0)hot.push(o);if(t.indexOf('comb')>=0||t.indexOf('flam')>=0||t.indexOf('veh')>=0)sens.push(o);if(t.indexOf('barrier')>=0)bars.push(b);
  if(t.indexOf('weld')>=0)(weld[o.sp]=weld[o.sp]||[]).push(it.u)});
 hot.forEach(function(h){sens.forEach(function(o){if(o.it===h.it||o.sp!==h.sp)return;var d=rdist(h.b,o.b);if(d>=HOTR||shielded(h.b,o.b,bars))return;
  out.push({k:'hotwork',a:h.it.u,b:o.it.u,d:d,sp:h.sp,t:o.c.n+' is '+fmt(Math.round(d*2)/2)+' ft from '+h.c.n+'. Welding and cutting sparks travel up to 35 ft.'})})});
 Object.keys(weld).forEach(function(sp){var n=weld[sp].length,r=sp==='o'?null:rBy(sp),H=r?Math.min(r.h||P.room.h,P.room.h):P.room.h,
   A=r?r.w*r.d:Math.max(1,P.room.w*P.room.d-RM().reduce(function(a,q){return a+q.w*q.d},0)),vol=A*H,per=vol/n;
  if(per>=10000&&H>=16)return;var why=H<16?'the ceiling is '+fmt(H)+' ft (under 16 ft)':'there\'s only '+Math.round(per).toLocaleString()+' cu ft per welder (under 10,000)';
  out.push({k:'weldvent',sp:sp,us:weld[sp],n:n,cfm:n*2000,t:(r?(r.n||'This room'):'The open floor')+' needs exhaust for welding: '+why+'. Plan '+(n*2000).toLocaleString()+' CFM of exhaust ('+n+' welder'+(n>1?'s':'')+' × 2,000), or a fume arm at each welder.'})});
 SAFEMEMO={k:k,v:out};return out}
function warnsFor(u){return safeIssues().filter(function(q){return q.a===u||q.b===u||(q.us&&q.us.indexOf(u)>=0)})}
function warnsIn(sp){return safeIssues().filter(function(q){return q.sp===sp})}
// warnings for the details panel, with the fixes
function warnHtml(u){var w=warnsFor(u);if(!w.length)return '';return w.map(function(q,i){
  return '<div class="swarn">'+SHIELD+'<div><span>'+esc(q.t)+'</span>'+(q.k==='hotwork'?'<small>'+esc(SAFE.hotwork.src)+'</small><div class="sfix"><button class="btn sm" data-fix="curtain" data-a="'+q.a+'" data-b="'+q.b+'">Add a fire curtain</button><button class="lnk" data-fix="show" data-a="'+q.a+'">Show the 35 ft zone</button></div>':'<small>OSHA 1910.252(c)(2)</small>')+'</div></div>'}).join('')}
// put a fire curtain across the line between a hot item and what it threatens, as close to the middle as there's room
function addCurtain(ua,ub){var A=byU(ua),B=byU(ub);if(!A||!B)return;var a=ibox(A),b=ibox(B),ax=a.x+a.w/2,ay=a.y+a.d/2,bx=b.x+b.w/2,by=b.y+b.d/2,before=snapP(),
  vert=Math.abs(bx-ax)>=Math.abs(by-ay),u='o'+(++P.uid),it={u:u,r:'mf-curtain',x:0,y:0,rot:vert?1:0,n:1};
 var c=defOf0(it)||LIB['mf-curtain'];if(!c){toast('The fire curtain isn\'t in the library');return}P.items.push(it);var m=dims(it,it.rot),obs=others(it),bars=[];
 var tries=[.5,.4,.6,.3,.7,.2,.8],done=false;
 for(var i=0;i<tries.length&&!done;i++){var mx=ax+(bx-ax)*tries[i],my=ay+(by-ay)*tries[i],sp=nearestFree(it,Math.round((mx-m.w/2)*2)/2,Math.round((my-m.d/2)*2)/2,obs,it.rot,3);
  if(sp){it.x=sp.x;it.y=sp.y;if(shielded(a,b,[ibox(it)]))done=true}}
 if(!done){P=JSON.parse(before);toast('There isn\'t room for a curtain between them. Move one of them, or put a wall between.');render();return}
 it.placed=1;hist.push(before);fut=[];persist();sel=u;render();toast('Added a fire curtain. Stretch it if it needs to cover more.')}
// the 35 ft zone around the selected hot item (or the hot items threatening the selected one), drawn on the plan
function drawHaz(k){var u=sel;if(!u)return '';var it=byU(u),c=it&&defOf(it);if(!c||c.ceiling)return '';var o='',hots=[];
 if(hasTag(c,'spark'))hots=[it];else hots=warnsFor(u).filter(function(q){return q.k==='hotwork'}).map(function(q){return byU(q.a)});
 hots.forEach(function(h){if(!h)return;var b=ibox(h),sp=spaceOf(b),r=sp&&sp!=='o'?rBy(sp):null,cb=r||{x:0,y:0,w:P.room.w,d:P.room.d},id='hzc'+h.u;
  // walls stop sparks, so the zone stops at the walls of the room it's in
  o+='<clipPath id="'+id+'"><rect x="'+cb.x+'" y="'+cb.y+'" width="'+cb.w+'" height="'+cb.d+'"/></clipPath><g clip-path="url(#'+id+')"><rect x="'+(b.x-HOTR)+'" y="'+(b.y-HOTR)+'" width="'+(b.w+2*HOTR)+'" height="'+(b.d+2*HOTR)+'" rx="'+HOTR+'" fill="rgba(234,88,12,.07)" stroke="#ea580c" stroke-width="'+(1.4*k)+'" stroke-dasharray="'+(6*k)+' '+(4*k)+'" pointer-events="none"/></g>'});
 safeIssues().forEach(function(q){if(q.k!=='hotwork'||(hots.indexOf(byU(q.a))<0))return;var a=ibox(byU(q.a)),b=ibox(byU(q.b));
  o+='<line x1="'+(a.x+a.w/2)+'" y1="'+(a.y+a.d/2)+'" x2="'+(b.x+b.w/2)+'" y2="'+(b.y+b.d/2)+'" stroke="#dc2626" stroke-width="'+(1.6*k)+'" stroke-dasharray="'+(3*k)+' '+(3*k)+'" pointer-events="none"/><rect x="'+(b.x-.3)+'" y="'+(b.y-.3)+'" width="'+(b.w+.6)+'" height="'+(b.d+.6)+'" fill="none" stroke="#dc2626" stroke-width="'+(2*k)+'" rx=".4" pointer-events="none"/>'});
 return o}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-fix]');if(!b)return;e.preventDefault();
 if(b.dataset.fix==='curtain')addCurtain(b.dataset.a,b.dataset.b);else if(b.dataset.fix==='show'){sel=b.dataset.a;selO=null;if(typeof VW!=='undefined')VW.lv='g';render()}});
