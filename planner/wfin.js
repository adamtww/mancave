/* ---------------- wall finishes (Walls level, Finishes tab) ----------------
   Works like floor surfaces, turned up onto the wall. A finish is a rectangle of one material on one face of a wall:
   P.wfin = [{id, ax:'x'|'y', at (the wall's line), vs (which side you see it from: +1 / -1), t (start along the axis, ft), w, y (bottom, ft), h, m, c (paint colour or null)}].
   Drag a finish tile from the left onto the wall; it fills the open wall under the pointer, floor to ceiling, up to 8 ft wide.
   Drag it to move it, pull an edge handle to push or pull that edge (pulling out stops at the next finish or the wall's end).
   Finishes can't overlap. Windows and doors cut through them. Wall with no finish is as built. */
var WMAT=[
 ['paint','Paint','#ecebe6',1,2,1,'Primer and two coats over what\'s there.'],
 ['drywall','Drywall','#f1efe9',3,6,1,'Studs, insulation and painted drywall. Warmer and quieter; looks like a house.'],
 ['ply','Plywood / OSB','#d9b77f',3,5,0,'Screw a shelf or tool holder anywhere. The usual shop wall.'],
 ['shiplap','Wood shiplap','#e8e2d6',6,12,1,'Horizontal boards, painted or stained. A classic wainscot.'],
 ['slat','Wood slats','#b9875a',12,25,0,'Vertical slats. Lounge and theater accent walls.'],
 ['brick','Thin brick','#a65a3e',15,30,0,'Real brick slices glued on. A bar and lounge favourite.'],
 ['block','Block, painted','#d9d7d0',1,2,1,'Painted concrete block. Tough.'],
 ['frp','FRP (washable)','#f3f3ee',3,6,0,'Plastic wall panel you can hose down. Health codes often want it in a commercial kitchen.'],
 ['tile','Tile','#e9ebe8',15,30,1,'Backsplashes, showers and restrooms.'],
 ['chalk','Chalkboard','#2e3a33',2,4,0,'Write on it: scoreboards, menus.'],
 ['pad','Wall padding','#1f4f91',15,30,1,'Foam pads behind hoops and in play areas.']];
