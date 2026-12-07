/* ---------------- Room Designer screen: a full screen in three steps ----------------
   1 Must-haves: groups of library things (3D printers, Table saw…) with counters and a space meter.
   2 Look & budget.
   3 Drafts: one draft per Claude call, "Ask for changes" makes a new version of a draft, "Use this one" puts it in.
   Drafts are saved with the themed area (t.rd) once one is made; leaving before that saves nothing.
   Each version remembers the area it was made for, so a draft made before the area changed is marked as such. */
var RDX=null,   // the open screen: {tid, step, picks, open, bud, look, sel, restart, view}
 RDXP={},       // Claude calls in flight, by area id: {draft:{no,t0,cfg,err}, ver:{<draft id>:{t0,fit}}}
 RDXM=null;     // the open dialog: {t:'ask'|'del'|'leave'|'use', ...}

/* ---- must-have groups ---- */
var RDG_I={cube:'M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8',zap:'M13 2 4 14h7l-1 8 9-12h-7z',grid:'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18',cut:'M6 6m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M6 18m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12',print:'M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z',bench:'M3 10h18M5 10v10M19 10v10M3 6h18v4H3z',chip:'M7 7h10v10H7zM9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3',box:'M21 8v13H3V8M1 3h22v5H1zM10 12h4',desk:'M2 4h20v12H2zM8 20h8M12 16v4',shelf:'M4 3v18M20 3v18M4 8h16M4 13h16M4 18h16',spool:'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0',wall:'M3 3h18v18H3zM8 8h.01M12 8h.01M16 8h.01M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01',blade:'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 3l2 4M21 12l-4 2M12 21l-2-4M3 12l4-2',saw:'M2 16h20M4 16l2-4 2 4 2-4 2 4 2-4 2 4 2-4 2 4',drill:'M9 3h6v6H9zM12 9v8M10 17h4l-2 4zM5 21h14',spin:'M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M3 12h3M18 12h3M12 3v3M12 18v3',flame:'M12 22c4 0 7-3 7-7 0-5-5-7-5-12-3 2-5 5-5 9a3 3 0 0 1-3-3c-2 2-1 6-1 7 0 4 3 6 7 6z',car:'M5 17h14M3 17v-5l2-5h14l2 5v5M7 17v2M17 17v2M7 13h.01M17 13h.01',lift:'M4 21V3M20 21V3M4 12h16M8 12v-3h8v3',wheel:'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0',bolt:'M13 2 4 14h7l-1 8 9-12h-7z',needle:'M4 20 20 4M15 4h5v5M6 14l4 4',brush:'M18 3l3 3-9 9-3-3zM9 12l-4 4a3 3 0 0 0 4 4l4-4',spray:'M7 10h6v11H7zM9 10V6h2v4M15 5h.01M18 3h.01M18 7h.01M21 5h.01',chest:'M3 7h18v14H3zM3 12h18M3 16h18M10 9h4',press:'M5 3h14v4H5zM12 7v10M7 21h10M9 17h6v4H9z'};
// per theme: [section, [[name, icon, library ids cheapest→best, {set: one of each list per count, farm: printers on racks, def: usual pick}]]]
var RDG={Workshop:[
 ['Digital making',[['3D printers','cube',['m-print1','m-print2','m-print3'],{farm:1}],['Laser cutter','zap',['m-laser1','m-laser2','m-laser3']],['Fiber laser engraver','zap',['m-fiber']],['CNC router','grid',['m-mill','w-cnc']],['Vinyl cutter','cut',['m-vinyl']]]],
 ['Printing & merch',[['Heat press / DTF','print',['m-dtf']],['UV & large-format printer','print',['m-large','m-uvflat']],['Screen printing','brush',[],{set:[['m-screen'],['m-expose']]}],['Embroidery','needle',['m-emb1','m-emb2','m-emb3']]]],
 ['Woodworking',[['Table saw','blade',['w-tsawj','w-tsaw']],['Miter saw','blade',['w-miter']],['Bandsaw','saw',['w-band']],['Jointer & planer','saw',[],{set:[['w-jointer'],['w-planer']]}],['Router table','spin',['w-router']],['Drill press','drill',['w-drill']],['Sanders','spin',['w-sander']],['Lathe','spin',['w-lathe']],['Scroll saw','saw',['w-scroll']],['Panel saw','saw',['w-panel']]]],
 ['Metal & welding',[['Welder','flame',['a-mig1','a-mig2','m-weld1','m-weld3']],['Welding table','bench',['mf-table']],['Plasma table','flame',['mf-plasma1','mf-plasma2']],['Metal lathe & mill','spin',[],{set:[['mf-lathe'],['mf-mill']]}],['Sheet-metal tools','press',['mf-finger','mf-roll','mf-shear','mf-brake']],['Grinder','blade',['mf-grind']],['Metal bandsaw','saw',['mf-hband']],['Waterjet','cut',['mf-water1','mf-water2']]]],
 ['Cars & bikes',[['Parking bay','car',['a-car','a-pickup','a-evbay','a-moto'],{def:'a-car'}],['Car lift','lift',['a-scissor','a-lift4','a-lift2']],['Tool chests','chest',['a-chest1','a-chest2']],['Tire & wheel','wheel',[],{set:[['a-tire'],['a-balance']]}],['Shop press','press',['a-press']],['Sandblast cabinet','spray',['a-blast']],['Parts washer','box',['a-parts']],['Engine hoist','lift',['a-hoist']],['EV charger','bolt',['wl-ev','a-ev'],{def:'wl-ev'}]]],
 ['Crafts',[['Sewing','needle',['cr-sew','cr-serger']],['Quilting frame','needle',['cr-quilt']],['Pottery wheel & kiln','spin',[],{set:[['cr-wheel'],['cr-kiln1','cr-kiln2']]}],['Painting easel','brush',['cr-easel']]]],
 ['Finishing',[['Spray booth','spray',['mf-spray']],['Powder coating','spray',[],{set:[['mf-pcbooth'],['mf-pcoven']]}]]],
 ['Work surfaces',[['Workbench','bench',['wl-foldb','w-bench'],{def:'w-bench'}],['Assembly table','bench',['w-assy']],['Electronics bench','chip',['m-bench']],['Computer desk','desk',['o-desk','o-stand']],['Packing & shipping','box',['s-pack']]]],
 ['Storage',[['Shelving','shelf',['s-shelf','s-bins','s-heavy']],['Lumber & sheet goods','shelf',['wl-lumber','w-lumber','s-sheet'],{def:'w-lumber'}],['Material storage','spool',['m-filament','s-cab']],['Tool wall','wall',['wl-peg','wl-cleat','w-wall']],['Tool cabinet','chest',['wl-toolcab','s-cab']]]]
]};
// the other themes: tiles show the library's own top-down drawing of the usual pick (no line icon)
Object.assign(RDG,{
Lounge:[
 ['Seating',[['Sofa',0,['f-sofa']],['Sectional sofa',0,['f-sectL','f-sectU']],['Lounge seating group',0,['l-seat']],['Armchairs',0,['f-chair','bd-reading']],['Massage chair',0,['f-massage']]]],
 ['TV & theater',[['TV',0,['f-tv','wl-tv']],['Big screen / projector',0,['wl-pulls','l-tv','ht-screen']],['Theater seating',0,['ht-row3']],['Theater riser',0,['ht-riser']],['Surround sound',0,[],{set:[['ht-speaker'],['ht-sub']]}],['AV rack',0,['ht-rack']],['Sports TV wall',0,['l-tvwall']]]],
 ['Bar & drinks',[['Bar',0,['l-barc','l-bar']],['Bar stools',0,['f-stool']],['Drink rail',0,['wl-ledge','l-rail']],['Kegerator',0,['l-keg']],['Drinks fridge',0,['s-mini','kr-bev','l-fridge']],['Ice maker',0,['l-ice','l-icec']],['Wine',0,['l-wine','l-winewall']],['Back-bar shelves',0,['wl-bottle']],['Coffee bar',0,['l-coffee']],['Glass washer',0,['l-glass']]]],
 ['Tables & games',[['Coffee table',0,['f-coffee']],['Dining table',0,['f-round4','f-dine8']],['High-top table',0,['f-hightop']],['Game table',0,['f-game4','f-chess']],['Pool table',0,['g-pool']],['Darts',0,['g-dartb']]]],
 ['Fun extras',[['Fireplace',0,['wl-fire','f-fireplace','f-fire']],['Jukebox',0,['l-jukebox']],['Record corner',0,['l-records']],['Popcorn machine',0,['l-popcorn']],['Pizza oven',0,['l-pizza']],['DJ booth',0,['mu-dj']],['Karaoke',0,['mu-karaoke']]]],
 ['Walls & storage',[['Bookshelf',0,['o-books']],['Art & signs',0,['wl-art','wl-sign']],['Acoustic panels',0,['wl-acoustic']]]]],
'Game Room':[
 ['Table games',[['Pool table',0,['g-pool']],['Ping-pong',0,['c-pp']],['Air hockey',0,['g-airh']],['Foosball',0,['g-foos']],['Shuffleboard',0,['g-shuffle']],['Bubble hockey',0,['g-bubble']],['Poker table',0,['g-poker']],['Game table',0,['f-game4','f-chess']],['Beer pong',0,['g-beerpong']]]],
 ['Arcade',[['Arcade cabinets',0,['g-cocktail','g-cab']],['Pinball',0,['g-pin']],['Light-gun shooter',0,['g-gun']],['Skee-Ball',0,['g-skee']],['Basketball arcade',0,['g-bball']],['Claw machine',0,['g-claw']]]],
 ['Video games & sims',[['Gaming station',0,['g-console']],['Racing sim',0,['g-sim']],['Motion platform',0,['x-motion']],['VR space',0,['g-vr']],['Golf simulator',0,['c-golf1','c-golf2','c-golf3']]]],
 ['Throwing & lanes',[['Darts',0,['g-dartb','g-darts']],['Cornhole',0,['g-cornhole']],['Axe throwing',0,['g-axe']],['Bowling lane',0,['c-bowlmini','c-bowl']],['Putting green',0,['g-putt']]]],
 ['Seating & bar',[['Sofa',0,['f-sofa','f-sectL']],['Armchairs',0,['f-chair']],['High-top table',0,['f-hightop']],['Bar',0,['l-barc','l-bar']],['Bar stools',0,['f-stool']],['Drinks fridge',0,['s-mini','kr-bev','l-fridge']],['Kegerator',0,['l-keg']],['Popcorn machine',0,['l-popcorn']]]],
 ['Screens & sound',[['TV',0,['wl-tv','f-tv']],['Sports TV wall',0,['l-tvwall']],['Jukebox',0,['l-jukebox']],['Karaoke',0,['mu-karaoke']],['Neon sign',0,['wl-sign']],['Memorabilia',0,['wl-jersey']]]]],
Music:[
 ['Instruments',[['Drum kit',0,['mu-edrums','mu-drums']],['Piano',0,['mu-upright','mu-grand']],['Keyboard / synth',0,['mu-keys']],['Guitar & bass rig',0,['mu-guitar']],['Guitar wall hangers',0,['ac-guitar']],['DJ booth',0,['mu-dj']]]],
 ['Recording',[['Mixing desk',0,['mu-desk']],['Vocal booth',0,['mu-booth']],['Studio monitors',0,['wl-monshelf']],['Speakers',0,['ht-speaker']],['Subwoofer',0,['ht-sub']],['Equipment rack',0,['ht-rack']]]],
 ['Performance',[['Stage',0,['b-stage']],['Karaoke',0,['mu-karaoke']],['Video backdrop',0,['wl-backdrop']],['Ring light',0,['wl-ring']]]],
 ['Sound treatment',[['Acoustic panels',0,['wl-acoustic']],['Bass traps',0,['wl-bass']]]],
 ['Seating & storage',[['Sofa',0,['f-sofa']],['Armchair',0,['f-chair']],['Desk',0,['o-desk']],['Shelving',0,['o-books','s-shelf']],['Art & signs',0,['wl-art','wl-sign']]]]],
Kitchen:[
 ['Cooking',[['Range',0,['kr-range','kr-gasrange']],['Cooktop',0,['kr-cooktop']],['Wall ovens',0,['kr-wallov']],['Range hood',0,['wl-hood']],['Microwave',0,['kr-micro','wl-otr']],['Pizza oven',0,['l-pizza','kc-pizza']]]],
 ['Cold',[['Refrigerator',0,['kr-fridge']],['Freezer',0,['kr-chest','kr-freezer']],['Beverage fridge',0,['kr-bev','l-wine']],['Ice maker',0,['l-ice']]]],
 ['Counters & sinks',[['Counter + sink run',0,['kr-counter']],['Prep counter',0,['kr-base2','kr-prep']],['Sink',0,['kr-sink']],['Dishwasher',0,['kr-dw']],['Island',0,['kr-island','kr-islsink']],['Coffee bar',0,['l-coffee']]]],
 ['Storage',[['Pantry',0,['kr-tall','kr-pantry']],['Upper cabinets',0,['wl-upper']],['Open shelving',0,['wl-oshelf']],['Trash pull-out',0,['kr-trash']],['Spice & knife racks',0,['wl-spice','wl-knife']]]],
 ['Seating',[['Bar stools',0,['f-stool']],['Dining table',0,['f-round4','f-dine8']],['TV',0,['wl-tv']]]],
 ['Commercial',[['Commercial range + hood',0,[],{set:[['kc-range'],['kc-hood']]}],['Griddle',0,['kc-griddle']],['Fryer',0,['kc-fryer']],['Charbroiler',0,['kc-broiler']],['Convection oven',0,['kc-conv']],['Reach-in fridge',0,['kc-under','kc-prepfr','kc-fridge']],['Reach-in freezer',0,['kc-freezer']],['Walk-in cooler',0,['kc-walkin']],['3-compartment sink',0,['kc-3sink']],['Hand-wash sink',0,['kc-hand']],['Dish station',0,[],{set:[['kc-dw'],['kc-dish']]}],['Prep table',0,['kc-table']],['Floor mixer',0,['kc-mixer']],['Steam table',0,['kc-steam']],['Dry storage',0,['kc-shelf','kc-rack']],['Mop sink',0,['kc-mop']]]]],
Bedroom:[
 ['Beds',[['King bed',0,['bd-king']],['Queen bed',0,['bd-queen']],['Full bed',0,['bd-full']],['Twin bed',0,['bd-twin']],['Bunk bed',0,['bd-bunk']],['Murphy bed',0,['bd-murphy']],['Nightstands',0,['bd-night']]]],
 ['Storage',[['Dresser',0,['bd-dresser']],['Tall chest',0,['bd-chest']],['Wardrobe',0,['bd-wardrobe']],['Bookshelf',0,['o-books']],['Bed bench',0,['bd-bench']]]],
 ['Comfort',[['Reading chair',0,['bd-reading','f-chair']],['Makeup vanity',0,['bd-vanity']],['Desk',0,['o-desk']],['TV',0,['wl-tv','f-tv']],['Mini fridge',0,['s-mini']]]],
 ['Walls',[['Mirror',0,['wl-mirror']],['Art',0,['wl-art']]]]],
Bathroom:[
 ['Toilets & sinks',[['Toilet',0,['ba-toilet','ba-smart']],['Urinal',0,['ba-urinal']],['Vanity',0,['ba-pedestal','ba-van1','ba-van2']]]],
 ['Bathing',[['Shower',0,['ba-shower','ba-walkin']],['Bathtub',0,['ba-tub','ba-freetub']],['Sauna',0,['f-sauna']],['Cold plunge',0,['f-plunge']]]],
 ['Storage & extras',[['Linen cabinet',0,['ba-linen']],['Medicine cabinet',0,['wl-medcab']],['Heated towel rail',0,['ba-towel']],['Grab bars',0,['wl-grab']],['Dispensers',0,['wl-disp']],['Hand dryer',0,['wl-dryer']],['Mirror',0,['wl-mirror']],['Art',0,['wl-art']],['Water heater',0,['ba-tankless']]]]],
Gym:[
 ['Strength',[['Power rack',0,['wl-foldrack','f-rack']],['Home gym machine',0,['f-gym']],['Cable trainer',0,['f-cable']],['Free weights area',0,['f-free']],['Dumbbell rack',0,['wl-dbrack']],['Pull-up bar',0,['wl-pullup']],['Band anchors',0,['wl-anchor']]]],
 ['Cardio',[['Treadmill',0,['f-tread']],['Exercise bike',0,['f-bike']],['Rowing machine',0,['f-row']],['Elliptical',0,['f-ellip']],['Stair climber',0,['f-stair']],['Turf lane',0,['f-turf']]]],
 ['Climbing & training',[['Bouldering wall',0,['c-climb']],['Ninja rig',0,['c-ninja']]]],
 ['Recovery',[['Sauna',0,['f-sauna']],['Cold plunge',0,['f-plunge']],['Massage chair',0,['f-massage']]]],
 ['Extras',[['Mirrors',0,['wl-gymmirror','wl-mirror']],['TV',0,['wl-tv','f-tv']],['Towel station',0,['wl-towel']],['Mini fridge',0,['s-mini']],['Wall clock',0,['wl-clock']],['Speakers',0,['ht-speaker']]]]],
Sport:[
 ['Courts & hoops',[['Half basketball court',0,['c-half']],['Pickleball court',0,['c-pickle']],['Basketball shooting area',0,['c-hoop']],['Ball-return machine',0,['x-return']]]],
 ['Golf',[['Golf simulator',0,['c-golf1','c-golf2','c-golf3']],['Putting green',0,['g-putt']]]],
 ['Batting & tennis',[['Batting cage',0,['x-batting']],['Tennis ball machine lane',0,['x-tennis']]]],
 ['Table & lane games',[['Ping-pong',0,['c-pp']],['Ping-pong robot',0,['c-robot']],['Cornhole',0,['g-cornhole']],['Axe throwing',0,['g-axe']]]],
 ['Training',[['Bouldering wall',0,['c-climb']],['Ninja rig',0,['c-ninja']],['Turf lane',0,['f-turf']]]],
 ['Extras',[['Divider net',0,['c-net']],['Spectator seating',0,['f-sofa','ht-row3']],['Scoreboard',0,['ac-score']],['Ball rack',0,['ac-balls']],['Towel station',0,['wl-towel']],['Mini fridge',0,['s-mini']]]]],
Office:[
 ['Desks & tables',[['Desk',0,['o-desk']],['L-shaped desk',0,['o-ldesk']],['Standing desk',0,['o-stand']],['Conference table',0,['o-conf']]]],
 ['Storage & printing',[['Filing cabinet',0,['o-file']],['Bookshelf',0,['o-books']],['Printer',0,['o-copier']],['Shelving',0,['s-shelf']],['Storage cabinet',0,['s-cab']]]],
 ['Comfort',[['Reading chair',0,['bd-reading','f-chair']],['Sofa',0,['f-sofa']],['Coffee bar',0,['l-coffee']],['Mini fridge',0,['s-mini']],['Chess table',0,['f-chess']]]],
 ['Crafts',[['Sewing',0,['cr-sew','cr-serger']],['Painting easel',0,['cr-easel']],['Craft table',0,['cr-cut']]]],
 ['Walls',[['Acoustic panels',0,['wl-acoustic']],['Art',0,['wl-art']],['Wall clock',0,['wl-clock']],['Wall TV',0,['wl-tv']]]]],
'Grow Room':[
 ['Growing',[['Hydroponic racks',0,['h-rack']],['Microgreens shelves',0,['h-micro']],['Grow tent',0,['h-tent']],['Flood & drain tables',0,['h-flood']],['Grow towers',0,['h-tower']]]],
 ['Seeds & sprouts',[['Germination chamber',0,['h-germ']],['Seed soak station',0,['h-soak']],['Sprout rinse rack',0,['h-sproutr']],['Sprouting drum',0,['h-drum']]]],
 ['Water & air',[['Nutrient tank',0,['h-tank']],['RO water filter',0,['h-ro']],['Dehumidifier',0,['h-dehu']],['Humidifier',0,['h-humid']],['Utility sink',0,['h-sink']],['Hose reel',0,['wl-hosereel']],['Timer & controller',0,['wl-timer']]]],
 ['Harvest & storage',[['Wash & pack station',0,['h-wash']],['Work table',0,['kc-table']],['Cold storage',0,['kc-under','kc-fridge','kc-walkin']],['Shelving',0,['s-shelf']]]]]
});
// fittings some rooms always get
var RDX_ALWAYS={'Bathroom':['wl-exfan'],'Grow Room':['wl-exfan']};
var RD_LOOKS=[['bright','Clean & bright',['#ffffff','#d9dcdf','#9aa6b2','#2f7de1'],'White walls, light grey epoxy, cool daylight'],['ind','Industrial',['#5b5f63','#2b2b2b','#a37a4c','#c9c3b8'],'Concrete grey, black steel, exposed look'],['wood','Warm wood',['#d8b98d','#a8784b','#f3ead9','#5a4636'],'Plywood walls, wood tones, warm light'],['bold','Bold colour',['#1f4e79','#f2b134','#ffffff','#2b2b2b'],'One strong accent wall and a coloured floor'],['claude','Let Claude choose',['#f3f1ec','#e4e2dc','#d9d1f6','#6b4fd8'],'Whatever suits the work best']];
var RDX_BUD=[['basic','Basic','Good entry-level and used gear, simple finishes'],['mid','Mid','Solid prosumer gear, tidy finishes'],['splurge','Splurge','Pro gear, nicer floors, walls and lighting']];
function rdxShort(n){return String(n||'').split(/ — | \(|, /)[0]}
// the groups for a theme; themes without hand-made groups get one tile per library thing
function rdgList(th){if(RDG[th]&&!RDG[th].norm)RDG[th]=RDG[th].map(function(s){return [s[0],s[1].map(function(g){var o=g[3]||{};var ids=o.set?[].concat.apply([],o.set):g[2];return {n:g[0],ic:g[1]||null,pic:g[1]?null:ids.filter(function(r){return LIB[r]})[0],ids:ids,set:o.set||null,farm:!!o.farm,def:o.def||null}}).filter(function(g){return g.ids.some(function(r){return LIB[r]})})]}),RDG[th].norm=1;
 if(RDG[th])return RDG[th];var main=[],wall=[];Object.keys(LIB).forEach(function(r){var c=LIB[r];if(!c||c.ceiling||!c.w||!c.d||!rdIn(c,th))return;(isWM(c)?wall:main).push({n:rdxShort(c.n),pic:r,ids:[r]})});
 var out=[];if(main.length)out.push(['Main pieces',main]);if(wall.length)out.push(['On the walls',wall]);return out}
function rdgFind(th,n){var g=null;rdgList(th).forEach(function(s){s[1].forEach(function(x){if(x.n===n)g=x})});return g}
function rdCeil(t){var H=P.room.h||10,rm=fRoom(t);return rm&&rm.h?Math.min(rm.h,H):H}
// floor taken by one thing with its clearances, and wall it uses
function rdgA(c){if(!c||isWM(c))return 0;var k=kOf(c);return (c.w+k[2]+k[3])*(c.d+k[0]+k[1])}
function rdgWall(c){return c&&(isWM(c)||kind(c)==='wall')?c.w:0}
// can this thing go in the area at all? '' or why not
function rdgWhy(c,t){if(c.req&&c.req.ceil&&c.req.ceil>rdCeil(t))return 'ceil';var ps=fParts(t),fit=ps.some(function(p){return (c.w<=p.w&&c.d<=p.d)||(c.d<=p.w&&c.w<=p.d)});if(!fit&&fBox(t).w*fBox(t).d<c.w*c.d*1.2)return 'size';return fit||fArea(t)>=c.w*c.d*1.5?'':'size'}
function rdgAlts(ids,t){return ids.map(function(r){return LIB[r]}).filter(function(c){return c&&!rdgWhy(c,t)})}
function rdgPick(alts,bud,def){if(!alts.length)return null;if(def){var d=alts.filter(function(c){return c.r===def})[0];if(d)return d}var n=alts.length;return alts[bud==='basic'?0:bud==='splurge'?n-1:Math.floor((n-1)/2)]}
// what a count of a group turns into: [{c, n, alts}]
function rdgNeed(g,q,t,bud){if(!q)return [];
 if(g.farm){if(q>=3){var r3=LIB['m-print3'];return r3&&!rdgWhy(r3,t)?[{c:r3,n:Math.ceil(q/6),alts:[r3],farm:q}]:[]}var a=rdgAlts(['m-print1','m-print2'],t);return a.length?[{c:rdgPick(a,bud==='basic'?'basic':'splurge'),n:q,alts:a}]:[]}
 if(g.set)return g.set.map(function(ids){var a=rdgAlts(ids,t);return a.length?{c:rdgPick(a,bud,g.def),n:q,alts:a}:null}).filter(Boolean);
 var a2=rdgAlts(g.ids,t);return a2.length?[{c:rdgPick(a2,bud,g.def),n:q,alts:a2}]:[]}
function rdgHint(g,q,t,bud){var sq=0,w=0;rdgNeed(g,Math.max(1,q),t,bud).forEach(function(x){sq+=rdgA(x.c)*x.n;w+=rdgWall(x.c)*x.n});if(g.farm&&!q){var c1=LIB['m-print2'];sq=rdgA(c1)}return {sq:Math.round(sq),w:Math.round(w)}}
function rdgNo(g,t){var lists=g.set||[g.ids],why='';lists.some(function(ids){var cs=ids.map(function(r){return LIB[r]}).filter(Boolean);if(!cs.length||cs.some(function(c){return !rdgWhy(c,t)}))return false;
  var ce=cs.filter(function(c){return rdgWhy(c,t)==='ceil'});why=ce.length===cs.length?'Needs a '+Math.min.apply(null,ce.map(function(c){return c.req.ceil}))+' ft ceiling; this area is '+rdCeil(t)+' ft':'Too big for this area';return true});return why}
// wall length the area has (walls on its edges, less doorways)
function rdgWalls(t){var L=0;rdEdges(t).forEach(function(e){var m=/from [xy]=([\d.]+) to ([\d.]+): (OUTSIDE WALL|WALL)/.exec(e);if(m)L+=(+m[2])-(+m[1])});rdDoors(t).forEach(function(d){L-=d.len});return Math.max(0,Math.round(L))}
function rdgMeter(t,picks,bud){var U=Math.round(fArea(t)*.65),sq=0,w=0,W=rdgWalls(t);Object.keys(picks).forEach(function(n){var g=rdgFind(t.th,n);if(!g)return;var h=rdgHint(g,picks[n],t,bud);sq+=h.sq;w+=h.w});
 var f=U?sq/U:0,st=f>1?2:f>.8?1:0,C=[['#1f7a45','#e9f6ee','#bfe3cc','#2f9e5d','Fits comfortably'],['#8a5a00','#fff6e6','#f3d9a8','#e0a030','Getting tight: Claude may leave out smaller things'],['#b42318','#fdecea','#f5c2bd','#d6453d','More than fits: take something out or make the area bigger']][st];
 return {sq:sq,U:U,fg:C[0],bg:C[1],bd:C[2],bar:C[3],title:C[4],pct:Math.min(100,Math.round(f*100)),nums:'about '+sq.toLocaleString()+' of '+U.toLocaleString()+' sq ft',wall:W?'Wall space: about '+w+' of '+W+' ft used by things that go against a wall':''}}
// rough cost of the room at a budget: the must-haves, a share for the rest, floor, walls and lights
function rdgCost(t,picks,bud){var lo=0,hi=0,A=fArea(t),f={basic:[4,8],mid:[8,15],splurge:[15,30]}[bud]||[8,15];Object.keys(picks).forEach(function(n){var g=rdgFind(t.th,n);if(!g)return;rdgNeed(g,picks[n],t,bud).forEach(function(x){var c=x.c.cost||[500,1500];lo+=(bud==='splurge'?(c[0]+c[1])/2:c[0])*x.n;hi+=(bud==='basic'?(c[0]+c[1])/2:c[1])*x.n})});
 lo=lo*1.25+A*f[0];hi=hi*1.3+A*f[1];return rdCost([lo,hi])}

/* ---- what Claude is told, and the rules the app makes sure of ---- */
function rdgMust(t,picks,bud){var out=[],mh=0,n=0;Object.keys(picks).forEach(function(nm){var g=rdgFind(t.th,nm),q=picks[nm];if(!g||!q)return;var need=rdgNeed(g,q,t,bud);if(!need.length)return;n++;mh+=rdgHint(g,q,t,bud).sq;
  out.push('- '+nm+' ×'+q+': '+need.map(function(x){if(x.farm)return x.c.r+' ×'+x.n+' (print farm rack'+(x.n>1?'s':'')+', up to 6 printers each, holding '+x.farm+' printers; give each rack its own 20 A circuit)';return (x.alts.length>1?'one of '+x.alts.map(function(c){return c.r}).join(' / ')+' (choose what suits the room)':x.c.r)+' ×'+x.n}).join(' and '))});
 return {text:out.join('\n'),mh:mh,n:n}}
function rdxLookText(k){var l=RD_LOOKS.filter(function(q){return q[0]===k})[0]||RD_LOOKS[4];return k==='claude'?'your choice: whatever suits the work best':l[1]+' ('+l[3]+')'}
function rdxX(t,cfg){var m=rdgMust(t,cfg.picks,cfg.bud);
 return {mh:m.mh,n:m.n,owner:'OWNER\'S CHOICES: no budget is set: choose good, sensible things that suit the room and the work, and use the spare space well (no padding with luxury extras).\n'+(m.n?'MUST-HAVES (each line is a must; the quantity is how many; where there is a choice, pick the one that suits the room best):\n'+m.text+'\n':'MUST-HAVES: none named, so you choose the main pieces.\n')+
  'LOOK: '+rdxLookText(cfg.look)+'. Choose the flooring, wall finish and light colour to match it.\n'+
  'Design everything: machines and furniture, wall items, flooring, walls and lights. Also give "look": a 2–3 word name for the look you went with.\n'+
  (RDX_RULES[t.th]?'RULES FOR A '+t.th.toUpperCase()+':\n'+RDX_RULES[t.th]+'\n':'')+
  'Seating at an island, bar or high-top: give stools place "near" with ref the id of that counter, and leave them out if it already has seating (kr-island includes its own stools).\n'+
  'The app adds support gear when it is missing (dust collection for woodworking machines, an air compressor for air tools, exhaust fans for fume makers, a fume extractor for welding, an eyewash for chemicals, an extinguisher and first-aid kit), so include them yourself where they work best.'}}
// extra design rules Claude gets for some themes
var RDX_RULES={Bathroom:'- Keep the wet fixtures together: vanity, toilet, shower or tub in runs on one wall or two walls that meet (shared plumbing). The toilet goes beside the vanity or the shower, never alone across the room.\n- Toilet: at least 15 in from its centre to any wall or fixture beside it, 24\u201330 in clear in front, and try not to face the door.\n- Vanity: 30 in clear in front. ba-van1 and ba-van2 already include their mirror, so add no separate wall mirror with them; with a pedestal sink put wl-medcab over it (ref it). Towel rail within reach of the shower or tub; toilet paper and dispensers beside the toilet, so leave a 2 ft gap of wall on one side of the toilet.\n- Only add a washer/dryer or other laundry when it was asked for.\n- Shower at least 36 \u00d7 36 in, with 30 in clear in front of its opening; the door must swing clear of every fixture.\n- In a big bathroom use the spare floor for a tub, a bench, storage or a second vanity, not empty floor.',Kitchen:'- Put the counters, sink, dishwasher, range and tall units in "runs" (in order along each wall), and an island or prep table "across" from the main run.\n- The work triangle: sink, cooktop/range and fridge each 4–9 ft apart (centre to centre), 26 ft or less in total, on joined counter runs (one wall, L, U, galley or a run plus an island). Never one on each side of the room.\n- Put at least 15 in of counter beside the fridge (on its handle side), beside the cooktop on both sides, and beside a wall oven; a tall column (fridge, freezer, wall oven, pantry) sits at the end of a run, not alone mid-wall.\n- Keep the range or cooktop and the sink at least one cabinet (2 ft) away from an inside corner of an L or U, so the corner cabinets open and there is counter on both sides.\n- Aisles between counters and an island: 42–48 in. Wider just means more walking.\n- Dishwasher next to the sink; microwave and trash near the cooking and prep. A freezer, pantry or wall oven belongs at the end of a run or right beside one, never alone across the room.\n- In a big room keep the cooking core compact and use the rest for eating and gathering: a bigger island, a dining table, a coffee bar or a lounge corner.\n- Light the island or dining table with pendants (the app hangs them over islands and dining tables).'};
// support gear a design can't go without, by the things' tags; each added once, next to what needs it
var RDX_SUP=[
 {need:function(c){return RDT(c,'dust')&&!RDT(c,'dustc')&&(RDT(c,'blade')||c.r==='m-mill')},has:'dustc',add:function(n){return n>5&&LIB['w-cyclone']?'w-cyclone':'w-dust'},max:1},
 {need:function(c){return RDT(c,'airline')},has:'comp',add:function(){return 'w-comp'},max:1},
 {need:function(c){return RDT(c,'duct')},has:'vent',add:function(){return 'wl-exfan'},max:3,wall:1},
 {need:function(c){return RDT(c,'weld')},has:'fumex',add:function(){return 'sf-fume'},max:1},
 {need:function(c){return RDT(c,'chem')},has:'eyewash',add:function(){return 'sf-eye'},max:1,wall:1}];
var RDX_FAK={'Workshop':1,'Gym':1,'Kitchen':1};
function rdEnsure(plan,t,cfg,must){plan=JSON.parse(JSON.stringify(plan||{}));var items=Array.isArray(plan.items)?plan.items.filter(function(q){return q&&LIB[q.id]}):[];
 var runIds=[];(Array.isArray(plan.runs)?plan.runs:[]).forEach(function(r){(r&&Array.isArray(r.items)?r.items:[]).forEach(function(x){var id=typeof x==='string'?x:x&&x.id;if(LIB[id])runIds.push({id:id,qty:1,run:1})})});
 var count=function(fn){var n=0;items.concat(runIds).forEach(function(q){var c=LIB[q.id];if(c&&fn(c))n+=Math.max(1,Math.round(+q.qty)||1)});return n},add=[];
 if(must)Object.keys(cfg.picks||{}).forEach(function(nm){var g=rdgFind(t.th,nm);if(!g)return;rdgNeed(g,cfg.picks[nm],t,cfg.bud).forEach(function(x){var ids=x.alts.map(function(c){return c.r}),have=count(function(c){return ids.indexOf(c.r)>=0});if(have<x.n)add.push({id:x.c.r,qty:x.n-have,place:'any'})})});
 items=add.concat(items);
 // an island with seating already has its stools; extra stools sit at a counter that seats people
 var SEAT=/^(kr-island|kr-islsink|l-barc|l-bar|l-rail|f-hightop)$/,isl=items.concat(runIds).some(function(q){return q.id==='kr-island'}),picked=must&&cfg.picks&&cfg.picks['Bar stools'];
 if(isl&&!picked)items=items.filter(function(q){return !/stool/i.test(LIB[q.id].n)});
 var seat=items.concat(runIds).filter(function(q){return SEAT.test(q.id)})[0];items.forEach(function(q){if(/stool/i.test(LIB[q.id].n)&&seat&&!(q.ref&&SEAT.test(q.ref))){q.place='near';q.ref=seat.id}});
 RDX_SUP.forEach(function(s){var n=count(s.need);if(!n)return;var want=Math.min(s.max,n),have=count(function(c){return RDT(c,s.has)});if(have>=want)return;var r=s.add(n);if(!LIB[r])return;var ref=items.concat(runIds).filter(function(q){return s.need(LIB[q.id])})[0];
  items.push({id:r,qty:want-have,place:s.wall?'wall':'near',ref:ref?ref.id:''})});
 (RDX_ALWAYS[t.th]||[]).forEach(function(r){if(LIB[r]&&!count(function(c){return c.r===r}))items.push({id:r,qty:1,place:'wall'})});
 if(RDX_FAK[t.th]&&LIB['wl-fak']&&!count(function(c){return c.r==='wl-fak'}))items.push({id:'wl-fak',qty:1,place:'wall'});
 var findId=function(re){var q=items.concat(runIds).filter(function(x){return re.test(x.id)})[0];return q?q.id:''},VAN=findId(/^(ba-van1|ba-van2|ba-pedestal|kr-sink)$/),WET=findId(/^(ba-shower|ba-walkin)$/)||findId(/^(ba-tub|ba-freetub)$/),WC=findId(/^(ba-toilet|ba-smart)$/);
 if(/^ba-van[12]$/.test(VAN))items=items.filter(function(q){return !/^(wl-mirror|wl-medcab)$/.test(q.id)});
 // a medicine cabinet is the mirror over a pedestal sink: never both, and a mirror pick becomes one
 else if(VAN&&t.th==='Bathroom'){var hasMC=items.some(function(q){return q.id==='wl-medcab'});items=items.filter(function(q){return !(q.id==='wl-mirror'&&(hasMC||q.ref===VAN||!q.ref))||false});if(!hasMC&&plan.items&&plan.items.some(function(q){return q&&q.id==='wl-mirror'})&&LIB['wl-medcab'])items.push({id:'wl-medcab',qty:1,place:'wall',ref:VAN})}
 items.forEach(function(q){if(/^(wl-mirror|wl-medcab)$/.test(q.id)&&VAN&&t.th==='Bathroom'){q.place='wall';q.ref=VAN;delete q.wall}else if(q.id==='ba-towel'&&WET){q.place='wall';q.ref=WET;delete q.wall}else if(/^(wl-disp|wl-grab)$/.test(q.id)&&WC){q.place='wall';q.ref=WC;delete q.wall}});
 plan.items=items;return plan}
// the area as it is now, to tell whether a draft was made for it
function rdFp(t){return JSON.stringify([fParts(t).map(function(p){return [p.x,p.y,p.w,p.d]}),rdDoors(t).map(function(d){return [d.x0,d.y0,d.x1,d.y1,d.len]}),rdCeil(t)])}
function rdxOld(t,v){return !!v&&v.fp!==rdFp(t)}
// support gear in a version, for "Added for you"
var RDX_SUPT=['dustc','comp','vent','fumex','eyewash','ext','support'];
function rdxAdded(v){var n={},o=[];(v.items||[]).forEach(function(i){var c=LIB[i[0]];if(!c)return;if(!(i[0]==='wl-fak'||RDX_SUPT.some(function(x){return RDT(c,x)})))return;var k=rdxShort(c.n);if(!n[k]){n[k]=0;o.push(k)}n[k]++});return o.map(function(k){return k+(n[k]>1?' ×'+n[k]:'')})}
// pendants over islands and dining tables (the light zone does the rest)
var RDX_PEND={'kr-island':'cl-pend','kr-islsink':'cl-pend','f-dine8':'cl-linear','f-round4':'cl-drum','o-conf':'cl-linear'};
function rdxTry(t,plan){var res=rdTry(t,plan,1),Q=JSON.parse(res.P),add=0;
 (Q.items||[]).slice().forEach(function(it){var r=RDX_PEND[it.r];if(it.ta!==t.id||!r||!LIB[r])return;var c=LIB[it.r],sw=it.rot%2,w=sw?c.d:c.w,d=sw?c.w:c.d,cx=it.x+w/2,cy=it.y+d/2,f=LIB[r],along=w>=d,fw=along?f.w:f.d,fd=along?f.d:f.w;
  if((Q.items||[]).some(function(o){var oc=(Q.defs&&Q.defs[o.r])||LIB[o.r];return oc&&oc.ceiling&&/pend|linear|drum/.test(o.r)&&Math.abs(o.x-(cx-fw/2))<1&&Math.abs(o.y-(cy-fd/2))<1}))return;
  Q.uid=Q.uid||1;while(Q.items.some(function(o){return o.u==='o'+Q.uid}))Q.uid++;Q.items.push({u:'o'+(Q.uid++),r:r,x:Math.round((cx-fw/2)*4)/4,y:Math.round((cy-fd/2)*4)/4,rot:along?0:1,n:Q.uid,placed:1,ta:t.id});Q.defs=Q.defs||{};if(!Q.defs[r])Q.defs[r]=JSON.parse(JSON.stringify(f));add++;if(f.cost){res.cost[0]+=f.cost[0];res.cost[1]+=f.cost[1]}});
 if(add){res.P=JSON.stringify(Q);res.n+=add}return res}
// things a good layout gets right, checked after placing; shown on the draft
function rdxBox(i){var c=(P.defs&&P.defs[i[0]])||LIB[i[0]];if(!c)return null;var sw=i[3]%2;return {x:i[1],y:i[2],w:sw?c.d:c.w,d:sw?c.w:c.d,r:i[0]}}
function rdxChecks(t,items){var out=[],B=items.map(rdxBox).filter(Boolean),of=function(re){return B.filter(function(b){return re.test(b.r)})},ctr=function(b){return {x:b.x+b.w/2,y:b.y+b.d/2}},dist=function(a,b){var p=ctr(a),q=ctr(b);return Math.hypot(p.x-q.x,p.y-q.y)};
 if(t.th==='Bathroom'){var WCs=of(/^(ba-toilet|ba-smart|ba-urinal)$/),OTH=of(/^(ba-van1|ba-van2|ba-pedestal|ba-shower|ba-walkin|ba-tub|ba-freetub)$/),VANs=of(/^(ba-van1|ba-van2|ba-pedestal)$/);
  WCs.forEach(function(a){if(OTH.length&&!OTH.some(function(b){return rdDist(a,b)<=3}))out.push((LIB[a.r]?rdxShort(LIB[a.r].n):'Toilet')+' stands apart from the other plumbing')});
  of(/^(wl-mirror|wl-medcab)$/).forEach(function(a){if(VANs.length&&!VANs.some(function(b){return /^ba-van[12]$/.test(b.r)||rdDist(a,b)<.8}))out.push((a.r==='wl-mirror'?'Mirror':'Medicine cabinet')+' isn\u2019t over the vanity')})}
 if(t.th==='Kitchen'){var S=of(/^(kr-counter|kr-sink|kr-islsink|kc-3sink)$/),R=of(/^(kr-range|kr-gasrange|kr-cooktop|kc-range)$/),F=of(/^(kr-fridge|kc-fridge)$/);
  if(S.length&&R.length&&F.length){var best=null;S.forEach(function(a){R.forEach(function(b){F.forEach(function(c){var l=[dist(a,b),dist(b,c),dist(c,a)],tot=l[0]+l[1]+l[2];if(!best||tot<best.tot)best={l:l,tot:tot}})})});
   if(best.tot>26||best.l.some(function(x){return x>10.5}))out.push('Cooking triangle is spread out: sink to range '+Math.round(best.l[0])+' ft, range to fridge '+Math.round(best.l[1])+' ft, fridge to sink '+Math.round(best.l[2])+' ft (aim for 4–9 ft each)')}
  var CT=of(/^(kr-prep|kr-base2|kr-base2w|kr-counter|kr-micro|kr-cooktop|kr-trash|kr-dw|kr-sink|kc-table|l-coffee)$/),IS=of(/^(kr-island|kr-islsink)$/);
  // the dishwasher belongs right beside the sink
  of(/^kr-dw$/).forEach(function(a){if(S.length&&!S.some(function(b){return rdDist(a,b)<.6}))out.push('Dishwasher isn\u2019t beside the sink')});
  // kitchen pieces standing apart from the kitchen
  var KIT=of(/^(kr-counter|kr-prep|kr-base2|kr-base2w|kr-sink|kr-range|kr-gasrange|kr-cooktop|kr-dw|kr-islsink|kr-island|kr-fridge)$/);
  of(/^(kr-freezer|kr-chest|kr-tall|kr-pantry|kr-micro|kr-wallov)$/).forEach(function(a){if(KIT.length&&!KIT.some(function(b){return rdDist(a,b)<=6}))out.push((LIB[a.r]?rdxShort(LIB[a.r].n):a.r)+' stands apart from the kitchen')});
  of(/^(kr-fridge|kr-wallov)$/).forEach(function(a){if(!CT.some(function(b){return rdDist(a,b)<.6})&&!IS.some(function(b){return rdDist(a,b)<=4.1}))out.push('No counter beside the '+(a.r==='kr-fridge'?'fridge':'wall oven')+' to set things down')})}
 return out}
function rdxCost(c){if(!c||(!c[0]&&!c[1]))return '';var m=(c[0]+c[1])/2;return rdCost([m*.85,m*1.15])}
function rdxVer(t,plan,res,x){var Q=JSON.parse(res.P),items=[],fc='#eeeae4';(Q.items||[]).forEach(function(it){if(it.ta===t.id)items.push([it.r,it.x,it.y,it.rot])});
 var fl=(Q.floors||[]).filter(function(f){return f.ta===t.id})[0];if(fl)try{fc=fV(fl.m,fl.v).c}catch(_){}
 return Object.assign({plan:plan,n:res.n,used:res.used,cost:res.cost,fails:res.fails||[],floor:res.floor||'',walls:res.walls||'',light:res.light||'',items:items,warn:rdxChecks(t,items),fc:fc,parts:fParts(t).map(function(p){return {x:p.x,y:p.y,w:p.w,d:p.d}}),fp:rdFp(t),at:Date.now(),changes:[]},x||{})}
function rdxDr(t,id){return t&&t.rd?t.rd.drafts.filter(function(d){return d.id===id})[0]||null:null}

/* ---- calls to Claude ---- */
function rdxMake(t,cfg){var tid=t.id,pend=RDXP[tid]=RDXP[tid]||{ver:{}};if(pend.draft&&!pend.draft.err)return;
 var no=Math.max(t.rd?t.rd.next||1:1,1),earlier=(t.rd?t.rd.drafts:[]).map(function(d){var v=d.ver[d.ver.length-1];return 'Draft '+d.no+' "'+d.name+'": '+(v.plan.idea||'')+(d.look?' (look: '+d.look+')':'')});
 pend.draft={no:no,t0:Date.now(),cfg:cfg};rdxRender();
 var style='one complete design (Draft '+no+').'+(earlier.length?' EARLIER DRAFTS of this area, already made: '+earlier.join(' | ')+'. Make this one clearly different from them: a different layout idea'+(cfg.look==='claude'?' and a different look':'')+'.':'');
 rdAsk({system:rdSystem(t.th),prompt:rdPrompt(t,style,rdxX(t,cfg))}).then(function(j){var tt=tBy(tid);if(!tt)return;var plan=rdEnsure(rdParse(j.text),tt,cfg,true),res=rdxTry(tt,plan);
  if(!tt.rd)tt.rd={next:1,drafts:[]};tt.rd.picks=cfg.picks;tt.rd.bud=cfg.bud;tt.rd.look=cfg.look;
  var lk=RD_LOOKS.filter(function(q){return q[0]===cfg.look})[0],d={id:'d'+Date.now().toString(36)+Math.floor(Math.random()*1e3),no:no,name:String(plan.name||'Draft '+no).slice(0,60),look:cfg.look!=='claude'&&lk?lk[1]:String(plan.look||'').slice(0,30),cfg:cfg,
   ver:[rdxVer(tt,plan,res,{model:j.model||'',secs:Math.round((Date.now()-pend.draft.t0)/1000),cut:!!j.truncated})],vi:0,fresh:1};
  tt.rd.drafts.forEach(function(x){x.fresh=0});tt.rd.drafts.unshift(d);tt.rd.next=Math.max(tt.rd.next||1,no+1);delete pend.draft;persist();
  if(RDX&&RDX.tid===tid)RDX.sel=d.id;rdxRender();toast('Draft '+no+' is ready');if(typeof aiUseLoad==='function')aiUseLoad()})
 .catch(function(e){if(pend.draft){pend.draft.err=(e&&e.message)||'Claude couldn\'t make this draft'}rdxRender()})}
function rdxChange(t,d,changes,fit){var tid=t.id,did=d.id,pend=RDXP[tid]=RDXP[tid]||{ver:{}};if(pend.ver[did])return;var v=d.ver[d.vi],cfg=d.cfg||t.rd;pend.ver[did]={t0:Date.now(),fit:!!fit,n:d.ver.length+1};rdxRender();
 var style='a CHANGE to an existing design. The current design of this area (JSON): '+JSON.stringify(v.plan)+'\n'+(fit?'The area has changed since this design was made: its size, shape, doors or ceiling are different now (the details above are how it is now). Fit this design to the area as it is now: keep the same idea, must-haves and look, and as much of the arrangement as still works.':
  'The owner asks for these changes:\n'+changes.map(function(c,i){return (i+1)+'. '+c}).join('\n')+'\nMake exactly these changes and keep everything else (the items, where they go, the floor, walls and lights) as it is.')+' Answer with the full JSON of the updated design, with the same "name".';
 rdAsk({system:rdSystem(t.th),prompt:rdPrompt(t,style,rdxX(t,cfg))}).then(function(j){var tt=tBy(tid),dd=rdxDr(tt,did);delete pend.ver[did];if(!dd){rdxRender();return}var plan=rdEnsure(rdParse(j.text),tt,cfg,!!fit),res=rdxTry(tt,plan);
  dd.ver.push(rdxVer(tt,plan,res,{changes:fit?[]:changes,fit:!!fit,model:j.model||'',cut:!!j.truncated}));dd.vi=dd.ver.length-1;persist();if(RDX&&RDX.tid===tid)RDX.sel=did;rdxRender();toast('Draft '+dd.no+': version '+dd.ver.length+' is ready')})
 .catch(function(e){delete pend.ver[did];rdxRender();toast((e&&e.message)||'Claude couldn\'t change this draft')})}

/* ---- the screen ---- */
function rdxOpen(t){if(!rdCan()){toast('Sign in to use Room Designer');return}var has=t.rd&&t.rd.drafts.length,open={};try{open=JSON.parse(localStorage.getItem('rdx-open-'+t.th)||'null')||{}}catch(_){}
 if(!Object.keys(open).length){var s=rdgList(t.th);if(s[0])open[s[0][0]]=1}
 RDX={tid:t.id,step:has?3:1,picks:{},open:open,bud:'mid',look:'claude',sel:has?((t.rd.used&&rdxDr(t,t.rd.used.id))?t.rd.used.id:t.rd.drafts[0].id):null,view:'plan'};
 if(RDXP[t.id]&&RDXP[t.id].draft)RDX.step=3;rdxRender()}
function rdxClose(){RDX=null;rd3Drop();RDXM=null;var el=document.getElementById('rdx');if(el)el.remove();var m=document.getElementById('rdxm');if(m)m.remove();document.body.classList.remove('rdx-on','rdx-hide');render()}
function rdxBack(){if(!RDX)return;document.body.classList.remove('rdx-hide');RD3.dirty=1;rdxRender()}
var RDX_PLUS='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
 RDX_PEN='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
 RDX_BIN='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/></svg>',
 RDX_CUBE='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8"/></svg>',
 RDX_FIT='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>';
function rdxIc(g,on,dim){var cw=g.pic&&LIB[g.pic];if(cw&&isWM(cw)){var hh=cw.h||Math.max(.5,cw.d),m=Math.max(cw.w,hh)*1.15,col=dim?'#b3afa6':on?'#4a33b0':'#55524b';return '<svg width="34" height="34" viewBox="'+(-m/2)+' '+(-m/2)+' '+m+' '+m+'" aria-hidden="true"><rect x="'+(-cw.w/2)+'" y="'+(-hh/2)+'" width="'+cw.w+'" height="'+hh+'" rx="'+(m*.03)+'" fill="'+(on?'#efeafd':'#f4f2ee')+'" stroke="'+col+'" stroke-width="'+(m*.04)+'"/></svg>'}
 if(g.pic&&typeof ICONS!=='undefined'&&ICONS[g.pic]){var c=LIB[g.pic],s=Math.max(c.w,c.d);return '<svg width="34" height="34" viewBox="'+(-s/2-.2)+' '+(-s/2-.2)+' '+(s+.4)+' '+(s+.4)+'" aria-hidden="true"'+(dim?' style="opacity:.4"':'')+'>'+ICONS[g.pic](c.w,c.d)+'</svg>'}
 return '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="'+(dim?'#b3afa6':on?'#4a33b0':'#55524b')+'" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(RDG_I[g.ic]||RDG_I.box)+'"/></svg>'}
// the area (and a draft version in it) as a plan picture
function rdxPic(t,v,o){o=o||{};var parts=v?v.parts:fParts(t),x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;parts.forEach(function(p){x0=Math.min(x0,p.x);y0=Math.min(y0,p.y);x1=Math.max(x1,p.x+p.w);y1=Math.max(y1,p.y+p.d)});
 var old=v&&rdxOld(t,v);if(old)fParts(t).forEach(function(p){x0=Math.min(x0,p.x);y0=Math.min(y0,p.y);x1=Math.max(x1,p.x+p.w);y1=Math.max(y1,p.y+p.d)});
 var pad=o.mini?.3:2,W=x1-x0,D=y1-y0,k=Math.max(W,D)/(o.mini?60:500),s='';
 var mk={x:parts[0].x,y:parts[0].y,w:parts[0].w,d:parts[0].d};if(parts.length>1)mk.ex=parts.slice(1).map(function(p){return {x:p.x-parts[0].x,y:p.y-parts[0].y,w:p.w,d:p.d}});
 s+='<path d="'+parts.map(function(p){return 'M'+p.x+' '+p.y+'h'+p.w+'v'+p.d+'h'+(-p.w)+'Z'}).join('')+'" fill="'+(v?v.fc:'#f6efe9')+'"/>';
 if(!v&&!o.mini)s+='<path d="'+parts.map(function(p){return 'M'+p.x+' '+p.y+'h'+p.w+'v'+p.d+'h'+(-p.w)+'Z'}).join('')+'" fill="#6b4fd8" fill-opacity=".07"/>';
 (v?v.items:[]).forEach(function(i){var c=(P.defs&&P.defs[i[0]])||LIB[i[0]];if(!c)return;var sw=i[3]%2,w=sw?c.d:c.w,dd=sw?c.w:c.d,cx=i[1]+w/2,cy=i[2]+dd/2;
  s+='<g transform="translate('+cx+' '+cy+') rotate('+(i[3]*90)+')">'+(typeof ICONS!=='undefined'&&ICONS[i[0]]?ICONS[i[0]](c.w,c.d):'<rect x="'+(-c.w/2)+'" y="'+(-c.d/2)+'" width="'+c.w+'" height="'+c.d+'" rx=".3" fill="#fff" stroke="#6b6960" stroke-width="'+k+'"/>')+'</g>';
  if(!o.mini&&!isWM(c)){var nm=rdxShort(c.n),fs=Math.max(W,D)/48,vert=dd>w*1.3,room=vert?dd:w,th=vert?w:dd;if(nm.length*fs*.56<room-.3&&th>fs*1.3)s+='<text x="'+cx+'" y="'+cy+'" font-size="'+fs+'" text-anchor="middle" dominant-baseline="central" font-weight="700" fill="#26251f" stroke="#fff" stroke-width="'+(fs*.28)+'" paint-order="stroke"'+(vert?' transform="rotate(-90 '+cx+' '+cy+')"':'')+'>'+esc(nm)+'</text>'}});
 s+='<path d="'+fOutline(mk)+'" fill="none" stroke="#3a3833" stroke-width="'+(o.mini?Math.max(W,D)/50:k*4)+'" stroke-linecap="square"/>';
 if(!o.mini&&!old)rdDoors(t).forEach(function(d){s+='<line x1="'+d.x0+'" y1="'+d.y0+'" x2="'+d.x1+'" y2="'+d.y1+'" stroke="#fbfaf7" stroke-width="'+(k*7)+'"/><line x1="'+d.x0+'" y1="'+d.y0+'" x2="'+d.x1+'" y2="'+d.y1+'" stroke="#6b4fd8" stroke-width="'+(k*2.5)+'" stroke-dasharray="'+(k*6)+' '+(k*4)+'"/>'});
 if(old)s+='<path d="'+fOutline(t)+'" fill="none" stroke="#e0a030" stroke-width="'+(o.mini?Math.max(W,D)/50:k*3.5)+'" stroke-dasharray="'+(o.mini?Math.max(W,D)/25:k*10)+' '+(o.mini?Math.max(W,D)/40:k*6)+'"/>';
 var vb=(x0-pad)+' '+(y0-pad)+' '+(W+2*pad)+' '+(D+2*pad);
 if(o.mini){var sc=Math.min(o.mini[0]/(W+2*pad),o.mini[1]/(D+2*pad));return '<svg class="rdxmini" width="'+Math.round((W+2*pad)*sc)+'" height="'+Math.round((D+2*pad)*sc)+'" viewBox="'+vb+'" aria-hidden="true">'+s+'</svg>'}
 return '<svg viewBox="'+vb+'" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Plan of the area">'+s+'</svg>'}
function rdxSecs(t0){var s=Math.round((Date.now()-t0)/1000);return s<60?s+' s':Math.floor(s/60)+' min '+(s%60)+' s'}
function rdxRender(){if(!RDX)return;var t=tBy(RDX.tid);if(!t){rdxClose();return}var el=document.getElementById('rdx');
 var keep=el&&el.querySelector('.rdx-scroll')?el.querySelector('.rdx-scroll').scrollTop:0,sameStep=el&&+el.dataset.step===RDX.step;
 if(!el){el=document.createElement('div');el.id='rdx';el.className='rdx';el.setAttribute('role','dialog');el.setAttribute('aria-label','Room Designer');document.body.appendChild(el);el.addEventListener('click',rdxClick);el.addEventListener('keydown',function(e){e.stopPropagation()});document.body.classList.add('rdx-on')}
 el.dataset.step=RDX.step;var st=RDX.step,labs=['Must-haves','Look','Drafts'],rm=fRoom(t);
 var nav=labs.map(function(l,i){var n=i+1;return n===st?'<span class="on">'+n+' · '+esc(l)+'</span>':n<st?'<span class="done">✓ '+n+' · '+esc(l)+'</span>':'<span>'+n+' · '+esc(l)+'</span>'}).join('');
 var h='<div class="rdx-top"><b class="rdx-t">Space Planner</b><span class="rdx-badge">Room Designer</span><span class="rdx-area">'+esc(t.th)+' · '+esc(tWhere(t))+' · '+Math.round(fArea(t)).toLocaleString()+' sq ft</span><span class="rdx-fill"></span><nav class="rdx-steps" aria-label="Steps">'+nav+'</nav><span class="rdx-fill"></span><button type="button" class="rdx-btn" data-a="leave">Leave Room Designer</button></div><div class="rdx-body">',bar='',plan='';
 if(st===1){var m=rdgMeter(t,RDX.picks,RDX.bud),np=Object.keys(RDX.picks).length;
  h+='<section class="rdx-panel rdx-wide" aria-label="Must-haves"><div class="rdx-head">'+(RDX.restart==='old'?'<div class="rdx-warn"><b>Starting fresh for the area as it is now</b>Your last picks are filled in. Change anything you like.</div>':RDX.restart==='new'?'<div class="rdx-note"><b>A new draft</b>Your last picks and look are filled in. Change anything you like.</div>':'')+'<h1>What has to be in it?</h1><p class="rdx-sub">Open a section and tap to add. Use − and + to set how many; tap a picked one again to take it out. '+(t.th==='Workshop'?'Claude picks the models and adds what each machine needs, like dust collection, air, power and safety gear.':'Claude picks the models and sizes, and adds what the room needs, like lighting, ventilation and safety items.')+'</p>'+
   '<div class="rdx-meter" style="border-color:'+m.bd+';background:'+m.bg+'"><div class="rdx-mrow"><b style="color:'+m.fg+'">'+m.title+'</b><span class="rdx-fill"></span><span>'+m.nums+'</span></div><div class="rdx-track"><i style="width:'+m.pct+'%;background:'+m.bar+'"></i></div>'+(m.wall?'<div class="rdx-mw">'+m.wall+'</div>':'')+'</div></div><div class="rdx-scroll rdx-s1">'+
   rdgList(t.th).map(function(s){var sn=s[0],gs=s[1],open=!!RDX.open[sn],pk=gs.filter(function(g){return RDX.picks[g.n]}).length;
    var o='<button type="button" class="rdx-sec'+(open?' open':'')+'" data-a="sec" data-k="'+esc(sn)+'" aria-expanded="'+open+'"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#55524b" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="transform:rotate('+(open?90:0)+'deg)"><path d="m9 6 6 6-6 6"/></svg><span class="nm">'+esc(sn)+'</span>'+(pk?'<span class="pk">'+pk+' picked</span>':'')+'<span class="ct">'+gs.length+' options</span></button>';
    if(open)o+='<div class="rdx-grid">'+gs.map(function(g){var q=RDX.picks[g.n]||0,no=rdgNo(g,t),hn=rdgHint(g,q,t,RDX.bud),hint=hn.sq?'~'+hn.sq.toLocaleString()+' sq ft':'wall only';
     if(g.farm&&q>=3)hint+=' · '+Math.ceil(q/6)+' rack'+(q>6?'s':'');
     if(no)return '<div class="rdx-tile no" aria-disabled="true">'+rdxIc(g,0,1)+'<span class="n">'+esc(g.n)+'</span><span class="why">'+esc(no)+'</span></div>';
     if(q)return '<div class="rdx-tile on"><button type="button" class="rdx-tb" data-a="clr" data-k="'+esc(g.n)+'" title="Tap to remove" aria-label="Remove '+esc(g.n)+'">'+rdxIc(g,1)+'<span class="n">'+esc(g.n)+'</span><span class="h">'+hint+'</span></button><span class="rdx-ctr"><button type="button" data-a="dec" data-k="'+esc(g.n)+'" aria-label="One fewer">−</button><b>'+q+'</b><button type="button" data-a="inc" data-k="'+esc(g.n)+'" aria-label="One more">+</button></span></div>';
     return '<button type="button" class="rdx-tile" data-a="inc" data-k="'+esc(g.n)+'">'+rdxIc(g)+'<span class="n">'+esc(g.n)+'</span><span class="h">'+hint+'</span><span class="add">+ Add</span></button>'}).join('')+'</div>';
    return o}).join('')+'</div></section>';
  bar=(t.rd&&t.rd.drafts.length?'<button type="button" class="rdx-btn" data-a="todrafts">← Your drafts</button>':'')+'<span class="rdx-lbl">'+(np?np+' picked':'Nothing picked yet')+'</span><span class="rdx-dot" style="background:'+m.bar+'"></span><span class="rdx-nums">'+m.nums+'</span><button type="button" class="rdx-pri" data-a="to2">Next: look →</button>';
  plan=rdxPic(t,null);
 }else if(st===2){
  h+='<section class="rdx-panel rdx-wide" aria-label="Look"><div class="rdx-scroll" style="padding:20px;display:flex;flex-direction:column;gap:18px"><div><h1>How should it look?</h1><p class="rdx-sub">Claude makes a draft in this look, with what you picked and whatever else makes good use of the space. You can make more drafts after that.</p></div>'+
   '<div><h2 class="rdx-h2">Look</h2><div class="rdx-g2">'+RD_LOOKS.map(function(l){return '<button type="button" class="rdx-card'+(RDX.look===l[0]?' sel':'')+'" data-a="look" data-k="'+l[0]+'"><span class="rdx-strip">'+l[2].map(function(c){return '<i style="background:'+c+'"></i>'}).join('')+'</span><b>'+l[1]+'</b><span class="s">'+l[3]+'</span></button>'}).join('')+'</div></div></div></section>';
  bar='<button type="button" class="rdx-btn" data-a="to1">← Must-haves</button><button type="button" class="rdx-pri" data-a="make">Make a draft →</button>';
  plan=rdxPic(t,null);
 }else{var ds=t.rd?t.rd.drafts:[],pend=RDXP[t.id]||{ver:{}},busyNew=pend.draft&&!pend.draft.err,anyOld=ds.some(function(d){return rdxOld(t,d.ver[d.vi])}),sel=rdxDr(t,RDX.sel)||ds[0]||null;if(sel)RDX.sel=sel.id;
  var list='';
  if(anyOld)list+='<div class="rdx-warn"><b>This area has changed since some drafts were made</b>Drafts marked “Made for the old area” can’t be used as they are: fit one to the area as it is now, make another draft, or start over with new picks.<div style="margin-top:10px"><button type="button" class="rdx-btn" data-a="restart">Start over with new picks</button></div></div>';
  if(pend.draft){var pd=pend.draft;list+=pd.err?'<div class="rdx-box rdx-err"><b>Draft '+pd.no+' didn’t work</b><p>'+esc(pd.err)+'</p><div class="rdx-row"><button type="button" class="rdx-btn" data-a="dismiss">Close</button><button type="button" class="rdx-pri sm" data-a="retry">Try again</button></div></div>':
   '<div class="rdx-box"><div class="rdx-busy"><span class="rdx-skel"></span><span style="flex:1;min-width:0"><span class="rdx-k">Draft '+pd.no+'</span><span class="rdx-n">Claude is making a draft…</span><span class="rdx-l">'+(ds.length?'Trying a different layout from '+(ds.length>1?'the other drafts':'Draft '+ds[0].no):'This usually takes 30–60 seconds')+' · <span data-t0="'+pd.t0+'">'+rdxSecs(pd.t0)+'</span></span><span class="rdx-prog"><i></i></span></span></div></div>'}
  if(!ds.length&&!pend.draft)list+='<div class="rdx-empty">No drafts left. Tap <b>Another draft</b> to make one.</div>';
  ds.forEach(function(d){var on=sel&&d.id===sel.id,v=d.ver[d.vi],old=rdxOld(t,v),pv=pend.ver[d.id],used=t.rd.used&&t.rd.used.id===d.id&&t.rd.used.vi===d.vi;
   list+='<div class="rdx-box'+(on?' sel':'')+(old?' old':'')+'">'+(pv?'<div class="rdx-cover"><b>'+(pv.fit?'Fitting Draft '+d.no+' to the area…':'Updating Draft '+d.no+'…')+'</b><span>This becomes version '+pv.n+' · <span data-t0="'+pv.t0+'">'+rdxSecs(pv.t0)+'</span></span><span class="rdx-prog"><i></i></span></div>':'')+
    '<div class="rdx-row rdx-rtop"><div class="rdx-pick" role="button" tabindex="0" data-a="pick" data-k="'+d.id+'" aria-pressed="'+!!on+'">'+rdxPic(t,v,{mini:[58,104]})+
    '<span style="flex:1;min-width:0"><span class="rdx-k">Draft '+d.no+(d.look?' · '+esc(d.look):'')+(d.fresh?'<em class="rdx-new">New</em>':'')+(used?'<em class="rdx-use">In use</em>':'')+(old?'<em class="rdx-oldb">Made for the old area</em>':'')+'</span><span class="rdx-n">'+esc(d.name)+'</span>'+(rdxCost(v.cost)?'<span class="rdx-l">about '+rdxCost(v.cost)+'</span>':'')+'<span class="rdx-l">'+v.n+' things · '+v.used+'% of the floor</span>'+
    (v.fails.length?'<span class="rdx-miss">Couldn’t fit: '+esc(rdGroup(v.fails))+'</span>':'')+((v.warn||[]).map(function(w){return '<span class="rdx-miss">⚠ '+esc(w)+'</span>'}).join('')+(v.cut?'<span class="rdx-miss">Claude’s answer was cut off, so this may be missing things.</span>':''))+
    '<span class="rdx-ver"><button type="button" data-a="vprev" data-k="'+d.id+'" aria-label="Earlier version"'+(d.vi?'':' disabled')+'>‹</button>Version '+(d.vi+1)+' of '+d.ver.length+'<button type="button" data-a="vnext" data-k="'+d.id+'" aria-label="Later version"'+(d.vi<d.ver.length-1?'':' disabled')+'>›</button></span>'+
    (v.fit?'<span class="rdx-chg">Fitted to the changed area</span>':v.changes&&v.changes.length?'<span class="rdx-chg" title="'+esc(v.changes.join('; '))+'">Changed: '+esc(v.changes.join('; '))+'</span>':'')+
    ((ART||TEST)&&v.model?'<span class="rdx-chg">'+esc(v.model)+(v.secs?' · '+v.secs+' s':'')+'</span>':'')+'</span></div>'+
    '<button type="button" class="rdx-bin" data-a="del" data-k="'+d.id+'" aria-label="Delete Draft '+d.no+'">'+RDX_BIN+'</button></div>'+
    '<div class="rdx-row rdx-rend">'+(old?'<button type="button" class="rdx-ask" data-a="fit" data-k="'+d.id+'"'+(pv?' disabled':'')+'>'+RDX_FIT+'Fit to this area</button>':'<button type="button" class="rdx-ask" data-a="ask" data-k="'+d.id+'"'+(pv?' disabled':'')+'>'+RDX_PEN+'Ask for changes…</button>')+'</div></div>'});
  h+='<section class="rdx-panel rdx-narrow" aria-label="Drafts"><div class="rdx-head rdx-hrow"><div style="flex:1"><h1>Your drafts</h1><p class="rdx-sub">Tap one to see it on the plan.</p></div><button type="button" class="rdx-out" data-a="another"'+(busyNew?' disabled title="Wait for the draft being made"':'')+'>'+RDX_PLUS+'Another draft</button></div><div class="rdx-scroll rdx-list">'+list+'</div></section>';
  var sv0=sel&&sel.ver[sel.vi],selOld=sv0&&rdxOld(t,sv0),can=sv0&&!selOld&&!pend.ver[sel.id];
  bar=(selOld?'<span class="rdx-hint">Fit this draft to the area first</span>':'')+'<button type="button" class="rdx-pri" data-a="use"'+(can?'':' disabled')+'>Use this one →</button>';
  var is3=RDX.view==='3d'&&sv0&&!selOld;if(!is3&&RDX.view==='3d'&&(!sv0||selOld))RDX.view='plan';
  plan='<div class="rdx-seg"><button type="button" class="'+(is3?'':'on')+'" data-a="vplan">Plan</button><button type="button" class="'+(is3?'on':'')+'" data-a="v3d"'+(sv0&&!selOld?'':' disabled title="Not available for a draft made for the old area"')+'>'+RDX_CUBE+'3D</button></div>';
  if(sv0){plan+=is3?'<div class="rdx3" id="rdx3"><div class="rdx3-load">Building it in 3D…</div></div><div class="rdx3-tip">Drag to turn · '+(TOUCH?'pinch':'scroll')+' to zoom</div><button type="button" class="rdx-btn rdx3-walk" data-a="walk">Walk through it</button>':rdxPic(t,sv0);var ad=rdxAdded(sv0);
   plan+='<div class="rdx-foot">'+(ad.length?'<div class="rdx-added"><b>Added for you:</b> '+esc(ad.join(', '))+'</div>':'')+'<div class="rdx-sum">'+[sv0.floor&&'Floor: '+sv0.floor,sv0.walls&&'Walls: '+sv0.walls,sv0.light&&'Lights: '+sv0.light].filter(Boolean).map(esc).join(' · ')+'</div></div>';
   if(selOld)plan+='<div class="rdx-legend"><i></i>The area now</div>'}
  else if(pend.draft&&!pend.draft.err)plan+='<div class="rdx-pill">Claude is making Draft '+pend.draft.no+'…</div>'+rdxPic(t,null);
 }
 h+='<section class="rdx-plan'+(st===3?' s3':'')+'" aria-label="Plan"><div class="rdx-bar">'+bar+'</div><div class="rdx-pic">'+plan+'</div>'+(st<3?'<div class="rdx-pill">'+esc(t.th)+' · '+Math.round(fArea(t)).toLocaleString()+' sq ft</div>':'')+'</section></div>';
 if(RD3.cv&&RD3.cv.parentNode)RD3.cv.remove();el.innerHTML=h;var sc=el.querySelector('.rdx-scroll');if(sc&&sameStep)sc.scrollTop=keep;rdxModal();if(st===3&&RDX.view==='3d'&&document.getElementById('rdx3')){var t3=tBy(RDX.tid),d3=t3&&rdxDr(t3,RDX.sel);if(d3)rd3Mount(t3,d3)}else rd3Stop()}
// elapsed time on drafts being made
setInterval(function(){if(!RDX)return;document.querySelectorAll('#rdx [data-t0]').forEach(function(s){s.textContent=rdxSecs(+s.dataset.t0)})},1000);
function rdxModal(){var L=document.getElementById('rdxm');if(!RDXM||!RDX){if(L)L.remove();return}var t=tBy(RDX.tid),m=RDXM,h='';if(!t)return;
 if(!L){L=document.createElement('div');L.id='rdxm';L.className='rdx-scrim';document.body.appendChild(L);L.addEventListener('click',rdxClick);L.addEventListener('keydown',function(e){e.stopPropagation();if(e.key==='Escape'){RDXM=null;rdxModal()}})}
 if(m.t==='ask'){var d=rdxDr(t,m.id);if(!d){RDXM=null;L.remove();return}
  h='<div class="rdx-dlg" role="dialog" aria-modal="true" aria-labelledby="rdxdt"><h2 id="rdxdt">What should change?</h2><p>In '+esc(d.name)+'. Add each change, then send them together. Claude keeps everything else.</p><div class="rdx-q">'+m.q.map(function(c,i){return '<div class="rdx-qr"><span>'+esc(c)+'</span><button type="button" data-a="qdel" data-k="'+i+'" aria-label="Remove this change">×</button></div>'}).join('')+'</div><div class="rdx-row"><input id="rdx-qin" class="rdx-inp" aria-label="Add a change" maxlength="300" placeholder="e.g. put the laser closer to the exhaust fan"><button type="button" class="rdx-btn" data-a="qadd">Add</button></div><div class="rdx-row rdx-rend rdx-rgap"><button type="button" class="rdx-btn" data-a="mclose">Cancel</button><button type="button" class="rdx-pri" data-a="update"'+(m.q.length?'':' disabled')+'>Update the draft'+(m.q.length>1?' ('+m.q.length+' changes)':'')+'</button></div></div>'}
 else if(m.t==='del'){var d2=rdxDr(t,m.id);if(!d2){RDXM=null;L.remove();return}h='<div class="rdx-dlg" role="alertdialog" aria-modal="true" aria-labelledby="rdxdt"><h2 id="rdxdt">Delete Draft '+d2.no+'?</h2><p>'+esc(d2.name)+(d2.ver.length>1?' and all '+d2.ver.length+' of its versions':'')+' will be gone for good.'+(t.rd.used&&t.rd.used.id===d2.id?' What’s in the area now stays as it is.':'')+'</p><div class="rdx-row rdx-rend rdx-rgap"><button type="button" class="rdx-btn" data-a="mclose">Cancel</button><button type="button" class="rdx-danger" data-a="delyes">Delete</button></div></div>'}
 else if(m.t==='leave')h='<div class="rdx-dlg" role="alertdialog" aria-modal="true" aria-labelledby="rdxdt"><h2 id="rdxdt">Leave without making a draft?</h2><p>Your picks here won’t be saved.'+(t.rd&&t.rd.drafts.length?' Your saved drafts stay as they are.':'')+'</p><div class="rdx-row rdx-rend rdx-rgap"><button type="button" class="rdx-btn" data-a="mclose">Stay</button><button type="button" class="rdx-pri" data-a="leaveyes">Leave</button></div></div>';
 else if(m.t==='use')h='<div class="rdx-dlg" role="alertdialog" aria-modal="true" aria-labelledby="rdxdt"><h2 id="rdxdt">Replace what’s in this area?</h2><p>'+esc(m.msg)+' Your drafts stay saved, and Undo takes it back.</p><div class="rdx-row rdx-rend rdx-rgap"><button type="button" class="rdx-btn" data-a="mclose">Cancel</button><button type="button" class="rdx-pri" data-a="useyes">Replace it</button></div></div>';
 L.innerHTML=h;var qi=document.getElementById('rdx-qin');if(qi){qi.focus();qi.onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();rdxAct('qadd')}}}else{var f=L.querySelector('.rdx-pri,.rdx-danger');if(f)f.focus()}}
