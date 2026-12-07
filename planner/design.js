/* ---------------- Room Designer: Claude fills in a themed area ----------------
   Claude chooses what goes in (from the library, by id) and roughly where ("against the north wall", "centre",
   "facing the TV"), plus flooring, wall finish and lighting. This code places each thing exactly with the planner's
   own fit and clearance checks, inside the area only. Two drafts are made side by side; the one picked goes in as a
   single Undo step. Everything already in the area is removed first (the card says so). Things Claude adds carry
   ta:<area id> so a later redo only swaps those. */
var RDD=null; // {tid, state:'confirm'|'busy'|'drafts'|'error', drafts:[...], msg}
var RD_FULL=[['roomy','Roomy'],['comfy','Comfortable'],['packed','Packed']],RD_BUD=[['basic','Basic'],['mid','Mid'],['splurge','Splurge']],RD_DO=[['furn','Furniture'],['wall','Wall items'],['floor','Flooring'],['walls','Walls'],['light','Lights']];
// ready-made groups that show a good arrangement for a theme (sent to Claude as examples)
var RD_EX={'Bedroom':['bed-primary','bed-guest'],'Lounge':['lounge-tv','theater','bar'],'Game Room':['game'],'Gym':['gym'],'Workshop':['woodshop','maker','auto'],'Office':['office'],'Music':['music'],'Kitchen':['bar']};
function tOpt(t){var o=t.opt||{};return {full:o.full||'comfy',bud:o.bud||'mid',must:o.must||[],note:o.note||'',do:o.do||{furn:1,wall:1,floor:1,walls:1,light:1}}}
// what's in the area now (everything with its middle inside it; safety items the planner adds itself stay)
function rdInArea(t){return P.items.filter(function(it){if(typeof isAutoS==='function'&&isAutoS(it))return false;var c=defOf(it);if(!c)return false;var b=ibox(it);return fIn(t,b.x+b.w/2,b.y+b.d/2)})}

/* ---- what Claude is told ---- */
// an object counts for a theme through its category or any of its extra categories (cs)
function rdIn(c,th){return c.c===th||(Array.isArray(c.cs)&&c.cs.indexOf(th)>=0)}
function rdLibFor(th){var cats=[th,'Accessories','Storage & Utility'];return Object.keys(LIB).map(function(r){return LIB[r]}).filter(function(c){return c&&!c.ceiling&&(cats.indexOf(c.c)>=0||rdIn(c,th))&&c.w&&c.d})}
function rdLine(c){var k=kOf(c),cl=k[0]||k[1]||k[2]||k[3]?' clear F'+k[0]+'/B'+k[1]+'/L'+k[2]+'/R'+k[3]:'';return c.r+' | '+c.n+' | '+c.w+'×'+c.d+' ft'+(c.h?', '+c.h+' ft tall':'')+(isWM(c)?' | WALL-MOUNTED at '+(+c.y0||0)+' ft':'')+cl+(c.cost?' | $'+c.cost[0]+'–'+c.cost[1]:'')+(!rdIn(c,LIB_TH)?' | '+c.c:'')}
var LIB_TH='';
function rdSystem(th){LIB_TH=th;var lib=rdLibFor(th),fx=Object.keys(LIB).map(function(r){return LIB[r]}).filter(function(c){return c&&c.c==='Lighting – General'});
 var ex=(RD_EX[th]||[]).map(function(id){var S=SETS.filter(function(s){return s.id===id})[0];if(!S)return '';return '- '+S.n+': '+S.no+' Pieces (id, x, y, turn): '+S.p.map(function(q){return q[0]+' '+q[1]+','+q[2]+' t'+q[3]}).join('; ')}).filter(Boolean).join('\n');
 return 'You are the interior designer inside a floor-planning app for garages, workshops and "man caves". The owner is not a designer and uses plain words. You design ONE themed area: choose what goes in it from the library below and say roughly where each thing goes; the app then places everything exactly, checking fit, clearances, doors and walls. Answer with JSON only.\n\n'+
 'THEME: '+th+'\n\nLIBRARY (id | name | footprint width×depth | height | wall-mounted? | clearance needed in ft at Front/Back/Left/Right | price range | category if not '+th+'):\n'+lib.map(rdLine).join('\n')+'\n\n'+
 'FLOORING (type: colours): '+FMAT.map(function(m){return m[0]+' ('+m[1]+'): '+fVars(m[0]).map(function(v){return v.id}).join(', ')+(FDIR[m[0]]?'; direction r: '+FDIR[m[0]][1].map(function(q){return q[0]}).join(' or '):'')}).join(' | ')+'\n'+
 'WALL FINISHES: '+WMAT.map(function(m){return m[0]+' ('+m[1]+')'}).join(', ')+'. Colours for paintable ones (hex): '+WCOLS.map(function(c){return c[0]+' '+c[1]}).join(', ')+'\n'+
 'LIGHT FIXTURES (general ceiling lighting; the app hangs as many as the brightness needs, evenly spaced): '+fx.map(function(c){return c.r+' ('+c.n+')'}).join(', ')+'. Pendants, chandeliers and starbursts (cl-drum, cl-chand, cl-sputnik, cl-linear, cl-semi) are statement pieces that give little light each: only pick one when one or two of them can light the whole area; otherwise use recessed cans (cl-down), flat panels (cl-panel), flush domes (cl-flush), or high-bays / shop lights for shops and gyms. Brightness target fc: storage 10, lounge/bedroom 20-30, garage/shop 30-50, office 50, fabrication 75, fine detail 100. Colour temperature k: 2700 warm, 3000, 4000, 5000, 6500 daylight.\n\n'+
 (ex?'GOOD ARRANGEMENTS TO LEARN FROM (positions in feet from the group\'s top-left; turn 0 faces down/south, 1 faces left/west, 2 up/north, 3 right/east):\n'+ex+'\n\n':'')+
 'HOW TO ANSWER\n- Pick things that suit the theme, the space and the owner\'s wishes. Every id must come from the library above. Respect the budget choice if one is given; with none, choose good, sensible things that suit the room. Leave walkways: the area\'s clear floor should stay easy to move through, and doors must stay clear.\n- Size matters: the total footprint of everything, including each item\'s clearance, has to fit the area comfortably. Fill the area well, but never by squeezing things into each other\'s clearances or walkways.\n- For each item give "place": "wall" (back against a wall; add "wall": north/east/south/west if it matters), "centre", "corner", "near" / "beside" / "facing" (with "ref": the id of another item in your list, e.g. a sofa facing a TV, two sim rigs beside each other), "flank" (with "ref": one on each side of that item, e.g. two nightstands either side of the bed, two speakers either side of a TV; give qty 2), "divider" (along an open edge of the area, as a soft divider), or "any". Wall-mounted items always go on a wall. Order the list most important first.\n- Shop sense (the app enforces these too, so plan for them): a machine\'s listed front/back clearance is its feed path for long boards, so never put another machine in it; store lumber and sheet goods by the widest door into the area, since that is how material comes in; keep saws and other blade machines at least 5 ft from doorways; hang a fire extinguisher right beside an exit; keep flammables at least 6 ft from electrical panels, heaters, welders, grinders and compressors; anything that makes fumes (lasers, resin printers, soldering, heat presses, welding, finishing) goes on or near an OUTSIDE WALL, and add an exhaust fan (wl-exfan) on that outside wall beside them; keep 3D printers and resin out of the air of AC heads, fans and heaters; put support gear (compressors, extractors, chillers) right beside the machine it serves; tall storage stands with its back to a wall; leave headroom between wall shelves and the machines below them; every workshop or studio needs at least one main work or assembly surface (a workbench or big table) besides its machines.\n- Light levels (whole-room, like a real home): workshops and garages 50 fc (fine work gets a task light over the bench, not a brighter room); kitchens, offices and gyms 40–50; bathrooms 30; lounges, theaters and bars 10–20; bedrooms 10–20. Fixtures: in big areas pick higher-output ones so the ceiling isn\'t crowded with small strips: cl-shop8 (8 ft strip) for 8–12 ft ceilings, cl-hbl or cl-hbr high-bays for 14 ft and up.\n- flooring: one type, colour and direction that suit the use. walls: one finish (and colour if it can be painted) for the walls this area touches, or null to leave them. light: fixture, fc and k.\n- name: 2-4 words. idea: one plain sentence. why: up to 4 short plain reasons.\n\n'+
 'RUNS: things that stand side by side against one wall (kitchen cabinets and appliances, a bar, a line of benches or machines) go in "runs", not "items". List each run\'s ids in order starting from its "from" end (for a north or south wall: west or east; for an east or west wall: north or south; or centre). The app sets them touching, in that order, along that wall. For an L or U, give one run per wall and start the next run from the shared corner. A run cannot cross a door: add up its widths and make it fit the stretch of wall between the corner it starts from and the next door or corner (doors are listed with the area). For an island, table or prep table that faces a run, put it in "items" with place "across" and "ref" one of that run\'s ids: it goes parallel to the run with a 42–48 in aisle.\n'+
 'JSON SHAPE: {"name":"","idea":"","runs":[{"wall":"south","from":"west","items":["id","id"]}],"items":[{"id":"","qty":1,"place":"wall","wall":"north","ref":""}],"floor":{"m":"","v":"","r":0},"walls":{"m":"","c":"#hex or empty"} or null,"light":{"f":"","fc":30,"k":3000},"why":[""]}'}