var WSHORT={paint:'Paint',drywall:'Drywall',ply:'Plywood',shiplap:'Shiplap',slat:'Slats',brick:'Brick',block:'Block',frp:'FRP',tile:'Tile',chalk:'Chalk',pad:'Padding'};
var WCOLS=[['#f6f5f0','White'],['#ece4d3','Warm white'],['#c9cbc8','Light grey'],['#5b6064','Charcoal'],['#22314a','Navy'],['#2f4f3e','Forest'],['#8a2f2a','Barn red'],['#1d1d1f','Black'],['#c8b08a','Tan']];
var WFGRID=.5,selWF=null,wfGhost=null,wfDrag=null;
function wmat(id){return WMAT.filter(function(m){return m[0]===id})[0]||WMAT[0]}
function WF(){return P.wfin||(P.wfin=[])}
function wfBy(id){return WF().filter(function(a){return a.id===id})[0]||null}
function wfOnFace(f){var e=.02;return WF().filter(function(a){return a.ax===f.ax&&Math.abs(a.at-f.at)<e&&a.vs===f.vs&&a.t>=f.a-e&&a.t+a.w<=f.b+e})}
function wfFaceOf(a){var F=typeof wvFaces==='function'?wvFaces():[];return F.filter(function(f){return wfOnFace(f).indexOf(a)>=0})[0]||null}
// face coordinates: p across the face as you look at it, y up from the floor
function wfRect(f,a){return {p:wvPos(f,a.t,a.w),y:a.y,w:a.w,h:a.h}}
function wfHit(a,b){return a.p<b.p+b.w-1e-6&&b.p<a.p+a.w-1e-6&&a.y<b.y+b.h-1e-6&&b.y<a.y+a.h-1e-6}
function wfFree(f,r,skip){if(r.p<-1e-6||r.y<-1e-6||r.p+r.w>f.len+1e-6||r.y+r.h>f.h+1e-6||r.w<WFGRID-1e-6||r.h<WFGRID-1e-6)return false;return !wfOnFace(f).some(function(a){return a.id!==skip&&wfHit(r,wfRect(f,a))})}
// a new finish dropped at (p,y): floor to ceiling, up to 8 ft wide, fitted into the open wall there
function wfFit(f,p,y){if(p<0||p>f.len||y<0||y>f.h)return null;var sn=function(v){return Math.round(v/WFGRID)*WFGRID},W8=Math.min(8,f.len),r={p:Math.min(Math.max(0,sn(p-W8/2)),f.len-W8),y:0,w:W8,h:f.h};if(wfFree(f,r))return r;
 var on=wfOnFace(f).map(function(a){return wfRect(f,a)});
 for(var k=0;k<2;k++){var y0=0,y1=f.h;if(k){on.forEach(function(a){if(p>a.p&&p<a.p+a.w){if(a.y+a.h<=y)y0=Math.max(y0,a.y+a.h);if(a.y>=y)y1=Math.min(y1,a.y)}})}
  var lo=0,hi=f.len;on.forEach(function(a){if(a.y<y1-1e-6&&a.y+a.h>y0+1e-6){if(a.p+a.w<=p)lo=Math.max(lo,a.p+a.w);if(a.p>=p)hi=Math.min(hi,a.p)}});
  var x0=Math.max(lo,sn(p-W8/2)),x1=Math.min(hi,x0+W8);if(x1-x0<W8)x0=Math.max(lo,x1-W8);var c={p:x0,y:y0,w:x1-x0,h:y1-y0};if(c.w>=1&&c.h>=1&&wfFree(f,c))return c}return null}
function wfSet(f,a,r){a.ax=f.ax;a.at=f.at;a.vs=f.vs;a.t=wvT(f,r.p,r.w);a.w=r.w;a.y=r.y;a.h=r.h}
// area without windows and doors in it
function wfArea(f,a){var r=wfRect(f,a),s=r.w*r.h;wvStuff(f).rects.forEach(function(o){if(o.k!=='win'&&o.k!=='door')return;var ox=Math.max(0,Math.min(r.p+r.w,o.p+o.len)-Math.max(r.p,o.p)),oy=Math.max(0,Math.min(r.y+r.h,o.y1)-Math.max(r.y,o.y0));s-=ox*oy});return Math.max(0,s)}
// the finish as a repeating SVG pattern; s = pixels per foot
function wfPat(pid,m,col,s){var base=col||wmat(m)[2],dk='rgba(0,0,0,.16)',w=1,h=1,b='';
 switch(m){case 'paint':case 'drywall':case 'chalk':b='<rect width="1" height="1" fill="'+base+'"/>';break;
  case 'block':w=1.33;h=.67;b='<rect width="'+w+'" height="'+h+'" fill="'+base+'"/><path d="M0 0H'+w+'M0 '+h/2+'H'+w+'M'+w/2+' 0V'+h/2+'M0 '+h/2+'V'+h+'" stroke="'+dk+'" stroke-width=".03"/>';break;
  case 'ply':w=4;h=8;b='<rect width="4" height="8" fill="'+base+'"/><path d="M0 0H4V8" fill="none" stroke="'+dk+'" stroke-width=".04"/>'+[1,2.3,3.4,5,6.4].map(function(y){return '<path d="M0 '+y+'q1 .25 2 0t2 0" fill="none" stroke="rgba(120,80,30,.18)" stroke-width=".05"/>'}).join('');break;
  case 'shiplap':w=8;h=.5;b='<rect width="8" height=".5" fill="'+base+'"/><rect y=".46" width="8" height=".04" fill="'+dk+'"/><rect x="5.3" width=".03" height=".46" fill="rgba(0,0,0,.08)"/>';break;
  case 'brick':w=.67;h=.22;b='<rect width="'+w+'" height="'+h+'" fill="#d8d2c6"/><rect x=".02" y=".02" width=".3" height=".085" fill="'+base+'"/><rect x=".35" y=".02" width=".3" height=".085" fill="'+base+'" opacity=".9"/><rect x="-.15" y=".13" width=".3" height=".085" fill="'+base+'" opacity=".85"/><rect x=".18" y=".13" width=".3" height=".085" fill="'+base+'"/><rect x=".51" y=".13" width=".3" height=".085" fill="'+base+'" opacity=".92"/>';break;
  case 'frp':w=4;h=4;b='<rect width="4" height="4" fill="'+base+'"/><path d="M0 0H4V4" fill="none" stroke="'+dk+'" stroke-width=".03"/>';for(var i=0;i<30;i++)b+='<circle cx="'+((i*1.37)%4)+'" cy="'+((i*.91)%4)+'" r=".03" fill="rgba(0,0,0,.06)"/>';break;
  case 'tile':b='<rect width="1" height="1" fill="#cfd2cf"/><rect x=".02" y=".02" width=".96" height=".96" fill="'+base+'"/>';break;
  case 'pad':w=2;h=4;b='<rect width="2" height="4" fill="'+base+'"/><rect x=".03" y=".03" width="1.94" height="3.94" rx=".12" fill="none" stroke="rgba(0,0,0,.25)" stroke-width=".05"/>';break;
  case 'slat':w=.33;b='<rect width=".33" height="1" fill="#2b2b2b"/><rect x=".03" width=".22" height="1" fill="'+base+'"/>';break}
 return '<pattern id="'+pid+'" patternUnits="userSpaceOnUse" width="'+w+'" height="'+h+'" patternTransform="scale('+s+')">'+b+'</pattern>'}
