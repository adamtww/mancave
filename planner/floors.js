/* ---------------- floor surfaces (Ground level) ----------------
   A floor is a flat rectangle of one material (wood, carpet, rubber, a rink, a parking bay...). It lies under
   everything: objects ignore it when they're placed, so a sofa sits on the carpet and a car parks in the bay.
   Floors can't overlap each other or cross a room wall. Drag the card at the top of the objects menu onto the plan,
   then size it and pick the material in the right panel.
   Shape works like rooms in the old app: a floor is its main rectangle plus extra rectangles (f.ex, relative to x,y),
   kept on a half-foot grid. Every straight edge has a handle; pulling one out adds only open floor (it flows around
   other floors and stops at room walls), pushing it in trims. */
var FMAT=[
 ['wood','Wood planks','#cf9f68',6,12,'Engineered wood or luxury vinyl plank. Vinyl is the easy pick over a slab: waterproof and warm underfoot.'],
 ['carpet','Carpet tile','#8d93a3',3,8,'Commercial carpet tiles: quiet and soft, and a stained tile can be swapped out.'],
 ['rubber','Rubber gym tile','#3d4045',4,10,'3/8–3/4 in rubber tiles for a gym: protect the slab from dropped weights and soften footing.'],
 ['epoxy','Epoxy coating','#a3abb2',4,9,'Two-part epoxy with flakes over the concrete. Tough and easy to clean; good in a garage or shop.'],
 ['sport','Sport court tile','#3c7fc6',5,9,'Snap-together polypropylene tiles for basketball, pickleball and the like. Lay straight on the slab.'],
 ['turf','Turf','#5fa94b',3,7,'Indoor artificial turf over a pad: golf, sled pushes, kids play area.'],
 ['rink','Roller rink','#e2c391',8,16,'Polished maple (or a sealed, coated slab) with the skating oval and centre circle painted on. Skate the oval counter-clockwise; leave the middle for practice.'],
 ['park','Parking bay','#bdbab2',1,3,'Sealed concrete with painted bay lines. Cost is sealing and striping.'],
 ['tile','Tile','#e6e7e2',8,20,'Porcelain or ceramic tile: bathrooms, kitchens and bars.']];
// colours / finishes per type: {id,n,c base,c2 second tone,d detail (grain, grout, flecks),l light fleck,ln painted lines,b checker,s tile size ft}.
// The first one is the look the type always had, so a floor with no f.v (older layouts) stays the same.
var FVAR={
 wood:[{id:'oak',n:'Natural oak',c:'#cf9f68',c2:'#c4935c',d:'#a3743f'},{id:'walnut',n:'Walnut',c:'#7c573b',c2:'#704d33',d:'#4a3020'},{id:'grey',n:'Grey oak',c:'#aca296',c2:'#a1978b',d:'#776d62'},
  {id:'wwoak',n:'Whitewashed oak',c:'#ece5d7',c2:'#e3dbca',d:'#c4b598'},{id:'ash',n:'Scandi pale ash',c:'#f1ece2',c2:'#e8e1d3',d:'#d0c4af'},{id:'drift',n:'Driftwood white-grey',c:'#dedcd6',c2:'#d1cec6',d:'#a8a399'},{id:'limed',n:'Limed rustic oak',c:'#e8e2d6',c2:'#dcd3c2',d:'#a8967a'},
  {id:'smoked',n:'Smoked oak',c:'#6e5a47',c2:'#64513f',d:'#3f3227'},{id:'mahog',n:'Mahogany',c:'#6b3a2a',c2:'#613425',d:'#3d1f15'},{id:'charoak',n:'Charcoal oak',c:'#4d4843',c2:'#45403b',d:'#2a2622'},{id:'espresso',n:'Espresso',c:'#4a3326',c2:'#422d21',d:'#271a12'},{id:'ebony',n:'Ebony',c:'#2e2621',c2:'#28211c',d:'#14100d'}],
 carpet:[{id:'grey',n:'Mid grey',c:'#8d93a3',d:'#7d8394',l:'#9ba1b0'},{id:'char',n:'Charcoal',c:'#4e525c',d:'#43464f',l:'#5f636d'},{id:'oat',n:'Oatmeal',c:'#c4b8a0',d:'#b3a68d',l:'#d3c8b2'},{id:'navy',n:'Navy',c:'#344268',d:'#2a365a',l:'#46547c'},{id:'sage',n:'Sage',c:'#8ca088',d:'#7c9078',l:'#9db098'}],
 rubber:[{id:'black',n:'Black',c:'#3d4045',d:'#5d6168',l:'#4a4e54'},{id:'grey',n:'Grey fleck',c:'#3a3c40',d:'#9c9c9c',l:'#707072'},{id:'blue',n:'Blue fleck',c:'#3a3c40',d:'#4176c4',l:'#8a8a8a'},{id:'red',n:'Red fleck',c:'#3a3c40',d:'#c4453a',l:'#8a8a8a'}],
 epoxy:[{id:'grey',n:'Grey flake',c:'#a3abb2',d:'#7f878e',l:'#e6eaee',c2:'#5f676e'},{id:'tan',n:'Tan flake',c:'#c4b498',d:'#7a6248',l:'#f0ece2',c2:'#4a3f34'},{id:'solid',n:'Solid grey',c:'#979da3',d:'#8f959b',l:'#a1a7ad',c2:'#8b9197'},{id:'blue',n:'Blue flake',c:'#7a8eac',d:'#2c4a86',l:'#e8e8e8',c2:'#22222c'}],
 sport:[{id:'blue',n:'Blue',c:'#3c7fc6',d:'#5c97d4'},{id:'red',n:'Red',c:'#ba3c34',d:'#cf625b'},{id:'green',n:'Green',c:'#408c5a',d:'#5fa676'},{id:'grey',n:'Grey',c:'#787e86',d:'#959aa1'},{id:'black',n:'Black',c:'#303238',d:'#4c4f56'}],
 turf:[{id:'green',n:'Field green',c:'#5fa94b',c2:'#55a042'},{id:'stripe',n:'Striped',c:'#62ad4e',c2:'#478d37'},{id:'dark',n:'Dark green',c:'#3d7c3c',c2:'#377236'},{id:'putt',n:'Putting green',c:'#4b9a5c',c2:'#4b9a5c'}],
 rink:[{id:'maple',n:'Maple',c:'#e2c391',c2:'#d9b885',l:'#e8cc9c',d:'#bf9c66'},{id:'dark',n:'Dark stain',c:'#98693f',c2:'#8b5f39',l:'#a3744b',d:'#6c4828'}],
 park:[{id:'yellow',n:'Yellow lines',c:'#bdbab2',d:'#b1aea6',ln:'#f2c230'},{id:'white',n:'White lines',c:'#bdbab2',d:'#b1aea6',ln:'#f6f6f2'}],
 tile:[{id:'white',n:'White 12 in',c:'#e6e7e2',d:'#c7c9c3',s:1},{id:'grey',n:'Grey 24 in',c:'#b2b2ae',d:'#96968f',s:2},{id:'check',n:'Black & white',c:'#ecece8',b:'#2f2f33',d:'#9a9a96',s:1},{id:'terra',n:'Terracotta',c:'#c46e48',d:'#e0d4c2',s:1},{id:'slate',n:'Slate',c:'#565c64',d:'#3c4046',s:1.5}]};
