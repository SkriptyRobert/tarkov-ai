"""Rebuild the weapon artwork from the unmodified GLBs in .asset-cache/receiver
(copy public/assets/models/weapons from commit 1b237c0 there before running).
Run Blender in background from the repo root. Units below are art-space mm.
"""
import sys
from pathlib import Path
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).parent))
from prop_art import (bpy,bmesh,scene,assets,parts,piece,cylinder,metal,dark,black,
                      glass,dot,save,render,tau,sin,cos)

def collar(x,z,w,outer,inner,mat):
    verts=[];faces=[]
    for dx,r in [(-w/2,outer),(w/2,outer),(w/2,inner),(-w/2,inner)]:
        for i in range(32):
            a=tau*i/32
            verts.append(((x+dx)*.001,r*cos(a)*.001,(z+r*sin(a))*.001))
    for j in range(4):
        for i in range(32):
            a=j*32+i;b=j*32+(i+1)%32
            faces.append((a,b,(b+32)%128,(a+32)%128))
    mesh=bpy.data.meshes.new("ring")
    mesh.from_pydata(verts,[],faces)
    mesh.materials.append(mat)
    obj=bpy.data.objects.new("ring",mesh)
    scene.collection.objects.link(obj)
    parts.append(obj)

def scope(name,rear,front,radius):
    piece(dark,0,0,5,74,30,10,2)
    for x in (-25,25):
        piece(black,x,0,16,14,21,17,2)
        collar(x,42,12,radius+6,radius,black)
        for side in (-1,1):
            cylinder(metal,x,side*16,6,4,4,'Y')
            cylinder(black,x,side*18,6,2,1,'Y')
    collar(0,42,72,radius+3,radius,dark)
    for sign,length in [(-1,rear),(1,front)]:
        collar(sign*(36+length)/2,42,length-36,radius+4,radius,dark)
        collar(sign*(length-9),42,16,radius+6,radius,black)
        for gap in (3,7,11,15):
            collar(sign*(length-gap),42,1,radius+6.6,radius+5,metal)
        cylinder(glass,sign*(length-2),0,42,radius,.45,'X')
    cylinder(black,0,0,46+radius,11,10,'Z')
    cylinder(metal,0,0,51+radius,10,2,'Z')
    cylinder(black,0,-radius-5,42,10,9,'Y')
    for j in range(-3,4):
        piece(dot,j*2.4,-radius-10,42,1,.6,5 if not j else 2)
    if '4x' in name:piece(dot,8,0,49+radius,65,3,3,1)
    save(name,(0,0,.033),(rear+front)*.00124)
scope('optic_2x_prism',62,55,14)
scope('optic_4x_acog',81,73,16)
scope('optic_6x_lpvo',121,120,15)

# lateral centre, deck, rear/front sight, front anchor, handguard X/Y,
# muzzle centre. Geometry is recentered before adding sockets and sights.
fits={
    'ak74m':(0,210,-162,409,174,155,128,174),
    'akm':(-15,249,-160,412,208,156,171,207),
    'long':(-7.5,151,-139,438,132,124,80,132),
    'm4a1':(0,154,-155,256,123,142,95,124),
    'm870':(0,151,-175,479,138,111,91,139),
    'mp5':(0,381,-159,201,338,150,270,310),
    'night':(0,160,-147,427,128,96,92,128),
    'rys':(0,156,-83,193,118,129,110,118),
    'struna':(20.5,209,-148,242,160,151,131,161),
    'vulkan':(24,225,-153,333,195,206,145,186),
}
def join(name):
    bpy.ops.object.select_all(action='DESELECT')
    for obj in parts:obj.select_set(True)
    bpy.context.view_layer.objects.active=parts[0]
    bpy.ops.object.join()
    obj=parts[0];obj.name=name
    parts.clear()
    return obj

def correct(o,name,center,deck):
    bm=bmesh.new()
    bm.from_mesh(o.data)
    # Strip the separate floating rail and detached remnants of old optics.
    discard=[]
    for f in bm.faces:
        m=o.data.materials[f.material_index].name
        if 'picatinny' in m or (name=='struna' and m.startswith('material_2') and
                o.name=='receiver') or (o.name=='default_stock' and name in ('long','night')
                and min(v.co.z for v in f.verts)>.16):
            discard.append(f)
    bmesh.ops.delete(bm,geom=discard,context='FACES')
    if name=='vulkan':
        # Drop the old off-axis housing as a whole rather than leaving a flange.
        cap=[f for f in bm.faces if all(.044<v.co.x<.16 and v.co.z>.221 for v in f.verts)]
        bmesh.ops.delete(bm,geom=cap,context='FACES')
    if name=='mp5' and o.name=='receiver':
        # The imported magazine crossed the grip. Re-seat its connected shell.
        bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.00001)
        pending=[v for v in bm.verts if v.co.z<.05]
        mag=set(pending)
        while pending:
            v=pending.pop()
            for e in v.link_edges:
                other=e.other_vert(v)
                if other not in mag:
                    mag.add(other)
                    pending.append(other)
        for v in mag:
            v.co.x+=.151
            v.co.y+=.0145
            v.co.z=.25+(v.co.z-.25)*.79
    for v in bm.verts:
        x,y,z=v.co*1000
        # The Struna magazine was offset to one side of the receiver.
        if name=='struna' and y>10 and -6<x<75:
            y-=47
        if name=='vulkan' and 44<x<160 and z>222:
            y=max(-41,min(-7,y-42))
        v.co.y=(y+center)*.001
        # Fold the old integral posts down into their own mounting pads.
        if z>deck:
            v.co.z=(deck+.015*(z-deck))*.001
    bm.to_mesh(o.data);bm.free()
    o.data.update()