var wfSwN=0;function wfSwatch(m,col,w,h){var id='wfs'+(wfSwN++);return '<svg width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" aria-hidden="true" style="display:block;border-radius:6px"><defs>'+wfPat(id,m,col,Math.max(6,h/4))+'</defs><rect width="'+w+'" height="'+h+'" fill="url(#'+id+')"/></svg>'}
function wfCol0(m){return wmat(m)[5]?'#f6f5f0':null}
// ---- drawing on the wall (called from wvSvg): the finishes under everything, openings cut out
function wfLayer(f,X,Y,sc,rects){var on=wfOnFace(f),fin=VW.wt==='f';if(!on.length&&!wfGhost)return '';var d='',s='',k='wfm'+f.id.replace(/[^a-z0-9]/gi,'');
 d+='<mask id="'+k+'"><rect x="'+(X(0)-2)+'" y="'+(Y(f.h)-2)+'" width="'+(f.len*sc+4)+'" height="'+(f.h*sc+4)+'" fill="#fff"/>'+rects.filter(function(o){return o.k==='win'||o.k==='door'}).map(function(o){return '<rect x="'+X(o.p)+'" y="'+Y(o.y1)+'" width="'+o.len*sc+'" height="'+(o.y1-o.y0)*sc+'" fill="#000"/>'}).join('')+'</mask>';
 on.forEach(function(a,i){var r=wfRect(f,a),pid=k+'p'+i;d+=wfPat(pid,a.m,a.c,sc);s+='<rect class="wfa" data-wf="'+a.id+'" x="'+X(r.p)+'" y="'+Y(r.y+r.h)+'" width="'+r.w*sc+'" height="'+r.h*sc+'" fill="url(#'+pid+')"'+(fin?' style="cursor:pointer"':' pointer-events="none"')+'/>'});
 if(wfGhost&&wfGhost.f===f.id){var g=wfGhost.r;d+=wfPat(k+'g',wfGhost.m,wfCol0(wfGhost.m),sc);s+='<rect x="'+X(g.p)+'" y="'+Y(g.y+g.h)+'" width="'+g.w*sc+'" height="'+g.h*sc+'" fill="url(#'+k+'g)" opacity=".75" pointer-events="none"/>'}
 var out='<defs>'+d+'</defs><g mask="url(#'+k+')">'+s+'</g>';
 on.forEach(function(a){var r=wfRect(f,a),sl=fin&&selWF===a.id;out+='<rect x="'+X(r.p)+'" y="'+Y(r.y+r.h)+'" width="'+r.w*sc+'" height="'+r.h*sc+'" fill="none" stroke="'+(sl?'#2f7de1':'rgba(0,0,0,.28)')+'" stroke-width="'+(sl?2.4:fin?1:.6)+'" pointer-events="none"/>'});return out}