// the area itself, in plain terms
function rdEdges(t){var c=fCells(t),R=fRuns(t),o=[],nm={'-1':'',1:''};
 var kindAt=function(px,py){if(px<0||py<0||px>P.room.w||py>P.room.d)return 'outside wall';var r0=fRoom(t),r=roomAt(px,py);return r!==r0?'wall':(fIn(t,px,py)?'inside':'open floor')};
 R.h.forEach(function(q){var y=q[0]/2,x0=q[1]/2,x1=q[2]/2,out=q[3]<0?1:-1,pk=kindAt((x0+x1)/2,y+out*.25);o.push((out<0?'north':'south')+' edge y='+y+' from x='+x0+' to '+x1+': '+(pk==='outside wall'?'OUTSIDE WALL':pk==='wall'?'WALL':'open (no wall)'))});
 R.v.forEach(function(q){var x=q[0]/2,y0=q[1]/2,y1=q[2]/2,out=q[3]<0?1:-1,pk=kindAt(x+out*.25,(y0+y1)/2);o.push((out<0?'west':'east')+' edge x='+x+' from y='+y0+' to '+y1+': '+(pk==='outside wall'?'OUTSIDE WALL':pk==='wall'?'WALL':'open (no wall)'))});return o}

/* ---- doors, and the shop-sense rules the placer enforces ---- */
// every door opening on the edge of the area: room doors (either side of a shared wall) and outside doors
function rdDoors(t){var o=[],add=function(a,b,k,len){var mx=(a.x+b.x)/2,my=(a.y+b.y)/2,hz=Math.abs(a.y-b.y)<1e-6,ins=hz?[[mx,my-.4,'s'],[mx,my+.4,'n']]:[[mx-.4,my,'e'],[mx+.4,my,'w']];
  ins.forEach(function(p){if(fIn(t,p[0],p[1]))o.push({x0:Math.min(a.x,b.x),y0:Math.min(a.y,b.y),x1:Math.max(a.x,b.x),y1:Math.max(a.y,b.y),k:k,len:len||Math.hypot(b.x-a.x,b.y-a.y),side:p[2]})})};
 (P.rooms||[]).forEach(function(r){(r.doors||[]).forEach(function(d){try{var g=dGeo(r,d);add(g.a,g.b,'door',g.L)}catch(_){}})});
 (P.edoors||[]).forEach(function(d){try{var g=eGeo(d);add(g.a,g.b,d.k==='roll'?'roll-up door':'outside door',d.len)}catch(_){}});return o}
function rdDoorText(d){var W={n:'north',s:'south',e:'east',w:'west'}[d.side];return d.k+' ('+d.len+' ft wide) in the '+W+' edge at '+(d.y0===d.y1?'x='+d.x0+' to '+d.x1:'y='+d.y0+' to '+d.y1)}
// distance between a box and a door opening (or another box)
function rdDist(b,s){var x1=s.x1!=null?s.x1:s.x+s.w,y1=s.y1!=null?s.y1:s.y+s.d,x0=s.x0!=null?s.x0:s.x,y0=s.y0!=null?s.y0:s.y;return Math.hypot(Math.max(0,x0-(b.x+b.w),b.x-x1),Math.max(0,y0-(b.y+b.d),b.y-y1))}
// the rules read each object's tags (the safety tags, editable in the object editor), not its name
var RDT=function(c,t){return !!c&&typeof hasTag==='function'&&hasTag(c,t)},
 RD_BLADE=function(c){return RDT(c,'blade')},  // kept 5 ft from doorways
 RD_TODOOR=function(c){return RDT(c,'ext')||RDT(c,'stock')}, RD_MAT=function(c){return RDT(c,'stock')},  // by the way in (stock by the widest door)
 RD_FUME=function(c){return RDT(c,'fume')},  // on or near an outside wall
 RD_VENT=function(c){return RDT(c,'vent')},  // exhaust fans: outside wall, near the fume makers
 // pairs kept apart (either order), in ft: flammables vs sparks, flame, heat, panels and compressors; drafts vs moving air
 RD_APART=[[function(c){return RDT(c,'flam')||RDT(c,'flamst')},function(c){return RDT(c,'spark')||RDT(c,'flame')||RDT(c,'heat')||RDT(c,'panelx')||RDT(c,'comp')},6],[function(c){return RDT(c,'air')},function(c){return RDT(c,'draft')},5]];
