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
 ext75:{k:'near',n:75,t:'Fire extinguisher',why:'Every part of the shop should be within 75 ft of a fire extinguisher.',src:'OSHA 1910.157(d)(2) · NFPA 10'},
 ext50:{k:'near',n:50,t:'Fire extinguisher near a hazard',why:'Near hot work, flammable liquids, dust or vehicles, an extinguisher should be within 50 ft.',src:'OSHA 1910.157(d)(4) · NFPA 10'},
 extk:{k:'near',n:30,t:'Class K extinguisher',why:'A deep fryer needs a wet-chemical (Class K) extinguisher within 30 ft.',src:'NFPA 10'},
 eye:{k:'near',n:55,t:'Eyewash station',why:'Where corrosive chemicals are used, an eyewash must be reachable in about 10 seconds (around 55 ft), on the same level, with nothing in the way.',src:'OSHA 1910.151(c) · ANSI Z358.1'},
 fumex:{k:'near',n:8,t:'Fume extractor',why:'In a low or small room, each welder needs local exhaust at the arc (or 2,000 CFM of room exhaust per welder).',src:'OSHA 1910.252(c)(2)'},
 heatbelow:{k:'apart',t:'Clearance under a hanging heater',why:'Hanging heaters need clear space to anything that can burn: radiant tube heaters typically about 6 ft below and 2 ft to the sides, unit heaters about 1 ft. The exact numbers are on the heater\'s label.',src:'Heater maker\'s clearances to combustibles (on the label) · NFPA 54 / mechanical code'},
 hotabove:{k:'apart',t:'Nothing hung over a kiln or oven',why:'Kilns and ovens throw heat up from the lid and vents. Keep fans, speakers and anything else hung from the ceiling at least 3 ft above them, or off to the side.',src:'Kiln and oven maker install guides'},
 crane:{k:'apart',t:'Crane path',why:'Anything hung from the ceiling over a crane has to clear the top of the crane, or the crane can\'t travel there.',src:'Crane maker install guide · OSHA 1910.179'},
 sprink:{k:'apart',t:'18 in below sprinklers',why:'Stored goods have to stay at least 18 in below the sprinkler heads so the spray can reach a fire. With sprinklers at the ceiling, keep the top of shelves and racks 18 in down.',src:'NFPA 13 · CFC 315.3.1'},
 hotwork:{k:'apart',n:35,t:'Hot-work separation',why:'Welding and cutting sparks travel up to 35 ft. Keep anything combustible that far away, or put fire curtains or a wall between.',src:'OSHA 1910.252(a) · NFPA 51B'}
};
/* ---------- safety tags ----------
   Every rule reads an object's tags, never its id. Built-in items get their tags from the lists below; an object you make
   or edit (or one Claude adds later) carries its own in c.hz, set in the object editor. Category defaults are added on top. */
var STAG=[
 ['spark','e','Sparks, hot work','Welding, cutting or grinding'],['flame','e','Open flame',''],['heat','e','Hot surface',''],['dust','e','Combustible dust',''],
 ['vapor','e','Flammable vapor',''],['laser','e','Open laser beam',''],['fume','e','Fumes',''],['noise','e','Loud',''],['water','e','Water',''],
 ['comb','s','Combustible','Wood, fabric, dust, stored stock'],['flam','s','Flammable liquid',''],['veh','s','Vehicle with fuel',''],['elec','s','Electronics, screens',''],['quiet','s','Quiet space',''],
 ['air','e','Moving air','AC heads, fans, dehumidifiers'],['draft','s','Drafts','3D printers and resin: kept out of moving air'],['weld','n','Welding or cutting','Counts toward welding ventilation'],['blade','n','Blade or cutter','Kept 5 ft from doorways'],['airline','n','Compressed air','Gets an air compressor'],['stock','n','Long stock storage','Kept by the widest door'],['support','n','Support gear','Sits right beside the machine it serves'],['duct','n','Exhaust ducted outside','Has to sit at an outside wall'],['dustc','n','Large dust collector','Has to sit at an outside wall'],
 ['hotfloor','n','Non-combustible floor',''],['chem','n','Corrosive chemicals','Needs an eyewash within 55 ft'],['hhtube','n','Hanging radiant heater','Keeps combustibles 6 ft below, 2 ft to the sides'],['hhunit','n','Hanging unit heater','Keeps combustibles 1 ft away'],['hottop','n','Hot top','Nothing hung within 3 ft above'],['crane','n','Overhead crane','Nothing hung in its path'],['store','n','Storage','Top stays 18 in below the ceiling (sprinklers)'],['oil','n','Deep fryer','Needs a Class K extinguisher within 30 ft'],['barrier','n','Stops sparks','Fire curtain or screen'],
 ['ext','p','Fire extinguisher',''],['vent','p','Exhaust fan',''],['extk','p','Class K extinguisher',''],['eyewash','p','Eyewash',''],['fumex','p','Fume extractor',''],['panelx','p','Electrical panel',''],
 ['panel','k','3 ft electrical working space in front',''],['booth','k','3 ft all around (booth)',''],['oper','k','3 ft operator space in front',''],['feed','k','3 ft stock space behind',''],['kiln','k','1.5 ft heat clearance',''],
 ['comp','k','1 ft cooling air',''],['appl','k','2.5 ft service space in front',''],['cook','k','3 ft cooking aisle',''],['flamst','k','3 ft access in front',''],['lift','k','2 ft walk-around','']];
