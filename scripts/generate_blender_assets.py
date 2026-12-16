"""Foundry asset build. Run with blender -b --factory-startup --python-exit-code 1 -P scripts/generate_blender_assets.py"""
import bpy,bmesh,numpy as np, math,random,json,sys
from mathutils import Vector,Matrix,Euler
from pathlib import Path
from math import sin,cos,pi
root=Path(__file__).resolve().parents[1]/'public/assets/models'
random.seed(1704)
R=random.uniform
rng=np.random.default_rng(42)
bpy.ops.wm.read_factory_settings(use_empty=True)
def texture(name,rgba):
    h,w,_=rgba.shape
    im=bpy.data.images.new(name,w,h,alpha=False)
    im.colorspace_settings.name='Non-Color'
    im.pixels.foreach_set(np.ascontiguousarray(rgba,dtype=np.float32).ravel())
    im.pack()
    return im
Y,X=np.mgrid[:128,:128]
noise=rng.normal(size=X.shape)
grain=np.sin(.7854*X)*np.cos(.7854*Y)
h=noise*.23+.48*grain
normal=texture('surface relief',np.stack([.5+.13*np.gradient(h,axis=i) for i in [1,0]]+[.98+X*0,X*0+1],axis=2))
materials={}
for n,color in dict(iron='434748',steel='87857b',rubber='1d2020',black='262b30',rust='86482c',red='a93924',ivory='cbc4a6',yellow='d49a36',olive='565b40',fatigue='3e453b',tan='96815b',burlap='897651',wood='96633a',stone='988f7e',green='303e29',pine='485336',glass='2b464b',blue='466475',gold='d69a37',cloth='555545',white='eee8cf').items():
    mat=bpy.data.materials.new(n)
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    bs=nodes.get('Principled BSDF')
    metal=n in ('iron','steel','black','gold','rust')
    bs.inputs['Metallic'].default_value=.68 if metal else .05
    bs.inputs['Roughness'].default_value=.36 if metal else .88
    rgb=np.array([int(color[i:i+2],16)/255 for i in (0,2,4)])
    mottled=.87+.046*noise+.045*np.sin(X*.16+np.sin(Y*.2))+.022*np.sin(.36*Y+.04*X)
    if n=='wood': mottled+=.14*np.sin(Y*1.6+np.sin(X*.14))
    if n=='burlap':mottled+=.19*grain
    if n in ('steel','iron','rust','blue','olive','red'):
        mottled[np.sin(X*.12+np.sin(Y*.097))+np.sin(Y*.22)+noise*.32>1.89]*=.72
    img=np.ones((128,128,4));img[:,:,:3]=np.clip(mottled[:,:,None]*rgb,0,1)
    al=nodes.new('ShaderNodeTexImage');al.image=texture(n+' patina',img);al.image.colorspace_settings.name='sRGB'
    mat.node_tree.links.new(al.outputs['Color'],bs.inputs['Base Color'])
    nm=nodes.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=.69 if n=='burlap' else .25
    tex=nodes.new('ShaderNodeTexImage');tex.image=normal
    mat.node_tree.links.new(tex.outputs['Color'],nm.inputs['Color'])
    mat.node_tree.links.new(nm.outputs['Normal'],bs.inputs['Normal'])
    materials[n]=mat
pieces={}
group='shell'
def emit(b,m,xyz,rot=(0,0,0),smooth=False,cap_faces=None,scale=1.0):
    if group not in pieces:pieces[group]=[[],[],[],[]]
    vs,fs,ms,sm=pieces[group]
    b.verts.index_update();offset=len(vs)
    mat=rot if isinstance(rot,Matrix) else Euler(rot).to_matrix()
    voff=Vector(xyz)*scale
    vs.extend(tuple((mat@v.co)*scale+voff) for v in b.verts)
    caps=set(cap_faces) if cap_faces else set()
    for f in b.faces:
        fs.append([offset+v.index for v in f.verts]);ms.append(m)
        sm.append(False if f in caps else (smooth or len(f.verts)==4 and f.calc_area()<.00008))
    b.free()
def B(m,x,y,z,w,d,h,r=0,rot=(0,0,0)):
    b=bmesh.new();bmesh.ops.create_cube(b,size=1)
    b.transform(Matrix.Diagonal((w,d,h,1)))
    if r:bmesh.ops.bevel(b,geom=list(b.edges),offset=min(r,min(w,d,h)*.42),segments=3,affect='EDGES')
    emit(b,m,(x,y,z),rot)