// minimum light by theme, in foot-candles
var RD_LUX={'Workshop':50,'Kitchen':40,'Office':40,'Gym':40,'Grow Room':40},RD_LUXMAX=70;
function rdPrompt(t,style,X){var o=tOpt(t),b=fBox(t),H=P.room.h||10,rm=fRoom(t),parts=fParts(t),keep=P.items.filter(function(it){var c=defOf(it);if(!c||c.ceiling)return false;var bb=ibox(it);return !fIn(t,bb.x+bb.w/2,bb.y+bb.d/2)&&bb.x<b.x+b.w+4&&bb.x+bb.w>b.x-4&&bb.y<b.y+b.d+4&&bb.y+bb.d>b.y-4});
  return 'AREA TO DESIGN: '+t.th+(rm?' in the room "'+(rm.n||'Room')+'"':' on the open floor of the building')+'. About '+Math.round(fArea(t))+' sq ft; ceiling '+(rm&&rm.h?Math.min(rm.h,H):H)+' ft.\n'+
  'Coordinates in feet: x grows to the east, y grows to the south. The area is made of these rectangles (x, y, width, depth): '+parts.map(function(p){return p.x+','+p.y+' '+p.w+'×'+p.d}).join('; ')+'.\n'+
  'Edges: '+rdEdges(t).join('; ')+'.\n'+
  (function(){var ds=rdDoors(t);if(!ds.length)return 'Doors into this area: none (people reach it from open floor).\n';var wide=ds.some(function(d){return d.len>=6});return 'Doors into this area: '+ds.map(rdDoorText).join('; ')+'.'+(wide?'':' No door wider than 5 ft, so long boards and sheets come in through these narrow doors.')+'\n'})()+
  (keep.length?'Nearby things that stay (outside the area): '+keep.slice(0,20).map(function(it){var c=defOf(it),bb=ibox(it);return c.n+' at '+bb.x+','+bb.y}).join('; ')+'.\n':'')+
  '\nUSE OF SPACE: make the best use of this area. Every part of the floor should have a purpose: things the owner would really use, plus the walkways and clearances they need. Don\'t leave big empty stretches unless they are deliberate (a main walkway, a play or court area, room to move around a machine). For an area this size that usually means things plus their listed clearances covering roughly '+Math.round(fArea(t)*.55)+'–'+Math.round(fArea(t)*.7)+' sq ft (55–70% of the floor), less for themes that need open floor (courts, gyms, dance or play space). Never trade away clearances, a clear path to every door, or safety to fit more in.\n'+(function(){var A=fArea(t),U=Math.round(A*.65),mh=0;o.must.forEach(function(r){var c=LIB[r];if(!c)return;var k=kOf(c);mh+=(c.w+k[2]+k[3])*(c.d+k[0]+k[1])});mh=Math.round(mh);var nm=nm;if(X){mh=Math.round(X.mh);nm=X.n}
   return '\nPLANNING THE WHOLE ROOM: '+(nm?'the owner\'s must-haves come first; with their clearances they take about '+mh+' sq ft of the roughly '+U+' sq ft this area can use well. ':'the owner named no must-haves, so choose the main pieces yourself. ')+
   (nm&&mh>U*1.1?'That is more than fits: list them most important first (the app places them in that order and reports what it could not fit), add only what they need to work, and keep walkways clear. ':nm&&mh>=U*.85?'They already fill most of it: add only what they need to work (a work surface, the support gear) and keep walkways clear. ':'Plan the rest of the space together with them as ONE layout: add the work surfaces and storage the work here needs (work or assembly tables, benches, shelving, cabinets, material racks) and, if it still makes sense, other pieces that suit the theme, up to the use-of-space target and no further. Arrange everything as a whole design: related stations near each other in the order the work flows, storage beside what it serves, clear walkways, nothing left over squeezed into a corner. ')+'\n'})()+
  (X?X.owner+'\n\n':
  '\nOWNER\'S CHOICES: budget: '+o.bud+(o.must.length?'; must include: '+o.must.map(function(r){return r+' ('+(LIB[r]?LIB[r].n:r)+')'}).join(', '):'')+(o.note?'; their words: "'+o.note+'"':'')+
  '; do: '+RD_DO.filter(function(d){return o.do[d[0]]}).map(function(d){return d[1].toLowerCase()}).join(', ')+' (leave out anything not listed: no items list if furniture and wall items are both off, floor null if flooring is off, walls null if walls is off, light null if lights is off).\n\n')+
  'THIS DRAFT: '+style+'\n\nAnswer with the JSON only.'}
var RD_STYLES=['Draft 1 of 2: the classic take most owners would love; a confident, well-balanced version of this theme.','Draft 2 of 2: a bolder, more distinctive take with a different layout idea and look from a typical setup (the other draft is the classic one), still practical.'];
function rdParse(text){var s=String(text||''),a=s.indexOf('{'),b=s.lastIndexOf('}');if(a<0||b<a)throw new Error('Claude didn\'t send a design back');return JSON.parse(s.slice(a,b+1))}

/* ---- placing a design (on a copy of the plan) ---- */
var FRONT=[[0,1],[-1,0],[0,-1],[1,0]],WSIDE=['north','east','south','west'];
function rdMask(t){var c=fCells(t),b=fBox(t),X0=Math.round(b.x*2),Y0=Math.round(b.y*2),nx=Math.round(b.w*2),ny=Math.round(b.d*2),S=new Int32Array((nx+1)*(ny+1));
 for(var j=0;j<ny;j++)for(var i=0;i<nx;i++){var v=c[(X0+i)+','+(Y0+j)]?1:0;S[(j+1)*(nx+1)+i+1]=v+S[j*(nx+1)+i+1]+S[(j+1)*(nx+1)+i]-S[j*(nx+1)+i]}
 return {in:function(bx){var i0=Math.round(bx.x*2)-X0,j0=Math.round(bx.y*2)-Y0,i1=Math.round((bx.x+bx.w)*2)-X0,j1=Math.round((bx.y+bx.d)*2)-Y0;if(i0<0||j0<0||i1>nx||j1>ny||i1<=i0||j1<=j0)return false;
  return S[j1*(nx+1)+i1]-S[j0*(nx+1)+i1]-S[j1*(nx+1)+i0]+S[j0*(nx+1)+i0]===(i1-i0)*(j1-j0)},box:b}}