// handles, size tag and the drop ghost's outline: drawn on top of everything
function wfTop(f,X,Y,sc){if(VW.wt!=='f')return '';var s='',pill=function(cx,y,t){return '<g pointer-events="none"><rect x="'+(cx-36)+'" y="'+y+'" width="72" height="19" rx="9.5" fill="#2f7de1"/><text x="'+cx+'" y="'+(y+13.5)+'" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">'+t+'</text></g>'};
 if(wfGhost&&wfGhost.f===f.id){var g=wfGhost.r;s+='<rect x="'+X(g.p)+'" y="'+Y(g.y+g.h)+'" width="'+g.w*sc+'" height="'+g.h*sc+'" fill="none" stroke="#2f7de1" stroke-width="2" stroke-dasharray="6 4" pointer-events="none"/>'+pill(X(g.p+g.w/2),Y(g.y)+5>Y(0)-24?Y(g.y+g.h)+8:Y(g.y)+5,fmt(g.w)+' × '+fmt(g.h)+' ft');return s}
 var a=selWF&&wfBy(selWF);if(!a||wfOnFace(f).indexOf(a)<0)return '';var r=wfRect(f,a),hd=function(x,y,e,c,hor){return '<rect class="wfhd" data-e="'+e+'" x="'+(x-(hor?12:6))+'" y="'+(y-(hor?6:12))+'" width="'+(hor?24:12)+'" height="'+(hor?12:24)+'" rx="6" fill="#fff" stroke="#2f7de1" stroke-width="2.2" style="cursor:'+c+'"/>'};
 return hd(X(r.p),Y(r.y+r.h/2),'l','ew-resize',0)+hd(X(r.p+r.w),Y(r.y+r.h/2),'r','ew-resize',0)+hd(X(r.p+r.w/2),Y(r.y+r.h),'t','ns-resize',1)+hd(X(r.p+r.w/2),Y(r.y),'b','ns-resize',1)+(function(cx,y,t){var w=t.length*6.6+34;return '<g class="wfgrip" style="cursor:move"><title>Drag to move this finish</title><rect x="'+(cx-w/2)+'" y="'+y+'" width="'+w+'" height="21" rx="10.5" fill="#2f7de1"/>'+mvGlyph(cx-w/2+12,y+10.5,11,'#fff')+'<text x="'+(cx+8)+'" y="'+(y+14.5)+'" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">'+t+'</text></g>'})(X(r.p+r.w/2),Y(r.y+r.h)+12,fmt(r.w)+' × '+fmt(r.h)+' ft')}