var STAGG={e:'Gives off',s:'Sensitive to',n:'Needs',p:'Is a safety item',k:'Safety minimum clearance'};
// role tag -> fixed minimum clearance [front, back, left, right] and the rule behind it
var ROLEK={panel:[[3,0,0,0],'elec'],booth:[[3,3,3,3],'spray'],oper:[[3,0,0,0],'oper'],feed:[[0,3,0,0],'feed'],kiln:[[1.5,1.5,1.5,1.5],'kiln'],comp:[[1,1,1,1],'comp'],appl:[[2.5,0,0,0],'appl'],cook:[[3,0,0,0],'cook'],flamst:[[3,0,0,0],'flam'],lift:[[2,2,2,2],'lift']};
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
TG('mf-curtain','barrier');TG('cc-irtube','hhtube');TG('cc-unith','hhunit');TG('cr-kiln1 cr-kiln2 mf-pcoven','hottop');TG('s-gantry','crane');TG('s-shelf s-heavy s-pallet s-bins s-lockers s-sheet w-lumber s-cab','store');TG('m-resin a-parts mf-spray','chem');TG('kc-fryer','oil');
TG('w-tsaw w-tsawj w-band w-router w-miter w-jointer w-planer w-sander w-lathe w-panel w-scroll w-drill w-cnc m-mill mf-hband mf-grind mf-lathe mf-mill mf-shear mf-brake mf-finger mf-water1 mf-water2','blade');
TG('w-lumber wl-lumber s-sheet','stock');TG('m-comp m-fume mf-chiller sf-fume','support');TG('wl-exfan','vent');TG('wl-split h-dehu h-humid','air');TG('m-print1 m-print2 m-print3 m-resin m-filament','draft');
TG('mf-plasma1 mf-plasma2 a-blast a-tire mf-spray mf-pcbooth','airline');TG('sf-ext','ext');TG('sf-extk','extk,ext');TG('sf-eye','eyewash');TG('sf-fume','fumex');TG('sf-panel','panelx,panel');
var TAGCAT={'Bedroom':['quiet']};
// tags these objects got from their old category (Arcade & Gaming: electronics; Home Theater & Music: electronics, quiet)
var TAGOLD={"g-sim":["elec"],"g-cab":["elec"],"g-pin":["elec"],"g-gun":["elec"],"g-airh":["elec"],"g-foos":["elec"],"g-skee":["elec"],"g-bball":["elec"],"g-darts":["elec"],"g-shuffle":["elec"],"g-pool":["elec"],"g-console":["elec"],"b-stage":["elec","quiet"],"x-motion":["elec"],"g-vr":["elec"],"g-poker":["elec"],"g-claw":["elec"],"g-bubble":["elec"],"g-cocktail":["elec"],"g-cornhole":["elec"],"ht-row3":["elec","quiet"],"ht-riser":["elec","quiet"],"ht-screen":["elec","quiet"],"ht-sub":["elec","quiet"],"ht-speaker":["elec","quiet"],"ht-rack":["elec","quiet"],"mu-drums":["elec","quiet"],"mu-edrums":["elec","quiet"],"mu-upright":["elec","quiet"],"mu-grand":["elec","quiet"],"mu-keys":["elec","quiet"],"mu-guitar":["elec","quiet"],"mu-desk":["elec","quiet"],"mu-booth":["elec","quiet"],"mu-dj":["elec","quiet"],"mu-karaoke":["elec","quiet"],"g-beerpong":["elec"],"g-putt":["elec"],"g-axe":["elec"]};
var TAGC={};
function tagsOf(c){if(!c)return [];var own=Array.isArray(c.hz)?c.hz:null,key=(c.r||'')+'|'+(c.c||'')+'|'+(own?own.join(','):'~');var h=TAGC[key];if(h)return h;
 var a=(own||TAGS[c.r]||[]).slice();(TAGCAT[c.c]||[]).concat(own?[]:TAGOLD[c.r]||TAGOLD[c.base]||[]).forEach(function(v){if(a.indexOf(v)<0)a.push(v)});return TAGC[key]=a}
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
function onBadFloor(b){var a=P.floors||[];for(var i=0;i<a.length;i++)if(BADFLOOR[a[i].m]&&fHit(a[i],b))return a[i];return null}
// the first placement rule this spot breaks, or null
function placeRule(c,b,cc){if(!c||c.ceiling)return null;var R=tagsOf(c).filter(function(t){return PLACET.indexOf(t)>=0});if(!R.length)return null;for(var i=0;i<R.length;i++){var r=R[i];
  if((r==='duct'||r==='dustc')&&!onExt(b,cc))return SAFE[r];if(r==='hotfloor'&&onBadFloor(b))return SAFE[r]}return null}
