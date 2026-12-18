"""Retain the sewn shoulders when the game replaces the resting sleeves.
Input is the original tactical_soldier.glb from 1b237c0 in .asset-cache/receiver.
"""
import sys
from pathlib import Path
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).parent))
from operator_gear import bpy, bmesh, scene, assets, render

bpy.ops.import_scene.gltf(filepath=str(Path('.asset-cache/receiver/tactical_soldier.glb').resolve()))
avatar=list(bpy.context.selected_objects)
shell=bpy.data.objects['shell']
bpy.ops.object.select_all(action='DESELECT')
for side in ('armL','armR'):
    arm=bpy.data.objects[side]
    cap=arm.copy()
    cap.data=arm.data.copy()
    scene.collection.objects.link(cap)
    bm=bmesh.new()
    bm.from_mesh(cap.data)
    bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],
        plane_co=(0,0,1.235),plane_no=(0,0,1),clear_inner=True,dist=.00001)
    # Tuck the lower edge deep into the shirt, keeping the original UV seam.
    for v in bm.verts:
        w=max(0,min(1,(1.405-v.co.z)/.17))
        # Fit inside the animated deltoid, leaving the original seam in place.
        edge=max(0,abs(v.co.x)-.178)
        v.co.x-=edge*.69*(1 if v.co.x>0 else -1)
        v.co.x*=1-.6*w*w
        v.co.y*=1-.45*w*w
    bm.to_mesh(cap.data)
    bm.free()
    cap.select_set(True)
shell.select_set(True)
bpy.context.view_layer.objects.active=shell
bpy.ops.object.join()
for o in avatar:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(assets/'models/characters/tactical_soldier.glb'),
    use_selection=True,export_animations=False,export_yup=True)
for arm in ('armL','armR'):bpy.data.objects[arm].hide_render=True
scene.render.resolution_x=scene.render.resolution_y=480
render(Path.cwd()/'.asset-cache/shoulder.png',(0,0,1.44),(1,-.12,.06),.82)
