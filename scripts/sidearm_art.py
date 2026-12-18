"""Blender game art. X points down the model, Z is up. Run with blender -b -P."""
import sys
from pathlib import Path
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).parent))
from prop_art import piece, cylinder, save, dark, black, metal, grip, dot, glass, bpy, scene, parts, tau, sin, cos, render

# Sidearm, separate surface groups for the slide, grips, inset lines and controls.
piece(metal,0,0,107,166,30,30,5)
piece(dark,-7,0,85,154,26,17,3)
piece(black,-44,0,47,51,28,90,5,.24)
piece(dark,-54,0,5,55,31,9,2)
piece(dark,-4,0,52,48,9,5,2)
piece(dark,18,0,66,6,9,30,2,-.08)
piece(black,-6,0,68,6,6,21,2,-.23)
piece(dark,-86,0,101,12,10,19,3,-.32)
piece(dark,-71,0,124,10,25,5,1)
piece(dark,74,0,125,7,4,7,1)
piece(dot,70,0,126,1,2,3)
cylinder(black,84,0,109,9,6,'X')
cylinder(dark,87,0,109,6,1,'X')
cylinder(black,-83,0,106,7,2,'X')
for s in (-1,1):
    for j in range(10):
        piece(black,-71+j*2.7,s*15,107,1.3,1.2,18,.24,.14)
    piece(grip,-46,s*14,43,43,6,68,3,.24)
    for j in range(12):
        piece(black,-50+j*.9,s*17,20+j*3.6,32,1,1,.2)
    for z in [15,70]:cylinder(metal,-46+(z-43)*.24,s*17,z,3,2,'Y')
    cylinder(dark,-36,s*15,87,4,4,'Y')
    piece(black,-31,s*16,89,18,4,5,1)
    piece(dark,-71,s*10,129,9,5,7,1)
    piece(dot,-76,s*10,130,1,3,3)
piece(black,-12,-11,115,31,8,14,2)
piece(dark,-12,-12,115,26,5,11,2)
pm=save('pm_makarov',(0,0,.066),.202,{'optic':(-44,122),'muzzle':(86,109),'grip':(9,77)})

# Open sights with a separate transparent pane. No end caps in the sight line.
def sight(holo):
    y=17 if holo else 14
    z=31 if holo else 25
    piece(dark,0,0,6,70 if holo else 47,2*y,12,2)
    piece(black,-4,0,13,39,2*y-2,5,1)
    for s in (-1,1):
        piece(metal,8,s*y,z,27 if holo else 10,4,2*(z-10),1)
        piece(black,-2,s*(y+1),6,33,3,6,.8)
        cylinder(metal,-6,s*(y+3),6,3,3,'Y')
        cylinder(black,-6,s*(y+5),6,1.6,2,'Y')
        piece(metal,8,s*(y-2),2*z-11,13,6,5,1)
    piece(metal,8,0,2*z-9,27 if holo else 10,2*y,4,1)
    piece(glass,8,0,z,1.2,2*y-3,2*(z-12),.4)
    if holo:piece(black,27,0,14,19,30,13,3)
    return save('rds_holo' if holo else 'rds_open_reflex',(0,0,z*.00082),.103 if holo else .076)
reflex=sight(False)
sight(True)
piece(dark,0,0,5,57,29,10,2)
piece(metal,0,0,16,31,19,15,2)
for x,r,w,m in [(0,17,59,dark),(-30,18,9,black),(30,18,9,black),(-20,17.8,4,metal),(20,17.8,4,metal)]:
    # Hollow tube, built from connected annular loops.
    coords=[];faces=[]
    for dx,rad in [(-w/2,r),(w/2,r),(w/2,14),(-w/2,14)]:
        for i in range(32):
            a=tau*i/32
            coords.append(((x+dx)*.001,rad*cos(a)*.001,(39+rad*sin(a))*.001))
    for j in range(4):
        for i in range(32):
            a=32*j+i;b=32*j+(i+1)%32
            faces.append((a,b,(b+32)%128,(a+32)%128))
    mesh=bpy.data.meshes.new("ring");mesh.from_pydata(coords,[],faces)
    mesh.materials.append(m)
    obj=bpy.data.objects.new("ring",mesh);scene.collection.objects.link(obj);parts.append(obj)
cylinder(glass,24,0,39,14,1,'X')
cylinder(metal,0,0,57,8,6,'Z')
cylinder(black,0,-18,39,8,7,'Y')
save('rds_tube',(0,0,.031),.103)
if '--preview' in sys.argv:
    pm.hide_render=reflex.hide_render=False
    reflex.location=(-.044,0,.122)
    reflex.scale=(.73,)*3
    scene.render.resolution_x=scene.render.resolution_y=600
    render(Path.cwd()/'pm-preview.png',(0,0,.075),(-.9,-1,.32),.218)
