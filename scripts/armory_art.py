"""Blender background authoring of three original Sever 17 game props.
Run from the project root after sight_art.py. All parts share model space.
"""
from pathlib import Path
import sys
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).parent))
from prop_art import (bpy, scene, assets, parts, piece as box, cylinder as cyl,
                      dark, black, metal, dot, finish, render, tau, sin, cos)
olive=finish('field_green',(21,24,16),.08,.72)
rubber=finish('rubber',(4,4,4),.02,.92)
items=[]
def mesh(mat,vertices,faces):
    data=bpy.data.meshes.new('profile')
    data.from_pydata([tuple(a*.001 for a in v) for v in vertices],[],faces)
    data.materials.append(mat)
    obj=bpy.data.objects.new('profile',data)
    scene.collection.objects.link(obj)
    parts.append(obj)

def profile(mat,stations):
    # Chamfered cross sections (x, centre height, half-width, half-height).
    verts=[];faces=[]
    for x,z,w,h in stations:
        b=min(w*.38,h*.46)
        for y,d in [(w,h-b),(w-b,h),(b-w,h),(-w,h-b),(-w,b-h),(b-w,-h),(w-b,-h),(w,b-h)]:
            verts.append((x,y,z+d))
    for j in range(len(stations)-1):
        for i in range(8):
            a=j*8+i;b=j*8+(i+1)%8
            faces.append((a,b,b+8,a+8))
    mesh(mat,verts,faces+[tuple(reversed(range(8))),tuple(range(len(verts)-8,len(verts)))])

def ring(x,z,r,b,w):
    verts=[];faces=[]
    for dx,rad in [(-w/2,r),(w/2,r),(w/2,b),(-w/2,b)]:
        for i in range(32):
            a=tau*i/32
            verts.append((x+dx,rad*cos(a),z+rad*sin(a)))
    for j in range(4):
        for i in range(32):
            a=j*32+i;b=j*32+(i+1)%32
            faces.append((a,b,(b+32)%128,(a+32)%128))
    mesh(dark,verts,faces)

