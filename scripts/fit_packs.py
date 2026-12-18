"""Blender background authoring of three packs. Origin is the centre of the back pad."""
import sys
from pathlib import Path
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).parent))
from operator_gear import (bpy, scene, assets, panel, rings, weave, export,
                           render, edge, trim, steel, black, sin, cos, tau)

def pouch(x,z,d,w,h,t,c):
    # Taper the top and bottom and round the corners of each fabric compartment.
    rows=[]
    for a,b in [(-.5,.69),(-.46,.92),(-.36,1),(.26,1),(.42,.93),(.49,.74),(.5,.52)]:
        row=[]
        for j in range(20):
            q=tau*j/20
            u,v=sin(q),cos(q)
            row.append((x+w*.5*b*u/(abs(u)+.001)**.49,z+h*a,
                        -d-t*.5*b*v/(abs(v)+.001)**.5))
        rows.append(row)
    rings(rows,c)

def pack(i,w,h,t):
    body=[0x8c845e,0x646e55,0x585e4f][i]
    tape=[0x686345,0x818266,0x76795d][i]
    # Pad reaches the socket plane. Only external compression tapes are modelled.
    panel(0,0,-12,w*.84,h*.83,39,trim,12)
    pouch(0,0,t*.5+5,w,h,t,body)
    pouch(0,-h*.19,t+13,w*.84,h*.50,54+9*i,body)
    pouch(0,h*.205,t+7,w*.79,h*.28,42,tape)
    for s in (-1,1):
        panel(s*w*.40,-h*.16,-t-10,9,h*.32,15,edge)
        panel(s*37,h*.49,-50,17,42,12,trim)
        if i:
            pouch(s*w*.5,-h*.15,t*.49,62,h*.48,t*.76,body)
            for k in (-.24,-.08):
                panel(s*(w*.5+31),h*k,-t*.5,6,21,t*.59,tape)
        # Zipper pulls, closure tabs and ladder locks.
        panel(s*16,h*.095,-t-27,10,31,7,black)
        panel(s*16,h*.096,-t-31,5,16,3,steel,1)
        if i==2:
            panel(s*96,95,-t-29,26,145,9,trim)
            panel(s*96,61,-t-36,34,41,12,black)
            panel(s*96,62,-t-44,22,15,6,steel)
    panel(0,h*.53,-50,90,14,16,edge)
    for j in range(3+i):
        for k in range(5):
            panel((k-2)*w*.139,-h*.05-j*30,-t-41-i*4, w*.131,17,7,tape,2)
    panel(0,h*.21,-t-29,w*.5,49,6,trim)
    for k in range(3):panel((k-1)*16,h*.21,-t-33,9,22,4,0xc0ad83,1)
    if i==2:
        for x,r,l,c in [(0,57,346,0x88816a),(-107,60,28,edge),(107,60,28,edge),
                        (-174,46,5,trim),(174,46,5,trim)]:
            rings([[(x+dx,236+r*sin(j*tau/20),-110+r*cos(j*tau/20))
                    for j in range(20)] for dx in [-l/2,l/2]],c)

packs={}
for i,(name,w,h,t) in enumerate([('pack_sling',234,312,92),
                                  ('pack_assault',272,404,138),
                                  ('pack_raid',314,504,181)]):
    pack(i,w,h,t)
    obj=packs[name]=export(name,weave)
    render(assets/'icons'/(name+'.png'),(0,t*.0005,0),(.72,1,.34),h*.00142)
    obj.hide_render=True

def load(name):
    bpy.ops.import_scene.gltf(filepath=str(assets/'models'/(name+'.glb')))
    return [o for o in bpy.context.selected_objects if o.type=='MESH']

if '--preview' in sys.argv:
    body=load('characters/tactical_soldier')
    vest=load('gear/vest_heavy')
    for o in vest:o.location=(0,-.015,1.32)
    for o in load('gear/helmet_fast'):o.location=(0,-.015,1.743);o.scale=(.91,)*3
    scene.render.resolution_x=scene.render.resolution_y=480
    for armored in (False,True):
        for o in vest:o.hide_render=not armored
        if armored:
            for o in body:
                if o.name=='shell':
                    for v in o.data.vertices:
                        w=min(1,max(0,(v.co.z-.98)/.15),max(0,(1.64-v.co.z)/.15))
                        v.co.y*=1-.32*w
        for name,obj in packs.items():
            for other in packs.values():other.hide_render=other!=obj
            obj.location=(0,.191 if armored else .166,1.31)
            render(Path.cwd()/(name+('-vest' if armored else '-bare')+'.png'),
                   (0,.086,1.38),(1,.28,.08),1.16)