function itPlaceRule(it){var c=defOf(it);if(!c||c.ceiling)return null;var b=ibox(it);return placeRule(c,b,clr(c,b,it.rot))}
function placeMsg(c,r){return c.n+': '+(r===SAFE.duct||r===SAFE.dustc?'needs an outside wall':r===SAFE.hotfloor?'can\'t sit on that flooring':'not allowed there')+'. '+r.why}
function placeRules(c){return tagsOf(c).filter(function(t){return PLACET.indexOf(t)>=0}).map(function(r){return SAFE[r]})}
// the Safety section of the object editor: tick what the object gives off, what it's sensitive to and what it needs.
// The rules (minimum clearance, placement, separation, ventilation) follow from these, so a new object gets them too.
function hzPick(on){var g={};STAG.forEach(function(q){(g[q[1]]=g[q[1]]||[]).push(q)});
 return '<div class="hzpick">'+['e','s','n','p','k'].map(function(k){return '<div class="hzg"><b>'+STAGG[k]+'</b><div class="tgs">'+g[k].map(function(q){return '<label class="tg"'+(q[3]?' title="'+esc(q[3])+'"':'')+'><input type="checkbox" name="hz_'+q[0]+'"'+(on.indexOf(q[0])>=0?' checked':'')+'><span>'+esc(q[2])+'</span></label>'}).join('')+'</div></div>'}).join('')+
  '<small class="muted">The safety checks use these: clearances, where it can go, what has to stay away from it.</small></div>'}

/* ---------- separation and ventilation (phase 3): warnings, each with a way to fix it ---------- */
var HOTR=35;
function boxDist(a,b){var dx=Math.max(0,a.x-(b.x+b.w),b.x-(a.x+a.w)),dy=Math.max(0,a.y-(b.y+b.d),b.y-(a.y+a.d));return Math.hypot(dx,dy)}
function spaceOf(b){return rid({x:b.x+b.w/2-.01,y:b.y+b.d/2-.01,w:.02,d:.02})}
// walking distance from box a (in space sa) to box b (in space sb): straight line inside one space, otherwise through room doors
// (OSHA and NFPA 10 measure extinguisher reach as travel distance, not "one in every room")
var DOORNET={k:null,v:null};
function doorNet(){var k=JSON.stringify(RM().map(function(r){return [r.id,r.x,r.y,r.w,r.d,r.doors||[]]}));if(DOORNET.k===k)return DOORNET.v;var o=[],at=function(x,y){return rid({x:x-.01,y:y-.01,w:.02,d:.02})};
 RM().forEach(function(r){(r.doors||[]).forEach(function(d){var g=dGeo(r,d),mx=(g.a.x+g.b.x)/2,my=(g.a.y+g.b.y)/2,n={n:[0,-1],s:[0,1],w:[-1,0],e:[1,0]}[d.s]||[0,0],A=at(mx-n[0],my-n[1]),B=at(mx+n[0],my+n[1]);if(A&&B&&A!==B)o.push({x:mx,y:my,A:A,B:B})})});
 DOORNET={k:k,v:o};return o}