def C(m,x,y,z,r,h,rot=(0,0,0),top=None,n=24):
    b=bmesh.new();bmesh.ops.create_cone(b,cap_ends=True,segments=n,radius1=r,radius2=r if top is None else top,depth=h)
    emit(b,m,(x,y,z),rot)
def L(m,a,b,r,t=None,n=12):
    a=Vector(a);b=Vector(b);v=b-a
    C(m,*((a+b)*.5),r,v.length,v.to_track_quat('Z','Y').to_matrix(),t,n)
def S(m,x,y,z,w,d,h,rot=(0,0,0),sag=0):
    b=bmesh.new();bmesh.ops.create_uvsphere(b,u_segments=20,v_segments=14,radius=.5)
    for v in b.verts:
        u,q,k=[math.copysign(abs(a*2)**.63,a)*.5 for a in v.co]
        v.co=(u*w,q*d*(1+sag*.05*sin(u*39)),h*(k+sag*(.32*u*u-.055+.033*sin(q*21+u*7)+.021*sin(48*u))))
    emit(b,m,(x,y,z),rot,True)
def ring(m,x,y,z,r,t,rot=(0,0,0)):
    b=bmesh.new()
    rows=[]
    for j in range(40):
        a=j*pi/20;row=[]
        for i in range(8):
            f=i*pi/4
            row.append(b.verts.new(((r+t*cos(f))*cos(a),(r+t*cos(f))*sin(a),t*sin(f))))
        rows.append(row)
    for j in range(40):
        for i in range(8):b.faces.new([rows[j-1][i-1],rows[j][i-1],rows[j][i],rows[j-1][i]])
    emit(b,m,(x,y,z),rot,True)
def save(folder,name):
    global group
    path=root/folder/(name+'.glb')
    path.parent.mkdir(exist_ok=True,parents=True)
    objs=[]
    for key,(vs,fs,ms,sm) in pieces.items():
        mesh=bpy.data.meshes.new(key);mesh.from_pydata(vs,[],fs);mesh.update()
        obj=bpy.data.objects.new(key,mesh);bpy.context.collection.objects.link(obj)
        objs.append(obj)
        names=sorted(set(ms))
        for n in names:mesh.materials.append(materials[n])
        uv=mesh.uv_layers.new(name='SurfaceUV')
        for f,m,s in zip(mesh.polygons,ms,sm):
            f.material_index=names.index(m);f.use_smooth=s
            axis=max(range(3),key=lambda j:abs(f.normal[j]))
            a,b=[j for j in range(3) if j!=axis]
            for i in f.loop_indices:
                p=mesh.vertices[mesh.loops[i].vertex_index].co
                uv.data[i].uv=(p[a]*1.18,p[b]*1.18)
        obj.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_selection=True,export_yup=True,export_animations=False,export_texcoords=True,export_materials='EXPORT')
    assert path.is_file() and path.stat().st_size>1000
    print('CREATED',path.name,path.stat().st_size)
    for obj in objs:
        mesh=obj.data;bpy.data.objects.remove(obj,do_unlink=True);bpy.data.meshes.remove(mesh)
    group='shell';pieces.clear()
