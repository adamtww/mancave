/* ---------------- light zones (Lights level) ----------------
   A zone is a rectangle on the ceiling that needs light. The app picks how many fixtures it takes to reach the
   target brightness and lays them out in an even grid, spaced for the mounting height. Single fixtures can be dragged
   to line things up; changing the zone's size, fixture or target redraws the pattern, and Reset puts it back. */
var ZK=[[2700,'Warm white',0xffc58f,'#ffc58f'],[3000,'Soft white',0xffd2a1,'#ffd2a1'],[4000,'Neutral white',0xffe7cf,'#ffe7cf'],[5000,'Cool white',0xfff3ea,'#fff3ea'],[6500,'Daylight',0xeef0ff,'#e3e8ff']];
function zK(z){return ZK.filter(function(q){return q[0]===(z.k||5000)})[0]||ZK[3]}
var selZ=null,zd=null,ZEFF=130,ZCU=.7,ZLLF=.85;
function ZN(){return P.zones||(P.zones=[])}
function zBy(id){return ZN().filter(function(z){return z.id===id})[0]||null}
// target brightness choices: every 5 fc, with typical uses named at the common levels
var ZFCN={10:'Storage',20:'Warehouse',30:'Garage, shop',50:'Office',75:'Fabrication',100:'Fine detail'};
function zFcOpts(v){var o='',seen=false;for(var f=5;f<=300;f+=5){if(f===v)seen=true;o+='<option value="'+f+'"'+(f===v?' selected':'')+'>'+f+' fc'+(ZFCN[f]?' · '+ZFCN[f]:'')+'</option>'}
 if(!seen)o='<option value="'+v+'" selected>'+v+' fc</option>'+o;return o}
