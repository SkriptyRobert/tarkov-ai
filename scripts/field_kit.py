"""Blender background generation. Run from repository root with --factory-startup."""
import bpy, math, random
from pathlib import Path
from mathutils import Vector
from math import sin, cos, tau
out = Path(__file__).resolve().parents[1] / "public/assets/models"
bpy.ops.wm.read_factory_settings(use_empty=True)
rng = random.Random(17)
# Neutral brushed finish shared by the weapon families, tint applied in Three.
size = 512
img = bpy.data.images.new("phosphate", size, size)
pixels = []
for y in range(size):
    grain = rng.gauss(0, .027)
    for x in range(size):
        v = .68 + grain + rng.gauss(0,.068) + .043*sin((x+3*y)*tau/128)
        pixels.extend((v,v,v,1))
for i in range(330):
    x,y = rng.randrange(size),rng.randrange(size)
    for j in range(rng.randrange(3,44)):
        at = ((y+j//14)%size*size+(x+j)%size)*4
        pixels[at:at+3] = [rng.uniform(.83,1)]*3
img.pixels.foreach_set(pixels)
img.filepath_raw = str(out/"weapons/phosphate.png")
img.file_format = "PNG"
img.save()

def finish(name, rgb):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*rgb,1)
    m.roughness = .82
    return m

leather = finish("Tumbled leather",(.046,.039,.028))
pad = finish("Knuckle pad",(.021,.022,.018))
fabric = finish("Field canvas",(.106,.098,.067))
welt = finish("Welt",(.181,.153,.104))
# Coordinates below in game axes and millimetres. Rings follow a curved centreline.
verts,faces,mats = [],[],[]
def tube(mat,sections,axis=(0,0,1),n=8):
    base=len(verts)
    centers=[Vector(s[:3]) for s in sections]
    for i,(*_,a,b) in enumerate(sections):
        t=(centers[min(i+1,len(centers)-1)]-centers[max(i-1,0)]).normalized()
        u=t.cross(Vector(axis)).normalized()
        v=t.cross(u)
        for k in range(n):
            p=centers[i]+u*a*cos(tau*k/n)+v*b*sin(tau*k/n)
            verts.append((p.x*.001,-p.z*.001,p.y*.001))
            if i:
                j=base+i*n+k
                h=base+i*n+(k+1)%n
                faces.append((j-n,h-n,h,j));mats.append(mat)
    faces.extend([tuple(reversed(range(base,base+n))),tuple(range(len(verts)-n,len(verts)))])
    mats.extend([mat,mat])

def export(name):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    colors=mesh.color_attributes.new(name="COLOR_0",type="BYTE_COLOR",domain="CORNER")
    for f,m in zip(mesh.polygons,mats):
        for loop in f.loop_indices:
            colors.data[loop].color=m.diffuse_color
        f.use_smooth=len(f.vertices)==4
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(out/"characters"/(name+".glb")),use_selection=True,export_vertex_color="ACTIVE",export_animations=False,export_yup=True)
    verts.clear();faces.clear();mats.clear()

for support in (False, True):
    tube(leather,[(-60,-29,26,28,29),(-36,-12,28,39,29),(-10,0,35,46,22),(14,1,35,39,15)],(0,1,0),12)
    tube(pad,[(-39,-8,49,10,26),(-20,-2,53,11,34),(3,2,52,8,31)],(0,1,0))
    for i in range(4):
        y=30-i*20
        x=[25,29,25,20][i]
        tube(leather,[(3,y,36,11,14),(x,y,25,11,13),(x+8,y,6,10,11),(x,y,-17,10,11),(8,y,-28,9,10),(-5,y,-27,6,7)],(0,1,0))
        tube(pad,[(1,y,45,6,8),(14,y,41,7,9),(x,y,31,5,7)],(0,1,0))
    if support:
        tube(leather,[(-43,2,23,17,16),(-31,20,20,15,15),(-11,34,19,13,13),(15,39,14,11,11),(33,38,10,7,9)],(0,1,0))
    else:
        tube(leather,[(-49,3,21,17,18),(-39,24,-3,16,16),(-28,34,-23,14,15),(0,35,-34,11,12),(12,32,-32,7,9)],(0,1,0))
    export("field_support" if support else "field_glove")
for upper in (False,True):
    rings=([(0,50),(20,71),(85,80),(175,83),(245,91),(300,93),(340,77),(364,45),(374,12)] if upper else
           [(-44,22),(-30,56),(0,68),(45,64),(56,68),(64,61),(107,65),(180,56),(198,60),(211,52),(240,55),(258,44),(290,36)])
    tube(fabric,[(0,y,0,r,r*.94) for y,r in rings],n=12)
    if not upper:
        for m,y,h,r in [(leather,248,32,49),(welt,250,3,50),(pad,277,19,44)]:
            tube(m,[(0,y,0,r,r),(0,y+h,0,r-2,r-2)],n=12)
    export("field_upper" if upper else "field_sleeve")