function rdxClick(e){var b=e.target.closest('[data-a]');if(e.currentTarget.id==='rdxm'&&e.target===e.currentTarget){RDXM=null;rdxModal();return}if(!b||b.disabled)return;rdxAct(b.dataset.a,b.dataset.k)}
function rdxUse(t,d){var v=d.ver[d.vi],res=rdxTry(t,v.plan),rd=JSON.parse(JSON.stringify(t.rd)),before=snapP();P=JSON.parse(res.P);var t2=tBy(t.id);if(t2){rd.used={id:d.id,vi:d.vi};rd.drafts.forEach(function(x){x.fresh=0});t2.rd=rd}
 hist.push(before);if(hist.length>60)hist.shift();fut=[];persist();selT=t.id;var no=d.no;rdxClose();toast('Draft '+no+' is in place. Undo takes it back.')}
function rdxAct(a,k){if(!RDX)return;var t=tBy(RDX.tid);if(!t)return;var picks=RDX.picks,sc=function(){var s=document.querySelector('#rdx .rdx-scroll');return s?s.scrollTop:0};
 switch(a){
 case 'leave':if(RDX.step<3&&(Object.keys(picks).length||RDX.restart)){RDXM={t:'leave'};rdxModal()}else rdxClose();break;
 case 'leaveyes':rdxClose();break;
 case 'sec':if(RDX.open[k])delete RDX.open[k];else RDX.open[k]=1;try{localStorage.setItem('rdx-open-'+t.th,JSON.stringify(RDX.open))}catch(_){}rdxRender();break;
 case 'inc':case 'dec':case 'clr':{var q=(picks[k]||0)+(a==='inc'?1:a==='dec'?-1:-999);if(q<=0)delete picks[k];else picks[k]=Math.min(20,q);rdxRender();break}
 case 'to2':RDX.step=2;rdxRender();break;
 case 'to1':RDX.step=1;rdxRender();break;
 case 'bud':RDX.bud=k;rdxRender();break;
 case 'look':RDX.look=k;rdxRender();break;
 case 'make':{var cfg={picks:JSON.parse(JSON.stringify(picks)),bud:RDX.bud,look:RDX.look};RDX.step=3;RDX.restart=false;RDX.sel=null;rdxMake(t,cfg);break}
 case 'another':case 'restart':if(!t.rd)break;RDX.step=1;RDX.restart=a==='restart'?'old':'new';RDX.picks=JSON.parse(JSON.stringify(t.rd.picks||{}));RDX.bud=t.rd.bud||'mid';RDX.look=t.rd.look||'claude';Object.keys(RDX.picks).forEach(function(n){rdgList(t.th).forEach(function(s){s[1].forEach(function(g){if(g.n===n)RDX.open[s[0]]=1})})});rdxRender();break;
 case 'todrafts':RDX.step=3;RDX.restart=false;rdxRender();break;
 case 'retry':{var pd=RDXP[t.id]&&RDXP[t.id].draft;if(pd){var c2=pd.cfg;delete RDXP[t.id].draft;rdxMake(t,c2)}break}
 case 'dismiss':if(RDXP[t.id])delete RDXP[t.id].draft;if(!t.rd||!t.rd.drafts.length){RDX.step=1;RDX.restart=false}rdxRender();break;

 case 'pick':RDX.sel=k;(t.rd?t.rd.drafts:[]).forEach(function(d){if(d.id!==k)d.fresh=0});rdxRender();break;
 case 'vprev':case 'vnext':{var d=rdxDr(t,k);if(!d)break;d.vi=Math.max(0,Math.min(d.ver.length-1,d.vi+(a==='vnext'?1:-1)));RDX.sel=k;persist();rdxRender();break}
 case 'del':RDXM={t:'del',id:k};rdxModal();break;
 case 'delyes':{var d3=rdxDr(t,RDXM.id);if(d3){t.rd.drafts=t.rd.drafts.filter(function(x){return x!==d3});if(t.rd.used&&t.rd.used.id===d3.id)delete t.rd.used;if(RDX.sel===d3.id)RDX.sel=t.rd.drafts[0]?t.rd.drafts[0].id:null;persist();toast('Draft '+d3.no+' deleted')}RDXM=null;rdxRender();break}
 case 'ask':{RDX.sel=k;var dq=rdxDr(t,k),wv=dq&&dq.ver[dq.vi].warn||[];RDXM={t:'ask',id:k,q:wv.map(function(w){return 'Fix this: '+w})};rdxRender();break}
 case 'qadd':{var i=document.getElementById('rdx-qin'),v=i&&i.value.trim();if(v){RDXM.q.push(v);rdxModal()}else if(i)i.focus();break}
 case 'qdel':RDXM.q.splice(+k,1);rdxModal();break;
 case 'update':{var d4=rdxDr(t,RDXM.id),qq=RDXM.q.slice();RDXM=null;if(d4&&qq.length)rdxChange(t,d4,qq,false);else rdxModal();break}
 case 'fit':{var d5=rdxDr(t,k);RDX.sel=k;if(d5)rdxChange(t,d5,[],true);break}
 case 'use':{var d6=rdxDr(t,RDX.sel);if(!d6)break;var u=t.rd.used&&rdxDr(t,t.rd.used.id),inA=rdInArea(t).filter(function(it){return it.ta!==t.id}).length;
  if(u&&!(u.id===d6.id&&t.rd.used.vi===d6.vi)){RDXM={t:'use',msg:'This area is using Draft '+u.no+(u.ver.length>1?' (version '+(t.rd.used.vi+1)+')':'')+' now. This puts Draft '+d6.no+' there instead, including over anything you moved by hand.'};rdxModal();break}
  if(!u&&(inA||t.done)){RDXM={t:'use',msg:(inA?'The '+inA+' thing'+(inA===1?'':'s')+' already in this area '+(inA===1?'is':'are')+' removed. ':'What’s in this area now is removed. ')+'The floor, lights and wall finishes in the area are replaced too.'};rdxModal();break}
  rdxUse(t,d6);break}
 case 'useyes':{RDXM=null;var d7=rdxDr(t,RDX.sel);if(d7)rdxUse(t,d7);break}
 case 'mclose':RDXM=null;rdxModal();break;
 case 'vplan':RDX.view='plan';rdxRender();break;
 case 'v3d':RDX.view='3d';rdxRender();break;
 case 'walk':{rd3Stop();var d8=rdxDr(t,RDX.sel);if(!d8)break;var res=rdxTry(t,d8.ver[d8.vi].plan),c=rdCentroid(t);RDPV={P:snapP(),i:-1,name:d8.name};P=JSON.parse(res.P);
  try{var kk='sp-expos-'+(P.id||'cur');RDPV.pos=[kk,localStorage.getItem(kk)];localStorage.setItem(kk,JSON.stringify({x:c.x,z:c.y,yaw:0,pitch:-.35,W:P.room.w,D:P.room.d}))}catch(_){}
  document.body.classList.add('rdx-hide');setExplore(true);rdPvBar();break}
 }}