// ---- moving a finish and pulling its edges, on the wall
var WFTAP=null;
function wfDown(e){WFTAP=null;if(VW.wt!=='f'||!wvGeo)return false;var hd=e.target.closest('.wfhd'),gp=e.target.closest('.wfgrip'),ar=e.target.closest('.wfa'),f=wvGeo.f,pt=wvHit(e);if(!pt)return false;
 // a finish only moves by its size tag (the move grip); dragging on it pans the wall, a tap selects it
 if(!hd&&!gp){if(ar)WFTAP=+ar.dataset.wf;return false}
 var id=selWF,a=wfBy(id);if(!a)return false;e.preventDefault();selWF=id;sel=null;WV.win=null;
 wfDrag={id:id,e:hd?hd.dataset.e:'m',p0:pt,o:wfRect(f,a),before:snapP(),moved:false,sx:e.clientX,sy:e.clientY};
 var mv=function(ev){var D=wfDrag;if(!D)return;if(!D.moved&&Math.hypot(ev.clientX-D.sx,ev.clientY-D.sy)<4)return;D.moved=true;var q=wvHit(ev);if(!q)return;wfMove(f,a,D,q)},
  up=function(){removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);var D=wfDrag;wfDrag=null;if(D&&D.moved&&D.before!==snapP()){hist.push(D.before);if(hist.length>60)hist.shift();fut=[];persist()}render()};
 addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up);render();return true}
function wfMove(f,a,D,q){var sn=function(v){return Math.round(v/WFGRID)*WFGRID},o=D.o,dp=sn(q.p-D.p0.p),dy=sn(q.y-D.p0.y),cl=function(v,lo,hi){return Math.max(lo,Math.min(hi,v))};
 if(D.e==='m'){var c={p:cl(o.p+dp,0,f.len-o.w),y:cl(o.y+dy,0,f.h-o.h),w:o.w,h:o.h};if(wfFree(f,c,a.id))wfSet(f,a,c)}
 else{var step=function(v){var c={p:o.p,y:o.y,w:o.w,h:o.h};if(D.e==='l'){c.p=v;c.w=o.p+o.w-v}if(D.e==='r')c.w=v-o.p;if(D.e==='t')c.h=v-o.y;if(D.e==='b'){c.y=v;c.h=o.y+o.h-v}return c},
  start=D.e==='l'?o.p:D.e==='r'?o.p+o.w:D.e==='t'?o.y+o.h:o.y,tgt=start+(D.e==='l'||D.e==='r'?dp:dy),lim=D.e==='l'||D.e==='r'?f.len:f.h,dir=D.e==='l'||D.e==='b'?-1:1;
  tgt=cl(tgt,0,lim);if(D.e==='l')tgt=Math.min(tgt,o.p+o.w-WFGRID);if(D.e==='r')tgt=Math.max(tgt,o.p+WFGRID);if(D.e==='t')tgt=Math.max(tgt,o.y+WFGRID);if(D.e==='b')tgt=Math.min(tgt,o.y+o.h-WFGRID);
  var best=start;if(dir*(tgt-start)<0)best=tgt;else for(var v=start;dir*(tgt-v)>=-1e-6;v+=dir*WFGRID){if(wfFree(f,step(v),a.id))best=v;else if(dir*(v-start)>0)break}
  wfSet(f,a,step(best))}
 wvStage()}
