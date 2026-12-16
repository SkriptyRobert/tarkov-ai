import bpy,json
from pathlib import Path
base=Path(__file__).resolve().parents[1]
dst=base/'public/assets/models/haven'
dst.mkdir(exist_ok=True,parents=True)
sources=[]
for marker in sorted((base/'.asset-cache').glob('*/verified')):
    name=marker.parent.name
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(marker.parent/(name+'.gltf')))
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    for img in bpy.data.images:
        if max(img.size)>512:
            img.scale(512,512)
            img.pack()
    meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
    count=sum(len(o.data.polygons) for o in meshes)
    for o in meshes:
        if count>9500 and len(o.data.polygons)>250:
            m=o.modifiers.new('Game LOD','DECIMATE');m.ratio=9500/count
    bpy.ops.export_scene.gltf(filepath=str(dst/(name+'.glb')),export_format='GLB',export_apply=True,export_image_format='JPEG',export_jpeg_quality=83,export_animations=False,export_cameras=False,export_lights=False)
    sources.append(f'https://polyhaven.com/a/{name}')
(dst/'sources.txt').write_text('Poly Haven | CC0 | https://polyhaven.com/license\n'+'\n'.join(sources))

