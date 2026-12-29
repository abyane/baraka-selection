"""Studio 3D des pubs Baraka Selection (Blender/Cycles, unites = cm).
Chaque scene (scenes/<id>.py) importe ce module, pose ses objets, definit camera(t) et anime(t), puis appelle rendre().
Usage : python3 pubs/scenes/<id>.py <largeur> <hauteur> <echantillons> <dossier> "<expression python des images>"
TRANCHE=k/n ne calcule qu'une image sur n (pour partager le travail entre machines). Les images deja faites sont gardees."""
import bpy,math,sys,os,time
import numpy as np
from mathutils import Vector
ICI=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
def lier(o): sc.collection.objects.link(o);return o
def ez(x): x=min(max(x,0),1);return x*x*x*(x*(6*x-15)+10)
def mel(a,b,u): return [p+(q-p)*u for p,q in zip(a,b)]
# ---- materiaux
def mat(n,couleur=None,rug=None,metal=0):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF']
    if couleur: b.inputs['Base Color'].default_value=(*couleur,1)
    if rug is not None: b.inputs['Roughness'].default_value=rug
    b.inputs['Metallic'].default_value=metal
    return m,m.node_tree.nodes,m.node_tree.links,b
def bruit(n,l,ech,detail=8,rug=.6,coord='Object',mapping=None,dist=0):
    tc=n.new('ShaderNodeTexCoord');no=n.new('ShaderNodeTexNoise')
    no.inputs['Scale'].default_value=ech;no.inputs['Detail'].default_value=detail;no.inputs['Roughness'].default_value=rug;no.inputs['Distortion'].default_value=dist
    s=tc.outputs[coord]
    if mapping: mp=n.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=mapping;l.new(s,mp.inputs[0]);s=mp.outputs[0]
    l.new(s,no.inputs['Vector']);return no
def rampe(n,l,src,*pts):
    cr=n.new('ShaderNodeValToRGB');e=cr.color_ramp.elements
    while len(e)<len(pts): e.new(.5)
    for i,(p,c) in enumerate(pts): e[i].position=p;e[i].color=(*c,1)
    l.new(src,cr.inputs[0]);return cr
def relief(n,l,b,src,force,dist):
    bp=n.new('ShaderNodeBump');bp.inputs['Strength'].default_value=force;bp.inputs['Distance'].default_value=dist
    l.new(src,bp.inputs['Height']);l.new(bp.outputs[0],b.inputs['Normal']);return bp
def enduit(nom='enduit',c1=(.0045,.046,.034),c2=(.012,.098,.072),rug=.55,ech=.16):
    m,n,l,b=mat(nom,rug=rug);no=bruit(n,l,ech,8,.62)
    l.new(rampe(n,l,no.outputs[0],(.3,c1),(.72,c2)).outputs[0],b.inputs['Base Color'])
    relief(n,l,b,bruit(n,l,ech*20,10,.7).outputs[0],.35,.06);return m
def laiton(rug=.24,c=(.83,.53,.17)):
    m,n,l,b=mat('laiton',c,rug,1);no=bruit(n,l,1.3,6,.6)
    mr=n.new('ShaderNodeMapRange');mr.inputs['To Min'].default_value=rug*.6;mr.inputs['To Max'].default_value=rug*1.6;l.new(no.outputs[0],mr.inputs[0]);l.new(mr.outputs[0],b.inputs['Roughness'])
    relief(n,l,b,bruit(n,l,9,4,.5).outputs[0],.06,.02);return m
def bois(c1=(.115,.034,.010),c2=(.33,.125,.036),c3=(.52,.235,.078),ech=2.2,axe=(1,1,.12)):
    m,n,l,b=mat('bois',rug=.38);no=bruit(n,l,ech,7,.6,mapping=axe,dist=1.1)
    l.new(rampe(n,l,no.outputs[0],(.33,c1),(.5,c2),(.68,c3)).outputs[0],b.inputs['Base Color'])
    b.inputs['Coat Weight'].default_value=.3;b.inputs['Coat Roughness'].default_value=.2;relief(n,l,b,no.outputs[0],.12,.02);return m
# ---- formes
def maille(nom,v,f,m,lisse=True):
    me=bpy.data.meshes.new(nom);me.from_pydata([tuple(map(float,p)) for p in v],[],f);me.update();me.materials.append(m)
    if lisse:
        for p in me.polygons:p.use_smooth=True
    return lier(bpy.data.objects.new(nom,me))
def tour(prof,m,nom='tour',seg=96,cote=None,lisse=True):
    """solide de revolution ; prof=[(rayon,z)...] ; cote(angle)->facteur de rayon"""
    k_=cote or (lambda a:1);an=[2*math.pi*k/seg for k in range(seg)]
    v=[(r*k_(a)*math.cos(a),r*k_(a)*math.sin(a),z) for r,z in prof for a in an]
    f=[(i*seg+k,i*seg+(k+1)%seg,(i+1)*seg+(k+1)%seg,(i+1)*seg+k) for i in range(len(prof)-1) for k in range(seg)]
    return maille(nom,v,f,m,lisse)