function wfDel(id){var before=snapP();P.wfin=WF().filter(function(a){return a.id!==id});if(selWF===id)selWF=null;hist.push(before);fut=[];persist();render()}
function wfAdd(f,r,m){var before=snapP(),a={id:(P.wfid=(P.wfid||0)+1),m:m,c:wfCol0(m)};wfSet(f,a,r);WF().push(a);selWF=a.id;sel=null;WV.win=null;hist.push(before);fut=[];persist();render()}
// ---- left panel: the Finishes library, like the Floors one
function wfLibCard(){var st='<svg width="78" height="66" viewBox="0 0 78 66" aria-hidden="true"><defs>'+wfPat('wfl1','brick',null,7)+wfPat('wfl2','shiplap','#f6f5f0',7)+wfPat('wfl3','slat',null,7)+'</defs><rect x="6" y="10" width="30" height="46" rx="4" fill="url(#wfl1)" stroke="rgba(0,0,0,.2)" transform="rotate(-6 21 33)"/><rect x="24" y="8" width="30" height="46" rx="4" fill="url(#wfl2)" stroke="rgba(0,0,0,.2)"/><rect x="42" y="10" width="30" height="46" rx="4" fill="url(#wfl3)" stroke="rgba(0,0,0,.25)" transform="rotate(6 57 33)"/></svg>';
 return '<div class="flib flhd"><div class="flart">'+st+'</div><div><b>Wall finish</b><span>Paint, drywall, shiplap, brick, tile, plywood…</span><em>Drag a finish onto the wall</em></div></div>'+
  '<div class="fmts">'+WMAT.map(function(m){return '<div class="fmt wft" data-wm="'+m[0]+'" role="button" tabindex="0" title="Drag '+esc(m[1])+' onto the wall">'+wfSwatch(m[0],wfCol0(m[0]),120,56)+'<b>'+esc(m[1])+'</b><span>$'+m[3]+'–'+m[4]+' / sq ft</span></div>'}).join('')+'</div>'+
  '<p class="muted" style="margin:12px 2px">Tap a finish on the wall to change it. Drag its edge handles to resize, or its size tag to move it. Wall with no finish is as built.</p>'}
function wfLibWire(){document.querySelectorAll('#lib .wft').forEach(function(c){var m=c.dataset.wm,nm=wmat(m)[1],d=null;
 c.onpointerdown=function(e){if(e.button>0)return;d={sx:e.clientX,sy:e.clientY,on:false};c.setPointerCapture&&c.setPointerCapture(e.pointerId)};
 c.onpointermove=function(e){if(!d)return;if(!d.on){if(Math.hypot(e.clientX-d.sx,e.clientY-d.sy)<6)return;d.on=true;c.classList.add('lifted');document.body.classList.add('ldragging');var ch=document.createElement('div');ch.className='ldchip';ch.innerHTML='<div class="lart">'+wfSwatch(m,wfCol0(m),40,40)+'</div><span>'+esc(nm)+'</span>';document.body.appendChild(ch);d.chip=ch}
  d.chip.style.transform='translate('+(e.clientX+14)+'px,'+(e.clientY+14)+'px)';var art=$('#wvart'),f=wvGeo&&wvGeo.f,q=art&&f?wvHit(e):null;d.chip.classList.toggle('over',!!q);
  var r=q?wfFit(f,q.p,q.y):null;d.r=r;wfGhost=r?{f:f.id,r:r,m:m}:null;wvStage()};
 c.onpointerup=c.onpointercancel=function(e){var s=d;d=null;if(!s)return;c.classList.remove('lifted');document.body.classList.remove('ldragging');if(s.chip)s.chip.remove();wfGhost=null;
  if(!s.on){toast('Drag '+nm.toLowerCase()+' onto the wall to put it up');return}var f=wvGeo&&wvGeo.f;if(e.type==='pointerup'&&s.r&&f)wfAdd(f,s.r,m);else{if(s.r===null&&e.type==='pointerup')toast('No open wall there');wvStage()}};
 c.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();var f=wvGeo&&wvGeo.f;if(!f)return;var r=wfFit(f,f.len/2,f.h/2);if(r)wfAdd(f,r,m);else toast('No open wall left on this wall')}}})}