def group(name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts:o.select_set(True)
    bpy.context.view_layer.objects.active=parts[0]
    bpy.ops.object.join()
    parts[0].name=name
    items.append(parts[0])
    parts.clear()

def point(name,x,z):
    o=bpy.data.objects.new(name,None)
    scene.collection.objects.link(o)
    o.location=(x*.001,0,z*.001)
    items.append(o)

def export(name,size,height,attachment=False):
    bpy.ops.object.select_all(action='DESELECT')
    for o in items:o.select_set(True)
    path=assets/'models'/('attachments' if attachment else 'weapons')/(name+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(path),use_selection=True,export_animations=False)
    render(assets/'icons'/(name+'.png'),(-.12 if attachment else 0,0,height),(-.17,-1,.19),size)
    if '--preview' in sys.argv and not attachment:
        scene.render.resolution_x=840
        scene.render.resolution_y=390
        render(Path.cwd()/'.asset-cache'/(name+'-art.png'),(0,0,height),(-.48,-1,.32),size)
        scene.render.resolution_x=scene.render.resolution_y=224
    for o in items:bpy.data.objects.remove(o,do_unlink=True)
    items.clear()

def fastener(x,y,z):
    for s in (-1,1):
        cyl(metal,x,s*y,z,3.8,3,'Y')
        box(black,x,s*(y+1.6),z,4,.6,1)

def stock(style,x,z):
    def shell(mat,rows):
        profile(mat,[(x+i,z+j,w,h) for i,j,w,h in rows])
    box(dark,x-6,0,z,18,37,38,4)
    if style=='folding':
        shell(black,[(-218,-3,15,16),(-204,-2,16,17),(-53,0,13,14),(-10,0,14,15)])
        box(dark,x-122,0,z-51,189,16,17,3,.0)
        box(black,x-36,0,z-26,32,28,64,5,.24)
        fastener(x-17,19,z)
        end=-215
    elif style=='heavy':
        shell(olive,[(-236,-40,21,62),(-221,-38,24,64),(-168,-19,23,44),(-89,-5,20,29),(-21,0,16,18),(-6,0,17,18)])
        shell(black,[(-211,17,24,6),(-193,22,25,11),(-97,22,23,10),(-81,18,19,6)])
        end=-236
    else:
        cyl(dark,x-92,0,z,15,184,'X')
        for d in (13,19,24):cyl(metal,x-d,0,z,17,3,'X')
        shell(black,[(-237,-39,19,58),(-218,-36,23,57),(-134,-12,22,33),(-78,-4,18,23),(-65,-3,17,20)])
        shell(dark,[(-214,14,21,6),(-204,16,23,8),(-82,16,19,8),(-76,12,17,4)])
        box(dark,x-113,0,z-36,69,26,12,3,.2)
        end=-237
    shell(rubber,[(end-14,-39,17,55),(end-9,-39,21,60),(end+2,-39,21,60)])
    for i in range(9):box(black,x+end-14,0,z-81+i*10,3,33,4,1)
    fastener(x+end+15,15 if style=='folding' else 22,z-4 if style=='folding' else z-19)
    if style!='folding':
        for s in (-1,1):
            box(dark,x+end+51,s*22,z-17,62,3,17,1)
            for i in range(4):box(black,x+end+30+i*14,s*24,z-17,5,2,12,.6,.35)

for style in ('folding','tactical','heavy'):
    stock(style,0,0)
    group('stock_'+style)
    export('stock_'+style,.312,-.033,True)

def magazine(x,z,width,lean,mat):
    for i in range(3):
        tilt=lean+.16*i
        box(mat,x,0,z,width,26,47,3,-tilt)
        for s in (-1,1):
            for d in (-.26,0,.26):
                box(dark,x+d*width,s*13,z,4,2,44,.6,-tilt)
        z-=42
        x+=42*(tilt+.08)
    box(black,x-18*(tilt+.08),0,z+20,width+5,30,8,2)

def weapon(name):
    compact=name=='mp5'
    heavy=name=='vulkan'
    rear,front,top,muzzle,gx,gy,hx,hy,base= {
        'mp5':(-139,187,154,268,-112,62,114,97,128),
        'm4a1':(-166,247,165,425,-147,48,143,96,125),
        'vulkan':(-172,335,217,450,-164,87,198,144,184)
    }[name]
    sx=rear-26
    stock('folding' if compact else 'heavy' if heavy else 'tactical',sx,base)
    group('default_stock')
    point('mount_stock',sx,base)
    point('mount_grip',hx,hy)
    point('mount_muzzle',muzzle,base)
    point('mount_optic',-64,top)
    point('sight_line',rear,top+24)
    if compact:
        profile(dark,[(-170,122,17,21),(-156,121,20,23),(24,121,19,22),(49,124,16,19)])
        cyl(dark,-63,0,131,15,211,'X')
        cyl(black,110,0,139,8,162,'X')
        profile(black,[(24,116,18,17),(39,115,23,22),(154,114,21,22),(181,119,15,15)])
        box(black,-82,0,100,155,33,27,6)
        box(dark,-17,0,84,48,32,51,4,.08)
        magazine(-14,50,33,.1,dark)
        box(dark,-115,0,144,35,31,7,2)
        for s in (-1,1):
            box(black,-68,19*s,121,151,3,5,1)
            box(metal,-124,18*s,99,27,5,6,2,.2)
            for i in range(8):box(rubber,53+i*12,s*21,114,4,3,22,1,.25)
        cyl(dark,76,-14,142,5,25,'Y')
        box(black,73,-27,142,24,11,12,3)
    elif heavy:
        profile(dark,[(-201,174,21,29),(-180,173,29,33),(73,173,30,33),(132,178,23,27)])
        profile(olive,[(-183,197,26,9),(-155,199,32,11),(86,199,31,11),(112,194,27,8)])
        box(black,-121,0,142,127,43,33,6)
        profile(olive,[(101,164,26,20),(125,163,32,25),(254,163,30,24),(277,168,21,16)])
        box(olive,24,0,83,133,91,137,10,.05)
        box(dark,24,0,138,143,96,19,4)
        box(black,21,0,20,132,94,12,3)
        cyl(dark,281,0,169,10,145,'X')
        box(dark,334,0,178,33,41,46,5)
        for s in (-1,1):
            for i in range(9):box(black,128+i*15,s*30,168,9,4,20,2,.22)
            for i in range(5):box(black,-33+i*28,s*46,76,6,3,86,1)
            box(black,-35,31*s,195,191,4,6,1)
            box(metal,-126,s*30,169,32,3,18,2)
    else:
        profile(dark,[(-196,121,16,19),(-179,122,20,25),(12,122,21,25),(42,123,17,20)])
        cyl(dark,-80,0,136,15,230,'X')
        box(dark,-77,0,99,192,34,32,5)
        box(dark,-10,0,78,79,34,58,4,-.08)
        magazine(-9,33,58,.03,metal)
        cyl(black,137,0,base,27,195,'X')
        for x in (37,45,229,236):cyl(dark,x,0,base,30,7,'X')
        for i in range(13):cyl(black,55+14*i,0,base,29,6,'X')
        box(black,-172,0,146,22,55,9,2)
        for x in (-185,-176,-167):box(metal,x,0,148,3,46,5,1)
        for s in (-1,1):
            box(black,-63,20*s,127,79,4,16,2)
            box(metal,-61,22*s,127,67,2,10,1)
            box(black,-127,18*s,93,23,6,6,2,.4)
            box(dark,-39,19*s,91,13,6,21,2)
            for i in range(7):box(rubber,73+i*21,27*s,125,13,3,7,1)
        fastener(-23,17,85)
    box(black,gx,0,gy,47,32,102,7,.28)
    box(rubber,gx-14,0,gy-48,48,34,8,2)
    for i in range(5):box(rubber,gx-9+i*3.4,0,gy-32+i*12,47,33,2,.6)
    box(dark,gx+47,0,gy+3,64,12,6,2)
    box(dark,gx+75,0,gy+23,7,13,44,2)
    box(black,gx+44,0,gy+25,8,9,23,2,-.18)
    fastener(rear-8,20 if not heavy else 29,base-6)
    fastener(gx+7,21 if heavy else 17,gy+42)
    cyl(dark,(gx+muzzle)/2,0,base,11,muzzle-gx,'X')
    cyl(black,muzzle-18,0,base,14,36,'X')
    for d in (5,25,32):cyl(metal,muzzle-d,0,base,15,3,'X')
    cyl(rubber,muzzle,0,base,9,1,'X')
    end=20 if compact else 37
    box(dark,(rear+end)/2,0,top-8,end-rear+23,20,12,2)
    for x in range(rear-9,end+9,10):box(dark,x,0,top-3,6,23,6,.8)
    group('receiver')
    axis=top+24
    box(black,rear,0,top+6,25,32,12,2)
    ring(rear,axis,15,10,11)
    for s in (-1,1):cyl(metal,rear,16*s,top+6,5,4,'Y')
    box(dark,front,0,(base+axis-12)/2,16,14,axis-base-12,2)
    box(black,front,0,axis-12,11,23,6,1)
    if compact:ring(front,axis,14,11,9)
    else:
        for s in (-1,1):box(dark,front,10*s,axis-5,10,3,22,1)
    box(black,front,0,axis-6,6,3,12,.6)
    box(dot,front-3,0,axis-2,1,2,3)
    group('iron_sights')
    export(name,.76 if compact else 1.01,.087 if not heavy else .12)
for name in ('mp5','m4a1','vulkan'):weapon(name)
