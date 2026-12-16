import bpy as b, math, random, os, sys
from math import sin,cos,pi,tau
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
random.seed(17)
R=random.uniform
def group(name):
 global col
 col=b.data.collections.new(name)
 s.collection.children.link(col)
def mat(name,h,metal=0,rough=.52,glow=0):
 m=b.data.materials.new(name)
 m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF')
 c=tuple((v/255)**2.2 for v in bytes.fromhex(h))+(1,)
 m.diffuse_color=c
 for k,v in [('Base Color',c),('Metallic',metal),('Roughness',rough),('Emission Color',c),('Emission Strength',glow)]:p.inputs[k].default_value=v
 return m
milk=mat('Porcelain','fff1ce')
red=mat('Vermilion','df402b')
dark=mat('Midnight enamel','162e42',.24,.32)
brass=mat('Brushed gold','ffaf46',.66,.3)
lamp=mat('Honey light','ffb331',0,.32,4)
sea=mat('Lagoon','109ea9',.22,.24)
foam=mat('Surf','b0fff1')
turf=mat('Moss','94b849')
stone=[mat('Granite',h) for h in ['455568','65717a','384659','828784']]
pine=[mat('Spruce',h) for h in ['126057','238063','3c9964']]
wood=mat('Cedar','a55432')
sand=mat('Path','e9c487')
bg=mat('Studio','23475b')
def finish(o,m,w=0):
 for c in list(o.users_collection):c.objects.unlink(o)
 col.objects.link(o)
 o.data.materials.append(m)
 o.name=m.name
 if w:
  mod=o.modifiers.new('Soft edges','BEVEL')
  mod.width=w
  mod.segments=3
  mod.harden_normals=True
 return o
def cyl(x,y,z,r,h,m,top=None,n=48,w=.016):
 b.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r if top is None else top,depth=h,location=(x,y,z))
 return finish(b.context.object,m,w)
def box(x,y,z,a,d,h,m,w=.018,rot=0):
 b.ops.mesh.primitive_cube_add(size=1,location=(x,y,z))
 o=b.context.object
 for v in o.data.vertices:
  v.co.x*=a;v.co.y*=d;v.co.z*=h
 o.rotation_euler.z=rot
 return finish(o,m,w)
def rock(x,y,z,a,d,h,m,sub=1):
 b.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=1,location=(x,y,z))
 o=finish(b.context.object,m)
 o.scale=(a,d,h)
 o.rotation_euler.z=R(0,tau)
 return o