function fVars(m){return FVAR[m]||[{id:'x',n:fMat(m)[1],c:fMat(m)[2],d:'#00000033'}]}
function fV(m,v){var a=fVars(m);return a.filter(function(q){return q.id===v})[0]||a[0]}
// pattern key: the type alone for its first colour (as before), type-colour otherwise
function fKey(m,v){var o=fV(m,v);return o===fVars(m)[0]?m:m+'-'+o.id}
function fName(f){var a=fVars(f.m);return fMat(f.m)[1]+(a.length>1?' — '+fV(f.m,f.v).n:'')}
// direction: which way the planks / stripes / tiles run. f.r = 90 (top to bottom) or 45 (tile on the diagonal); none = as drawn
var FDIR={wood:['Plank direction',[[0,'Left to right'],[90,'Top to bottom']],'Planks usually run along the longest wall, or toward the main door or window.'],
 rink:['Plank direction',[[0,'Left to right'],[90,'Top to bottom']]],turf:['Stripe direction',[[0,'Left to right'],[90,'Top to bottom']]],
 tile:['Tile layout',[[0,'Straight'],[45,'Diagonal']]]};
function fRot(f){var o=FDIR[f.m];return o&&f.r&&o[1].some(function(q){return q[0]===f.r})?f.r:0}
function fKeyR(m,v,r){return fKey(m,v)+(r?'-r'+r:'')}
function fPatR(m,s,pre,v,r){var p=fPat(m,s,pre,v);return r?p.replace('id="'+pre+fKey(m,v)+'"','id="'+pre+fKeyR(m,v,r)+'" patternTransform="rotate('+r+')"'):p}
var FPICK={};function fPick(m){return fV(m,FPICK[m]).id}
function fMat(id){return FMAT.filter(function(m){return m[0]===id})[0]||FMAT[0]}
var selF=null,fd=null,fl=null;
function FL(){return P.floors||(P.floors=[])}
function fBy(id){return FL().filter(function(f){return f.id===id})[0]||null}
function fParts(f){var a=[{x:f.x,y:f.y,w:f.w,d:f.d}];(f.ex||[]).forEach(function(q){a.push({x:f.x+q.x,y:f.y+q.y,w:q.w,d:q.d})});return a}
function fBox(f){if(!f.ex)return {x:f.x,y:f.y,w:f.w,d:f.d};var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;fParts(f).forEach(function(p){x0=Math.min(x0,p.x);y0=Math.min(y0,p.y);x1=Math.max(x1,p.x+p.w);y1=Math.max(y1,p.y+p.d)});return {x:x0,y:y0,w:x1-x0,d:y1-y0}}
function fIn(f,px,py){return fParts(f).some(function(p){return px>=p.x&&px<=p.x+p.w&&py>=p.y&&py<=p.y+p.d})}
function fHit(f,b){return fParts(f).some(function(p){return hit(p,b)})}
function fArea(f){return fParts(f).reduce(function(a,p){return a+p.w*p.d},0)}
// half-foot cells: key "X,Y" for the cell at (X/2..X/2+.5, Y/2..Y/2+.5)
function fCells(f){var o={};fParts(f).forEach(function(p){for(var Y=Math.round(p.y*2);Y<Math.round((p.y+p.d)*2);Y++)for(var X=Math.round(p.x*2);X<Math.round((p.x+p.w)*2);X++)o[X+','+Y]=1});return o}
function cellRects(set){var rows={};Object.keys(set).forEach(function(k){var a=k.split(','),X=+a[0],Y=+a[1];(rows[Y]=rows[Y]||[]).push(X)});var rects=[],open={};
 Object.keys(rows).map(Number).sort(function(a,b){return a-b}).forEach(function(Y){var xs=rows[Y].sort(function(a,b){return a-b}),runs=[],st=xs[0],pv=xs[0];for(var i=1;i<=xs.length;i++){if(i<xs.length&&xs[i]===pv+1){pv=xs[i];continue}runs.push([st,pv+1]);if(i<xs.length){st=pv=xs[i]}}
  var nx={};runs.forEach(function(q){var k=q[0]+'_'+q[1],o=open[k];if(o&&o.y1===Y){o.y1=Y+1;nx[k]=o}else{o={x0:q[0],x1:q[1],y0:Y,y1:Y+1};rects.push(o);nx[k]=o}});open=nx});
 return rects.map(function(q){return {x:q.x0/2,y:q.y0/2,w:(q.x1-q.x0)/2,d:(q.y1-q.y0)/2}})}