function rdCentroid(t){var sx=0,sy=0,n=0;fParts(t).forEach(function(p){var a=p.w*p.d;sx+=(p.x+p.w/2)*a;sy+=(p.y+p.d/2)*a;n+=a});return {x:sx/n,y:sy/n}}
// one design → items, floor, light zone and wall finishes on the CURRENT P (call it on a copy)
function rdApply(t,plan){var out={fails:[],cost:[0,0],n:0},o=tOpt(t),W=P.room.w,D=P.room.d,M=rdMask(t),A=rdCentroid(t),bx=M.box,tid=t.id;
 // clear the area
 P.items=P.items.filter(function(it){if(it.ta===tid)return false;if(typeof isAutoS==='function'&&isAutoS(it))return true;var c=defOf(it);if(!c)return true;var b=ibox(it);return !fIn(t,b.x+b.w/2,b.y+b.d/2)});
 var placed=P.items.filter(function(it){return !isC(it)}).map(function(it){var m=dims(it,it.rot),b={x:it.x,y:it.y,w:m.w,d:m.d};return {b:b,c:clr(defOf(it),b,it.rot),d:defOf(it),r:it.r}});
 var units=[];(Array.isArray(plan.items)?plan.items:[]).forEach(function(q,i){var c=q&&LIB[q.id];if(!c||c.ceiling)return;
  if(isWM(c)?!o.do.wall:!o.do.furn)return;for(var n=0;n<Math.max(1,Math.min(12,Math.round(+q.qty)||1));n++)units.push({c:c,q:q,i:i})});
 if(o.do.wall&&LIB['sf-ext']&&typeof tagsOf==='function'&&!units.some(function(u){return RDT(u.c,'ext')})&&units.some(function(u){var tg=tagsOf(u.c);return ['spark','flame','heat','vapor','flam','dust'].some(function(x){return tg.indexOf(x)>=0})}))units.push({c:LIB['sf-ext'],q:{place:'wall'},i:999});
 // big floor pieces first (in Claude's order of importance within size bands), wall-mounted last
 units.sort(function(a,b){var wa=isWM(a.c)?1:0,wb=isWM(b.c)?1:0;if(wa!==wb)return wa-wb;var xa=a.q&&a.q.place==='across'?0:1,xb=b.q&&b.q.place==='across'?0:1;if(xa!==xb)return xa-xb;var sa=a.c.w*a.c.d,sb=b.c.w*b.c.d;return (sb>=20?1:0)-(sa>=20?1:0)||a.i-b.i||sb-sa});
 var got={},OUT=rdEdges(t).some(function(e){return /OUTSIDE WALL/.test(e)}),DR=rdDoors(t),DRW=DR.filter(function(d){return d.len>=6}),DRM=DRW.length?DRW:DR;
 // runs: things that stand side by side along one wall, touching, in the order given (kitchen cabinets and appliances, a bar, benches)
 var addRec=function(c,b,rot){var ni={u:newU(),r:c.r,x:b.x,y:b.y,rot:rot,n:P.uid,placed:1,ta:tid};P.items.push(ni);if(!P.defs)P.defs={};if(!P.defs[c.r])P.defs[c.r]=JSON.parse(JSON.stringify(c));var rec={b:b,c:clr(c,b,rot),d:c,r:c.r,rot:rot,ta:1};placed.push(rec);got[c.r]=got[c.r]||rec;got[c.r+'#']={x:b.x+b.w/2,y:b.y+b.d/2};out.n++;if(c.cost){out.cost[0]+=c.cost[0];out.cost[1]+=c.cost[1]}return rec};
 (Array.isArray(plan.runs)?plan.runs:[]).forEach(function(run){if(!run)return;var side=WSIDE.indexOf(String(run.wall||'').toLowerCase());if(side<0)return;
  var all=(Array.isArray(run.items)?run.items:[]).map(function(x){return LIB[typeof x==='string'?x:x&&x.id]}).filter(function(c){return c&&!c.ceiling&&!isWM(c)});if(!all.length)return;
  var rot=side,hor=side%2===0,lo=hor?bx.x:bx.y,hi=hor?bx.x+bx.w:bx.y+bx.d,fr=String(run.from||'').toLowerCase(),dir=(fr==='east'||fr==='south')?-1:1,mid=fr==='centre'||fr==='center',
   // cabinets of another run may stand in this run's corner (an L), so their clearances don't block it
   pl2=placed.map(function(p){return p.run?{b:p.b,c:p.b,d:p.d}:p});
  var tryRun=function(cs,near){var lens=cs.map(function(c){var m=dims({r:c.r},rot);return hor?m.w:m.d}),L=lens.reduce(function(a,b){return a+b},0),starts=[];if(L>hi-lo)return null;
   for(var q=0;q<=hi-lo-L+1e-6;q+=.5)if(!near||mid||q<=near)starts.push(q);if(WT/2<=hi-lo-L)starts.splice(1,0,WT/2);if(mid)starts.sort(function(a,b){return Math.abs(a-(hi-lo-L)/2)-Math.abs(b-(hi-lo-L)/2)});
   var best=null;[WT/2,0,.25,.5].forEach(function(ins){for(var si=0;si<starts.length&&!best;si++){var st=starts[si],cur=dir>0?lo+st:hi-st,trial=[],good=true;
    for(var k=0;k<cs.length&&good;k++){var c=cs[k],m=dims({r:c.r},rot),al=lens[k],b={w:m.w,d:m.d};if(hor){b.x=dir>0?cur:cur-al;b.y=side===0?bx.y+ins:bx.y+bx.d-m.d-ins}else{b.y=dir>0?cur:cur-al;b.x=side===3?bx.x+ins:bx.x+bx.w-m.w-ins}cur+=dir*al;
     if(!M.in(b)||!ok(b,clr(c,b,rot),pl2.concat(trial),W,D,c)){good=false;break}if(DR.length&&RD_BLADE(c)&&DR.some(function(d){return rdDist(b,d)<5})){good=false;break}trial.push({b:b,c:clr(c,b,rot),d:c,r:c.r,rot:rot,ta:1})}
    if(good)best=trial}});return best};
  // the whole run, or failing that the longest stretch of it from its start that fits; the rest goes beside it
  // first keep the run's start near the end it was given (the whole run, then the longest stretch that fits there); only then let it slide along the wall
  var best=null,n=all.length;for(;n>0&&!best;n--)best=tryRun(all.slice(0,n),4.5);if(best)n++;else{best=tryRun(all,0);n=best?all.length:0}
  var last=null;(best||[]).forEach(function(tr){last=addRec(tr.d,tr.b,rot);last.run=1;var ui=-1;units.some(function(u,i){if(u.c.r===tr.r){ui=i;return true}});if(ui>=0)units.splice(ui,1)});
  all.slice(n).forEach(function(c){var at=units.findIndex(function(u){return isWM(u.c)});units.splice(at<0?units.length:at,0,{c:c,q:last?{place:'wall',ref:last.r}:{place:'wall',wall:WSIDE[side]},i:500})})});

 units.forEach(function(u){var c=u.c,q=u.q,it={u:'tmp',r:c.r,x:0,y:0,rot:0},k=kind(c),pl=String(q.place||'any').toLowerCase(),side=WSIDE.indexOf(String(q.wall||'').toLowerCase()),ref=q.ref&&got[q.ref]?got[q.ref]:null;
  // nightstands always go either side of a bed, whatever the plan said
  if(/night ?stand|bedside/i.test(c.n)){var bed=placed.filter(function(p){return p.d&&/\bbed\b|futon|daybed|bunk/i.test(p.d.n)&&p.ta})[0];if(bed){ref=bed;pl='flank'}}
  var SEAT=/^(kr-island|kr-islsink|l-barc|l-bar|l-rail|f-hightop)$/;if(/stool/i.test(c.n)){if(!ref||!SEAT.test(ref.r||'')){var sr=placed.filter(function(p){return p.ta&&SEAT.test(p.r||'')});if(sr.length)ref=sr[0]}if(ref&&SEAT.test(ref.r||''))pl='seat'}
  if(pl==='flank'&&!ref)pl='any';var fl=null;
  if(pl==='flank'){var used=ref.fl||{},sides=[-1,1].filter(function(z){return !used[z]});if(!sides.length)pl='near';else fl={ref:ref,sides:sides}}
  var placedFl=fl||pl==='seat'?placed.map(function(p){return p===(fl?fl.ref:ref)?{b:p.b,c:p.b,d:p.d}:p}):null;
  var cands=isWM(c)?wmSpots(it,W,D):wallSpots(it,W,D).concat(roomWallSpots(it));
  if(!isWM(c)){[0,1,2,3].forEach(function(rot){var m=dims(it,rot);for(var y=Math.ceil(bx.y*2)/2;y+m.d<=bx.y+bx.d+1e-6;y+=.5)for(var x=Math.ceil(bx.x*2)/2;x+m.w<=bx.x+bx.w+1e-6;x+=.5)cands.push({x:x,y:y,rot:rot,t:1e4})})}
  var best=null;
  for(var j=0;j<cands.length;j++){var s=cands[j],mm=dims(it,s.rot),bb={x:s.x,y:s.y,w:mm.w,d:mm.d};if(!M.in(bb))continue;var c2=clr(c,bb,s.rot);if(fl||pl==='seat'){if(!ok(bb,bb,placedFl,W,D,c))continue}else if(!ok(bb,c2,placed,W,D,c))continue;
   var ce={x:bb.x+bb.w/2,y:bb.y+bb.d/2},onWall=s.t<1e4,sc=0,dA=Math.hypot(ce.x-A.x,ce.y-A.y);
   if(isWM(c)||pl==='wall'){sc=(onWall?0:40)+(side>=0&&s.rot!==side?25:0)+(ref?rdDist(bb,ref.b)*4+Math.hypot(ce.x-(ref.b.x+ref.b.w/2),ce.y-(ref.b.y+ref.b.d/2))*.6:dA*.15)}
   else if(pl==='centre'||pl==='center'){sc=dA+(onWall?6:0)}
   else if(pl==='corner'){var cs=[[bx.x,bx.y],[bx.x+bx.w,bx.y],[bx.x,bx.y+bx.d],[bx.x+bx.w,bx.y+bx.d]];sc=Math.min.apply(null,cs.map(function(p){return Math.hypot(ce.x-p[0],ce.y-p[1])}))+(onWall?0:5)+(side>=0&&s.rot!==side?25:0)}
   else if((pl==='near'||pl==='beside'||pl==='facing')&&ref){var rc={x:ref.b.x+ref.b.w/2,y:ref.b.y+ref.b.d/2},dist=Math.hypot(ce.x-rc.x,ce.y-rc.y);
    if(pl==='facing'){var f=FRONT[s.rot],vx=(rc.x-ce.x)/(dist||1),vy=(rc.y-ce.y)/(dist||1);sc=Math.abs(dist-Math.max(6,Math.min(12,dist)))+(1-(f[0]*vx+f[1]*vy))*12+Math.abs(dist-9)*.6}
    else sc=rdDist(bb,ref.b)*(pl==='beside'?8:1.5)+dist*.1+(pl==='beside'&&s.rot!==ref.rot?3:0)}
   else if(pl==='flank'&&fl){var rb=fl.ref.b,rr=fl.ref.rot,ax=rr%2===0;sc=1e9;
    fl.sides.forEach(function(z){var tx,ty;if(ax){tx=z<0?rb.x-bb.w:rb.x+rb.w;ty=rr===0?rb.y:rb.y+rb.d-bb.d}else{ty=z<0?rb.y-bb.d:rb.y+rb.d;tx=rr===1?rb.x+rb.w-bb.w:rb.x}
     var dd=Math.hypot(bb.x-tx,bb.y-ty)+(s.rot!==rr?4:0);if(dd<sc){sc=dd;s.z=z}})}
   else if(pl==='across'&&ref){var dd3=rdDist(bb,ref.b),rc3={x:ref.b.x+ref.b.w/2,y:ref.b.y+ref.b.d/2},par=(bb.w>=bb.d)===(ref.b.w>=ref.b.d);sc=Math.abs(dd3-3.75)*12+Math.hypot(ce.x-rc3.x,ce.y-rc3.y)*.15+(par?0:8)+(onWall?30:0)}
   else if(pl==='seat'){var rb2=ref.b,dd2=rdDist(bb,rb2),lng=rb2.w>=rb2.d;sc=dd2*25+(lng?Math.abs(ce.x-(rb2.x+rb2.w/2))*.2:Math.abs(ce.y-(rb2.y+rb2.d/2))*.2)+(onWall?20:0)}
   else if(pl==='divider'){var e=Math.min(ce.x-bx.x,bx.x+bx.w-ce.x,ce.y-bx.y,bx.y+bx.d-ce.y);sc=e+(onWall?20:0)}
   else sc=(k==='wall'?(onWall?0:15):k==='center'?dA:dA*.3)+(onWall&&k==='center'?4:0);
   // shop sense: blades away from doorways, flammables away from sparks and heat, extinguishers and lumber by the way in
   var pen=0;if(DR.length&&RD_BLADE(c)&&DR.some(function(d){return rdDist(bb,d)<5}))pen+=300;
   RD_APART.forEach(function(q){var a=q[0](c),b2=q[1](c);if(a||b2)placed.forEach(function(p){if(p.d&&((a&&q[1](p.d))||(b2&&q[0](p.d)))&&rdDist(bb,p.b)<q[2])pen+=300})});
   // wall items need headroom over whatever stands below them
   if(isWM(c)){var y0=+c.y0||0;placed.forEach(function(p){if(p.d&&!isWM(p.d)&&!p.d.ceiling&&rdDist(bb,p.b)<.25&&(+p.d.h||0)>y0-.5)pen+=300})}  // over it or right beside it (3D models run a little past their footprint)
   // support gear (compressors, extractors, chillers) tucks against a wall rather than standing in the walkway
   if(!isWM(c)&&RDT(c,'support')&&!onWall)pen+=10;
   // tall storage and other back-to-the-wall things keep their back to a wall
   if(!isWM(c)&&k==='wall'&&!onWall&&pl!=='centre'&&pl!=='center'&&pl!=='divider')pen+=30;
   // fumes go out: fume makers and exhaust fans by an outside wall (fans near the fume makers)
   if(OUT){var od=Math.min(bb.x,W-bb.x-bb.w,bb.y,D-bb.y-bb.d);if(RD_FUME(c))pen+=Math.max(0,od)*.6;
    if(RD_VENT(c)){pen+=od>.6?60:0;var fans=placed.filter(function(p){return p.ta&&p.d&&RD_VENT(p.d)}),fm=placed.filter(function(p){return p.ta&&p.d&&RD_FUME(p.d)}),open=fm.filter(function(p){return !fans.some(function(f){return rdDist(f.b,p.b)<6})});if(!open.length)open=fm;if(open.length)pen+=Math.min.apply(null,open.map(function(p){return rdDist(bb,p.b)}))*.8;fans.forEach(function(f){if(rdDist(bb,f.b)<6)pen+=40})}}
   if(DR.length&&RD_TODOOR(c)){var dl=RD_MAT(c)?DRM:DR;sc=Math.min.apply(null,dl.map(function(d){return rdDist(bb,d)}))*2+(isWM(c)||onWall?0:15)}
   sc+=pen;
   // keep twins together
   if(got[c.r+'#']&&pl!=='flank'&&!RD_VENT(c))sc+=Math.hypot(ce.x-got[c.r+'#'].x,ce.y-got[c.r+'#'].y)*.3;
   if(!best||sc<best.sc-1e-9)best={x:s.x,y:s.y,rot:s.rot,b:bb,c:c2,sc:sc,z:s.z}}
  if(!best){out.fails.push(c.n+(isWM(c)&&!rdEdges(t).some(function(e){return /WALL/.test(e)})?' (needs a wall)':''));return}
  var ni={u:newU(),r:c.r,x:best.x,y:best.y,rot:best.rot,n:P.uid,placed:1,ta:tid};P.items.push(ni);if(!P.defs)P.defs={};if(!P.defs[c.r])P.defs[c.r]=JSON.parse(JSON.stringify(c));
  if(fl&&best.z){fl.ref.fl=fl.ref.fl||{};fl.ref.fl[best.z]=1}
  var rec={b:best.b,c:best.c,d:c,r:c.r,rot:best.rot,ta:1};placed.push(rec);got[c.r]=got[c.r]||rec;got[c.r+'#']={x:best.b.x+best.b.w/2,y:best.b.y+best.b.d/2};
  out.n++;if(c.cost){out.cost[0]+=c.cost[0];out.cost[1]+=c.cost[1]}});
 var area=fArea(t),cells=fCells(t);
 // how much of the floor the design uses: things plus their clearances, as a share of the area
 (function(){var m={},n=0,u=0;Object.keys(cells).forEach(function(k){m[k]=0;n++});placed.forEach(function(p){if(!p.ta||!p.d||isWM(p.d))return;[p.b,p.c].forEach(function(bx){if(!bx)return;for(var i=Math.floor(bx.x*2);i<Math.ceil((bx.x+bx.w)*2);i++)for(var j=Math.floor(bx.y*2);j<Math.ceil((bx.y+bx.d)*2);j++){var k=i+','+j;if(m[k]===0){m[k]=1;u++}}})});out.used=n?Math.round(u/n*100):0})();
 // flooring: replaces any floor under the area
 var fl=plan.floor;if(o.do.floor&&fl&&FMAT.some(function(m){return m[0]===fl.m})){P.floors=FL().filter(function(f){var fc=fCells(f),k2={},ch=false;Object.keys(fc).forEach(function(k){if(cells[k])ch=true;else k2[k]=1});if(!ch)return true;return fSetCells(f,k2)});
  P.fid=(P.fid||0)+1;var nf={id:'f'+P.fid,m:fl.m,ta:tid,x:0,y:0,w:0,d:0};fSetCells(nf,cells);var vv=fV(fl.m,fl.v);if(vv!==fVars(fl.m)[0])nf.v=vv.id;if(FDIR[fl.m]&&FDIR[fl.m][1].some(function(q){return q[0]===+fl.r&&q[0]}))nf.r=+fl.r;FL().push(nf);
  var fm=fMat(fl.m);out.cost[0]+=fm[3]*area;out.cost[1]+=fm[4]*area;out.floor=fName(nf)}
 // lights: one zone in the area's shape, replacing zones over it
 var li=plan.light;if(o.do.light&&li){var fxc=LIB[li.f]&&LIB[li.f].c==='Lighting – General'?li.f:null;P.zones=ZN().filter(function(z){var zc=fCells(z),k2={},ch=false;Object.keys(zc).forEach(function(k){if(cells[k])ch=true;else k2[k]=1});if(!ch)return true;return fSetCells(z,k2)});
  P.zid=(P.zid||0)+1;var z={id:'z'+P.zid,x:0,y:0,w:0,d:0,f:fxc,fc:Math.max(5,Math.min(150,Math.round((+li.fc||30)/5)*5)),rc:null,adj:{},ta:tid};fSetCells(z,cells);var kk=ZK.filter(function(q){return q[0]===+li.k})[0];if(kk)z.k=kk[0];
  var lx=RD_LUX[t.th];if(lx&&z.fc<lx)z.fc=lx;if(z.fc>RD_LUXMAX)z.fc=RD_LUXMAX;
  ZN().push(z);
  // a statement fixture that would need a crowd of copies to light the area is swapped for plain recessed or shop lighting
  var cnt=function(){try{return zLayout(z).pts.filter(function(p){return !p.bl}).length}catch(_){return 0}},dec=/^cl-(drum|chand|sputnik|linear|semi)$/;
  if(fxc&&dec.test(fxc)&&cnt()>2){var shop=/Workshop|Gym|Sport|Grow Room/.test(t.th),alt=(shop?['cl-shop8','cl-hbr','cl-shop','cl-panel']:['cl-down','cl-panel','cl-flush']).filter(function(r){return LIB[r]})[0];if(alt){z.f=fxc=alt}}
  if(fxc&&!P.defs[fxc])P.defs[fxc]=JSON.parse(JSON.stringify(LIB[fxc]));var nfx=cnt();out.light=(nfx?nfx+' × ':'')+(fxc?LIB[fxc].n:'Lights')+', '+z.fc+' fc'}
 // wall finishes: the stretches of wall the area touches
 var wl=plan.walls;if(o.do.walls&&wl&&WMAT.some(function(m){return m[0]===wl.m})&&typeof wvFaces==='function'){var col=/^#[0-9a-f]{6}$/i.test(wl.c||'')&&wmat(wl.m)[5]?wl.c:wfCol0(wl.m),len=0;
  wvFaces().forEach(function(f){var runs=[],cur=null;for(var tt=f.a;tt<f.b-1e-6;tt+=.5){var m=tt+.25,px=f.ax==='x'?m:f.at+f.vs*.25,py=f.ax==='x'?f.at+f.vs*.25:m;
    if(cells[Math.floor(px*2)+','+Math.floor(py*2)]){if(cur&&Math.abs(cur.b-tt)<1e-6)cur.b=tt+.5;else{cur={a:tt,b:tt+.5};runs.push(cur)}}}
   runs.forEach(function(r){if(r.b-r.a<1)return;P.wfin=WF().filter(function(a){return !(a.ax===f.ax&&Math.abs(a.at-f.at)<.02&&a.vs===f.vs&&a.t<r.b-1e-6&&r.a<a.t+a.w-1e-6)});
    P.wfid=(P.wfid||0)+1;WF().push({id:P.wfid,m:wl.m,c:col,ax:f.ax,at:f.at,vs:f.vs,t:r.a,w:r.b-r.a,y:0,h:f.h,ta:tid});len+=(r.b-r.a)*f.h})});
  var wm=wmat(wl.m);out.cost[0]+=wm[3]*len;out.cost[1]+=wm[4]*len;out.walls=wm[1]+(len?' ('+Math.round(len)+' sq ft)':'')}
 return out}