Xaxis=(0,pi/2,0);Yaxis=(pi/2,0,0)
def car(truck):
    w=2.48 if truck else 1.74
    col='fatigue' if truck else 'blue'
    length=6.9 if truck else 4.18
    B('iron',0,0,.49,w-.19,length,.24,.055)
    if truck:
        B(col,0,-2.16,1.3,w,2.25,1.23,.14)
        B('black',0,-2.14,2.24,w-.18,1.97,.91,.08)
        B(col,0,-2.14,2.76,w,2.16,.19,.082)
        B('wood',0,1.24,1.02,w,4.32,.19,.025)
        for s in (-1,1):
            for j in range(4):B('wood',s*1.17,1.21,1.24+j*.219,.105,4.35,.204,.014)
            for i in range(6):B(col,s*1.23,-.88+i*.84,1.47,.11,.09,1.02,.012)
            B(col,s*1.16,-2.13,2.23,.093,1.78,.81,.04)
            B('glass',s*1.217,-2.11,2.24,.036,1.5,.64,.018)
            B('glass',s*.565,-3.14,2.25,1.03,.04,.69,.02)
            L('iron',(s*1.18,-2.98,2.34),(s*1.46,-3,2.41),.028)
            B('rust',s*1.46,-3,2.34,.14,.12,.43,.045)
            for j in range(4):B(col,0,1.15+s*2.15,1.24+j*.219,2.31,.1,.2,.01)
    else:
        B(col,0,0,.716,w,4.06,.55,.13)
        B('rust',0,-1.47,.982,1.45,1.02,.046,.023)
        B('iron',0,-1.39,1.05,.81,.68,.193,.085)
        B(col,0,-1.365,1.39,1.57,1.24,.075,.03,(-.71,.045,.02))
        B(col,0,1.687,1.23,1.58,.78,.073,.025,(.62,0,.046))
        B(col,0,.15,1.552,1.52,1.67,.116,.048)
        B('black',0,.14,1.48,1.4,1.55,.064,.02)
        for s in [-1,1]:
            for a,b in [(-1.22,-.65),(.21,.21),(1.44,.95)]:
                L(col,(s*.827,a,.91),(s*.69,b,1.56),.052)
            B('rubber',s*.84,.098,.983,.063,2.64,.06,.02)
            for j in [-1,1]:
                B('steel',s*.87,.45+j*.54,.867,.045,.22,.034,.012)
                B('rust',s*.86,.23+j*.574,.64,.035,1.06,.083,.012,(.021,0,0))
            S('rubber',s*.41,.24,1.07,.59,.22,.67,(.16,0,0))
            B('red',s*.624,2.018,.794,.35,.066,.15,.02)
            B('glass',s*.747,.78,1.172,.028,.91,.34,.007,(.045,s*-.17,0))
            for i in range(15):
                a=R(-1.1,1.21)
                S('rust',s*.861,a,R(.54,.91),.018,R(.033,.15),R(.035,.104))
        L('iron',(-.81,-1.15,1),(.29,-.88,1.27),.019)
        B('glass',.14,1.2,1.23,1.01,.03,.43,0,(-.68,0,.16))
    yf=-length*.5+.106
    B('black',0,yf,.878 if truck else .732,w*.52,.14,.39 if truck else .27,.03)
    for i in range(11):B('steel',(i-5)*w*.04,yf-.08,.88 if truck else .73,.02,.026,.29 if truck else .19)
    for s in [-1,1]:
        B('steel',0,s*(length/2-.022),.527,w+.04,.17,.14,.036,(.015,s*.04,0))
        C('rubber',s*w*.381,yf,.87 if truck else .747,.165 if truck else .127,.14,Yaxis)
        C('ivory' if s>0 else 'iron',s*w*.381,yf-.08,.87 if truck else .747,.145 if truck else .101,.02,Yaxis)
        for y in ([-2.13,1.72,2.84] if truck else [-1.34,1.36]):
            r=.535 if truck else .342
            x=s*(w*.5-.061)
            C('rubber',x,y,r*.927,r,.305,Xaxis,n=36)
            C('rust',x+s*.156,y,r*.927,r*.665,.035,Xaxis)
            ring('steel',x+s*.18,y,r*.927,r*.565,.021,Xaxis)
            C('iron',x+s*.19,y,r*.927,r*.345,.073,Xaxis)
            for i in range(6):C('steel',x+s*.23,y+cos(i*pi/3)*r*.23,r*.927+sin(i*pi/3)*r*.23,.017,.024,Xaxis,n=8)
    save('vehicles','cargo_truck_wreck' if truck else 'soviet_sedan_wreck')
car(False);car(True)

def prop(name):save('props',name)
def loot(name):save('loot',name)
for j in range(5):
    count=4+j%2
    for i in range(count):
        x=(i+.5-count/2)*3.54/count;y=R(-.055,.055);z=.138+j*.209+R(-.014,.014)
        w=3.67/count;a=R(-.14,.14);rot=(R(-.11,.11),R(-.066,.066),a)
        S(random.choice(['burlap','tan','cloth','burlap']),x,y,z,w,.59,.276,rot,1)
        S('fatigue',x,y,z,w*1.03,.611,.026,rot,.45)
        for s in [-1,1]:
            S('burlap',x+s*w*.462,y+s*a*w*.46,z+.02,.115,.475,.124,rot,1)
prop('sandbag_wall')
for i in range(5):B('wood',0,0,.052+i*.106,1.08,.56,.102,.008)
for s in [-1,1]:
    for z in [.07,.47]:B('olive',0,s*.293,z,1.11,.042,.105,.006)
    for x in [-.5,.5]:B('iron',x,s*.31,.27,.112,.043,.54,.008)
    for x in [-.32,.32]:
        B('steel',x,0,.27,.046,.638,.557,.009)
        B('iron',x,s*.327,.415,.088,.032,.14,.006)
        B('steel',x,s*.35,.405,.055,.022,.076,.005)
    B('iron',s*.557,0,.3,.04,.235,.05,.009)