function fSetCells(f,set){var R=cellRects(set);if(!R.length)return false;R.sort(function(a,b){return b.w*b.d-a.w*a.d});var b0=R[0];f.x=b0.x;f.y=b0.y;f.w=b0.w;f.d=b0.d;
 if(R.length>1)f.ex=R.slice(1).map(function(q){return {x:q.x-b0.x,y:q.y-b0.y,w:q.w,d:q.d}});else delete f.ex;return true}
// outline as straight runs (half-foot units): h=[Y,Xa,Xb,side] (side -1: floor above the line, +1: below), v=[X,Ya,Yb,side]
function fRuns(f){var c=fCells(f),inn=function(X,Y){return c[X+','+Y]===1},b=fBox(f),X0=Math.round(b.x*2),Y0=Math.round(b.y*2),X1=Math.round((b.x+b.w)*2),Y1=Math.round((b.y+b.d)*2),h=[],v=[],X,Y;
 for(Y=Y0;Y<=Y1;Y++){var st=null,sd=0;for(X=X0;X<=X1;X++){var a=X<X1&&inn(X,Y-1),bb=X<X1&&inn(X,Y),on=a!==bb,s2=a?-1:1;if(st!==null&&(!on||s2!==sd)){h.push([Y,st,X,sd]);st=null}if(on&&st===null){st=X;sd=s2}}}
 for(X=X0;X<=X1;X++){var st2=null,sd2=0;for(Y=Y0;Y<=Y1;Y++){var a2=Y<Y1&&inn(X-1,Y),b2=Y<Y1&&inn(X,Y),on2=a2!==b2,s3=a2?-1:1;if(st2!==null&&(!on2||s3!==sd2)){v.push([X,st2,Y,sd2]);st2=null}if(on2&&st2===null){st2=Y;sd2=s3}}}
 return {h:h,v:v}}
function fOutline(f){if(!f.ex)return 'M'+f.x+' '+f.y+'H'+(f.x+f.w)+'V'+(f.y+f.d)+'H'+f.x+'Z';var R=fRuns(f),d='';R.h.forEach(function(q){d+='M'+q[1]/2+' '+q[0]/2+'H'+q[2]/2});R.v.forEach(function(q){d+='M'+q[0]/2+' '+q[1]/2+'V'+q[2]/2});return d}
// the room a floor lives in (null = the open floor); new floor area has to stay in it
function fRoom(f){var p=fParts(f)[0];return roomAt(p.x+p.w/2,p.y+p.d/2)}
function fCellFree(f,X,Y,rm){var px=X/2+.25,py=Y/2+.25;if(px<0||py<0||px>P.room.w||py>P.room.d)return false;if(roomAt(px,py)!==rm)return false;
 return !FL().some(function(o){return o!==f&&fIn(o,px,py)})}
function fAt(p){var a=FL();for(var i=a.length-1;i>=0;i--){var f=a[i];if(fIn(f,p.x,p.y))return f}return null}
function fOverlap(b,skip){return FL().some(function(f){return f.id!==skip&&fHit(f,b)})||RM().some(function(r){return hit(b,r)&&!within(b,r)})}
function fOn(f){return P.items.filter(function(it){var c=defOf(it);if(!c||c.ceiling)return false;var b=ibox(it),cx=b.x+b.w/2,cy=b.y+b.d/2;return fIn(f,cx,cy)})}
function trimFloors(){var W=P.room.w,D=P.room.d;P.floors=FL().filter(function(f){if(f.ex){var b=fBox(f);if(b.x+b.w<=W+1e-6&&b.y+b.d<=D+1e-6)return true;var c=fCells(f),k2={};Object.keys(c).forEach(function(k){var a=k.split(',');if((+a[0]+1)/2<=W+1e-6&&(+a[1]+1)/2<=D+1e-6)k2[k]=1});return fSetCells(f,k2)}
 if(f.x+f.w>W)f.w=Math.max(1,W-f.x);if(f.y+f.d>D)f.d=Math.max(1,D-f.y);return f.x<W&&f.y<D})}