// run a design on a copy of the plan; P is put back afterwards
function rdTry(t,plan,all){var keep=P,ss=snapP();P=JSON.parse(ss);var t2=(P.themes||[]).filter(function(q){return q.id===t.id})[0]||t,res;if(all)t2.opt=Object.assign({},t2.opt||{},{do:{furn:1,wall:1,floor:1,walls:1,light:1}});try{res=rdApply(t2,plan);t2.done=1;t2.draft=String(plan.name||'');res.P=snapP()}finally{P=keep}return res}

/* ---- the flow ---- */
/* how Room Designer reaches Claude: the backend on the sites; the test copy (an artifact) swaps rdAsk for its own Claude access, so its designs go on Adam's Claude plan */
var rdAsk=window.__rdAsk||function(b){return api('POST','/api/design',b)},rdCan=function(){return !!window.__rdAsk||!!tok};
function rdFill(t){if(!rdCan()){toast('Sign in to use Room Designer');return}var o=tOpt(t);if(!RD_DO.some(function(d){return o.do[d[0]]})){toast('Tick at least one thing for Claude to do under More options');return}
 RDD={tid:t.id,state:'busy',drafts:[null,null],t0:Date.now()};render();var sys=rdSystem(t.th),tid=t.id;
 RD_STYLES.forEach(function(st,i){rdAsk({system:sys,prompt:rdPrompt(t,st)}).then(function(j){if(!RDD||RDD.tid!==tid)return;var plan=rdParse(j.text),tt=tBy(tid);if(!tt)return;var res=rdTry(tt,plan);RDD.drafts[i]={plan:plan,res:res,cost:j.cost||0,model:j.model||'',cut:!!j.truncated,raw:j.text};rdDone()})
  .catch(function(e){if(!RDD||RDD.tid!==tid)return;RDD.drafts[i]={err:(e&&e.message)||'Claude couldn\'t make this draft'};rdDone()})})}