function ptBox(x,y,b){var dx=Math.max(0,b.x-x,x-(b.x+b.w)),dy=Math.max(0,b.y-y,y-(b.y+b.d));return Math.hypot(dx,dy)}
function walkDist(a,sa,b,sb){if(sa===sb)return boxDist(a,b);var D=doorNet(),best=1e9,dist=D.map(function(d){return d.A===sa||d.B===sa?ptBox(d.x,d.y,a):1e9}),done=D.map(function(){return false});
 for(var it=0;it<D.length;it++){var k=-1;for(var i=0;i<D.length;i++)if(!done[i]&&(k<0||dist[i]<dist[k]))k=i;if(k<0||dist[k]>=1e9)break;done[k]=true;var dk=D[k];
  if(dk.A===sb||dk.B===sb)best=Math.min(best,dist[k]+ptBox(dk.x,dk.y,b));
  for(var j=0;j<D.length;j++){if(done[j])continue;var dj=D[j],share=dj.A===dk.A||dj.A===dk.B||dj.B===dk.A||dj.B===dk.B;if(share)dist[j]=Math.min(dist[j],dist[k]+Math.hypot(dj.x-dk.x,dj.y-dk.y))}}
 return best}
// does the line from (x0,y0) to (x1,y1) pass through box b?
function segBox(x0,y0,x1,y1,b){var t0=0,t1=1,dx=x1-x0,dy=y1-y0,p=[-dx,dx,-dy,dy],q=[x0-b.x,b.x+b.w-x0,y0-b.y,b.y+b.d-y0];
 for(var i=0;i<4;i++){if(Math.abs(p[i])<1e-9){if(q[i]<0)return false}else{var r=q[i]/p[i];if(p[i]<0){if(r>t1)return false;if(r>t0)t0=r}else{if(r<t0)return false;if(r<t1)t1=r}}}return t0<=t1}