// plan patterns, in feet (s = size of one foot in the drawing's units)
function fPat(id,s,pre,v){var V=fV(id,v),c=V.c,c2=V.c2||c,dd=V.d,u=function(v){return +(v*s).toFixed(3)},P0='<pattern id="'+pre+fKey(id,v)+'" patternUnits="userSpaceOnUse" ',R=function(w,h,f){return '<rect width="'+u(w)+'" height="'+u(h)+'" fill="'+f+'"/>'};
 if(id==='wood')return P0+'width="'+u(4)+'" height="'+u(1)+'">'+R(4,1,c)+'<rect y="'+u(.5)+'" width="'+u(4)+'" height="'+u(.5)+'" fill="'+c2+'"/><g stroke="'+dd+'" stroke-width="'+u(.04)+'"><line x1="0" y1="'+u(.5)+'" x2="'+u(4)+'" y2="'+u(.5)+'"/><line x1="0" y1="'+u(1)+'" x2="'+u(4)+'" y2="'+u(1)+'"/><line x1="'+u(1.2)+'" y1="0" x2="'+u(1.2)+'" y2="'+u(.5)+'"/><line x1="'+u(3.1)+'" y1="'+u(.5)+'" x2="'+u(3.1)+'" y2="'+u(1)+'"/></g></pattern>';
 if(id==='carpet')return P0+'width="'+u(.6)+'" height="'+u(.6)+'">'+R(.6,.6,c)+'<circle cx="'+u(.15)+'" cy="'+u(.2)+'" r="'+u(.05)+'" fill="'+dd+'"/><circle cx="'+u(.45)+'" cy="'+u(.45)+'" r="'+u(.05)+'" fill="'+V.l+'"/></pattern>';
 if(id==='rubber')return P0+'width="'+u(2)+'" height="'+u(2)+'">'+R(2,2,c)+'<g fill="'+dd+'"><circle cx="'+u(.3)+'" cy="'+u(.4)+'" r="'+u(.05)+'"/><circle cx="'+u(1.2)+'" cy="'+u(.9)+'" r="'+u(.05)+'"/><circle cx="'+u(.7)+'" cy="'+u(1.5)+'" r="'+u(.05)+'"/><circle cx="'+u(1.7)+'" cy="'+u(1.6)+'" r="'+u(.05)+'"/></g>'+(V.id==='black'?'':'<g fill="'+V.l+'"><circle cx="'+u(.9)+'" cy="'+u(.3)+'" r="'+u(.04)+'"/><circle cx="'+u(1.5)+'" cy="'+u(1.2)+'" r="'+u(.04)+'"/><circle cx="'+u(.3)+'" cy="'+u(1.1)+'" r="'+u(.04)+'"/><circle cx="'+u(1.1)+'" cy="'+u(1.75)+'" r="'+u(.04)+'"/></g>')+'<rect width="'+u(2)+'" height="'+u(2)+'" fill="none" stroke="#2c2e32" stroke-width="'+u(.04)+'"/></pattern>';
 if(id==='epoxy')return P0+'width="'+u(1)+'" height="'+u(1)+'">'+R(1,1,c)+'<g fill="'+dd+'"><circle cx="'+u(.2)+'" cy="'+u(.3)+'" r="'+u(.04)+'"/><circle cx="'+u(.7)+'" cy="'+u(.6)+'" r="'+u(.035)+'"/></g><circle cx="'+u(.5)+'" cy="'+u(.15)+'" r="'+u(.035)+'" fill="'+V.l+'"/>'+(V.id==='grey'||V.id==='solid'?'':'<circle cx="'+u(.35)+'" cy="'+u(.8)+'" r="'+u(.035)+'" fill="'+c2+'"/><circle cx="'+u(.85)+'" cy="'+u(.2)+'" r="'+u(.03)+'" fill="'+V.l+'"/>')+'</pattern>';
 if(id==='sport')return P0+'width="'+u(1)+'" height="'+u(1)+'">'+R(1,1,c)+'<rect width="'+u(1)+'" height="'+u(1)+'" fill="none" stroke="'+dd+'" stroke-width="'+u(.05)+'"/></pattern>';
 if(id==='turf')return P0+'width="'+u(3)+'" height="'+u(3)+'">'+R(3,1.5,c)+'<rect y="'+u(1.5)+'" width="'+u(3)+'" height="'+u(1.5)+'" fill="'+c2+'"/></pattern>';
 if(id==='rink')return P0+'width="'+u(3)+'" height="'+u(1)+'">'+R(3,1,c)+'<rect y="'+u(.25)+'" width="'+u(3)+'" height="'+u(.25)+'" fill="'+c2+'"/><rect y="'+u(.75)+'" width="'+u(3)+'" height="'+u(.25)+'" fill="'+V.l+'"/><g stroke="'+dd+'" stroke-width="'+u(.025)+'"><line x1="0" y1="'+u(.25)+'" x2="'+u(3)+'" y2="'+u(.25)+'"/><line x1="0" y1="'+u(.5)+'" x2="'+u(3)+'" y2="'+u(.5)+'"/><line x1="0" y1="'+u(.75)+'" x2="'+u(3)+'" y2="'+u(.75)+'"/><line x1="0" y1="'+u(1)+'" x2="'+u(3)+'" y2="'+u(1)+'"/><line x1="'+u(.8)+'" y1="0" x2="'+u(.8)+'" y2="'+u(.25)+'"/><line x1="'+u(2.2)+'" y1="'+u(.5)+'" x2="'+u(2.2)+'" y2="'+u(.75)+'"/></g></pattern>';
 if(id==='park')return P0+'width="'+u(5)+'" height="'+u(5)+'">'+R(5,5,c)+'<path d="M0 '+u(5)+'L'+u(5)+' 0" stroke="'+dd+'" stroke-width="'+u(.04)+'"/></pattern>';
 var t=V.s||1;if(V.b)return P0+'width="'+u(2*t)+'" height="'+u(2*t)+'">'+R(2*t,2*t,c)+'<rect width="'+u(t)+'" height="'+u(t)+'" fill="'+V.b+'"/><rect x="'+u(t)+'" y="'+u(t)+'" width="'+u(t)+'" height="'+u(t)+'" fill="'+V.b+'"/></pattern>';
 return P0+'width="'+u(t)+'" height="'+u(t)+'">'+R(t,t,c)+'<rect width="'+u(t)+'" height="'+u(t)+'" fill="none" stroke="'+dd+'" stroke-width="'+u(.04)+'"/></pattern>'}
// markings that aren't a repeating pattern (bay lines, rink lines), in feet
function fMarks(f,k){var s='';if(f.m==='park'){var lo=f.w>=f.d;s+='<g stroke="'+fV('park',f.v).ln+'" stroke-width=".25">'+(lo?'<line x1="'+f.x+'" y1="'+(f.y+.4)+'" x2="'+(f.x+f.w)+'" y2="'+(f.y+.4)+'"/><line x1="'+f.x+'" y1="'+(f.y+f.d-.4)+'" x2="'+(f.x+f.w)+'" y2="'+(f.y+f.d-.4)+'"/>':'<line x1="'+(f.x+.4)+'" y1="'+f.y+'" x2="'+(f.x+.4)+'" y2="'+(f.y+f.d)+'"/><line x1="'+(f.x+f.w-.4)+'" y1="'+f.y+'" x2="'+(f.x+f.w-.4)+'" y2="'+(f.y+f.d)+'"/>')+'</g>'}
 if(f.m==='rink'){var ins=Math.min(2,Math.min(f.w,f.d)*.12),ow=f.w-2*ins,od=f.d-2*ins,rr=Math.min(ow,od)/2,cx=f.x+f.w/2,cy=f.y+f.d/2;
  s+='<rect x="'+(f.x+ins)+'" y="'+(f.y+ins)+'" width="'+ow+'" height="'+od+'" rx="'+rr+'" fill="none" stroke="#2a8fa8" stroke-width=".3"/><rect x="'+(f.x+ins+.6)+'" y="'+(f.y+ins+.6)+'" width="'+(ow-1.2)+'" height="'+(od-1.2)+'" rx="'+Math.max(0,rr-.6)+'" fill="none" stroke="#e0584f" stroke-width=".15"/><circle cx="'+cx+'" cy="'+cy+'" r="'+Math.min(f.w,f.d)/6+'" fill="none" stroke="#2a8fa8" stroke-width=".25"/>'}return s}