/* ---- 3D in the plan pane: the draft built with Explore's real models, turned by dragging ----
   One small renderer of its own (Explore keeps its own). The near walls drop to knee height so you can see in;
   ceilings, roofs and ceiling fixtures are hidden. It only draws when something changes. */
var RD3={r:null,cv:null,S:null,cam:null,raf:0,az:-.7,el:.78,zoom:1,key:'',walls:[],ups:[],tgt:null,R:30,dirty:0,ro:null};
function rd3Stop(){cancelAnimationFrame(RD3.raf);RD3.raf=0}
function rd3Free(){if(!RD3.S)return;RD3.S.traverse(function(o){if(o.geometry)o.geometry.dispose();if(o.material)[].concat(o.material).forEach(function(m){if(m.map)m.map.dispose();m.dispose()});if(o.isLight&&o.shadow&&o.shadow.map){o.shadow.map.dispose();o.shadow.map=null}});RD3.S=null}
function rd3Drop(){rd3Stop();rd3Free();if(RD3.ro){RD3.ro.disconnect();RD3.ro=null}if(RD3.r){RD3.r.dispose();RD3.r=null}if(RD3.cv&&RD3.cv.parentNode)RD3.cv.remove();RD3.cv=null;RD3.key=''}
function rd3Cam(){var T=EX.T,c=RD3.cam,R=RD3.R*RD3.zoom,e=RD3.el,a=RD3.az,g=RD3.tgt;c.position.set(g.x+R*Math.cos(e)*Math.sin(a),g.y+R*Math.sin(e),g.z+R*Math.cos(e)*Math.cos(a));c.lookAt(g.x,g.y,g.z);
 // walls between the camera and the area drop low; the far ones stay full height
 var px=c.position.x-g.x,pz=c.position.z-g.z;RD3.walls.forEach(function(w){var nx=w.bx?Math.max(w.bx[0],Math.min(w.bx[1],g.x)):w.cx,nz=w.bx?Math.max(w.bx[2],Math.min(w.bx[3],g.z)):w.cz,near=(nx-g.x)*px+(nz-g.z)*pz>0;w.o.scale.y=near?w.lo:w.sy;w.o.position.y=near?w.loy:w.py});RD3.ups.forEach(function(w){w.o.visible=!((w.cx-g.x)*px+(w.cz-g.z)*pz>0)});RD3.dirty=1}