// a barrier blocks the pair if it cuts the straight line between their centres and the lines between their near corners
function shielded(a,b,bars){var ax=a.x+a.w/2,ay=a.y+a.d/2,bx=b.x+b.w/2,by=b.y+b.d/2;return bars.some(function(B){return segBox(ax,ay,bx,by,B)})}
var SAFEMEMO={k:null,v:null};
// every warning in the layout, worked out once per change
function safeIssues(){var k=JSON.stringify([P.items.map(function(it){return [it.u,it.r,it.x,it.y,it.rot]}),RM().map(function(r){return [r.id,r.x,r.y,r.w,r.d,r.h]}),P.room.w,P.room.d,P.room.h,P.defs&&Object.keys(P.defs).length,P.safe&&P.safe.miss&&P.safe.miss.length,JSON.stringify(P.zones||[])]);
 if(SAFEMEMO.k===k)return SAFEMEMO.v;var out=[],hot=[],sens=[],bars=[],weld={};
 P.items.forEach(function(it){var c=defOf(it);if(!c||c.ceiling)return;var t=tagsOf(c),b=ibox(it),o={it:it,c:c,b:b,sp:spaceOf(b)};
  if(t.indexOf('spark')>=0)hot.push(o);if(t.indexOf('comb')>=0||t.indexOf('flam')>=0||t.indexOf('veh')>=0)sens.push(o);if(t.indexOf('barrier')>=0)bars.push(b);
  if(t.indexOf('weld')>=0)(weld[o.sp]=weld[o.sp]||[]).push(it.u)});
 // a welder with a fume extractor right beside it has local exhaust, which meets the rule
 var fx=P.items.filter(function(it){var c=defOf(it);return c&&hasTag(c,'fumex')}).map(ibox);
 Object.keys(weld).forEach(function(sp){var all=weld[sp].length;weld[sp]=weld[sp].filter(function(u){var b=ibox(byU(u));return !fx.some(function(f){return boxDist(b,f)<=8&&spaceOf(f)===sp})});weld[sp].tot=all;if(!weld[sp].length)delete weld[sp]});
 hot.forEach(function(h){sens.forEach(function(o){if(o.it===h.it||o.sp!==h.sp)return;var d=boxDist(h.b,o.b);if(d>=HOTR||shielded(h.b,o.b,bars))return;
  out.push({k:'hotwork',a:h.it.u,b:o.it.u,d:d,sp:h.sp,t:o.c.n+' is '+fmt(Math.round(d*2)/2)+' ft from '+h.c.n+'. Welding and cutting sparks travel up to 35 ft.'})})});
 var vf=ventFail();Object.keys(weld).forEach(function(sp){if(!vf[sp])return;var n=weld[sp].length,r=sp==='o'?null:rBy(sp),H=r?Math.min(r.h||P.room.h,P.room.h):P.room.h,
   A=r?r.w*r.d:Math.max(1,P.room.w*P.room.d-RM().reduce(function(a,q){return a+q.w*q.d},0)),vol=A*H,per=vol/n;
  per=vol/(weld[sp].tot||n);var why=H<16?'the ceiling is '+fmt(H)+' ft (under 16 ft)':'there\'s only '+Math.round(per).toLocaleString()+' cu ft per welder (under 10,000)';
  out.push({k:'weldvent',sp:sp,us:weld[sp],n:n,cfm:n*2000,t:(r?(r.n||'This room'):'The open floor')+' needs exhaust for welding: '+why+'. Plan '+(n*2000).toLocaleString()+' CFM of exhaust ('+n+' welder'+(n>1?'s':'')+' × 2,000), or a fume arm at each welder.'})});
 // ceiling vs floor (phase 5)
 var C=[],F=[];P.items.forEach(function(it){var c=defOf(it);if(!c)return;var b=ibox(it);(c.ceiling?C:F).push({it:it,c:c,b:b,t:tagsOf(c),hb:c.ceiling?hAt(b.x+b.w/2,b.y+b.d/2)-cBot(c):0})});
 var grow=function(b,g){return {x:b.x-g,y:b.y-g,w:b.w+2*g,d:b.d+2*g}},isComb=function(t){return t.indexOf('comb')>=0||t.indexOf('flam')>=0||t.indexOf('veh')>=0};
 C.forEach(function(h){var tube=h.t.indexOf('hhtube')>=0,unit=h.t.indexOf('hhunit')>=0;if(!tube&&!unit)return;var S=tube?2:1,B=tube?6:1,zone=grow(h.b,S);
  F.forEach(function(f){if(!isComb(f.t)||!hit(zone,f.b))return;var top=f.c.h||3,gap=h.hb-top;if(gap>=B)return;
   out.push({k:'heatbelow',a:h.it.u,b:f.it.u,sp:spaceOf(f.b),src:SAFE.heatbelow.src,t:f.c.n+' is '+(gap<=0?'up against':'only '+fmt(Math.round(gap*2)/2)+' ft below')+' the '+h.c.n.toLowerCase()+'. '+SAFE.heatbelow.why})})});
 F.forEach(function(f){var t=f.t,top=f.c.h||3;
  if(t.indexOf('hottop')>=0)C.forEach(function(h){if(isLt(h.c)||!hit(f.b,h.b)||h.hb-top>=3)return;out.push({k:'hotabove',a:f.it.u,b:h.it.u,sp:spaceOf(f.b),src:SAFE.hotabove.src,t:h.c.n+' hangs '+fmt(Math.max(0,Math.round((h.hb-top)*2)/2))+' ft above the '+f.c.n.toLowerCase()+'. '+SAFE.hotabove.why})});
  if(t.indexOf('crane')>=0){C.forEach(function(h){if(!hit(f.b,h.b)||h.hb>=top+.5)return;out.push({k:'crane',a:f.it.u,b:h.it.u,sp:spaceOf(f.b),src:SAFE.crane.src,t:h.c.n+' hangs lower than the top of the '+f.c.n.toLowerCase()+' ('+fmt(Math.round(h.hb*2)/2)+' ft vs '+fmt(top)+' ft). '+SAFE.crane.why})});
   if(P.zones&&P.zones.length){var nz=zFixAll().filter(function(z){return hit(f.b,{x:z.x-z.w/2,y:z.y-z.d/2,w:z.w,d:z.d})&&hAt(z.x,z.y)-cBot(z.c)<top+.5}).length;
    if(nz)out.push({k:'crane',a:f.it.u,sp:spaceOf(f.b),src:SAFE.crane.src,t:nz+' light'+(nz>1?'s':'')+' from a light zone hang lower than the top of the '+f.c.n.toLowerCase()+'. Raise the fixtures (a shorter drop) or keep the zone clear of the crane. '+SAFE.crane.why})}}
  if(t.indexOf('store')>=0&&f.c.h){var hh=hAt(f.b.x+f.b.w/2,f.b.y+f.b.d/2);if(f.c.h>hh-1.5+1e-6&&f.c.h<=hh+1e-6)out.push({k:'sprink',a:f.it.u,sp:spaceOf(f.b),src:SAFE.sprink.src,t:f.c.n+' is '+fmt(f.c.h)+' ft tall under a '+fmt(hh)+' ft ceiling: its top is closer than 18 in to where sprinklers would be. '+SAFE.sprink.why})}});
 ((P.safe&&P.safe.miss)||[]).forEach(function(m){var it=m.u&&byU(m.u),R=SAFE[m.rule];if(!R)return;out.push({k:'near',a:m.u,sp:m.sp,t:'There\'s no free spot for '+((LIB[m.r]||{}).n||'a safety item').toLowerCase()+' within '+R.n+' ft'+(it?' of '+defOf(it).n:'')+'. '+R.why})});
 SAFEMEMO={k:k,v:out};return out}