function fSwatch(id,w,h,pre,v,r){var s='<svg width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" aria-hidden="true" style="display:block;border-radius:6px"><defs>'+fPatR(id,9,pre||'fs-',v,r)+'</defs><rect width="'+w+'" height="'+h+'" fill="url(#'+(pre||'fs-')+fKeyR(id,v,r)+')"/>';
 if(id==='park')s+='<g stroke="'+fV('park',v).ln+'" stroke-width="2.5"><line x1="5" y1="0" x2="5" y2="'+h+'"/><line x1="'+(w-5)+'" y1="0" x2="'+(w-5)+'" y2="'+h+'"/></g>';
 if(id==='rink')s+='<rect x="6" y="5" width="'+(w-12)+'" height="'+(h-10)+'" rx="'+(h-10)/2+'" fill="none" stroke="#2a8fa8" stroke-width="2"/><circle cx="'+w/2+'" cy="'+h/2+'" r="'+h/7+'" fill="none" stroke="#2a8fa8" stroke-width="1.4"/>';
 return s+'<rect x=".5" y=".5" width="'+(w-1)+'" height="'+(h-1)+'" rx="6" fill="none" stroke="rgba(0,0,0,.15)"/></svg>'}
// surfaces only move by their name tag (the move grip); dragging anywhere else pans the view
function mvGlyph(x,y,u,col){var a=u*.5,b=u*.16;return '<path d="M'+x+' '+(y-a)+'V'+(y+a)+'M'+(x-a)+' '+y+'H'+(x+a)+'M'+(x-b)+' '+(y-a+b)+'L'+x+' '+(y-a)+'L'+(x+b)+' '+(y-a+b)+'M'+(x-b)+' '+(y+a-b)+'L'+x+' '+(y+a)+'L'+(x+b)+' '+(y+a-b)+'M'+(x-a+b)+' '+(y-b)+'L'+(x-a)+' '+y+'L'+(x-a+b)+' '+(y+b)+'M'+(x+a-b)+' '+(y-b)+'L'+(x+a)+' '+y+'L'+(x+a-b)+' '+(y+b)+'" fill="none" stroke="'+(col||'#fff')+'" stroke-width="'+(u*.13)+'" stroke-linecap="round" stroke-linejoin="round"/>'}
function fOnLv(){return VW.lv==='f'&&VW.md!=='p'&&!BLD}
function drawFloors(k){var on=fOnLv(),lo='',hi='',used={};FL().forEach(function(f){used[fKeyR(f.m,f.v,fRot(f))]=f});
 lo='<defs>'+Object.keys(used).map(function(k){var f=used[k];return fPatR(f.m,1,'fp-',f.v,fRot(f))}).join('')+'</defs>';
 FL().forEach(function(f){var s=on&&selF===f.id,ol=fOutline(f);lo+='<g class="floor'+(s?' on':'')+'" data-f="'+f.id+'">'+'<path d="'+fParts(f).map(function(p){return 'M'+p.x+' '+p.y+'h'+p.w+'v'+p.d+'h'+(-p.w)+'Z'}).join('')+'" fill="url(#fp-'+fKeyR(f.m,f.v,fRot(f))+')"/>'+'<path d="'+ol+'" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="'+k+'"/>'+fMarks(f,k)+'</g>';
  if(s){var M=fMat(f.m),t=fName(f)+' · '+Math.round(fArea(f))+' sq ft',lw=(t.length*6.4+34)*k;
   hi+='<path d="'+ol+'" fill="none" stroke="#2f7de1" stroke-width="'+(2.2*k)+'" stroke-dasharray="'+(7*k)+' '+(4*k)+'" pointer-events="none"/>';
   hi+='<g class="fgrip" data-f="'+f.id+'" style="cursor:move"><title>Drag to move this floor</title><rect x="'+(f.x+f.w/2-lw/2)+'" y="'+(f.y+6*k)+'" width="'+lw+'" height="'+(19*k)+'" rx="'+(9.5*k)+'" fill="#fff" stroke="#2f7de1" stroke-width="'+(1.2*k)+'"/>'+mvGlyph(f.x+f.w/2-lw/2+11*k,f.y+15.5*k,11*k,'#2f7de1')+'<text x="'+(f.x+f.w/2+8*k)+'" y="'+(f.y+19.5*k)+'" text-anchor="middle" font-size="'+(11*k)+'" font-weight="700" fill="#1d4f91">'+esc(t)+'</text></g>';
   // one handle per straight edge (rectangles also keep their corner handles)
   var R=fRuns(f),r=7*k,hd=function(id,hx,hy,cur){hi+='<rect class="fh" data-f="'+f.id+'" data-h="'+id+'" x="'+(hx-r)+'" y="'+(hy-r)+'" width="'+(2*r)+'" height="'+(2*r)+'" rx="'+(2*k)+'" fill="#fff" stroke="#2f7de1" stroke-width="'+(2*k)+'" style="cursor:'+cur+'-resize"/>'};
   R.h.forEach(function(q,i){if((q[2]-q[1])/2<1.5&&f.ex)return;hd('h'+i,(q[1]+q[2])/4,q[0]/2,'ns')});R.v.forEach(function(q,i){if((q[2]-q[1])/2<1.5&&f.ex)return;hd('v'+i,q[0]/2,(q[1]+q[2])/4,'ew')});
   if(!f.ex)[['nw',0,0],['ne',1,0],['se',1,1],['sw',0,1]].forEach(function(q){hi+='<rect class="fh" data-f="'+f.id+'" data-h="'+q[0]+'" x="'+(f.x+f.w*q[1]-r)+'" y="'+(f.y+f.d*q[2]-r)+'" width="'+(2*r)+'" height="'+(2*r)+'" rx="'+(2*k)+'" fill="#fff" stroke="#2f7de1" stroke-width="'+(2*k)+'" style="cursor:'+(q[0]==='nw'||q[0]==='se'?'nwse':'nesw')+'-resize"/>'})}});
 if(!on)lo='<g opacity="'+(BLD?.55:.4)+'" pointer-events="none">'+lo+'</g>';return {lo:lo,hi:hi}}