function zAutoF(z){return (z?hAt(z.x+z.w/2,z.y+z.d/2):(P.room.h||10))>=15?'cl-hbr':'cl-shop'}
function zDef(z){var r=z.f||zAutoF(z),c=(P.defs&&P.defs[r])||LIB[r];if(!c){r=zAutoF(z);c=(P.defs&&P.defs[r])||LIB[r]}return {r:r,c:c}}
function zLm(c){return ((c&&c.p&&c.p[1])||60)*ZEFF}
function zOverlap(b,skip){return ZN().some(function(z){return z.id!==skip&&fHit(z,b)})||RM().some(function(r){return hit(b,r)&&!within(b,r)})}
// shaped zones (like floors): the main rectangle plus ex parts, in half-foot cells. Growing an edge fills open ceiling only:
// inside the building, in the zone's own room, around other zones
function zRoom(z){var p=fParts(z)[0];return roomAt(p.x+p.w/2,p.y+p.d/2)}
function zCellFree(z,X,Y,rm){var px=X/2+.25,py=Y/2+.25;if(px<0||py<0||px>P.room.w||py>P.room.d)return false;if(roomAt(px,py)!==rm)return false;return !ZN().some(function(o){return o!==z&&fIn(o,px,py)})}
function zClip(z){var rm=zRoom(z),c=fCells(z),k2={},W=P.room.w,D=P.room.d,ch=false;Object.keys(c).forEach(function(k){var a=k.split(','),X=+a[0],Y=+a[1],px=X/2+.25,py=Y/2+.25;if((X+1)/2<=W+1e-6&&(Y+1)/2<=D+1e-6&&roomAt(px,py)===rm)k2[k]=1;else ch=true});if(ch&&fSetCells(z,k2))z.adj={};return ch}
function zFreeAt(t,skip){var W=P.room.w,D=P.room.d,rm=zRoom(t);return fParts(t).every(function(q){return q.x>=-1e-6&&q.y>=-1e-6&&q.x+q.w<=W+1e-6&&q.y+q.d<=D+1e-6&&!zOverlap(q,skip)&&roomAt(q.x+q.w/2,q.y+q.d/2)===rm})}
function zObst(){var o=[];P.items.forEach(function(it){var c=defOf(it);if(!c||!c.ceiling)return;var b=ibox(it);o.push(isFan(c)?rodBox(b):b)});return o}
function zLayout(z){var d=zDef(z),c=d.c,H=hAt(z.x+z.w/2,z.y+z.d/2),A=Math.max(1,z.ex?fArea(z):z.w*z.d),lm=zLm(c),hm=Math.max(2,H-(c.drop||0)-2.5),S=Math.max(4,1.5*hm),  // spacing up to 1.5x the height above the work surface (typical for shop and office fixtures)
  
  N=Math.max(1,Math.ceil((z.fc||50)*A/(lm*ZCU*ZLLF))),cols,rows,bb=z.ex?fBox(z):z,inS=function(x,y){return !z.ex||fIn(z,x,y)},
  // long strip fixtures spread light along their length too, so along a row they can sit further apart (by most of their
  // length) than across rows; without this a low ceiling forced a strip every few feet whatever brightness was asked for
  lin0=c.w>c.d*2,lx=bb.w>=bb.d,SL=S+(lin0?c.w:0),Sx=lin0&&lx?SL:S,Sy=lin0&&!lx?SL:S;
 if(z.ex){var b0=Math.sqrt(A/N),spx=Math.min(Sx,b0*Math.sqrt(Sx/Sy)),spy=Math.min(Sy,b0*Math.sqrt(Sy/Sx));for(var it=0;it<120;it++){cols=Math.max(1,Math.ceil(bb.w/spx-1e-6));rows=Math.max(1,Math.ceil(bb.d/spy-1e-6));var cn=0;for(var jj=0;jj<rows;jj++)for(var ii=0;ii<cols;ii++)if(fIn(z,bb.x+bb.w/cols*(ii+.5),bb.y+bb.d/rows*(jj+.5)))cn++;if(cn>=N)break;spx*=.96;spy*=.96}}
 else{var mc=Math.max(1,Math.ceil(z.w/Sx)),mr=Math.max(1,Math.ceil(z.d/Sy)),best=null;
  for(var cc=mc;cc<=mc+40;cc++){var rr=Math.max(mr,Math.ceil(N/cc)),sx0=z.w/cc,sy0=z.d/rr,sc=(cc*rr-N)*2+Math.abs(sx0/Sx-sy0/Sy)*3;if(!best||sc<best.s)best={s:sc,c:cc,r:rr};if(cc*mr>N*1.6+4)break}cols=best.c;rows=best.r}
 var sx=bb.w/cols,sy=bb.d/rows,lin=c.w>c.d*2,rot=lin&&sy>sx?1:0,fw=rot?c.d:c.w,fd=rot?c.w:c.d,obs=zObst(),pts=[],adj=z.adj||{},
  clear=function(x,y){var b={x:x-fw/2,y:y-fd/2,w:fw,d:fd};return !obs.some(function(o){return hit(b,o)})},
  fits=function(x,y){return x-fw/2>=bb.x-1e-6&&x+fw/2<=bb.x+bb.w+1e-6&&y-fd/2>=bb.y-1e-6&&y+fd/2<=bb.y+bb.d+1e-6&&(!z.ex||(fIn(z,x-fw/2+.01,y-fd/2+.01)&&fIn(z,x+fw/2-.01,y-fd/2+.01)&&fIn(z,x-fw/2+.01,y+fd/2-.01)&&fIn(z,x+fw/2-.01,y+fd/2-.01)))};
 for(var j=0;j<rows;j++)for(var i=0;i<cols;i++){var k=j*cols+i,x=bb.x+sx*(i+.5),y=bb.y+sy*(j+.5),mv=!!adj[k],bl=false;if(!inS(x,y))continue;
  if(mv){x=adj[k][0];y=adj[k][1]}else if(!clear(x,y)){var f=null,lim=Math.min(sx,sy)/2;for(var r=.5;r<=lim&&!f;r+=.5)for(var a=0;a<16&&!f;a++){var xx=Math.round((x+Math.cos(a*Math.PI/8)*r)*2)/2,yy=Math.round((y+Math.sin(a*Math.PI/8)*r)*2)/2;
    if(fits(xx,yy)&&clear(xx,yy))f=[xx,yy]}if(f){x=f[0];y=f[1]}else bl=true}
  pts.push({i:k,x:x,y:y,w:fw,d:fd,rot:rot,mv:mv,bl:bl})}
 var n=pts.filter(function(p){return !p.bl}).length;
 // more light than the target (spacing or a manual count forced extra fixtures): dim them all evenly to land on it.
 // LED drivers go down to about 10%. W stays the rated load, which is what circuits are sized for.
 var full=n*lm*ZCU*ZLLF/A,dim=full>0?Math.max(.1,Math.min(1,(z.fc||50)/full)):1;
 return {r:d.r,c:c,cols:cols,rows:rows,sx:sx,sy:sy,S:S,N:N,n:n,lm:lm,fc:full*dim,full:full,dim:dim,W:n*((c.p&&c.p[1])||60),pts:pts,auto:true}}