function rdDone(){if(RDD.drafts.every(Boolean)){RDD.state='drafts';RDD.secs=Math.round((Date.now()-RDD.t0)/1000);if(typeof aiUseLoad==='function')aiUseLoad()}render()}
function rdUse(i){var d=RDD&&RDD.drafts[i];if(!d||!d.res)return;var before=snapP(),t=tBy(RDD.tid);if(!t)return;P=JSON.parse(d.res.P);hist.push(before);if(hist.length>60)hist.shift();fut=[];persist();RDD=null;selT=t.id;ghost&&G.ghost&&(G.ghost.innerHTML='');toast('Draft placed: '+(d.plan.name||'design')+'. Undo takes it back.');render()}
// 3D: walk the draft before choosing; leaving Explore puts the plan back
var RDPV=null;
function rdLook(i){var d=RDD&&RDD.drafts[i];if(!d||!d.res)return;RDPV={P:snapP(),i:i};P=JSON.parse(d.res.P);var t=tBy(RDD.tid),c=t?rdCentroid(t):null;
 try{var k='sp-expos-'+(P.id||'cur');RDPV.pos=[k,localStorage.getItem(k)];if(c)localStorage.setItem(k,JSON.stringify({x:c.x,z:c.y,yaw:0,pitch:-.35,W:P.room.w,D:P.room.d}))}catch(_){}setExplore(true);rdPvBar()}