def line(pts,r,m):
 c=b.data.curves.new('Stroke','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=2;c.use_fill_caps=True
 p=c.splines.new('POLY');p.points.add(len(pts)-1)
 for v,q in zip(p.points,pts):v.co=(*q,1)
 o=b.data.objects.new(m.name,c);col.objects.link(o);c.materials.append(m)
 return o
def mesh(name,vs,fs,m):
 d=b.data.meshes.new(name);d.from_pydata(vs,[],fs);d.update()
 o=b.data.objects.new(name,d)
 return finish(o,m)
group('01   •   Ocean')
cyl(0,0,-.39,4.52,.52,dark,n=160,w=.1)
cyl(0,0,-.35,4.532,.052,brass,n=160)
cyl(0,0,-.12,4.47,.24,sea,n=160,w=.04)
box(0,0,-.76,200,200,.2,bg)
for i in range(90):
 a=R(0,tau);r=R(2.6,4.32);x=r*cos(a);y=r*sin(a)
 if math.hypot(x,y+.0)>4.22:continue
 l=R(.045,.23)
 line([(x-l,y,.007),(x,y+.015,.014),(x+l,y,.007)],R(.008,.018),foam)
group('02   •   Headland')
cyl(0,.52,.35,2.52,.82,stone[0],2.2,15,.07).scale.y=.83
cyl(0,.52,.8,2.28,.19,turf,2.19,15,.07).scale.y=.84
for i in range(32):
 a=i*tau/32;x=2.32*cos(a);y=.52+1.93*sin(a)
 rock(x,y,.23,R(.38,.72),R(.43,.64),R(.44,.67),random.choice(stone))
 line([(x+.66*cos(t),y+.66*sin(t),.016) for t in [a+j*.09 for j in range(-6,7)]],.026,foam)
for x,y,k in [(-3,-.56,.48),(-3.37,-.85,.22),(3.16,.22,.4),(3.55,.5,.21),(2.84,-.32,.23)]:
 rock(x,y,0,k,k,k*1.35,stone[0])
for i in range(8):
 t=i/7
 cyl(-.9+1.4*t,-.04-1.11*t,.91,.162,.055,sand,n=7).scale.y=.68
for x,y,h in [(-1.83,.56,1.3),(-1.55,1.19,1.79),(-1.92,.1,.79),(.03,1.8,1.68),(.62,1.82,1.16),(1.54,1.44,1.45),(1.92,.84,.93),(-1.36,-.59,.66)]:
 cyl(x,y,1.08,.065,.42,wood)
 for j in range(3):cyl(x,y,.89+h*(.43+.19*j),h*(.25-.036*j),h*.51,pine[j],0,9,.009)
for i in range(70):
 a=R(0,tau);x=1.94*cos(a);y=.52+1.48*sin(a)
 if -.35<x<.9 and y<0:continue
 k=R(.05,.16);rock(x,y,.91,k,k,k,random.choice([pine[2],turf,sand]))
group('03   •   Beacon')
X,Y=-.86,.63
def tower(z,r,h,m,t=None):return cyl(X,Y,z,r,h,m,t)
tower(.99,.83,.21,dark)
for j in range(5):tower(1.405+.63*j,.714-j*.05,.63,[milk,red][j%2],.664-j*.05)
tower(4.28,.5,.15,dark,.72)
tower(4.39,.79,.095,dark)
tower(4.45,.78,.035,brass)
tower(4.57,.49,.21,red)
tower(4.99,.396,.65,lamp)
for i in range(12):
 a=tau*i/12
 cyl(X+.72*cos(a),Y+.72*sin(a),4.625,.017,.33,dark)
 if i%3!=0:cyl(X+.414*cos(a),Y+.414*sin(a),4.99,.033,.69,dark)
for z in [4.61,4.8]:
 line([(X+.72*cos(j*tau/64),Y+.72*sin(j*tau/64),z) for j in range(65)],.02,dark)
tower(5.34,.57,.09,dark)
tower(5.56,.605,.39,red,.085)
tower(5.84,.045,.22,brass)
rock(X,Y,5.97,.086,.086,.09,brass,2)
box(X,Y-.694,1.42,.4,.09,.7,dark,.04)
box(X,Y-.75,1.42,.29,.04,.61,wood)
rock(X+.09,Y-.79,1.4,.035,.035,.035,brass,2)
for z,a in [(2.66,-1.41),(3.91,-.6),(1.55,-.28)]:
 r=.714-(z-1.09)*.079
 for q,w,h,m in [(r,.24,.36,dark),(r+.032,.14,.245,lamp)]:
  box(X+q*cos(a),Y+q*sin(a),z,w,.064,h,m,.015,a+pi/2)
group('04   •   Keeper cottage')
x=1.02;y=.43
box(x,y,1.32,1.2,1.13,.89,milk)
for f in [-1,1]:
 mesh('Gable',[(x-.6,y+f*.56,1.75),(x+.6,y+f*.56,1.75),(x,y+f*.56,2.3)],[(0,1,2)],milk)
 o=box(x+f*.35,y,2.02,.985,1.43,.12,red);o.rotation_euler.y=f*.72
box(1.36,.74,2.22,.19,.23,.69,wood)
box(1.36,.74,2.565,.25,.28,.09,dark)
box(.78,-.16,1.26,.32,.07,.72,dark)
for u,v,rot in [(1.31,-.16,0),(1.64,.42,pi/2),(1.02,-.16,0)]:
 z=1.97 if u==1.02 else 1.4
 k=.19 if z>1.8 else .38
 for off,w,h,m in [(0,k,k,dark),(.028,k-.08,k-.08,lamp),(.05,.029,k,dark)]:
  box(u+off*sin(rot),v-off*cos(rot),z,w,.05,h,m,.009,rot)
rock(.86,-.212,1.26,.032,.032,.032,brass,2)
group('05   •   Sailboat')
x=2.06;y=-2.22
cyl(x,y,.18,.55,.3,red,.82,12).scale.y=.4
cyl(x,y,.345,.83,.055,milk,n=12).scale.y=.405
cyl(x,y,.377,.7,.026,wood,n=12).scale.y=.34
cyl(x,y,1.21,.032,1.68,dark)
for f,h,m in [(-1,1.38,milk),(1,1.06,sand)]:
 vs=[];fs=[]
 for j in range(11):
  for i in range(11-j):
   vs.append((x+f*(.055+.59*i/10),y-.145*sin(pi*i/10)*(1-j/10),.54+h*j/10))
   n=len(vs)-1
   if i+j<10:fs.append((n,n+1,n+11-j))
   if i+j<9:fs.append((n+1,n+12-j,n+11-j))
 o=mesh('Canvas',vs,fs,m);o.modifiers.new('Cloth','SOLIDIFY').thickness=.015
mesh('Pennant',[(x,y,2.07),(x,y,1.87),(x-.42,y,2)],[(0,1,2)],red)
for f in [-1,1]:line([(x-.97,y+f*.27,.025),(x-.57,y+f*.37,.025),(x+.44,y+f*.34,.025)],.021,foam)
group('06   •   Gulls')
for x,y,z,k in [(1.26,.96,4.32,.42),(2.03,1.17,3.98,.31),(-2.51,.1,3.56,.35)]:
 for f in [-1,1]:
  o=mesh('Wing',[(x,y-.08,z),(x+f*k*.5,y,z+k*.32),(x+f*k,y+.07,z+.04),(x+f*k*.48,y+.13,z+k*.21),(x,y+.12,z)],[(0,1,3,4),(1,2,3)],milk)
  o.modifiers.new('Feathers','SOLIDIFY').thickness=.033
group('07   •   Studio')
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
for pos,power,size,color in [((-5,-6,10),1550,5,(1,.72,.47)),((5,-3,7),950,6,(.51,.78,1)),((0,5,8),1850,4,(1,.83,.61))]:
 b.ops.object.light_add(type='AREA',location=pos)
 o=b.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=color;aim(o,(0,0,1))
s.world=b.data.worlds.new('Sky');s.world.color=(.29,.41,.56)
b.ops.object.camera_add(location=(8,-17,11.8))
s.camera=o=b.context.object;aim(o,(0,0,1.54));o.data.type='ORTHO';o.data.ortho_scale=11
s.render.engine='CYCLES';s.cycles.samples=36;s.cycles.use_denoising=True
s.render.resolution_x=s.render.resolution_y=1440
s.view_settings.look='AgX - Medium High Contrast'
s.render.filepath='//Ostrov.png'
for area in b.context.screen.areas:
 if area.type=='VIEW_3D':
  space=area.spaces.active;space.region_3d.view_perspective='CAMERA';space.overlay.show_overlays=False;space.shading.color_type='MATERIAL'
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('Ostrov.blend'))
if 'preview' in sys.argv:s.render.resolution_percentage=40;s.cycles.samples=4;s.render.filepath='//test.png'
b.ops.render.render(write_still=True)