function zFixAll(){var o=[];ZN().forEach(function(z){var L=zLayout(z);L.pts.forEach(function(p){if(!p.bl)o.push({z:z,c:L.c,r:L.r,x:p.x,y:p.y,w:p.w,d:p.d,rot:p.rot,col:zK(z)[2],dim:L.dim})})});return o}
function trimZones(){var W=P.room.w,D=P.room.d;ZN().forEach(function(z){if(z.ex){zClip(z);return}var ch=false;
 if(z.x+z.w>W){z.w=Math.max(2,W-z.x);if(z.x+z.w>W){z.x=Math.max(0,W-z.w)}ch=true}if(z.y+z.d>D){z.d=Math.max(2,D-z.y);if(z.y+z.d>D){z.y=Math.max(0,D-z.d)}ch=true}
 if(z.w>W){z.w=W;z.x=0}if(z.d>D){z.d=D;z.y=0}if(ch)z.adj={}})}
function zIcon(p,c,k,mv){var cx=p.x,cy=p.y,st=mv?'#2f7de1':'#854F0B',sw=(mv?2:1.3)*k;
 return (c.w===c.d&&/round|caged/i.test(c.n)?'<circle cx="'+cx+'" cy="'+cy+'" r="'+(p.w/2)+'" fill="#FAC775" stroke="'+st+'" stroke-width="'+sw+'"/><circle cx="'+cx+'" cy="'+cy+'" r="'+(p.w/5)+'" fill="#fff6d6"/>'
  :'<rect x="'+(cx-p.w/2)+'" y="'+(cy-p.d/2)+'" width="'+p.w+'" height="'+p.d+'" rx="'+(Math.min(p.w,p.d)*.2)+'" fill="#FAC775" stroke="'+st+'" stroke-width="'+sw+'"/>')+
  (mv?'<circle cx="'+(cx+p.w/2)+'" cy="'+(cy-p.d/2)+'" r="'+(3.2*k)+'" fill="#2f7de1" stroke="#fff" stroke-width="'+k+'"/>':'')}
function drawZones(k){var hi='';if(gv())return {lo:'',hi:''};var on=VW.lv==='l'&&VW.md!=='p',h='';
 ZN().forEach(function(z){var L=zLayout(z),s=on&&selZ===z.id;
  var zst='stroke="'+(s?'#2f7de1':'#BA7517')+'" stroke-width="'+((s?2.4:1.6)*k)+'"'+(s?'':' stroke-dasharray="'+(6*k)+' '+(4*k)+'"');
  h+='<g class="zone'+(on?'':' zoff')+'" data-z="'+z.id+'">'+(z.ex?'<path class="zb" d="'+fParts(z).map(function(q){return 'M'+q.x+' '+q.y+'h'+q.w+'v'+q.d+'h'+(-q.w)+'Z'}).join('')+'" fill="#EF9F27" fill-opacity="'+(s?.2:.13)+'"/><path d="'+fOutline(z)+'" fill="none" '+zst+'/>':'<rect class="zb" x="'+z.x+'" y="'+z.y+'" width="'+z.w+'" height="'+z.d+'" fill="#EF9F27" fill-opacity="'+(s?.2:.13)+'" '+zst+'/>');
  L.pts.forEach(function(p){if(p.bl)return;h+='<g class="zfx" data-z="'+z.id+'" data-i="'+p.i+'">'+zIcon(p,L.c,k,p.mv)+'</g>'});
  var lab='Light zone · '+L.n,lw=(lab.length*6.4+16)*k;
  h+='</g>';if(s){lw+=16*k;hi+='<g class="zone" data-z="'+z.id+'"><g class="zgrip"><title>Drag to move this light zone</title><rect x="'+(z.x+6*k)+'" y="'+(z.y+6*k)+'" width="'+lw+'" height="'+(18*k)+'" rx="'+(9*k)+'" fill="#1d4f91"/>'+mvGlyph(z.x+16*k,z.y+15*k,10*k,'#fff')+'<text x="'+(z.x+25*k)+'" y="'+(z.y+19*k)+'" font-size="'+(11*k)+'" font-weight="700" fill="#fff">'+lab+'</text></g>'}
  else hi+='<g pointer-events="none"'+(on?'':' opacity=".3"')+'><rect x="'+(z.x+6*k)+'" y="'+(z.y+6*k)+'" width="'+lw+'" height="'+(18*k)+'" rx="'+(9*k)+'" fill="#854F0B"/><text x="'+(z.x+14*k)+'" y="'+(z.y+19*k)+'" font-size="'+(11*k)+'" font-weight="700" fill="#fff">'+lab+'</text></g>';
  // one handle per straight edge, like floors (dragging an edge wraps around rooms and other zones); rectangles keep corners too
  if(s){var r=7*k,hd=function(id,hx,hy,cur){hi+='<rect class="zh" data-z="'+z.id+'" data-h="'+id+'" x="'+(hx-r)+'" y="'+(hy-r)+'" width="'+(2*r)+'" height="'+(2*r)+'" rx="'+(2*k)+'" fill="#fff" stroke="#2f7de1" stroke-width="'+(2*k)+'" style="cursor:'+cur+'-resize"/>'},RR=fRuns(z);
   RR.h.forEach(function(q,i){if((q[2]-q[1])/2<1.5&&z.ex)return;hd('h'+i,(q[1]+q[2])/4,q[0]/2,'ns')});RR.v.forEach(function(q,i){if((q[2]-q[1])/2<1.5&&z.ex)return;hd('v'+i,q[0]/2,(q[1]+q[2])/4,'ew')});
   if(!z.ex)[['nw',0,0],['ne',1,0],['se',1,1],['sw',0,1]].forEach(function(q){hd(q[0],z.x+z.w*q[1],z.y+z.d*q[2],q[0]==='nw'||q[0]==='se'?'nwse':'nesw')});hi+='</g>'}});return {lo:h,hi:hi}}