function rdPvBar(){var b=document.getElementById('rdpv');if(!RDPV){if(b)b.remove();return}if(!b){b=document.createElement('div');b.id='rdpv';b.className='rdpv';document.body.appendChild(b)}
 var d=RDD&&RDD.drafts[RDPV.i];b.innerHTML='<span>'+RDSP+'Previewing <b>'+esc(RDPV.name||(d&&d.plan?d.plan.name||'draft':'draft'))+'</b> in 3D · Esc to go back</span><button type="button" id="rdpv-back">‹ Back to the drafts</button>';document.getElementById('rdpv-back').onclick=function(){setExplore(false)}}
(function(){var se=setExplore;setExplore=function(on){se(on);if(!on&&RDPV){var pv=RDPV;P=JSON.parse(pv.P);RDPV=null;try{if(pv.pos){if(pv.pos[1]==null)localStorage.removeItem(pv.pos[0]);else localStorage.setItem(pv.pos[0],pv.pos[1])}}catch(_){}rdPvBar();render();if(typeof rdxBack==='function')rdxBack()}};var pe=persist;persist=function(){if(RDPV)return;return pe.apply(this,arguments)}})();
// hovering a draft shows it on the plan
function rdGhost(i){if(!G.ghost)return;var d=i!=null&&RDD&&RDD.drafts[i];if(!d||!d.res){G.ghost.innerHTML='';return}var Q=JSON.parse(d.res.P),k=1/scale(),h='';
 (Q.items||[]).forEach(function(it){if(it.ta!==RDD.tid)return;var c=(Q.defs&&Q.defs[it.r])||LIB[it.r];if(!c)return;var sw=it.rot%2,w=sw?c.d:c.w,dd=sw?c.w:c.d;h+='<rect x="'+it.x+'" y="'+it.y+'" width="'+w+'" height="'+dd+'" rx=".25" fill="#7c4dff33" stroke="#7c4dff" stroke-width="'+(1.4*k)+'"/>'});
 G.ghost.innerHTML='<g pointer-events="none">'+h+'</g>'}
