import bpy,math,random,os
from mathutils import Vector
from math import sin,cos,pi
b=bpy;b.ops.wm.read_factory_settings(use_empty=True);sc=b.context.scene;r=random.Random(8)
def mat(n,c,rough=.5,noise=120,grain=.08,stretch=None):
 m=b.data.materials.new(n);m.diffuse_color=(*c,1);m.use_nodes=True;nt=m.node_tree;bs=nt.nodes.get('Principled BSDF');bs.inputs['Roughness'].default_value=rough;t=nt.nodes.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=noise;t.inputs['Detail'].default_value=3
 if stretch:
  uv=nt.nodes.new('ShaderNodeTexCoord');v=nt.nodes.new('ShaderNodeVectorMath');v.operation='MULTIPLY';v.inputs[1].default_value=stretch;nt.links.new(uv.outputs['Object'],v.inputs[0]);nt.links.new(v.outputs[0],t.inputs['Vector'])
 ramp=nt.nodes.new('ShaderNodeValToRGB');a,z=ramp.color_ramp.elements;a.position=.22;z.position=.79;a.color=(*(k*.73 for k in c),1);z.color=(*(min(1,k*1.17) for k in c),1);nt.links.new(t.outputs['Fac'],ramp.inputs[0]);nt.links.new(ramp.outputs[0],bs.inputs['Base Color']);bu=nt.nodes.new('ShaderNodeBump');bu.inputs['Strength'].default_value=grain;bu.inputs['Distance'].default_value=.012;nt.links.new(t.outputs['Fac'],bu.inputs['Height']);nt.links.new(bu.outputs[0],bs.inputs['Normal']);return m
wood=mat('smoked oak',(.13,.081,.052),.54,2,.26,(.48,22,5));wall=mat('lime plaster',(.43,.39,.32),.92,140,.12);wax=mat('beeswax',(.88,.76,.57),.34,34,.055);wax.node_tree.nodes['Principled BSDF'].inputs['Subsurface Weight'].default_value=.16; glaze=mat('speckled stoneware',(.35,.34,.27),.29,250,.22);dark=mat('charred cotton',(.017,.012,.009));metal=mat('antique brass',(.29,.185,.071),.38);metal.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=.77

def cube(n,loc,s,m):
 b.ops.mesh.primitive_cube_add(size=1,location=loc);o=b.context.object;o.name=n;o.dimensions=s;o.data.materials.append(m);return o
cube('Oak table',(0,0,-.1),(25,25,.2),wood);cube('Plaster wall',(0,2.6,4),(25,.16,8),wall)
def shape(n,x,y,profile,m,wobble=0):
 verts=[];faces=[];N=120
 for j,(rad,h) in enumerate(profile):
  for i in range(N):
   a=2*pi*i/N;verts.append((x+rad*cos(a),y+rad*sin(a),h+wobble*(.66*sin(3*a+.3)+.34*cos(5*a))*min(1,h*6)*min(1,rad*4)))
 for j in range(len(profile)-1):
  for i in range(N):
   k=j*N+i;l=j*N+(i+1)%N;faces.append((k,l,l+N,k+N))
 me=b.data.meshes.new(n);me.from_pydata(verts,[],faces);o=b.data.objects.new(n,me);sc.collection.objects.link(o);me.materials.append(m)
 for f in me.polygons:f.use_smooth=True
 return o
shape('Thrown tapering vase',.67,.45,[(.005,.005),(.24,.005),(.29,.03),(.33,.13),(.39,.37),(.41,.58),(.395,.69),(.36,.78),(.285,.85),(.185,.91),(.15,.97),(.145,1.07),(.15,1.09),(.139,1.10),(.12,1.085),(.12,.98),(.10,.93)],glaze,.003)
stem=mat('dry willow',(.16,.087,.043),.8);bud=mat('willow seed velvet',(.52,.46,.35),.88,100,.2)
def rod(a,c,rad,m):
 d=Vector(c)-Vector(a);b.ops.mesh.primitive_cone_add(vertices=10,radius1=rad,radius2=rad*.72,depth=d.length,location=(Vector(a)+Vector(c))/2);o=b.context.object;o.rotation_euler=d.to_track_quat('Z','Y').to_euler();o.data.materials.append(m)
for k in range(5):
 dx,dy=r.uniform(-.56,.5),r.uniform(-.32,.31);H=r.uniform(1.62,2.05);p=(.67,.45,.95)
 for j in range(1,6):
  t=j/5;q=(.67+dx*t**1.4,.45+dy*t,.95+(H-.95)*t);rod(p,q,.009*(1.1-.5*t),stem)
  if j>=2:
   a=(q[0]+(-1)**j*.065,q[1]+.03,q[2]+.095);rod(q,a,.004,stem);b.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=1,location=a);o=b.context.object;o.scale=(.018,.017,.036);o.rotation_euler.y=(-1)**j*.45;o.data.materials.append(bud)
  p=q