// ---- right panel: like the Floors card
function wfSide(){var f=typeof wvFace==='function'?wvFace():null;if(!f)return '';var a=selWF&&wfBy(selWF);if(a&&wfOnFace(f).indexOf(a)<0)a=null;
 if(!a){var on=wfOnFace(f),tot=0,lo=0,hi=0;on.forEach(function(x){var ar=wfArea(f,x),M=wmat(x.m);tot+=ar;lo+=ar*M[3];hi+=ar*M[4]});
  return '<div class="card"><span class="lab">Finishes · '+esc(f.nm)+'</span>'+(on.length?'<div class="wflist">'+on.map(function(x){var r=wfRect(f,x);return '<button class="wfli" data-wf="'+x.id+'">'+wfSwatch(x.m,x.c,34,24)+'<b>'+esc(wmat(x.m)[1])+'</b><span>'+fmt(r.w)+' × '+fmt(r.h)+' ft</span></button>'}).join('')+'</div>':'<p class="muted" style="margin:6px 0 0">No finishes on this wall yet; it\'s as built. Drag one from the left onto the wall.</p>')+
   (on.length?'<div class="srows">'+'<div class="srw"><span>Finished</span><b>'+Math.round(tot).toLocaleString()+' sq ft</b></div><div class="srw"><span>Rough cost</span><b>'+money(lo)+'–'+money(hi)+'</b></div></div>':'')+'</div>'}
 var M=wmat(a.m),r=wfRect(f,a),ar=Math.round(wfArea(f,a));
 return '<div class="card sel fcardp"><div style="display:flex;align-items:center;justify-content:space-between"><span class="lab">Wall finish</span><button class="lnk red" id="wf-del">Delete</button></div>'+
  '<div class="fmh">'+wfSwatch(a.m,a.c,46,34)+'<div><b>'+esc(M[1])+'</b><span>'+fmt(r.w)+' × '+fmt(r.h)+' ft · '+ar.toLocaleString()+' sq ft</span></div></div>'+
  '<div class="fl">Material<div class="fmg">'+WMAT.map(function(m){return '<button class="fmb wfb'+(m[0]===a.m?' on':'')+'" data-wm="'+m[0]+'" title="'+esc(m[1])+'">'+wfSwatch(m[0],wfCol0(m[0]),52,34)+'<span>'+WSHORT[m[0]]+'</span></button>'}).join('')+'</div></div>'+
  (M[5]?'<div class="fl">Colour<div class="wfcols">'+WCOLS.map(function(c){return '<button class="wfcol'+(a.c===c[0]?' on':'')+'" data-c="'+c[0]+'" title="'+c[1]+'" aria-label="'+c[1]+'" style="background:'+c[0]+'"></button>'}).join('')+'</div></div>':'')+
  '<div class="srows"><div class="srw"><span>Cost</span><b>'+money(ar*M[3])+'–'+money(ar*M[4])+'</b></div><div class="srw"><span>Per sq ft</span><b>'+money(M[3])+'–'+money(M[4])+'</b></div><div class="srw"><span>Size</span><b>'+fmt(r.w)+' × '+fmt(r.h)+' ft</b></div><div class="srw"><span>From the floor</span><b>'+fmt(r.y)+'–'+fmt(r.y+r.h)+' ft</b></div></div>'+
  '<p class="muted" style="margin-top:8px">'+esc(M[6])+'</p><p class="muted" style="margin-top:8px">Drag any edge handle to push or pull that edge. Drag the size tag to move the whole finish. Drag anywhere else to look along the wall. Windows and doors cut through it and aren\'t counted in its area.</p></div>'}
function wfSideWire(){document.querySelectorAll('.wfli').forEach(function(b){b.onclick=function(){selWF=+b.dataset.wf;render()}});var a=selWF&&wfBy(selWF);if(!a)return;
 var d=$('#wf-del');if(d)d.onclick=function(){wfDel(a.id)};
 var re=function(fn){var before=snapP();fn();hist.push(before);fut=[];persist();render()};
 document.querySelectorAll('.wfb').forEach(function(b){b.onclick=function(){if(a.m===b.dataset.wm)return;re(function(){a.m=b.dataset.wm;a.c=wmat(a.m)[5]?(a.c||'#f6f5f0'):null})}});
 document.querySelectorAll('.wfcol').forEach(function(b){b.onclick=function(){if(a.c===b.dataset.c)return;re(function(){a.c=b.dataset.c})}})}