for i in range(11):B('ivory',R(-.187,.187),-.282,.3,.018,.01,R(.022,.076))
prop('military_crate')
S('green',0,0,.17,.76,.38,.35,sag=.7)
for s in [-1,1]:
    S('olive',0,s*.167,.16,.41,.13,.22,sag=.6)
    S('rubber',.23*s,0,.174,.054,.4,.36)
    L('cloth',(.23*s,0,.33),(0,0,.402),.019)
prop('duffel_bag')
for name,col in [('med_case','ivory'),('red_toolbox','red')]:
    B(col,0,0,.14,.48,.26,.27,.028)
    B('iron',0,0,.19,.484,.27,.022,.01)
    B('rubber',0,0,.316,.18,.04,.032,.01)
    for s in [-1,1]:
        B('iron',s*.08,0,.29,.03,.04,.05)
        B('steel',s*.156,-.14,.19,.044,.02,.08,.008)
    if col=='ivory':
        for w,h in [(.114,.038),(.038,.114)]:B('red',0,-.14,.106,w,.011,h)
    prop(name)
C('rust',0,0,.45,.295,.88,n=40)
for z in [.02,.29,.61,.89]:ring('iron',0,0,z,.297,.014)
C('ivory',0,0,.45,.297,.19,n=40)
C('iron',.185,0,.9,.047,.03)
prop('oil_barrel')
for x in [-.5,0,.5]:
    B('wood',x,0,.02,.138,.8,.036,.004)
    for y in [-.33,0,.33]:B('tan',x,y,.075,.132,.13,.086,.005)
for i in range(7):B('wood',i*.171-.513,0,.134,.15,.8,.035,.005)
prop('wooden_pallet')
B('stone',0,0,.43,2.4,.28,.86,.036)
B('stone',0,0,.13,2.4,.57,.26,.042)
for s in [-1,1]:
    B('stone',0,.149*s,.315,2.4,.15,.34,.02,(.47*s,0,0))
    for i in range(-4,5):B('yellow' if i%2 else 'black',.242*i,.143*s,.641,.212,.008,.204,0,(0,.42,0))
prop('concrete_barrier')
for name,col in [('electrical_cabinet','blue'),('military_safe','fatigue')]:
    B(col,0,0,.65,.82,.59,1.3,.019)
    B('black',0,-.298,.65,.76,.04,1.22,.012)
    B(col,0,-.325,.65,.724,.045,1.18,.014)
    if col=='blue':
        for j in range(8):B('black',0,-.35,.2+j*.034,.51,.015,.013)
        B('yellow',0,-.35,.95,.165,.009,.165,0,(0,.785,0))
        B('iron',0,-.36,.95,.025,.02,.1)
    else:
        C('steel',0,-.37,.7,.08,.06,Yaxis)
        ring('iron',0,-.427,.7,.164,.018,Yaxis)
        for i in range(3):L('steel',(0,-.42,.7),(.16*cos(i*2.094),-.42,.7+.16*sin(i*2.094)),.013)
    B('steel',-.28,-.38,.68,.038,.057,.16,.012)
    prop(name)
for i in range(3):
    z=.26+i*.42
    C('rust' if i==0 else 'iron',0,0,z,.166,5,Xaxis)
    for x in [-2.46,-1,1,2.46]:
        C('steel',x,0,z,.202,.084,Xaxis)
        for j in range(8):C('rust',x,.18*cos(j*pi/4),z+.18*sin(j*pi/4),.017,.12,Xaxis,n=6)
prop('industrial_pipes')
B('wood',0,0,.77,1.6,.78,.062,.015)
for x in [-.73,.73]:
    for y in [-.31,.31]:B('iron',x,y,.37,.056,.056,.74,.008)
for j in range(3):
    B('olive',.477,0,.23+.206*j,.46,.704,.2,.012)
    B('steel',.477,-.36,.23+.206*j,.166,.027,.02)
for j in range(9):B('ivory',-.35,0,.804+j*.003,.22,.3,.003,0,(0,0,R(-.22,.22)))
prop('office_desk')
C('wood',0,0,3.8,.18,7.6,top=.036)
for j in range(11):
    for i in range(9):
        a=i*2*pi/9+j;f=(1-j*.078)*R(.79,1.15);z=2+j*.53+R(-.15,.15)
        L('wood',(0,0,z),(.93*f*cos(a),.93*f*sin(a),z-.36),.04,.01,6)
        for k in range(4):
            q=a+R(-.23,.23)
            L(random.choice(['green','pine']),(k*.27*f*cos(q),k*.27*f*sin(q),z-.18*k),((k*.27+.64)*f*cos(q),(k*.27+.64)*f*sin(q),z-.18*k+R(-.28,.19)),.29*f,.036,7)
