"""Builds space-planner.html and index.html (the site's main address) from this folder: python3 planner/build.py"""
import os
here=os.path.dirname(os.path.abspath(__file__));root=os.path.dirname(here)
r=lambda *f:open(os.path.join(*f),encoding='utf-8').read()
out=r(here,'template.html').replace('/*LIBCSS*/',r(here,'lib.css')).replace('/*CATALOG*/',r(root,'src','catalog.js')).replace('/*ICONS*/',r(root,'src','icons.js')).replace('/*PLANNER*/',r(here,'planner.js').replace('/*EXPLORE*/',r(here,'explore.js')).replace('/*ZONES*/',r(here,'zones.js')).replace('/*ROOMS*/',r(here,'rooms.js')).replace('/*FLOORS*/',r(here,'floors.js')).replace('/*OPENINGS*/',r(here,'openings.js')).replace('/*SUMMARY*/',r(here,'summary.js')).replace('/*SAFETY*/',r(here,'safety.js')).replace('/*GROUPS*/',r(here,'groups.js')).replace('/*SETS*/',r(here,'sets.js')).replace('/*DESIGN*/',r(here,'design.js')).replace('/*RDX*/',r(here,'rdx.js')).replace('/*AI*/',r(here,'ai.js')).replace('/*AGENT*/',r(here,'agent.js')).replace('/*WALLS*/',r(here,'walls.js')).replace('/*WFIN*/',r(here,'wfin.js')).replace('/*OPEN*/',r(here,'open.js')))
open(os.path.join(root,'space-planner.html'),'w',encoding='utf-8').write(out)
# the site's main address opens the Space Planner; /space-planner keeps working for old links
open(os.path.join(root,'index.html'),'w',encoding='utf-8').write(out)
print('built space-planner.html and index.html')