x,y=-.49,-.23;shape('Brass saucer',x,y,[(.001,.012),(.27,.012),(.34,.024),(.38,.054),(.379,.065),(.365,.071),(.32,.049),(.26,.035),(.001,.035)],metal);shape('Hand poured candle',x,y,[(.001,.036),(.218,.036),(.226,.05),(.225,.61),(.224,.672),(.219,.683),(.209,.685),(.184,.675),(.13,.649),(.09,.631),(.015,.629),(.001,.629)],wax,.011);rod((x,y,.623),(x+.012,y,.678),.006,dark)
f=mat('flame',(.99,.51,.10));bs=f.node_tree.nodes['Principled BSDF'];bs.inputs['Emission Color'].default_value=(1,.51,.13,1);bs.inputs['Emission Strength'].default_value=4.8;shape('Flame',x+.011,y,[(.001,.674),(.022,.686),(.038,.714),(.035,.75),(.023,.796),(.012,.843),(.001,.894)],f)
def light(n,kind,loc,power,color,size,target=(0,0,.7)):
 d=b.data.lights.new(n,kind);d.energy=power;d.color=color;o=b.data.objects.new(n,d);sc.collection.objects.link(o);o.location=loc
 if kind=='AREA':d.shape='RECTANGLE';d.size=size;d.size_y=size*1.6;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
 else:d.shadow_soft_size=size
light('north window','AREA',(-3,-1,3.5),380,(1,.91,.79),1.9);light('bounce','AREA',(3,-1,2),54,(.8,.87,1),2.8);light('flame glow','POINT',(x,y,.84),2.1,(1,.42,.11),.045)

# Scene variations, all assets made procedurally in this file.
idx=int(os.environ['EL_INDEX']);group=os.environ['EL_GROUP'];r.seed(82+idx)
fl=b.data.objects['Flame'];
for v in fl.data.vertices:v.co.x+=.018*((v.co.z-.674)/.22)**2
if group in ['writing','flowers']:
 for o in list(sc.objects):
  if o.name in ['Flame','Hand poured candle','Brass saucer','flame glow'] or (o.type=='MESH' and any(m==dark for m in o.data.materials)):o.hide_render=True
if group=='writing':
 pap=mat('Warm rag paper',(.81,.76,.64),.94,160,.13);cover=mat('Book linen',(.22,.29,.23),.88,180,.17)
 def slab(n,loc,dim,m,ang):
  o=cube(n,loc,dim,m);o.rotation_euler.z=ang;return o
 a=.1+(idx%4)*.07;slab('Cloth cover',(-.46,-.28,.032),(1.04,.72,.062),cover,a);slab('Text block',(-.46,-.28,.083),(.99,.67,.055),pap,a);slab('Cover board',(-.46,-.28,.126),(1.04,.72,.033),cover,a);slab('Unmarked folded note',(-.49,-.29,.152),(.61,.43,.011),pap,-.12);rod((-.8,-.55,.168),(-.13,-.44,.168),.016,wood)
if group in ['flowers','tribute']:
 pet=mat('Silk white petals',(.84,.82,.72),.48,140,.1);heart=mat('Ochre flower centre',(.49,.34,.13),.73)
 for j in range(4):
  ang=j*2.3+idx*.4;xx=.66+.28*cos(ang);yy=.45+.24*sin(ang);zz=1.24+.12*(j%3);rod((.67,.45,.99),(xx,yy,zz),.009,stem)
  for k in range(7):
   phi=k*2*pi/7;pt=(xx+.049*cos(phi),yy+.049*sin(phi),zz+.016*sin(phi));b.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=1,location=pt);o=b.context.object;o.scale=(.065,.034,.016);o.rotation_euler=(.29,-.27,phi);o.data.materials.append(pet)
  b.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=.024,location=(xx,yy,zz+.017));b.context.object.data.materials.append(heart)
if group=='vigil':
 for j in range(1+idx%3):
  for key in ['Flame','Hand poured candle','Brass saucer']:
   o=b.data.objects[key].copy();sc.collection.objects.link(o);o.location=(.14-.57*j,.84+.13*j,.005);o.scale=(.82,.82,.74+.13*j)
camx=[.3,1.9,-1.3,1.2,-1.8][idx%5];target=(.12,0,.74) if group!='flowers' else (.55,.38,1.0);camz=(2.7+.3*(idx%3)) if group=='writing' else 1.75+.17*(idx%4);b.ops.object.camera_add(location=(camx,-4.9,camz));o=b.context.object;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();sc.camera=o;o.data.lens=59+(idx%3)*2;o.data.dof.use_dof=True;o.data.dof.focus_distance=(Vector((x,y,.64))-o.location).length;o.data.dof.aperture_fstop=4.8
sc.world=b.data.worlds.new('Warm ambient');sc.world.color=(.15,.15,.15);sc.render.engine='CYCLES';sc.cycles.samples=26;sc.cycles.use_denoising=False;sc.render.resolution_x=1200;sc.render.resolution_y=800;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='JPEG';sc.render.image_settings.quality=93;sc.render.filepath=os.environ['EL_OUTPUT'];b.ops.render.render(write_still=True)