function zRedraw(){if(!G.zone)return;var d=drawZones(1/scale());G.zone.innerHTML=d.lo;G.zoneh.innerHTML=d.hi}
// default zone where it was dropped: up to 16 ft square, inside the room, shrunk until it clears other zones
function zFit(cx,cy){var W=P.room.w,D=P.room.d;for(var s=16;s>=4;s--){var w=Math.min(s,W),d=Math.min(s,D),x=Math.round(Math.max(0,Math.min(W-w,cx-w/2))),y=Math.round(Math.max(0,Math.min(D-d,cy-d/2))),b={x:x,y:y,w:w,d:d};if(!zOverlap(b))return b}return null}
function zAdd(cx,cy,f){var b=zFit(cx,cy);if(!b){toast('No open ceiling there for a light zone');return}var before=snapP();P.zid=(P.zid||0)+1;var z={id:'z'+P.zid,x:b.x,y:b.y,w:b.w,d:b.d,f:f||null,fc:50,rc:null,adj:{}};if(f&&!(P.defs&&P.defs[f])&&LIB[f]){P.defs=P.defs||{};P.defs[f]=JSON.parse(JSON.stringify(LIB[f]))}ZN().push(z);
 hist.push(before);fut=[];selZ=z.id;sel=null;selO=null;selF=null;libV=null;persist();render()}
// pointer: move, resize, drag one fixture
function zDown(e){if(VW.lv!=='l'||VW.md==='p'||e.button>0)return;var t=e.target,h=t.closest('.zh'),f=t.closest('.zfx'),gp=t.closest('.zgrip'),g=t.closest('.zone');if(!g)return;var z=zBy(g.dataset.z);if(!z)return;
 // only the selected zone's handles, name tag (move) and lights take a drag; everything else pans the view
 if(selZ!==z.id||(!h&&!gp&&!f))return;
 e.stopPropagation();e.preventDefault();zd={id:z.id,mode:h?'size':gp?'move':'fix',h:h&&h.dataset.h,i:f&&+f.dataset.i,p0:toFt(e),b0:{x:z.x,y:z.y,w:z.w,d:z.d},sx:e.clientX,sy:e.clientY,moved:false,before:snapP()};
 if(h&&/^[hv]\d/.test(zd.h)){zd.mode='edge';zd.run=fRuns(z)[zd.h[0]][+zd.h.slice(1)];zd.c0=fCells(z);zd.rm=zRoom(z);zd.ex0=z.ex?JSON.parse(JSON.stringify(z.ex)):null}
 if(zd.mode==='move'&&z.ex)zd.ex0=JSON.parse(JSON.stringify(z.ex));
 if(zd.mode==='fix'){var L=zLayout(z),pt=L.pts.filter(function(p){return p.i===zd.i})[0];zd.f0=[pt.x,pt.y];zd.fw=pt.w;zd.fd=pt.d}
 window.addEventListener('pointermove',zMove);window.addEventListener('pointerup',zUp);window.addEventListener('pointercancel',zUp)}