function warnsFor(u){return safeIssues().filter(function(q){return q.a===u||q.b===u||(q.us&&q.us.indexOf(u)>=0)})}
function warnsIn(sp){return safeIssues().filter(function(q){return q.sp===sp})}
// warnings for the details panel, with the fixes
function warnHtml(u){var w=warnsFor(u),au=byU(u),pre=isAutoS(au)?'<div class="sanote">'+SHIELD+'<span>'+esc(autoWhy(au))+' You can move it; it comes back if nothing covers that spot.</span></div>':'';if(!w.length)return pre;return pre+w.map(function(q,i){
  return '<div class="swarn">'+SHIELD+'<div><span>'+esc(q.t)+'</span>'+(q.k==='hotwork'?'<small>'+esc(SAFE.hotwork.src)+'</small><div class="sfix"><button class="btn sm" data-fix="curtain" data-a="'+q.a+'" data-b="'+q.b+'">Add a fire curtain</button><button class="lnk" data-fix="show" data-a="'+q.a+'">Show the 35 ft zone</button></div>':'<small>'+esc(q.src?q.src:q.k==='near'?(SAFE[(P.safe.miss.filter(function(m){return m.u===q.a})[0]||{}).rule]||{}).src||'':'OSHA 1910.252(c)(2)')+'</small>')+'</div></div>'}).join('')}