// default floor where it was dropped: up to 10 ft square, shrunk until it fits
function fFit(cx,cy){var W=P.room.w,D=P.room.d;for(var s=10;s>=2;s--){var w=Math.min(s,W),d=Math.min(s,D),x=Math.round(Math.max(0,Math.min(W-w,cx-w/2))),y=Math.round(Math.max(0,Math.min(D-d,cy-d/2))),b={x:x,y:y,w:w,d:d};if(!fOverlap(b))return b}return null}
function fAdd(b,m,v){var before=snapP();P.fid=(P.fid||0)+1;var f={id:'f'+P.fid,x:b.x,y:b.y,w:b.w,d:b.d,m:m||'wood'};if(v&&fKey(f.m,v)!==f.m)f.v=v;FL().push(f);hist.push(before);fut=[];selF=f.id;selG=null;gAdd=null;sel=null;selO=null;selZ=null;libV=null;persist();render()}
// pointer: only a selected floor moves or resizes; a tap on an unselected floor selects it (see the pan tap)
function fDown(e){if(!fOnLv()||e.button>0)return;var h=e.target.closest('.fh'),gp=e.target.closest('.fgrip');if(!h&&!gp)return;var f=fBy((h||gp).dataset.f);if(!f||selF!==f.id)return;
 e.stopPropagation();e.preventDefault();fd={id:f.id,mode:h?'size':'move',h:h&&h.dataset.h,p0:toFt(e),b0:{x:f.x,y:f.y,w:f.w,d:f.d},ex0:f.ex?JSON.parse(JSON.stringify(f.ex)):null,sx:e.clientX,sy:e.clientY,moved:false,before:snapP()};
 if(h&&/^[hv]\d/.test(fd.h)){fd.mode='edge';fd.run=fRuns(f)[fd.h[0]][+fd.h.slice(1)];fd.c0=fCells(f);fd.rm=fRoom(f)}
 window.addEventListener('pointermove',fMove);window.addEventListener('pointerup',fUp);window.addEventListener('pointercancel',fUp)}
function fMove(e){if(!fd)return;if(!fd.moved&&Math.hypot(e.clientX-fd.sx,e.clientY-fd.sy)<4)return;fd.moved=true;var f=fBy(fd.id),p=toFt(e),dx=p.x-fd.p0.x,dy=p.y-fd.p0.y,b0=fd.b0,W=P.room.w,D=P.room.d,R=function(v){return Math.round(v*2)/2},nb;
 if(fd.mode==='edge'){fEdge(f,p);fRedraw();return}
 if(fd.mode==='move'&&f.ex){var bb=fBox(Object.assign({},f,{x:b0.x,y:b0.y,ex:fd.ex0})),mx=R(Math.max(-bb.x+b0.x,Math.min(W-bb.w-(bb.x-b0.x),b0.x+dx))),my=R(Math.max(-bb.y+b0.y,Math.min(D-bb.d-(bb.y-b0.y),b0.y+dy))),t={id:f.id,x:mx,y:my,w:b0.w,d:b0.d,ex:fd.ex0},rm0=fRoom(t);
  if(!fParts(t).some(function(q){return fOverlap(q,f.id)})&&fParts(t).every(function(q){return roomAt(q.x+q.w/2,q.y+q.d/2)===rm0})){f.x=mx;f.y=my;fRedraw()}return}
 if(fd.mode==='move')nb={x:R(Math.max(0,Math.min(W-b0.w,b0.x+dx))),y:R(Math.max(0,Math.min(D-b0.d,b0.y+dy))),w:b0.w,d:b0.d};
 else{var x1=b0.x,y1=b0.y,x2=b0.x+b0.w,y2=b0.y+b0.d,hh=fd.h;
  if(/w/.test(hh))x1=R(Math.max(0,Math.min(x2-1,b0.x+dx)));if(/e/.test(hh))x2=R(Math.min(W,Math.max(x1+1,x2+dx)));
  if(/n/.test(hh))y1=R(Math.max(0,Math.min(y2-1,b0.y+dy)));if(/s/.test(hh))y2=R(Math.min(D,Math.max(y1+1,y2+dy)));nb={x:x1,y:y1,w:x2-x1,d:y2-y1}}
 if(!fOverlap(nb,f.id)){f.x=nb.x;f.y=nb.y;f.w=nb.w;f.d=nb.d;fRedraw()}}
// drag one straight edge: out fills the strip it sweeps with open floor only (around other floors, inside the same room),
// in trims the strip away. Always from the shape at the start of the drag.
function fEdge(f,p){var q=fd.run,hor=fd.h[0]==="h",pos=Math.round((hor?p.y:p.x)*2),L=q[0],out=-q[3],set=Object.assign({},fd.c0),a,b,i,j;
 if(pos===L){fSetCells(f,set);return}var lo=Math.min(L,pos),hi=Math.max(L,pos),grow=(pos-L)*out>0;
 for(i=lo;i<hi;i++)for(j=q[1];j<q[2];j++){var X=hor?j:i,Y=hor?i:j,kk=X+','+Y;if(grow){if(!set[kk]&&fCellFree(f,X,Y,fd.rm))set[kk]=1}else delete set[kk]}
 if(!grow&&!Object.keys(set).length)return;fSetCells(f,set)}
function fUp(){window.removeEventListener('pointermove',fMove);window.removeEventListener('pointerup',fUp);window.removeEventListener('pointercancel',fUp);var d=fd;fd=null;if(!d)return;
 if(d.moved&&d.before!==snapP()){hist.push(d.before);if(hist.length>60)hist.shift();fut=[];persist()}selF=d.id;selG=null;gAdd=null;sel=null;selO=null;selZ=null;libV=null;render()}