function zMove(e){if(!zd)return;if(!zd.moved&&Math.hypot(e.clientX-zd.sx,e.clientY-zd.sy)<4)return;zd.moved=true;var z=zBy(zd.id),p=toFt(e),dx=p.x-zd.p0.x,dy=p.y-zd.p0.y,b0=zd.b0,W=P.room.w,D=P.room.d,nb;
 if(zd.mode==='edge'){zEdge(z,p);z.adj={};zRedraw();return}
 if(zd.mode==='move'&&z.ex){var mx=Math.round(b0.x+dx),my=Math.round(b0.y+dy),t={id:z.id,x:mx,y:my,w:b0.w,d:b0.d,ex:zd.ex0};
  if(zFreeAt(t,z.id)){var sh=mx-z.x,shy=my-z.y;if(z.adj)Object.keys(z.adj).forEach(function(k2){z.adj[k2]=[z.adj[k2][0]+sh,z.adj[k2][1]+shy]});z.x=mx;z.y=my;zRedraw()}return}
 if(zd.mode==='move'){nb={x:Math.round(Math.max(0,Math.min(W-b0.w,b0.x+dx))),y:Math.round(Math.max(0,Math.min(D-b0.d,b0.y+dy))),w:b0.w,d:b0.d}}
 else if(zd.mode==='size'){var x1=b0.x,y1=b0.y,x2=b0.x+b0.w,y2=b0.y+b0.d,hh=zd.h;
  if(/w/.test(hh))x1=Math.round(Math.max(0,Math.min(x2-4,b0.x+dx)));if(/e/.test(hh))x2=Math.round(Math.min(W,Math.max(x1+4,x2+dx)));
  if(/n/.test(hh))y1=Math.round(Math.max(0,Math.min(y2-4,b0.y+dy)));if(/s/.test(hh))y2=Math.round(Math.min(D,Math.max(y1+4,y2+dy)));nb={x:x1,y:y1,w:x2-x1,d:y2-y1}}
 else{var zb=z.ex?fBox(z):z,fx=Math.round((zd.f0[0]+dx)*2)/2,fy=Math.round((zd.f0[1]+dy)*2)/2;fx=Math.max(zb.x+zd.fw/2,Math.min(zb.x+zb.w-zd.fw/2,fx));fy=Math.max(zb.y+zd.fd/2,Math.min(zb.y+zb.d-zd.fd/2,fy));if(z.ex&&!fIn(z,fx,fy))return;z.adj=z.adj||{};z.adj[zd.i]=[fx,fy];zRedraw();return}
 if(!zOverlap(nb,z.id)){var shift=nb.x-z.x,shy=nb.y-z.y,resized=nb.w!==z.w||nb.d!==z.d;
  if(resized)z.adj={};else if(z.adj)Object.keys(z.adj).forEach(function(k2){z.adj[k2]=[z.adj[k2][0]+shift,z.adj[k2][1]+shy]});
  z.x=nb.x;z.y=nb.y;z.w=nb.w;z.d=nb.d;zRedraw()}}
// drag one straight edge of a zone: out fills open ceiling it sweeps (wrapping around rooms and other zones), in trims
function zEdge(z,p){var q=zd.run,hor=zd.h[0]==='h',pos=Math.round((hor?p.y:p.x)*2),L=q[0],out=-q[3],set=Object.assign({},zd.c0),i,j;
 if(pos===L){fSetCells(z,set);return}var lo=Math.min(L,pos),hi=Math.max(L,pos),grow=(pos-L)*out>0;
 for(i=lo;i<hi;i++)for(j=q[1];j<q[2];j++){var X=hor?j:i,Y=hor?i:j,kk=X+','+Y;if(grow){if(!set[kk]&&zCellFree(z,X,Y,zd.rm))set[kk]=1}else delete set[kk]}
 if(!Object.keys(set).length)return;var t={};fSetCells(t,set);var b=fBox(t);if(b.w<2||b.d<2)return;fSetCells(z,set)}
function zAt(p){var a=ZN();for(var i=a.length-1;i>=0;i--)if(fIn(a[i],p.x,p.y))return a[i];return null}
function zUp(){window.removeEventListener('pointermove',zMove);window.removeEventListener('pointerup',zUp);window.removeEventListener('pointercancel',zUp);var d=zd;zd=null;if(!d)return;
 if(d.moved){if(d.before!==snapP()){hist.push(d.before);if(hist.length>60)hist.shift();fut=[];persist()}selZ=d.id;sel=null;selO=null;libV=null;render();return}
 selZ=d.id;sel=null;selO=null;libV=null;render()}