// put a fire curtain across the line between a hot item and what it threatens, as close to the middle as there's room
function addCurtain(ua,ub){var A=byU(ua),B=byU(ub);if(!A||!B)return;var a=ibox(A),b=ibox(B),ax=a.x+a.w/2,ay=a.y+a.d/2,bx=b.x+b.w/2,by=b.y+b.d/2,before=snapP(),
  vert=Math.abs(bx-ax)>=Math.abs(by-ay),u=newU(),it={u:u,r:'mf-curtain',x:0,y:0,rot:vert?1:0,n:1};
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

/* ---------- safety items placed automatically (phase 4) ----------
   Like power: whenever the layout changes, work out what each object needs nearby (an extinguisher, an eyewash, a fume
   extractor at a welder, the main panel) and make sure something provides it. Safety items you placed yourself count.
   Auto-placed ones (it.auto==='s') can be moved; one that no longer covers anything is removed, and a need nothing
   covers gets a new one. Each need must be in the same room (walls are in the way) and within its distance. */
var AUTOSAFE=true,SPROV=['ext','extk','eyewash','fumex','panelx'],HAZT=['spark','flame','heat','vapor','flam','dust','veh'];
function isAutoS(it){return it&&it.auto==='s'}
function safeSig(){return JSON.stringify([P.items.map(function(it){return [it.u,it.r,it.x,it.y,it.rot]}),RM().map(function(r){return [r.id,r.x,r.y,r.w,r.d,r.h,r.wins||[]]}),P.room.w,P.room.d,P.room.h,EW()])}
function provOf(c){var t=tagsOf(c);return SPROV.filter(function(p){return t.indexOf(p)>=0})}
// rooms (or the open floor) where welding needs exhaust, before counting extractors
function ventFail(){var weld={},o={};P.items.forEach(function(it){var c=defOf(it);if(!c||c.ceiling||!hasTag(c,'weld'))return;var sp=spaceOf(ibox(it));(weld[sp]=weld[sp]||[]).push(it)});
 Object.keys(weld).forEach(function(sp){var n=weld[sp].length,r=sp==='o'?null:rBy(sp),H=r?Math.min(r.h||P.room.h,P.room.h):P.room.h,A=r?r.w*r.d:Math.max(1,P.room.w*P.room.d-RM().reduce(function(a,q){return a+q.w*q.d},0));
  if(A*H/n<10000||H<16)o[sp]={n:n,H:H,vol:A*H,its:weld[sp]}});return o}
function safeNeeds(){var N=[],vf=ventFail(),pow=false;
 P.items.forEach(function(it){var c=defOf(it);if(!c||c.ceiling)return;if(c.p)pow=true;if(provOf(c).length)return;var t=tagsOf(c),b=ibox(it),sp=spaceOf(b),haz=HAZT.some(function(x){return t.indexOf(x)>=0});
  N.push({p:'ext',r:'sf-ext',R:haz?50:75,rule:haz?'ext50':'ext75',it:it,b:b,sp:sp,pri:haz?0:2});
  if(t.indexOf('oil')>=0)N.push({p:'extk',r:'sf-extk',R:30,rule:'extk',it:it,b:b,sp:sp,pri:0});
  if(t.indexOf('chem')>=0)N.push({p:'eyewash',r:'sf-eye',R:55,rule:'eye',it:it,b:b,sp:sp,pri:1});
  if(t.indexOf('weld')>=0&&vf[sp])N.push({p:'fumex',r:'sf-fume',R:8,rule:'fumex',it:it,b:b,sp:sp,pri:0,one:true})});
 if(pow)N.push({p:'panelx',r:'sf-panel',R:1e9,rule:null,panel:true,pri:-1});
 return N.sort(function(a,b){return a.pri-b.pri||(a.sp==='o'?0:1)-(b.sp==='o'?0:1)})}
function provides(it,q,claimed){var c=defOf(it);if(!c||provOf(c).indexOf(q.p)<0)return false;if(q.panel)return true;if(q.one&&claimed[it.u])return false;var b=ibox(it),sb=spaceOf(b);if(q.p==='ext'||q.p==='extk')return walkDist(q.b,q.sp,b,sb)<=q.R+1e-6;return sb===q.sp&&boxDist(b,q.b)<=q.R+1e-6}
// a new safety item near what needs it: wall-hung ones against the nearest wall of that room, floor ones beside it
// the strip in front of each window (3 ft into the room on both sides of the wall, plus 6 in past each end): automatic items never go there
function winStrips(){var out=[],add=function(host,w){var g=wGeoOf(host,w);if(!g)return;var x0=Math.min(g.a.x,g.b.x),x1=Math.max(g.a.x,g.b.x),y0=Math.min(g.a.y,g.b.y),y1=Math.max(g.a.y,g.b.y),hor=w.s==='n'||w.s==='s';
  out.push(hor?{x:x0-.5,y:y0-3,w:x1-x0+1,d:6}:{x:x0-3,y:y0-.5,w:6,d:y1-y0+1})};
 EW().forEach(function(w){add('B',w)});RM().forEach(function(r){(r.wins||[]).forEach(function(w){add(r.id,w)})});return out}
function blocksWin(b,S){S=S||winStrips();return S.some(function(s){return b.x<s.x+s.w-1e-6&&s.x<b.x+b.w-1e-6&&b.y<s.y+s.d-1e-6&&s.y<b.y+b.d-1e-6})}
function placeSafe(q){var it={u:newU(),r:q.r,x:0,y:0,rot:0,n:1,auto:'s',placed:1};P.items.push(it);var c=defOf(it);if(!c){P.items.pop();return null}
 var obs=others(it),best=null,bd=1e9,S,W=P.room.w,D=P.room.d,cx,cy,wall=kind(c)==='wall',WS=winStrips();
 if(q.panel){var L=P.items.filter(function(o){var d=defOf(o);return d&&d.p&&!d.ceiling&&o!==it}),sw=0;cx=0;cy=0;L.forEach(function(o){var b=ibox(o),w=+(defOf(o).p[1])||1;cx+=(b.x+b.w/2)*w;cy+=(b.y+b.d/2)*w;sw+=w});cx/=sw||1;cy/=sw||1;S={x:0,y:0,w:W,d:D}}
 else{cx=q.b.x+q.b.w/2;cy=q.b.y+q.b.d/2;var r=q.sp&&q.sp!=='o'?rBy(q.sp):null;S=r||{x:0,y:0,w:W,d:D}}
 var tryAt=function(tx,ty,rot,lim){var sp=nearestFree(it,tx,ty,obs,rot,lim);if(!sp)return;var m=dims(it,rot),b={x:sp.x,y:sp.y,w:m.w,d:m.d};
  if(blocksWin(b,WS))return;
  if(!q.panel&&(spaceOf(b)!==q.sp||boxDist(b,q.b)>q.R))return;if(q.panel&&!onExt(b,clr(c,b,rot)))return;var d=Math.hypot(b.x+b.w/2-cx,b.y+b.d/2-cy);if(d<bd){bd=d;best={x:sp.x,y:sp.y,rot:rot}}};
 if(wall){for(var s=0;s<4;s++){var rot=wallTurn(it,s),m=dims(it,rot),cl=function(v,a,b){return Math.max(a,Math.min(b,v))},tx,ty;
   if(s===0){tx=cl(cx-m.w/2,S.x,S.x+S.w-m.w);ty=S.y}else if(s===2){tx=cl(cx-m.w/2,S.x,S.x+S.w-m.w);ty=S.y+S.d-m.d}else if(s===3){tx=S.x;ty=cl(cy-m.d/2,S.y,S.y+S.d-m.d)}else{tx=S.x+S.w-m.w;ty=cl(cy-m.d/2,S.y,S.y+S.d-m.d)}
   tryAt(Math.round(tx*2)/2,Math.round(ty*2)/2,rot,q.panel?40:Math.min(q.R,25))}}
 if(!best){var m0=dims(it,0);[[q.b?q.b.w/2+m0.w/2+.5:0,0],[q.b?-(q.b.w/2+m0.w/2+.5):0,0],[0,q.b?q.b.d/2+m0.d/2+.5:0],[0,q.b?-(q.b.d/2+m0.d/2+.5):0]].forEach(function(o){tryAt(Math.round((cx+o[0]-m0.w/2)*2)/2,Math.round((cy+o[1]-m0.d/2)*2)/2,0,Math.min(q.R,12))})}
 if(!best){P.items=P.items.filter(function(o){return o!==it});P.uid--;return null}it.x=best.x;it.y=best.y;it.rot=best.rot;return it}
// an auto safety item that something you placed now sits on (or blocks the clearance of) is taken out; syncSafety puts it back
// on the nearest wall that still covers what it's there for, or flags a warning if there's nowhere left
function yieldAuto(){var W=P.room.w,D=P.room.d,gone={},WS=winStrips();P.items.forEach(function(it){if(!isAutoS(it))return;var c=defOf(it);if(!c)return;var b=ibox(it),obs=P.items.filter(function(o){return o!==it&&!isAutoS(o)&&!gone[o.u]&&isC(o)===isC(it)}).map(function(o){var bo=ibox(o);return {b:bo,c:clr(defOf(o),bo,o.rot),d:defOf(o)}});
  if(!ok(b,clr(c,b,it.rot),obs,W,D)||blocksWin(b,WS))gone[it.u]=1});if(Object.keys(gone).length)P.items=P.items.filter(function(it){return !gone[it.u]});return Object.keys(gone).length}
function syncSafety(){if(P.ge)return;var WS=winStrips();P.items=P.items.filter(function(it){return !(isAutoS(it)&&blocksWin(ibox(it),WS))});var N=safeNeeds(),used={},claimed={},open=[];
 N.forEach(function(q){var hit=P.items.filter(function(it){return provides(it,q,claimed)});
  // prefer something already placed by hand, then the closest auto one
  hit.sort(function(a,b){return (isAutoS(a)?1:0)-(isAutoS(b)?1:0)});if(hit.length){var h=hit[0];if(q.one)claimed[h.u]=1;if(isAutoS(h))used[h.u]=1}else open.push(q)});
 P.items=P.items.filter(function(it){return !isAutoS(it)||used[it.u]});var miss=[];
 open.forEach(function(q){var hit=P.items.filter(function(it){return provides(it,q,claimed)});if(hit.length){if(q.one)claimed[hit[0].u]=1;return}
  var n=placeSafe(q);if(n){if(q.one)claimed[n.u]=1}else miss.push({p:q.p,r:q.r,u:q.it?q.it.u:null,sp:q.sp,rule:q.rule})});
 P.safe={sig:safeSig(),miss:miss};SAFEMEMO.k=null}
// why an auto safety item is there
function autoWhy(it){var c=defOf(it),p=provOf(c)[0];return {ext:'Placed automatically so every object is within reach of an extinguisher (75 ft, or 50 ft near hazards).',extk:'Placed automatically: a deep fryer needs a Class K extinguisher within 30 ft.',eyewash:'Placed automatically: corrosive chemicals nearby need an eyewash within about 55 ft.',fumex:'Placed automatically: this room is too low or small for welding without local exhaust.',panelx:'Placed automatically on an outside wall near the biggest loads. Keep the 3 ft in front of it clear.'}[p]||'Placed automatically for safety.'}