function fRedraw(){if(!G.floor)return;var d=drawFloors(1/scale());G.floor.innerHTML=d.lo;G.floorh.innerHTML=d.hi}
function fDel(id){var before=snapP();P.floors=FL().filter(function(f){return f.id!==id});if(selF===id)selF=null;hist.push(before);fut=[];persist();render()}
// right panel
function floorCard(){var f=fBy(selF);if(!f)return '';var M=fMat(f.m),VS=fVars(f.m),a=Math.round(fArea(f)),on=fOn(f),bx=fBox(f),shp=!!f.ex,
  row=function(k,v){return '<div class="srw"><span>'+k+'</span><b>'+v+'</b></div>'};
 return '<div class="card sel fcardp"><div style="display:flex;align-items:center;justify-content:space-between"><span class="lab">Floor surface</span><button class="lnk red" id="f-del">Delete</button></div>'+
  '<div class="fmh">'+fSwatch(f.m,46,34,'fh-',f.v,fRot(f))+'<div><b>'+esc(M[1])+'</b><span>'+(VS.length>1?esc(fV(f.m,f.v).n)+' · ':'')+(shp?'Shaped · ':'')+fmt(bx.w)+' × '+fmt(bx.d)+' ft · '+a.toLocaleString()+' sq ft</span></div></div>'+
  '<label class="fl">Type<select class="fsel" id="f-type">'+FMAT.map(function(m){return '<option value="'+m[0]+'"'+(m[0]===f.m?' selected':'')+'>'+esc(m[1])+'</option>'}).join('')+'</select></label>'+
  (VS.length>1?'<div class="fl"><span class="fvh">Colour / finish<em class="fvn">'+VS.length+' options</em></span><div class="fmg">'+VS.map(function(q){return '<button class="fmb fvb'+(q.id===fV(f.m,f.v).id?' on':'')+'" data-v="'+q.id+'" title="'+esc(q.n)+'">'+fSwatch(f.m,52,34,'fg-',q.id)+'<span>'+esc(q.n)+'</span></button>'}).join('')+'</div></div>':'')+
  (FDIR[f.m]?'<div class="fl"><span class="fvh">'+FDIR[f.m][0]+'</span><div class="fdirg">'+FDIR[f.m][1].map(function(q){return '<button class="fmb fdb'+(q[0]===fRot(f)?' on':'')+'" data-r="'+q[0]+'">'+fSwatch(f.m,64,40,'fd-',f.v,q[0])+'<span>'+q[1]+'</span></button>'}).join('')+'</div>'+(FDIR[f.m][2]?'<span class="fdh">'+FDIR[f.m][2]+'</span>':'')+'</div>':'')+
  '<div class="srows">'+row('Cost',money(a*M[3])+'–'+money(a*M[4]))+row('Per sq ft',money(M[3])+'–'+money(M[4]))+row(shp?'Overall':'Size',fmt(bx.w)+' × '+fmt(bx.d)+' ft')+'</div>'+
  '<p class="muted" style="margin-top:8px">'+esc(M[5])+'</p>'+
  (on.length?'<p class="fon">On this floor: <b>'+esc(on.slice(0,6).map(function(it){return defOf(it).n}).join(', '))+(on.length>6?' and '+(on.length-6)+' more':'')+'</b></p>':'')+
  '<p class="muted" style="margin-top:8px">Drag an edge handle to push or pull that edge: pulling out fills around other floors. Drag the name tag to move the whole floor. Drag anywhere else to look around. Objects sit on top of it.</p></div>'}
function floorCardWire(){var f=fBy(selF);if(!f)return;var b=document.getElementById('f-del');if(b)b.onclick=function(){fDel(f.id)};
 var ch=function(fn){var before=snapP();fn();if(fKey(f.m,f.v)===f.m)delete f.v;if(!fRot(f))delete f.r;hist.push(before);fut=[];persist();render()},ts=document.getElementById('f-type');
 if(ts)ts.onchange=function(){var m=ts.value;if(m===f.m)return;ch(function(){f.m=m;f.v=fPick(m)})};
 document.querySelectorAll('.fvb').forEach(function(x){x.onclick=function(){if(fV(f.m,f.v).id===x.dataset.v)return;ch(function(){f.v=x.dataset.v;FPICK[f.m]=f.v})}});
 document.querySelectorAll('.fdb').forEach(function(x){x.onclick=function(){var r=+x.dataset.r;if(fRot(f)===r)return;ch(function(){f.r=r})}})}
// objects menu: the card at the top, dragged onto the plan
var FHAND='<svg width="22" height="22" viewBox="0 0 24 24" fill="#fff" stroke="#1c1c1f" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M8 11V5.5a1.5 1.5 0 0 1 3 0V10V4a1.5 1.5 0 0 1 3 0v6V5.5a1.5 1.5 0 0 1 3 0V11v-3a1.5 1.5 0 0 1 3 0v6.5A6.5 6.5 0 0 1 13.5 21h-1.2a6 6 0 0 1-4.6-2.2L4.3 14.6a1.6 1.6 0 0 1 2.4-2.1L8 14Z"/></svg>';
// Floors tab library: a header card, then one tile per material; drag a tile onto the plan to lay that floor
function floorLibCard(){var st='<svg width="78" height="66" viewBox="0 0 78 66" aria-hidden="true"><defs>'+fPat('carpet',8,'fq-')+fPat('rubber',8,'fq-')+fPat('wood',8,'fq-')+'</defs>'+
  '<rect x="4" y="22" width="44" height="34" rx="6" fill="url(#fq-rubber)" stroke="rgba(0,0,0,.2)" transform="rotate(-8 26 39)"/><rect x="6" y="20" width="44" height="34" rx="6" fill="url(#fq-carpet)" stroke="rgba(0,0,0,.2)" transform="rotate(-3 28 37)"/>'+
  '<g transform="translate(26 4) rotate(10 22 17)"><rect x="2" y="5" width="44" height="34" rx="6" fill="rgba(0,0,0,.18)"/><rect width="44" height="34" rx="6" fill="url(#fq-wood)" stroke="rgba(0,0,0,.25)"/></g></svg>';
 return '<div class="flib flhd"><div class="flart">'+st+'</div><div><b>Floor surface</b><span>Wood, carpet, rubber, roller rink, parking bay…</span><em>Drag a material onto the plan</em></div></div>'+
  '<div class="fmts">'+FMAT.map(fTile).join('')+'</div>'}