function rd3Mount(t,d){var host=document.getElementById('rdx3');if(!host)return;var v=d.ver[d.vi],key=d.id+':'+d.vi+':'+v.at+':'+rdFp(t);
 exLoad().then(function(T){if(!RDX||RDX.view!=='3d'||!document.getElementById('rdx3'))return;host=document.getElementById('rdx3');
  if(!RD3.r){RD3.cv=document.createElement('canvas');RD3.cv.className='rdx3cv';var r=RD3.r=new T.WebGLRenderer({canvas:RD3.cv,antialias:true});r.setPixelRatio(Math.min(devicePixelRatio||1,TOUCH?1.5:2));r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;r.toneMapping=T.ACESFilmicToneMapping;r.outputColorSpace=T.SRGBColorSpace;
   RD3.cam=new T.PerspectiveCamera(40,1,.5,900);rd3Wire(RD3.cv)}
  host.appendChild(RD3.cv);if(RD3.ro)RD3.ro.disconnect();RD3.ro=new ResizeObserver(function(){var b=host.getBoundingClientRect();if(!b.width)return;RD3.r.setSize(b.width,b.height,false);RD3.cam.aspect=b.width/Math.max(1,b.height);RD3.cam.updateProjectionMatrix();RD3.dirty=1});RD3.ro.observe(host);
  var go=function(){if(!RDX||RDX.view!=='3d')return;if(RD3.key!==key){rd3Build(T,t,v);RD3.key=key}var ld=host.querySelector('.rdx3-load');if(ld)ld.remove();rd3Cam();if(!RD3.raf)RD3.raf=requestAnimationFrame(rd3Loop)};
  if(RD3.key!==key)setTimeout(go,30);else go()}).catch(function(){var h=document.getElementById('rdx3');if(h)h.innerHTML='<div class="rdx3-load">3D couldn’t load here.</div>'})}