// right panel
function zSet(z,fn,keepAdj){var before=snapP();fn(z);if(!keepAdj)z.adj={};if(before!==snapP()){hist.push(before);fut=[];persist()}render()}
var zPick=null,ZI={bulb:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',pal:'<path d="M12 3a9 9 0 0 0 0 18c1.1 0 1.5-.8 1.5-1.5 0-1.2-1-1.6-1-2.6 0-.9.7-1.4 1.6-1.4H16a5 5 0 0 0 5-5c0-4.1-4-7.5-9-7.5z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',bolt:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',rul:'<path d="M3 17 17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',sz:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h4M3 15h4M9 3v4M15 3v4"/>',tr:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',chev:'<path d="m6 9 6 6 6-6"/>'};
// a fixture that would hang below 7.5 ft here is greyed out in the picker
function zLow(z,c){return hAt(z.x+z.w/2,z.y+z.d/2)-(c.drop||0)-(c.th||.5)<7.5}
function zFxCol(){return ((CATS.filter(function(x){return x[0]==='Lighting – General'})[0])||[])[1]||'#f2b33d'}
function zDup(z){var W=P.room.w,D=P.room.d,bx=z.ex?fBox(z):z,tries=[[bx.w+1,0],[0,bx.d+1],[-bx.w-1,0],[0,-bx.d-1]],b=null;
 for(var i=0;i<tries.length&&!b;i++){var c={x:z.x+tries[i][0],y:z.y+tries[i][1],w:z.w,d:z.d,ex:z.ex};if(z.ex?zFreeAt(c,null):(c.x>=0&&c.y>=0&&c.x+c.w<=W&&c.y+c.d<=D&&!zOverlap(c,null)))b=c}
 if(!b){toast('No open ceiling next to this zone for a copy');return}var before=snapP();P.zid=(P.zid||0)+1;var n=JSON.parse(JSON.stringify(z));n.id='z'+P.zid;n.x=b.x;n.y=b.y;n.adj={};delete n.rc;ZN().push(n);hist.push(before);fut=[];persist();selZ=n.id;render()}
function zoneCard(){var z=zBy(selZ);if(!z)return '';var L=zLayout(z),tgt=z.fc||50,c=L.c,col=zFxCol(),
  row=function(ic,k,v){return '<div class="srw"><span>'+SVI(ZI[ic])+k+'</span><b>'+v+'</b></div>'},
  blk=L.pts.length-L.n,low=L.dim<=.1&&L.full*.1>tgt*1.05,shy=L.fc<tgt*.95,
  fx=Object.keys(LIB).filter(function(r){return isLt(LIB[r])}),af=LIB[zAutoF(z)]||{},
  tile=function(r){var q=LIB[r],bad=zLow(z,q),on=z.f===r;return '<button class="zft'+(on?' on':'')+(bad?' bad':'')+'" data-f="'+esc(r)+'" title="'+esc(q.n)+(bad?' · hangs too low for this ceiling':'')+'"><span class="zpv">'+libArt(q,col)+'</span><b>'+esc(q.n)+'</b><small>'+(bad?'Too low':(q.p?q.p[1]+' W':''))+'</small></button>'};
 return '<div class="card sel zcardp"><span class="lab">Selected</span><div class="hero">'+zoneLibCard().match(/<svg[\s\S]*?<\/svg>/)[0]+'</div>'+
  '<b class="snm">Light zone · '+L.n+'</b><p class="zsub">'+L.n+' × '+esc(c.n)+' · '+(z.ex?fmt(Math.round(fArea(z)))+' sq ft':fmt(z.w)+' × '+fmt(z.d)+' ft')+'</p>'+
  '<div class="sbtns">'+dupBtn('z-dup')+'<button class="sb red" id="z-del">'+SVI(ZI.tr)+'Delete</button></div>'+
  '<div class="zbox">'+
   '<div class="rw"><span>'+SVI(ZI.sun)+'Brightness</span><span class="zfc"><button class="zstf" data-d="-5" aria-label="Dimmer by 5 fc">−</button><span class="zfv"><b>'+tgt+' fc</b>'+(ZFCN[tgt]?'<small>'+ZFCN[tgt]+'</small>':'')+'<select id="z-fc" aria-label="Brightness">'+zFcOpts(tgt)+'</select></span><button class="zstf" data-d="5" aria-label="Brighter by 5 fc">+</button></span></div>'+
   '<button class="rw zfxr'+(zPick===z.id?' open':'')+'" id="z-fxo" aria-expanded="'+(zPick===z.id)+'"><span>'+SVI(ZI.bulb)+'Fixture</span><b><i class="zmini">'+libArt(c,col)+'</i>'+(z.f?esc(c.n):'Auto · '+esc(c.n))+'<em class="zch">'+SVI(ZI.chev)+'</em></b></button>'+
   (zPick===z.id?'<div class="zgrid"><button class="zft auto'+(z.f?'':' on')+'" data-f=""><span class="zpv">Auto</span><b>Best fit</b><small>'+esc(af.n||'')+'</small></button>'+fx.map(tile).join('')+'</div>':'')+
   '<div class="rw"><span>'+SVI(ZI.pal)+'Color</span><span class="zdots">'+ZK.map(function(q){return '<button class="zkd'+(zK(z)[0]===q[0]?' on':'')+'" data-k="'+q[0]+'" title="'+q[1]+' · '+q[0]+'K" aria-label="'+q[1]+'"><i style="background:'+q[3]+'"></i></button>'}).join('')+'</span></div>'+
  '</div>'+
  (low?'<div class="warn">Even dimmed all the way down, these give '+Math.round(L.full*.1)+' fc. Pick a smaller fixture for a dimmer space.</div>':shy?'<div class="warn">This zone only reaches '+Math.round(L.fc)+' fc'+(blk?' ('+blk+' light'+(blk>1?'s are':' is')+' blocked by ceiling objects)':'')+'. Pick a brighter fixture or move what\'s in the way.</div>':'')+
  '<div class="srows">'+row('bolt','Power',fmtW(L.W*L.dim)+(L.dim<.97?' <span class="muted" style="font-weight:400">of '+fmtW(L.W)+'</span>':''))+row('rul','Spacing',fmt(Math.round(L.sx*2)/2)+' × '+fmt(Math.round(L.sy*2)/2)+' ft')+'</div>'+
  (z.adj&&Object.keys(z.adj).length?'<button class="lnk" id="z-reset" style="margin-top:6px">Put moved lights back</button>':'')+
  '<p class="muted" style="margin-top:8px">Drag an edge handle to grow or shrink the zone; it wraps around rooms and other zones. Drag the name tag to move the whole zone, or a light to line it up. Drag anywhere else to look around.</p></div>'}
function zoneCardWire(){var z=zBy(selZ);if(!z){zPick=null;return}var g=function(id){return document.getElementById(id)};
 if(g('z-del'))g('z-del').onclick=function(){var before=snapP();P.zones=ZN().filter(function(q){return q.id!==z.id});selZ=null;zPick=null;hist.push(before);fut=[];persist();render()};
 if(g('z-dup'))g('z-dup').onclick=function(){zDup(z)};
 if(g('z-fxo'))g('z-fxo').onclick=function(){zPick=zPick===z.id?null:z.id;render()};
 document.querySelectorAll('#side .zft').forEach(function(b){b.onclick=function(){var v=b.dataset.f||null;zPick=null;if(v===(z.f||null)){render();return}zSet(z,function(q){q.f=v;delete q.rc})}});
 if(g('z-fc'))g('z-fc').onchange=function(){var v=Math.max(5,Math.min(300,+this.value||50));zSet(z,function(q){q.fc=v;delete q.rc})};
 document.querySelectorAll('.zstf').forEach(function(b){b.onclick=function(){var v=Math.max(5,Math.min(300,(Math.round((z.fc||50)/5)*5)+(+b.dataset.d)));if(v===(z.fc||50))return;zSet(z,function(q){q.fc=v;delete q.rc})}});
 document.querySelectorAll('#side .zkd').forEach(function(b){b.onclick=function(){var v=+b.dataset.k;zSet(z,function(q){q.k=v},true)}});
 if(g('z-reset'))g('z-reset').onclick=function(){zSet(z,function(q){q.adj={}})}}
// library card: drag it onto the plan
function zoneLibCard(){var dots='';for(var jj=0;jj<2;jj++)for(var ii=0;ii<3;ii++){var cx=2+40*(ii+.5)/3,cy=2+30*(jj+.5)/2;dots+='<circle cx="'+cx+'" cy="'+cy+'" r="5.7" fill="url(#zlg)"/><circle cx="'+cx+'" cy="'+cy+'" r="2.6" fill="#FFE7A3" stroke="#B07A1A" stroke-width=".8"/>'}
 var art='<svg width="78" height="66" viewBox="0 0 78 66" aria-hidden="true"><defs><radialGradient id="zlg"><stop offset="0" stop-color="#FFD66B" stop-opacity=".85"/><stop offset="1" stop-color="#FFD66B" stop-opacity="0"/></radialGradient></defs><rect x="4" y="22" width="44" height="34" rx="6" fill="#3a3d44" transform="rotate(-8 26 39)"/><rect x="6" y="20" width="44" height="34" rx="6" fill="#4a4e57" transform="rotate(-3 28 37)"/><g transform="translate(26 4) rotate(10 22 17)"><rect x="2" y="5" width="44" height="34" rx="6" fill="rgba(0,0,0,.18)"/><rect width="44" height="34" rx="6" fill="#2b2e35" stroke="#B07A1A" stroke-width="1.2" stroke-dasharray="3 2"/>'+dots+'</g></svg>';
 // Lights tab library: a header card, then one tile per fixture; drag a tile onto the plan for a light zone of that fixture
 var col=((CATS.filter(function(x){return x[0]==='Lighting – General'})[0])||[])[1]||'#f2b33d',fx=Object.keys(LIB).filter(function(r){return isLt(LIB[r])}).map(function(r){return LIB[r]});
 return '<div class="flib flhd zhd"><div class="flart">'+art+'</div><div><b>Light zone</b><span>Paint an area; the lights are laid out for you.</span><em>Drag a light onto the plan</em></div></div>'+
  '<div class="fmts">'+fx.map(function(c){return '<div class="fmt zfxt" data-r="'+esc(c.r)+'" role="button" tabindex="0" title="Drag '+esc(c.n)+' onto the plan"><div class="zart">'+libArt(c,col)+'</div><b>'+esc(c.n)+'</b><span>'+(c.p?c.p[1]+' W · ':'')+fmt(c.w)+'×'+fmt(c.d)+' ft</span></div>'}).join('')+'</div>'}
var zl=null;
function zTip(on,x,y){var t=document.getElementById('zltip');if(!on){if(t)t.remove();return}if(!t){t=document.createElement('div');t.id='zltip';t.className='fltip';t.textContent='Let go to place the light zone';document.body.appendChild(t)}t.style.transform='translate('+(x-95)+'px,'+(y-58)+'px)'}
function zoneLibWire(){document.querySelectorAll('#lib .zfxt').forEach(zTileWire)}
function zTileWire(c){var R=c.dataset.r,nm=(LIB[R]||{}).n||'Light';
 c.onpointerdown=function(e){if(e.button>0)return;zl={sx:e.clientX,sy:e.clientY,on:false};c.setPointerCapture&&c.setPointerCapture(e.pointerId)};
 c.onpointermove=function(e){if(!zl)return;if(!zl.on){if(Math.hypot(e.clientX-zl.sx,e.clientY-zl.sy)<6)return;zl.on=true;c.classList.add('lifted');document.body.classList.add('ldragging');var ch=document.createElement('div');ch.className='ldchip';ch.innerHTML='<div class="lart">'+c.querySelector('svg').outerHTML+'</div><span>'+esc(nm)+' zone</span>';document.body.appendChild(ch);zl.chip=ch}
  zl.chip.style.transform='translate('+(e.clientX+14)+'px,'+(e.clientY+14)+'px)';var r=sv.getBoundingClientRect(),over=e.clientX>r.left&&e.clientX<r.right&&e.clientY>r.top&&e.clientY<r.bottom,k=1/scale();zl.chip.classList.toggle('over',over);
  if(!over){G.ghost.innerHTML='';zl.b=null;zTip(false);return}var p=toFt(e),b=zFit(p.x,p.y);zl.b=b;zTip(!!b,e.clientX,e.clientY);G.ghost.innerHTML=b?'<rect x="'+b.x+'" y="'+b.y+'" width="'+b.w+'" height="'+b.d+'" fill="rgba(239,159,39,.16)" stroke="#BA7517" stroke-width="'+(1.8*k)+'" stroke-dasharray="'+(6*k)+' '+(4*k)+'" pointer-events="none"/>':''};
 c.onpointerup=c.onpointercancel=function(e){var s=zl;zl=null;if(!s)return;G.ghost.innerHTML='';zTip(false);c.classList.remove('lifted');document.body.classList.remove('ldragging');if(s.chip)s.chip.remove();
  if(!s.on){toast('Drag '+nm+' onto the plan to light an area with it');return}if(e.type==='pointerup'){if(s.b)zAdd(s.b.x+s.b.w/2,s.b.y+s.b.d/2,R);else toast('No open ceiling there for a light zone')}};
 c.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();zAdd(P.room.w/2,P.room.d/2,R)}}}