function fTile(m){var VS=fVars(m[0]),v=fPick(m[0]);return '<div class="fmt" data-m="'+m[0]+'" role="button" tabindex="0" title="Drag '+esc(m[1])+' onto the plan">'+fSwatch(m[0],120,56,'fl-',v)+'<b>'+esc(m[1])+'</b><span>'+(VS.length>1?esc(fV(m[0],v).n)+' · ':'')+'$'+m[3]+'–'+m[4]+' / sq ft</span>'+
 (VS.length>1?'<div class="fdots">'+VS.map(function(q){return '<button type="button" class="fdot'+(q.id===v?' on':'')+'" data-v="'+q.id+'" title="'+esc(q.n)+'" aria-label="'+esc(q.n)+'" style="background:'+fDotBg(q)+'"></button>'}).join('')+'</div>':'')+'</div>'}
function fDotBg(q){return q.b?'linear-gradient(135deg,'+q.c+' 50%,'+q.b+' 50%)':q.ln?'linear-gradient(135deg,'+q.c+' 55%,'+q.ln+' 56%)':q.l&&q.d&&q.c2&&q.c2!==q.c&&q.l!==q.c?'radial-gradient(circle at 30% 35%,'+q.d+' 18%,transparent 20%),radial-gradient(circle at 68% 62%,'+q.l+' 16%,transparent 18%),'+q.c:q.d&&/fleck/i.test(q.n)?'radial-gradient(circle at 32% 38%,'+q.d+' 18%,transparent 20%),radial-gradient(circle at 66% 64%,'+q.d+' 16%,transparent 18%),'+q.c:q.c2&&q.c2!==q.c?'linear-gradient(180deg,'+q.c+' 50%,'+q.c2+' 50%)':q.c}
function floorLibWire(){document.querySelectorAll('#lib .fmt').forEach(fTileWire)}
// a colour dot on a library tile picks that colour for the next floor of the type (the tile redraws in place)
function fDotWire(c){c.querySelectorAll('.fdot').forEach(function(d){d.onpointerdown=function(e){e.stopPropagation()};d.onclick=function(e){e.stopPropagation();var m=c.dataset.m;FPICK[m]=d.dataset.v;var t=document.createElement('div');t.innerHTML=fTile(fMat(m));var n=t.firstChild;c.replaceWith(n);fTileWire(n)}})}
function fTileWire(c){var M=c.dataset.m,nm=fMat(M)[1];fDotWire(c);
 var tip=function(on,x,y){var t=document.getElementById('fltip');if(!on){if(t)t.remove();return}if(!t){t=document.createElement('div');t.id='fltip';t.className='fltip';t.textContent='Let go to place the floor';document.body.appendChild(t)}t.style.transform='translate('+(x-80)+'px,'+(y-58)+'px)'};
 c.onpointerdown=function(e){if(e.button>0)return;fl={sx:e.clientX,sy:e.clientY,on:false};c.setPointerCapture&&c.setPointerCapture(e.pointerId)};
 c.onpointermove=function(e){if(!fl)return;if(!fl.on){if(Math.hypot(e.clientX-fl.sx,e.clientY-fl.sy)<6)return;fl.on=true;c.classList.add('lifted');document.body.classList.add('ldragging');var ch=document.createElement('div');ch.className='ldchip';ch.innerHTML='<div class="lart">'+fSwatch(M,40,40,'fc-',fPick(M))+'</div><span>'+esc(nm)+'</span>';document.body.appendChild(ch);fl.chip=ch}
  fl.chip.style.transform='translate('+(e.clientX+14)+'px,'+(e.clientY+14)+'px)';var r=sv.getBoundingClientRect(),over=e.clientX>r.left&&e.clientX<r.right&&e.clientY>r.top&&e.clientY<r.bottom,k=1/scale();fl.chip.classList.toggle('over',over);
  if(!over){G.ghost.innerHTML='';fl.b=null;tip(false);return}var p=toFt(e),b=fFit(p.x,p.y);fl.b=b;tip(!!b,e.clientX,e.clientY);
  G.ghost.innerHTML=b?'<defs>'+fPat(M,1,'fgh-',fPick(M))+'</defs><rect x="'+b.x+'" y="'+b.y+'" width="'+b.w+'" height="'+b.d+'" fill="url(#fgh-'+fKey(M,fPick(M))+')" fill-opacity=".75" stroke="#2f7de1" stroke-width="'+(2*k)+'" stroke-dasharray="'+(6*k)+' '+(4*k)+'" pointer-events="none"/><g pointer-events="none"><rect x="'+(b.x+b.w/2-28*k)+'" y="'+(b.y+b.d+5*k)+'" width="'+(56*k)+'" height="'+(19*k)+'" rx="'+(9.5*k)+'" fill="#2f7de1"/><text x="'+(b.x+b.w/2)+'" y="'+(b.y+b.d+18.5*k)+'" text-anchor="middle" font-size="'+(11*k)+'" font-weight="700" fill="#fff">'+fmt(b.w)+' × '+fmt(b.d)+' ft</text></g>':''};
 c.onpointerup=c.onpointercancel=function(e){var s=fl;fl=null;if(!s)return;G.ghost.innerHTML='';tip(false);c.classList.remove('lifted');document.body.classList.remove('ldragging');if(s.chip)s.chip.remove();
  if(!s.on){toast('Drag '+nm.toLowerCase()+' onto the plan to lay it');return}if(e.type==='pointerup'){if(s.b)fAdd(s.b,M,fPick(M));else toast('No open floor there')}};
 c.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();var W=P.room.w,D=P.room.d,b=fFit(W/2,D/2);if(b)fAdd(b,M,fPick(M));else toast('No open floor left for a new floor')}}}