def build(name,center,deck,rear,front,base,gx,gy,muzzle):
    src=Path('.asset-cache/receiver')/(name+'.glb')
    bpy.ops.import_scene.gltf(filepath=str(src.resolve()))
    items=list(bpy.context.selected_objects)
    for o in items:
        if o.type=='MESH':correct(o,name,center,deck)
    rail=deck+10
    optic=-36 if name=='rys' else -56
    for o in items:
        if o.name=='mount_optic':o.location=(optic*.001,0,rail*.001)
        if o.name=='mount_grip':o.location=(gx*.001,0,gy*.001)
        if o.name=='mount_muzzle':o.location.z=muzzle*.001
    # Solid saddle extends down to the actual receiver beneath the rail.
    bed={'ak74m':181,'m4a1':110,'rys':131,'akm':226,'vulkan':183,
         'long':136,'night':137,'mp5':357,'m870':139,'struna':194}[name]
    start=rear-12
    end=32 if name=='rys' else 43
    mid=(start+end)/2
    piece(dark,mid,0,(deck+bed)/2,end-start,19,deck-bed+4,2)
    piece(black,mid,0,deck+3,end-start,18,6,1)
    for x in range(start+4,end-1,10):
        piece(metal,x,0,deck+7,6,22,6,1)
    for side in (-1,1):
        for x in (start+17,end-17):
            cylinder(black,x,side*10,deck-5,3.8,3,'Y')
            cylinder(metal,x,side*12,deck-5,1.8,1,'Y')
        piece(metal,mid,side*9.5,deck-3,end-start-12,1,1)
    if name=='m4a1':
        piece(dark,-82,0,124,193,33,38,5)
        for side in (-1,1):
            piece(black,-72,side*17,127,83,3,12,1)
            piece(metal,-76,side*19,128,63,2,7,1)
            for x in (-144,-34):
                cylinder(black,x,side*18,106,4,3,'Y')
        piece(black,-149,0,145,17,45,7,2)
    if name=='night':
        piece(black,11,0,54,51,26,105,4,.14)
        for x in (0,10,20):
            for side in (-1,1):piece(dark,x,side*13,45,4,2,62,.7,.14)
    if name=='struna':
        for side in (-1,1):
            piece(black,122,side*20,181,189,4,27,2)
            for x in range(46,214,15):
                piece(metal,x,side*22,181,6,2,18,.75)
    items.append(join('top_rail'))
    # The sight axis is also exported, so ADS uses exactly this position.
    axis=rail+24
    piece(dark,rear,0,rail+4,20,30,10,2)
    if name in ('mp5','m4a1','rys','long','vulkan'):
        collar(rear,axis,9,16,11,black)
        collar(rear-5,axis,2,14,11,metal)
    else:
        piece(black,rear,0,axis-11,13,31,9,1)
        for sign in (-1,1):
            piece(black,rear,sign*11,axis-3,12,10,16,2)
            cylinder(dot,rear-6,sign*10,axis-1,1.6,1,'X')
    for sign in (-1,1):
        cylinder(metal,rear,sign*15,rail+5,5,4,'Y')
    piece(dark,front,0,(base+axis-11)/2,14,12,axis-11-base,1.6)
    if name=='struna':piece(black,front,0,base,19,24,22,3)
    piece(black,front,0,axis-12,10,20,5,1)
    piece(black,front,0,axis-6,6,3,11,.5)
    piece(dot,front-3,0,axis-2.5,1,2.4,3,.4)
    for sign in (-1,1):
        piece(dark,front,sign*9,axis-4,9,2.5,20,.7)
    items.append(join('iron_sights'))
    point=bpy.data.objects.new('sight_line',None)
    scene.collection.objects.link(point)
    point.location=(rear*.001,0,axis*.001)
    items.append(point)
    bpy.ops.object.select_all(action='DESELECT')
    for o in items:o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(assets/'models/weapons'/(name+'.glb')),
        use_selection=True,export_animations=False,export_yup=True)
    for o in items:bpy.data.objects.remove(o,do_unlink=True)
for name,fit in fits.items():build(name,*fit)
