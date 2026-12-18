"""Blender background authoring of socket-local equipment, plus matching shop icons."""
import bpy, bmesh, numpy as np
from math import sin, cos, tau, pi
from mathutils import Vector
from pathlib import Path
import sys

bpy.ops.wm.read_factory_settings(use_empty=True)
assets = Path(__file__).resolve().parents[1]/"public/assets"
out = assets/"models/gear"
scene = bpy.context.scene
rng = np.random.default_rng(17)
n = 256
y,x = np.mgrid[:n,:n]
# Tileable woven ripstop, faded dye and micro-grain. Same physical size on all panels.
def noise(step):
    a = rng.normal(size=(step,step))
    for k in range(2):
        a = np.repeat(a,n//step,axis=k)
        for j in range(3):
            r=max(1,n//step//(3+j))
            a=(np.roll(a,r,k)+2*a+np.roll(a,-r,k))*.25
    return a
def tile(name,values):
    if __name__ != '__main__':
        return bpy.data.images.load(str(out/(name+'.png')))
    im=bpy.data.images.new(name,n,n,alpha=False)
    rgba=np.ones((n,n,4),dtype='float32')
    rgba[:,:,:3]=np.clip(values,.15,1)[:,:,None]
    im.pixels.foreach_set(rgba.ravel())
    im.filepath_raw=str(out/(name+'.png'))
    im.file_format='PNG'
    im.save()
    return im
weave=tile('ripstop',.68+.13*noise(8)+.09*noise(32)+.09*np.cos(x*pi/2)*np.cos(y*pi/2)
           +.10*((x%32<2)|(y%32<2))+.07*rng.normal(size=x.shape))
shell=tile('shell_grain',.67+.12*noise(8)+.07*noise(32)+.14*rng.normal(size=x.shape))
tile('field_camo',.79-.21*(noise(8)>.12)-.22*(noise(16)<-.18)+.08*noise(64)
     +.09*np.cos(x*pi/2)*np.cos(y*pi/2)+.07*rng.normal(size=x.shape))
verts=[]; faces=[]; shades=[]
def face(ids,color):
    faces.append(ids);shades.append(color)

def rings(rows,color):
    start=len(verts); count=len(rows[0])
    for row in rows:
        for xx,zz,d in row: verts.append((xx*.001,-d*.001,zz*.001))
    for i in range(len(rows)-1):
        for j in range(count):
            a=start+i*count+j;b=start+i*count+(j+1)%count
            face((a,b,b+count,a+count),color)
    face(tuple(range(start,start+count)),color)
    face(tuple(range(len(verts)-count,len(verts))),color)

def panel(x,z,d,w,h,t,c,r=3,tilt=0,turn=0):
    a,b=w/2,t/2
    r=min(r,a*.7,b*.7,h*.28)
    rows=[]
    for height,e in [(-h/2,r*.55),(-h/2+r,0),(h/2-r,0),(h/2,r*.55)]:
        u,v=a-e,b-e
        row=[]
        for i,j in [(-u+r,-v),(u-r,-v),(u,-v+r),(u,v-r),(u-r,v),(-u+r,v),(-u,v-r),(-u,-v+r)]:
            row.append((x+i*cos(turn)-j*sin(turn),z+height,d+j*cos(turn)+i*sin(turn)+height*tilt))
        rows.append(row)
    rings(rows,c)

def band(z,bottom,rx,rd,d,color,width=4):
    def hoop(a,b,h):
        return [(a*sin(q*tau/32),h(q*tau/32) if callable(h) else h,d+b*cos(q*tau/32)) for q in range(32)]
    rings([hoop(rx-width,rd-width,bottom),hoop(rx,rd,bottom),hoop(rx,rd,z),hoop(rx-width,rd-width,z)],color)
    # Open annulus instead of caps across the neck.
    del faces[-2:];del shades[-2:]
    base=len(verts)-128
    for j in range(32):
        k=(j+1)%32
        face((base+j,base+k,base+96+k,base+96+j),color)

edge=0x32332c;trim=0x46483e;web=0x918a6a;steel=0x75796e;black=0x222522
def helmet(heavy):
    color=0x717863 if heavy else 0x998365
    def rim(t):
        return (10 if heavy else 22)-57*(1-cos(t))*.5-29*sin(t)**4
    rows=[]
    for h,a,b in [(0,113,144),(24,114,144),(51,110,138),(78,98,126),(101,76,101),(118,49,68),(125,22,32),(126,5,7)]:
        rows.append([(a*sin(t),h+rim(t)*max(0,1-h/80),b*cos(t)-7) for t in (j*tau/32 for j in range(32))])
    rings(rows,color)
    band(lambda t:rim(t)+8,lambda t:rim(t)-4,116,146,-7,edge,7)
    for s in (-1,1):
        panel(s*105,-39,-9,24,90,81,trim,10)
        panel(s*118,-42,-10,11,66,59,color,7)
        panel(s*121,5,10,9,24,89,edge,4)
        for d in (-19,7,33): panel(s*126,6,d,4,9,10,steel,2)
        panel(s*74,-66,64,15,92,13,edge,3,-.67)
        panel(s*59,-100,95,41,26,18,edge,4,0,-s*.55)
        panel(s*74,-79,74,18,14,16,steel)
    panel(0,-105,106,114,20,13,edge,4)
    panel(0,-104,114,68,29,14,trim,5)
    if heavy:
        # Separate visor frame with recessed, blue-black laminated window.
        panel(0,-35,148,182,117,16,edge,7,-.06)
        panel(0,-65,158,173,54,10,color,5,-.06)
        panel(0,13,157,174,19,10,color,4)
        panel(0,-17,158,138,33,5,0x354f55,2)
        panel(0,-6,161,135,4,2,0x729297,1)
        for x in (-52,52):
            panel(x,-66,164,10,7,3,trim,1)
            panel(x,-78,164,10,7,3,trim,1)
        for s in (-1,1):
            panel(s*78,-17,158,17,44,10,color)
            panel(s*104,-32,102,93,115,19,color,6,0,-s*1.14)
            panel(s*124,-1,48,15,44,51,trim,5)
            panel(s*133,0,48,5,15,16,steel)
            for z in (-75,12): panel(s*70,z,165,6,6,3,steel)
    else:
        panel(0,25,130,157,10,46,trim,4)
        panel(0,52,124,71,41,12,0x625a47,3,-.24)
        for s in (-1,1):
            panel(s*53,43,116,11,11,8,steel,2,0,-s*.55)
        band(46,34,114,143,-7,0x675e48,4)

def vest(level):
    fabric=[0xb39465,0x828467,0x575e53][level]
    tape=[0x90744c,0x6a6e53,0x777964][level]
    # Coordinates relative to y=1.320 and depth=0.015.
    for s in (-1,1):
        for z,d,h,t,sl in [(93,129,161,31,-.36),(209,77,97,32,-.75),(271,-19,37,175,0),(187,-134,143,35,.54),(33,-182,180,28,.04)]:
            panel(s*137,z,d,49+level*5,h,t,fabric,6,sl)
        panel(s*137,130,135,60,35,16,edge,4,-.36)
        panel(s*137,129,145,44,17,7,tape,2,-.36)
        if level==2:
            panel(s*191,212,-21,90,78,221,fabric,16)
            panel(s*215,193,-20,61,72,232,trim,12)
            panel(s*215,198,98,40,25,8,tape)
    # Curved side panels sit below the armpit and join both plate bags.
    band(12,-151,211,182,-14,fabric,23)
    for s in (-1,1):
        for side in (-1,1):
            panel(s*167,-66,side*118-13,96,164,43,fabric,7,0,-side*s*.83)
    for z in [-132,-94,-56]:
        band(z+21,z,216,195,-14,tape,9)
    for s in [-1,1]:
        panel(s*204,-65,-29,41,154,166,fabric,9)
        for z in [-112,-73,-34]: panel(s*225,z,-30,6,20,164,tape)
    top=[31,160,187][level]; bottom=[-160,-173,-205][level]
    width=[334,332,357][level]
    for side in [1,-1]:
        d=150 if side==1 else -172
        panel(0,(top+bottom)/2,d,width,top-bottom,74,fabric,14)
        if side==-1:
            for z in range(bottom+29,top-12,44): panel(0,z,-213,width-25,21,9,tape)
    if level:
        panel(0,top-51,189,211,65,10,trim)
        panel(0,top-51,196,110,39,7,tape)
        for x in [-26,0,26]: panel(x,top-51,201,12,25,4,0xbab08e,1)
        for z in range(10,top-84,33):
            for x in range(-135,136,45): panel(x,z,190,42,19,9,tape)
    for j in range(3 if level else 4):
        x=(j-(1 if level else 1.5))*(90 if level else 77)
        w=81 if level else 69
        panel(x,-83,204,w,139,49,fabric,9)
        panel(x,-26,214,w+3,56,47,tape,7)
        panel(x,-62,235,20,78,7,trim,2)
        panel(x,-81,240,26,23,10,black)
        panel(x,-80,246,14,8,4,steel,1)
        panel(x,-135,229,w-6,9,4,tape,1)
    if level==2:
        for s in [-1,1]:
            panel(s*159,-66,164,50,175,63,tape,7,0,-s*.44)
            panel(s*157,-20,189,55,61,33,trim,5,0,-s*.44)
        panel(0,-183,189,292,26,13,tape)
        panel(0,-182,199,62,32,12,edge)

def export(name,texture):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(mesh);bm.free()
    col=mesh.color_attributes.new(name="COLOR_0",type="BYTE_COLOR",domain="CORNER")
    uv=mesh.uv_layers.new()
    for f,c in zip(mesh.polygons,shades):
        if name.startswith("helmet") and f.index<224: f.use_smooth=True
        normal=f.normal
        axis=max(range(3),key=lambda j:abs(normal[j]))
        rgb=[((c>>k&255)/255)**2.2 for k in (16,8,0)]
        for idx in f.loop_indices:
            p=mesh.vertices[mesh.loops[idx].vertex_index].co
            uv.data[idx].uv=(p[(axis+1)%3]*5,p[(axis+2)%3]*5)
            col.data[idx].color=(*rgb,1)
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    nodes=mat.node_tree.nodes;link=mat.node_tree.links.new
    shader=nodes.get("Principled BSDF")
    shader.inputs['Roughness'].default_value=.79 if texture==weave else .57
    tex=nodes.new("ShaderNodeTexImage");tex.image=texture
    link(tex.outputs[0],shader.inputs[0])
    mesh.materials.append(mat)
    obj=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(out/(name+".glb")),use_selection=True,
        export_vertex_color="ACTIVE",export_animations=False,export_yup=True)
    colors=nodes.new('ShaderNodeVertexColor');colors.layer_name='COLOR_0'
    mix=nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1
    link(colors.outputs[0],mix.inputs[1]);link(tex.outputs[0],mix.inputs[2]);link(mix.outputs[0],shader.inputs[0])
    verts.clear();faces.clear();shades.clear()
    return obj

scene.render.engine='CYCLES'
scene.cycles.samples=6
scene.cycles.use_denoising=True
scene.render.film_transparent=True
scene.render.resolution_percentage=100
scene.render.resolution_x=scene.render.resolution_y=224
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
bpy.ops.object.camera_add()
cam=scene.camera=bpy.context.object
cam.data.type='ORTHO'
for loc,power in [((-2,-3,4),510),((2,-1,2),120),((0,2,3),470)]:
    bpy.ops.object.light_add(type='AREA',location=loc)
    lamp=bpy.context.object;lamp.data.energy=power;lamp.data.size=2
    lamp.rotation_euler=(-lamp.location).to_track_quat('-Z','Y').to_euler()
def render(path,center,offset,size):
    cam.location=Vector(center)+Vector(offset)
    cam.rotation_euler=(-Vector(offset)).to_track_quat('-Z','Y').to_euler()
    cam.data.ortho_scale=size
    scene.render.filepath=str(path)
    bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    gear={}
    for i,name in enumerate(['helmet_beanie','helmet_altyn','vest_light','vest_plate','vest_heavy']):
        if i<2: helmet(i==1)
        else: vest(i-2)
        obj=gear[name]=export(name,shell if i<2 else weave)
        render(assets/'icons'/(name+'.png'),(0,0,0 if i<2 else .025),(.66,-1,.37),.42 if i<2 else .76)
        obj.hide_render=True

    if '--preview' in sys.argv:
        bpy.ops.import_scene.gltf(filepath=str(out.parent/'characters/tactical_soldier.glb'))
        for o in bpy.context.selected_objects:
            if o.name=='shell':
                for v in o.data.vertices:
                    w=min(1,max(0,(v.co.z-.98)/.15),max(0,(1.64-v.co.z)/.15))
                    v.co.y*=1-.32*w
        selection=['helmet_altyn','vest_heavy']
        filename='operator-preview.png'
        if '--light' in sys.argv:
            selection=['helmet_beanie','vest_light']
            filename='operator-light.png'
        if '--plate' in sys.argv:
            selection=['vest_plate']
            filename='operator-plate.png'
            bpy.ops.import_scene.gltf(filepath=str(out/'helmet_fast.glb'))
            for o in bpy.context.selected_objects:
                o.location=(0,-.015,1.743)
                o.scale=(.91,)*3
        for name in selection:
            obj=gear[name];obj.hide_render=False;obj.location=(0,-.015,1.735 if name.startswith('helmet') else 1.32)
        scene.render.resolution_x=scene.render.resolution_y=640
        render(Path.cwd()/filename,(0,0,1.413),(.45,-1,.14),1.12)