prop('pine_tree')
for name,col in [('ammo_box','olive'),('cash_bundle','green'),('ifak_medkit','red'),('tourniquet','black')]:
    if col in ['black','red']:S(col,0,0,.05,.176,.104,.1,sag=.6)
    else:B(col,0,0,.04,.175,.094,.08,.006)
    B('ivory',0,0,.05,.053,.108,.103,.005)
    if col=='red':
        for w,d in [(.049,.016),(.016,.049)]:B('red',0,0,.103,w,d,.003)
    if col=='black':C('steel',0,0,.112,.012,.16,Xaxis)
    loot(name)
B('black',0,0,.026,.29,.115,.052,.009)
B('gold',0,-.062,.006,.2,.013,.008)
for x in [-.082,0,.082]:
    ring('steel',x,0,.055,.036,.003)
    for j in range(9):B('iron',x+.019*cos(j*.698),.019*sin(j*.698),.056,.032,.009,.004,0,(0,0,j*.698+.4))
loot('gpu_card')
for i in range(-9,10):B('gold',0,i*.011,.006,.032,.01,.01,.002)
C('gold',0,0,.013,.026,.012)
C('glass',0,0,.02,.022,.003)
for a in [.55,2]:B('ivory',.009*cos(a),.009*sin(a),.023,.018,.002,.001,0,(0,0,a))
loot('gold_watch')
C('steel',0,0,.06,.062,.12)
C('red',0,0,.06,.063,.096)
for z in [.006,.114]:ring('iron',0,0,z,.062,.003)
loot('tushonka_can')
B('olive',0,0,.208,.346,.16,.416,.024)
for s in [-1,1]:
    B('fatigue',0,-.08,.21,.023,.013,.4,.005,(0,s*.7,0))
    B('iron',s*.084,0,.436,.027,.067,.067,.007)
B('olive',0,0,.475,.21,.07,.032,.01)
C('rubber',-.128,0,.428,.035,.033)
loot('fuel_can')
S('green',0,0,.055,.084,.084,.11)
C('iron',0,0,.115,.022,.032)
ring('steel',.032,0,.117,.022,.003,Yaxis)
loot('frag_grenade')
ring('steel',0,0,.004,.026,.003)
for a in [-.46,0,.44]:
    B('gold',.053*cos(a),.053*sin(a),.006,.068,.011,.005,0,(0,0,a))
    C('gold',.026*cos(a),.026*sin(a),.006,.014,.006)
loot('key_ring')

# Decorative game silhouettes
for i,name in enumerate(['ak74m','pm_makarov','mp5','m870']):
    small=i==1
    B('black',0,0,.24,.25,.068,.093,.013)
    B('iron',0,0,.29,.238,.063,.029,.012)
    B('rubber',-.069,0,.132,.066,.049,.153,.016,(0,.24,0))
    if not small:
        S('rubber' if i!=3 else 'wood',-.247,0,.227,.28,.066,.093,(0,-.116,0))
        B('rubber',-.378,0,.207,.031,.067,.133,.01)
        C('iron',.271,0,.258,.019,[.558,0,.28,.733][i],Xaxis,n=40)
        B('wood' if i==3 else 'black',.226,0,.216,.204,.082,.071,.016)
        for k in range(9):B('iron',.149+k*.019,0,.216,.009,.085,.074,.004)
        if i!=3:
            for k in range(6):B('iron',.058+.0017*k*k,0,.197-.03*k,.076,.043,.046,.006,(0,-.092*k,0))
            ring('black',0,0,.34,.036,.006,Xaxis)
            B('black',0,0,.304,.072,.062,.025,.005)
        if not i:
            group='gloves'
            for x,z in [(-.08,.14),(.21,.195)]:
                S('fatigue',x,.031,z,.112,.103,.101)
                for k in range(4):S('rubber',x-.037+k*.025,-.027,z,.024,.059,.077)
    save('weapons',name)