function rd3Build(T,t,v){rd3Free();var res=rdxTry(t,v.plan),keep=P,S;P=JSON.parse(res.P);try{S=exBuild()}finally{P=keep}
 S.background=new T.Color(0xecebe7);S.fog=null;S.updateMatrixWorld(true);var L2=new T.Layers();L2.set(2);var bb=new T.Box3(),walls=[],ups=[];
 S.traverse(function(o){if(!o.isMesh)return;bb.setFromObject(o);var wall=o.layers.test(L2);
  if(bb.min.y>=7.4){o.visible=false;return}  // ceilings, roofs, room lids, ceiling fixtures
  if(!wall)return;var cx=(bb.min.x+bb.max.x)/2,cz=(bb.min.z+bb.max.z)/2,h=bb.max.y-bb.min.y;
  if(bb.min.y<.5&&h>=3)walls.push({o:o,bx:[bb.min.x,bb.max.x,bb.min.z,bb.max.z],cx:cx,cz:cz,sy:o.scale.y,py:o.position.y,lo:o.scale.y*1.2/h,loy:o.position.y-(h-1.2)/2});else if(bb.min.y>=.5)ups.push({o:o,cx:cx,cz:cz})});
 RD3.S=S;RD3.walls=walls;RD3.ups=ups;var b=fBox(t),m=.7;RD3.tgt={x:b.x+b.w/2,y:1.5,z:b.y+b.d/2};RD3.R=(Math.hypot(b.w,b.d)/2+3)/Math.tan(20*Math.PI/180);RD3.zoom=1;
 // show just this area (and the walls on its edges): everything else is cut away
 RD3.r.clippingPlanes=[new T.Plane(new T.Vector3(1,0,0),-(b.x-m)),new T.Plane(new T.Vector3(-1,0,0),b.x+b.w+m),new T.Plane(new T.Vector3(0,0,1),-(b.y-m)),new T.Plane(new T.Vector3(0,0,-1),b.y+b.d+m)];
 // work the shadows out once, as Explore does
 rd3Cam();var kr=EX.r,ks=EX.S;EX.r=RD3.r;EX.S=S;try{exBake(RD3.cam)}finally{EX.r=kr;EX.S=ks}}
