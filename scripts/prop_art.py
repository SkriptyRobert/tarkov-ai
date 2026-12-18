"""Blender game art. X points down the model, Z is up. Run with blender -b -P."""
import sys
from pathlib import Path
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).parent))
from operator_gear import bpy, scene, assets, render, Vector, pi, tau, sin, cos
import bmesh
from mathutils import Matrix

def finish(name, rgb, metal=.28, rough=.53):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*[x/255 for x in rgb],1)
    m.roughness=rough
    m.metallic=metal
    m.use_nodes=True
    shader=m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=m.diffuse_color
    shader.inputs['Metallic'].default_value=metal
    shader.inputs['Roughness'].default_value=rough
    return m
dark=finish('oxide',(11,14,16))
metal=finish('slide_steel',(29,34,37))
black=finish('polymer',(6,7,8),.05,.82)
grip=finish('walnut',(53,21,11),.04,.74)
glass=finish('coated_lens',(16,87,105),.24,.12)
glass.node_tree.nodes.get('Principled BSDF').inputs['Alpha'].default_value=.33
glass.surface_render_method='DITHERED'
glass.diffuse_color=(.1,.4,.49,.35)
dot=finish('fiber',(210,205,147),.01)
parts=[]
def piece(mat,x,y,z,w,d,h,b=0,tilt=0,axis=None):
    bm=bmesh.new()
    if axis:
        bmesh.ops.create_cone(bm,cap_ends=True,segments=12 if w<=6 else 20,radius1=w,radius2=w,depth=h)
        bm.transform(Matrix.Rotation(pi/2,4,{'X':'Y','Y':'X','Z':'Z'}[axis]))
    else:
        bmesh.ops.create_cube(bm,size=1)
        bm.transform(Matrix.Diagonal((w,d,h,1)))
    if b:
        bmesh.ops.bevel(bm,geom=bm.edges[:],offset=b,segments=1,affect='EDGES',clamp_overlap=True)
    for v in bm.verts:
        v.co.x+=tilt*v.co.z
        v.co=(v.co+Vector((x,y,z)))*.001
    mesh=bpy.data.meshes.new(mat.name)
    bm.to_mesh(mesh);bm.free();mesh.update()
    mesh.materials.append(mat)
    obj=bpy.data.objects.new(mat.name,mesh);scene.collection.objects.link(obj)
    parts.append(obj)
def cylinder(m,x,y,z,r,length,axis):
    piece(m,x,y,z,r,0,length,axis=axis)
def save(name,focus,size,sockets=None):
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts:o.select_set(True)
    bpy.context.view_layer.objects.active=parts[0]
    bpy.ops.object.join()
    obj=parts[0];obj.name='receiver' if sockets else name
    parts.clear()
    for slot,(x,z) in (sockets or {}).items():
        marker=bpy.data.objects.new('mount_'+slot,None)
        scene.collection.objects.link(marker)
        marker.location=(.001*x,0,.001*z)
        marker.select_set(True)
    path=assets/'models'/('weapons' if sockets else 'attachments')/(name+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(path),use_selection=True,export_animations=False,export_yup=True)
    render(assets/'icons'/(name+'.png'),focus,(-.13,-1,.21) if sockets else (-1,-.82,.48),size)
    obj.hide_render=True
    return obj