def soldier_assets(kind):
    global group
    is_boss=kind=='boss'
    is_guard=kind=='guard'
    sc=1.06 if is_boss else (1.02 if is_guard else 1.0)
    coat='fatigue' if is_boss else ('cloth' if is_guard else 'olive')
    pants='cloth' if is_boss else ('fatigue' if is_guard else 'cloth')
    vest='iron' if is_boss else ('black' if is_guard else 'tan')
    pouch='black' if is_boss else ('tan' if is_guard else 'olive')

    def box(m,x,y,z,w,d,h,r=0.0,rot=(0,0,0)):
        bm=bmesh.new();bmesh.ops.create_cube(bm,size=1.0)
        bmesh.ops.transform(bm,matrix=Matrix.Diagonal((w,d,h,1.0)),verts=bm.verts)
        if r>0:bmesh.ops.bevel(bm,geom=list(bm.edges),offset=min(r,min(w,d,h)*.4),segments=1,affect='EDGES')
        emit(bm,m,(x,y,z),rot,False,scale=sc)

    def ball(m,xyz,r):
        bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=8,v_segments=6,radius=r)
        emit(bm,m,xyz,(0,0,0),True,scale=sc)

    def cyl(m,x,y,z,r1,h,r2=None,n=10,rot=(0,0,0),smooth=True):
        bm=bmesh.new();r2v=r1 if r2 is None else r2
        r0,r1v,c0,c1=[],[],[],[]
        for i in range(n):
            ang=2*pi*i/n+pi/n;ca,sa=cos(ang),sin(ang)
            r0.append(bm.verts.new((ca*r1,sa*r1,-h*.5)));r1v.append(bm.verts.new((ca*r2v,sa*r2v,h*.5)))
            c0.append(bm.verts.new((ca*r1,sa*r1,-h*.5)));c1.append(bm.verts.new((ca*r2v,sa*r2v,h*.5)))
        for i in range(n):j=(i+1)%n;bm.faces.new([r0[i],r0[j],r1v[j],r1v[i]])
        f0=bm.faces.new(c0[::-1]);f1=bm.faces.new(c1)
        emit(bm,m,(x,y,z),rot,smooth,(f0,f1),scale=sc)

    def limb(m,p0,p1,r0x,r0y,r1x=None,r1y=None,n=8):
        if r1x is None:r1x=r0x
        if r1y is None:r1y=r0y
        a,bv=Vector(p0),Vector(p1);vec=bv-a;ln=vec.length
        bm=bmesh.new();r0,r1,c0,c1=[],[],[],[]
        for i in range(n):
            ang=2*pi*i/n+pi/n;ca,sa=cos(ang),sin(ang)
            r0.append(bm.verts.new((ca*r0x,sa*r0y,-ln*.5)));r1.append(bm.verts.new((ca*r1x,sa*r1y,ln*.5)))
            c0.append(bm.verts.new((ca*r0x,sa*r0y,-ln*.5)));c1.append(bm.verts.new((ca*r1x,sa*r1y,ln*.5)))
        for i in range(n):j=(i+1)%n;bm.faces.new([r0[i],r0[j],r1[j],r1[i]])
        f0=bm.faces.new(c0[::-1]);f1=bm.faces.new(c1)
        emit(bm,m,(a+bv)*.5,vec.to_track_quat('Z','Y').to_matrix(),True,(f0,f1),scale=sc)

    def loft(m,sections,n=10,smooth=True):
        bm=bmesh.new();rings=[]
        for z,rx,ry,yoff in sections:
            ring=[]
            for i in range(n):ang=2*pi*i/n+pi/n;ring.append(bm.verts.new((cos(ang)*rx,sin(ang)*ry+yoff,z)))
            rings.append(ring)
        for k in range(len(rings)-1):
            r0,r1=rings[k],rings[k+1]
            for i in range(n):j=(i+1)%n;bm.faces.new([r0[i],r0[j],r1[j],r1[i]])
        c0=[bm.verts.new(v.co) for v in rings[0]];c1=[bm.verts.new(v.co) for v in rings[-1]]
        f0=bm.faces.new(c0[::-1]);f1=bm.faces.new(c1)
        emit(bm,m,(0,0,0),(0,0,0),smooth,(f0,f1),scale=sc)

    group='shell'
    loft(pants,[(0.81,0.165,0.110,0.0),(0.92,0.192,0.130,0.0),(0.98,0.184,0.125,0.0)],n=10)
    loft(coat,[(0.89,0.196,0.134,0.0),(0.96,0.186,0.128,0.0),(1.13,0.190,0.130,-0.005),(1.31,0.234,0.142,-0.010),(1.42,0.246,0.134,-0.015),(1.48,0.152,0.110,-0.015)],n=10)
    loft('black' if is_guard or is_boss else 'fatigue',[(1.42,0.102,0.094,-0.016),(1.50,0.080,0.080,-0.020),(1.57,0.078,0.078,-0.022)],n=8)
    cyl(coat,0,-0.018,1.48,0.115,0.055,r2=0.122,n=10,smooth=False)

    box('black',0,-0.005,0.945,0.395,0.28,0.060,r=0.012)
    box('iron',0,-0.148,0.945,0.072,0.024,0.052,r=0.006)
    for s in (-1,1):box(pouch,s*0.208,0.01,0.925,0.058,0.11,0.115,r=0.01)
    if is_boss or is_guard:
        box(vest,0,-0.145,0.855,0.175,0.032,0.115,r=0.014,rot=(-0.10,0,0))
        if is_boss:box('rust',0,-0.158,0.835,0.14,0.018,0.032,r=0.004,rot=(-0.10,0,0))

    wv=0.37 if is_boss else (0.34 if is_guard else 0.32)
    dv=0.30 if is_boss else 0.28
    box(vest,0,-0.012,1.245,wv,dv,0.32,r=0.024)
    if is_boss or is_guard:
        for sy in (-1,1):box('black' if is_boss else 'fatigue',0,sy*0.150,1.255,wv*0.80,0.032,0.27,r=0.014)
    for s in (-1,1):
        box(vest,s*0.125,-0.012,1.425,0.074,0.195,0.036,r=0.008)
        if is_boss:
            box('iron',s*0.252,-0.015,1.395,0.095,0.180,0.140,r=0.02,rot=(0,-s*0.25,0))
            box('rust',s*0.278,-0.015,1.395,0.048,0.150,0.046,r=0.006,rot=(0,-s*0.25,0))

    for i in (-1,0,1):
        box(pouch,i*0.086,-0.168,1.155,0.072,0.048,0.130,r=0.008)
        box('black',i*0.086,-0.175,1.198,0.070,0.042,0.028,r=0.004)
    box(pouch,-0.068,-0.164,1.315,0.128,0.038,0.078,r=0.008)
    box('black',0.120,-0.154,1.345,0.052,0.042,0.098,r=0.006)
    cyl('iron',0.135,-0.160,1.448,0.005,0.13,n=6)

    if is_boss:
        cyl('iron',0,-0.02,1.48,0.145,0.082,r2=0.156,n=10,smooth=False)
        box('rust',0,-0.154,1.475,0.16,0.034,0.044,r=0.006)

    pack='iron' if is_boss else ('fatigue' if is_guard else 'burlap')
    box(pack,0,0.184,1.235,0.285,0.148,0.345,r=0.026)
    box('black',0,0.258,1.215,0.23,0.032,0.185,r=0.01)
    if not is_boss and not is_guard:
        cyl('olive',0,0.205,1.428,0.058,0.30,n=10,rot=(0,pi/2,0))
        for sx in (-0.085,0.085):cyl('black',sx,0.205,1.428,0.061,0.018,n=10,rot=(0,pi/2,0))
    elif is_boss:
        for s in (-1,1):
            cyl('rust',s*0.080,0.242,1.245,0.052,0.32,n=10)
            cyl('iron',s*0.080,0.242,1.422,0.024,0.045,n=8)

    hz=1.52
    loft('black' if is_guard or is_boss else 'fatigue',[(hz+0.00,0.082,0.092,-0.022),(hz+0.07,0.096,0.110,-0.030),(hz+0.15,0.102,0.116,-0.024),(hz+0.23,0.092,0.104,-0.020),(hz+0.275,0.056,0.066,-0.018)],n=10)

    if is_boss:
        loft('iron',[(hz+0.12,0.130,0.138,-0.022),(hz+0.20,0.136,0.144,-0.022),(hz+0.27,0.118,0.126,-0.020),(hz+0.32,0.070,0.076,-0.018)],n=12)
        box('iron',0,-0.150,hz+0.115,0.218,0.062,0.158,r=0.016)
        box('rust',0,-0.162,hz+0.175,0.208,0.034,0.032,r=0.006)
        box('glass',0,-0.180,hz+0.128,0.148,0.014,0.026,r=0.003)
        box('black',0,-0.176,hz+0.065,0.088,0.024,0.048,r=0.006)
        for s in (-1,1):
            cyl('steel',s*0.114,-0.115,hz+0.14,0.014,0.024,n=6,rot=(0,pi/2,0))
            cyl('iron',s*0.124,-0.022,hz+0.13,0.044,0.042,n=8,rot=(0,pi/2,0))
        cyl('iron',-0.138,-0.02,hz+0.26,0.008,0.16,n=6)
    elif is_guard:
        loft('fatigue',[(hz+0.14,0.120,0.130,-0.022),(hz+0.21,0.124,0.134,-0.022),(hz+0.275,0.102,0.110,-0.020),(hz+0.315,0.056,0.062,-0.018)],n=12)
        box('iron',0,-0.154,hz+0.21,0.052,0.026,0.054,r=0.006)
        box('black',0,-0.134,hz+0.142,0.162,0.034,0.054,r=0.008)
        box('glass',0,-0.150,hz+0.142,0.142,0.014,0.038,r=0.004)
        box('iron',0,-0.136,hz+0.072,0.118,0.036,0.068,r=0.012)
        for s in (-1,1):cyl('black',s*0.114,-0.022,hz+0.115,0.042,0.038,n=8,rot=(0,pi/2,0))
    else:
        loft('cloth',[(hz+0.16,0.112,0.122,-0.020),(hz+0.24,0.108,0.118,-0.018),(hz+0.295,0.074,0.080,-0.016)],n=10)
        box('cloth',0,-0.154,hz+0.172,0.172,0.084,0.018,r=0.005,rot=(0.14,0,0))
        box('black',0,-0.136,hz+0.205,0.154,0.034,0.048,r=0.008)
        box('glass',0,-0.152,hz+0.205,0.132,0.012,0.034,r=0.004)
        box('tan',0,-0.122,hz+0.136,0.126,0.024,0.042,r=0.006)
        for sx in (-0.032,0.032):box('black',sx,-0.133,hz+0.138,0.028,0.012,0.014,r=0.002)
        box('olive',0,-0.130,hz+0.076,0.145,0.044,0.082,r=0.014)
        cyl('black',-0.108,-0.02,hz+0.11,0.034,0.030,n=8,rot=(0,pi/2,0))

    for s in (-1,1):
        group='legL' if s<0 else 'legR'
        x=s*0.118
        limb(pants,(x,-0.005,0.93),(x,-0.012,0.52),0.106,0.108,0.082,0.086,n=8)
        limb(pants,(x,-0.012,0.52),(x,0.012,0.20),0.080,0.084,0.066,0.070,n=8)
        box(pants,x+s*0.088,-0.01,0.69,0.040,0.118,0.148,r=0.008)
        if (is_guard or is_boss) and s<0:box('black',x-0.098,-0.01,0.72,0.052,0.100,0.158,r=0.01)
        box('iron' if is_boss or is_guard else 'black',x,-0.094,0.51,0.114,0.048,0.122,r=0.015)
        cyl('black',x,-0.012,0.51,0.086,0.032,n=8)
        cyl('black',x,0.010,0.145,0.072,0.155,r2=0.074,n=8)
        box('black',x,-0.055,0.065,0.120,0.228,0.094,r=0.022)
        box('black',x,-0.058,0.018,0.130,0.244,0.036,r=0.008)

    for s in (-1,1):
        group='armL' if s<0 else 'armR'
        in_sh=(s*0.215,-0.015,1.39)
        el=(-0.285,-0.145,1.19) if s<0 else (0.275,-0.205,1.21)
        wr=(-0.035,-0.345,1.225) if s<0 else (0.098,-0.545,1.265)
        ball(coat,in_sh,0.078)
        limb(coat,in_sh,el,0.084,0.086,0.068,0.070,n=8)
        ball(coat,el,0.068)
        limb(coat,el,wr,0.066,0.068,0.050,0.052,n=8)
        box('black' if not is_boss else 'iron',el[0],el[1]+0.045,el[2],0.088,0.050,0.092,r=0.012)
        if is_boss:
            mf=((el[0]+wr[0])*.5,(el[1]+wr[1])*.5,(el[2]+wr[2])*.5)
            box('iron',mf[0]+s*0.025,mf[1],mf[2],0.050,0.100,0.115,r=0.01)
        box('black',wr[0],wr[1]-0.020,wr[2],0.074,0.092,0.070,r=0.016)
    group='shell'

for kind,fname in [('scav','scav_tactical'),('guard','guard_tactical'),('boss','boss_foreman')]:
    soldier_assets(kind)
    save('characters',fname)
series=Path(__file__).with_name('series17.py')
exec(compile(series.read_text(encoding="utf-8-sig"),str(series),'exec'))
files=sorted(root.glob('*/*.glb'))
assert len(files)>=40
(root/'sizes.txt').write_text('Bytes    Asset\n'+''.join(f'{p.stat().st_size:8d} {p.relative_to(root).as_posix()}\n' for p in files))