function rd3Loop(){RD3.raf=0;if(!RD3.r||!RD3.S||!RDX||RDX.view!=='3d')return;if(RD3.dirty){RD3.dirty=0;RD3.r.render(RD3.S,RD3.cam)}RD3.raf=requestAnimationFrame(rd3Loop)}
function rd3Wire(cv){var pts={},last=null,pinch=0;
 cv.addEventListener('pointerdown',function(e){pts[e.pointerId]={x:e.clientX,y:e.clientY};cv.setPointerCapture(e.pointerId);cv.classList.add('grab');var k=Object.keys(pts);if(k.length===2){var a=pts[k[0]],b=pts[k[1]];pinch=Math.hypot(a.x-b.x,a.y-b.y)}});
 cv.addEventListener('pointermove',function(e){var p=pts[e.pointerId];if(!p||!RD3.cam)return;var k=Object.keys(pts);
  if(k.length>=2){var a=pts[k[0]],b=pts[k[1]];p.x=e.clientX;p.y=e.clientY;var dd=Math.hypot(a.x-b.x,a.y-b.y);if(pinch){RD3.zoom=Math.max(.35,Math.min(2.2,RD3.zoom*pinch/Math.max(1,dd)))}pinch=dd;rd3Cam();return}
  RD3.az-=(e.clientX-p.x)*.008;RD3.el=Math.max(.22,Math.min(1.45,RD3.el+(e.clientY-p.y)*.006));p.x=e.clientX;p.y=e.clientY;rd3Cam()});
 var up=function(e){delete pts[e.pointerId];pinch=0;if(!Object.keys(pts).length)cv.classList.remove('grab')};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 cv.addEventListener('wheel',function(e){e.preventDefault();RD3.zoom=Math.max(.35,Math.min(2.2,RD3.zoom*Math.pow(1.0015,e.deltaY)));rd3Cam()},{passive:false})}