// ---- Explore: each finish becomes a thin textured panel on its wall, with windows and doors cut out
var WFTEX={};
function wfTex(T,m,c){var k=m+'|'+(c||'');if(WFTEX[k])return WFTEX[k];var pt=wfPat('p',m,c,1).match(/width="([\d.]+)" height="([\d.]+)"/),uw=+pt[1],uh=+pt[2],px=64,cv=document.createElement('canvas');cv.width=Math.max(8,Math.round(uw*px));cv.height=Math.max(8,Math.round(uh*px));
 var g=cv.getContext('2d');g.fillStyle=c||wmat(m)[2];g.fillRect(0,0,cv.width,cv.height);var t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;
 var img=new Image();img.onload=function(){g.drawImage(img,0,0,cv.width,cv.height);t.needsUpdate=true};img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+cv.width+'" height="'+cv.height+'"><defs>'+wfPat('p',m,c,px*(cv.width/(uw*px)))+'</defs><rect width="100%" height="100%" fill="url(#p)"/></svg>');
 return WFTEX[k]={t:t,uw:uw,uh:uh}}
// a rectangle minus the openings in it, as smaller rectangles (face coordinates)
function wfCut(r,ops){var out=[r];ops.forEach(function(o){var nx=[];out.forEach(function(a){var x0=Math.max(a.p,o.p),x1=Math.min(a.p+a.w,o.p+o.len),y0=Math.max(a.y,o.y0),y1=Math.min(a.y+a.h,o.y1);if(x1-x0<1e-6||y1-y0<1e-6){nx.push(a);return}
  if(x0>a.p)nx.push({p:a.p,y:a.y,w:x0-a.p,h:a.h});if(a.p+a.w>x1)nx.push({p:x1,y:a.y,w:a.p+a.w-x1,h:a.h});if(y0>a.y)nx.push({p:x0,y:a.y,w:x1-x0,h:y0-a.y});if(a.y+a.h>y1)nx.push({p:x0,y:y1,w:x1-x0,h:a.y+a.h-y1})});out=nx});return out.filter(function(a){return a.w>.01&&a.h>.01})}
function wfExplore(T,S){if(!WF().length)return;var F=wvFaces();F.forEach(function(f){var on=wfOnFace(f);if(!on.length)return;var L=wvLine(f),ins=f.ext&&RM().some(function(r){var on=f.ax==='x'?[[r.y,r.x,r.x+r.w],[r.y+r.d,r.x,r.x+r.w]]:[[r.x,r.y,r.y+r.d],[r.x+r.w,r.y,r.y+r.d]];return on.some(function(e){return Math.abs(e[0]-f.at)<.05&&e[1]<f.b-1e-6&&e[2]>f.a+1e-6})}),ops=wvStuff(f).rects.filter(function(o){return o.k==='win'||o.k==='door'});
 on.forEach(function(a){var tx=wfTex(T,a.m,a.c),mat=exMat(T,0xffffff,{map:tx.t,r:a.m==='tile'||a.m==='frp'?.35:.85});
  wfCut(wfRect(f,a),ops).forEach(function(q){var geo=new T.PlaneGeometry(q.w,q.h),uv=geo.attributes.uv;for(var i=0;i<uv.count;i++)uv.setXY(i,(q.p+uv.getX(i)*q.w)/tx.uw,(q.y+uv.getY(i)*q.h)/tx.uh);uv.needsUpdate=true;
   var me=new T.Mesh(geo,mat),tc=wvT(f,q.p,q.w)+q.w/2,y=q.y+q.h/2,o=L+f.vs*(ins?WH+.03:.03);me.receiveShadow=true;
   if(f.ax==='x'){me.position.set(tc,y,o);me.rotation.y=f.vs>0?0:Math.PI}else{me.position.set(o,y,tc);me.rotation.y=f.vs>0?Math.PI/2:-Math.PI/2}S.add(me)})})})}