// small plan picture of a draft: the area, its floor colour and the things placed
function rdPic(d,t){var Q=JSON.parse(d.res.P),b=fBox(t),pad=2,vb=(b.x-pad)+' '+(b.y-pad)+' '+(b.w+2*pad)+' '+(b.d+2*pad),k=Math.max(b.w,b.d)/160,s='';
 var fl=(Q.floors||[]).filter(function(f){return f.ta===t.id})[0],fc=fl?fV(fl.m,fl.v).c:'#f3f1ec';
 s+='<path d="'+fParts(t).map(function(p){return 'M'+p.x+' '+p.y+'h'+p.w+'v'+p.d+'h'+(-p.w)+'Z'}).join('')+'" fill="'+fc+'"/><path d="'+fOutline(t)+'" fill="none" stroke="#3a3833" stroke-width="'+(2*k)+'"/>';
 (Q.items||[]).forEach(function(it){if(it.ta!==t.id)return;var c=(Q.defs&&Q.defs[it.r])||LIB[it.r];if(!c)return;var sw=it.rot%2,w=sw?c.d:c.w,dd=sw?c.w:c.d;
  s+='<g transform="translate('+(it.x+w/2)+' '+(it.y+dd/2)+') rotate('+(it.rot*90)+')">'+(typeof ICONS!=='undefined'&&ICONS[it.r]?ICONS[it.r](c.w,c.d):'<rect x="'+(-c.w/2)+'" y="'+(-c.d/2)+'" width="'+c.w+'" height="'+c.d+'" rx=".3" fill="#fff" stroke="#6b6960" stroke-width="'+k+'"/>')+'</g>'});
 return '<svg viewBox="'+vb+'" preserveAspectRatio="xMidYMid meet" aria-hidden="true">'+s+'</svg>'}
function rdGroup(a){var n={},o=[];a.forEach(function(x){if(!n[x]){n[x]=0;o.push(x)}n[x]++});return o.map(function(x){return x+(n[x]>1?' ×'+n[x]:'')}).join(', ')}
function money0(n){return '$'+Math.round(n).toLocaleString()}
function rdCost(c){if(!c[0]&&!c[1])return '';var r=function(v){return v>=1000?'$'+(Math.round(v/100)/10)+'k':money0(v)};return r(c[0])+'–'+r(c[1])}

/* ---- the card ---- */
function themeCard(){var t=tBy(selT);if(!t)return '';var c=thCol(t.th),o=tOpt(t),inA=rdInArea(t).length,dd=RDD&&RDD.tid===t.id?RDD:null;
 var h='<div class="card rdsel"><span class="lab">Themed area</span><div class="rdarea" style="--c:'+c+';cursor:default"><i></i><span><b>'+esc(t.th)+'</b><small>'+esc(tWhere(t))+' · '+Math.round(fArea(t))+' sq ft</small></span><em class="'+(t.done?'done':'rdy')+'">'+(t.done?'Filled':'Ready to fill')+'</em></div>';
 var rd=t.rd,nd=rd?rd.drafts.length:0,u=rd&&rd.used?rd.drafts.filter(function(d){return d.id===rd.used.id})[0]:null;
 h+=(u?'<p class="muted" style="margin:10px 2px 0">Using Draft '+u.no+' · '+esc(u.name)+'</p>':'')+'<button type="button" class="rdfill" id="rdx-go" style="margin-top:10px"'+(rdCan()?'':' disabled title="Sign in to use Room Designer"')+'>'+RDSP+(nd?'Room Designer · '+nd+' draft'+(nd>1?'s':''):'Fill it in with Claude')+'</button>'+
  (rdCan()?'':'<p class="muted" style="margin:6px 2px 0;font-size:12px">Sign in to use Room Designer.</p>')+
  '<p class="muted" style="margin:8px 2px 0;font-size:12.5px;line-height:1.45">'+(nd?'Your drafts for this area are saved. Open Room Designer to compare them, change one or make another.':'Pick what has to be in it, the look and budget, then compare drafts. What’s in the area now is only replaced when you pick a draft.')+'</p>';
 return h+'<div class="rdbtns" style="margin-top:12px"><button type="button" class="btn" id="t-back">‹ All areas</button><button type="button" class="btn" id="t-del" style="color:#b42318">Delete area</button></div></div>'}
var RDOPEN=false;
function themeCardWire(){var t=tBy(selT);if(!t)return;var g=function(id){return document.getElementById(id)},set=function(fn){var before=snapP();t.opt=Object.assign({},tOpt(t));fn(t.opt);hist.push(before);fut=[];persist()};
 var det=document.querySelector('#side .rdopts');if(det)det.ontoggle=function(){RDOPEN=det.open};
 if(g('rdx-go'))g('rdx-go').onclick=function(){rdxOpen(t)};if(g('rd-fill'))g('rd-fill').onclick=function(){if(rdInArea(t).length||t.done||FL().some(function(f){return f.ta!==t.id&&Object.keys(fCells(f)).some(function(k){return fCells(t)[k]})})){RDD={tid:t.id,state:'confirm'};render()}else rdFill(t)};
 if(g('rd-go'))g('rd-go').onclick=function(){rdFill(t)};
 document.querySelectorAll('#rd-cancel').forEach(function(b){b.onclick=function(){RDD=null;rdGhost(null);render()}});
 if(g('rd-again'))g('rd-again').onclick=function(){rdGhost(null);rdFill(t)};
 document.querySelectorAll('#side [data-bud]').forEach(function(b){b.onclick=function(){set(function(o){o.bud=b.dataset.bud});render()}});
 document.querySelectorAll('#side [data-must]').forEach(function(b){b.onclick=function(){set(function(o){var m=(o.must||[]).slice(),i=m.indexOf(b.dataset.must);if(i>=0)m.splice(i,1);else m.push(b.dataset.must);o.must=m});render()}});
 document.querySelectorAll('#side [data-do]').forEach(function(b){b.onchange=function(){set(function(o){o.do=Object.assign({},tOpt(t).do);if(b.checked)o.do[b.dataset.do]=1;else delete o.do[b.dataset.do]})}});
 var nt=g('rd-note');if(nt)nt.onchange=function(){set(function(o){o.note=nt.value.slice(0,400)})};
 document.querySelectorAll('#side .rdd[data-d]').forEach(function(c){c.onmouseenter=function(){rdGhost(+c.dataset.d)};c.onmouseleave=function(){rdGhost(null)}});
 document.querySelectorAll('#side [data-use]').forEach(function(b){b.onclick=function(){rdUse(+b.dataset.use)}});
 document.querySelectorAll('#side [data-look]').forEach(function(b){b.onclick=function(){rdLook(+b.dataset.look)}})}