def fil(pts,r,m,ferme=False,nom='fil',res=3):
    cu=bpy.data.curves.new(nom,'CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=res
    sp=cu.splines.new('POLY');sp.points.add(len(pts)-1);sp.use_cyclic_u=ferme
    for i,p in enumerate(pts):sp.points[i].co=(*map(float,p),1)
    cu.materials.append(m);return lier(bpy.data.objects.new(nom,cu))
def bloc(dim,pos,m,biseau=.1,nom='bloc',rz=0):
    x,y,z=[d/2 for d in dim];v=[(a*x,b*y,c*z) for a in(-1,1) for b in(-1,1) for c in(-1,1)]
    o=maille(nom,v,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],m,False);o.location=pos;o.rotation_euler=(0,0,rz)
    if biseau: b=o.modifiers.new('b','BEVEL');b.width=biseau;b.segments=3
    return o
def sol(m,taille=400,z=0):
    s=taille/2;return maille('sol',[(-s,-s,z),(s,-s,z),(s,s,z),(-s,s,z)],[(0,1,2,3)],m,False)
# ---- lumieres
def soleil(dirv,energie,couleur=(1,.80,.55),angle=1.7,moucharabieh=None,dist=26):
    """dirv : vers le soleil. moucharabieh=(taille, rotation) pose l'ombre en etoiles."""
    s=bpy.data.lights.new('soleil','SUN');s.energy=energie;s.angle=math.radians(angle);s.color=couleur
    o=lier(bpy.data.objects.new('soleil',s));L=Vector(dirv).normalized();o.rotation_euler=L.to_track_quat('Z','Y').to_euler();g=None
    if moucharabieh:
        t,r=moucharabieh;bpy.ops.mesh.primitive_plane_add(size=1);g=bpy.context.object;g.location=L*dist;g.rotation_euler=(0,0,r);g.scale=(t,t,1)
        gm,n,l,b=mat('gobo',(0,0,0));im=n.new('ShaderNodeTexImage');im.image=bpy.data.images.load(ICI+'/gobo.png')
        tr=n.new('ShaderNodeBsdfTransparent');mx=n.new('ShaderNodeMixShader')
        l.new(im.outputs['Color'],mx.inputs[0]);l.new(b.outputs[0],mx.inputs[1]);l.new(tr.outputs[0],mx.inputs[2]);l.new(mx.outputs[0],n['Material Output'].inputs[0])
        g.data.materials.append(gm);g.visible_camera=g.visible_glossy=g.visible_diffuse=False
    return s,o,g,L
def panneau(pos,vers,energie,taille,couleur=(1,1,1)):
    a=bpy.data.lights.new('panneau','AREA');a.energy=energie;a.size=taille;a.color=couleur
    o=lier(bpy.data.objects.new('panneau',a));o.location=pos;o.rotation_euler=(Vector(pos)-Vector(vers)).to_track_quat('Z','Y').to_euler();return a,o
def monde(c,force):
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;b=w.node_tree.nodes['Background'];b.inputs[0].default_value=(*c,1);b.inputs[1].default_value=force
# ---- camera et rendu
cam=bpy.data.cameras.new('c');co=lier(bpy.data.objects.new('c',cam));sc.camera=co
cam.sensor_fit='VERTICAL';cam.sensor_height=100;cam.dof.use_dof=True;cam.clip_end=5000
def viser(x,y,z,az,el,dist,haut,flou,decal=0):
    """cible, azimut/elevation en degres, distance, hauteur vue a la cible, diametre d'ouverture (flou)"""
    a,e=math.radians(az),math.radians(el);d=Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)))
    co.location=Vector((x,y,z))+d*dist;co.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    cam.lens=100*dist/haut;cam.dof.focus_distance=dist-decal;cam.dof.aperture_fstop=cam.lens/1000/max(flou,.001)
def rendre(camera,anime=None,ev=0,rebonds=2,contraste='AgX - High Contrast'):
    """camera(t) -> arguments de viser (dist et haut en valeurs directes)"""
    W,H,SPP,OUT=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),sys.argv[4];FR=eval(sys.argv[5]);k,n=map(int,os.environ.get('TRANCHE','0/1').split('/'));FR=FR[k::n];os.makedirs(OUT,exist_ok=True)
    sc.render.engine='CYCLES';cy=sc.cycles;cy.samples=SPP;cy.use_denoising=True;cy.denoiser='OPENIMAGEDENOISE';cy.use_adaptive_sampling=True;cy.adaptive_threshold=.03
    cy.max_bounces=rebonds+1;cy.diffuse_bounces=rebonds;cy.glossy_bounces=2;cy.transmission_bounces=2;cy.transparent_max_bounces=12;cy.caustics_reflective=cy.caustics_refractive=False;cy.sample_clamp_indirect=4
    sc.render.use_persistent_data=True;sc.render.resolution_x=W;sc.render.resolution_y=H;sc.view_settings.view_transform='AgX';sc.view_settings.look=contraste
    sc.view_settings.exposure=ev;sc.render.image_settings.file_format='PNG';sc.render.image_settings.compression=15
    for f in FR:
        p=f"{OUT}/{f:04d}.png"
        if os.path.exists(p): continue
        t0=time.time();viser(*camera(f/24))
        if anime: anime(f/24)
        sc.render.filepath=p;bpy.ops.render.render(write_still=True);print('IMAGE',f,round(time.time()-t0,1),flush=True)
