import sys,os;sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from studio import *
# brule-encens en bois : la braise rougeoie, la cendre tombe dans la coupelle, la fumee monte en volutes
nz=bois((.055,.016,.006),(.17,.055,.018),(.32,.125,.040),.55,(1,1,.25));or_=laiton(.24)
okt=lambda a:math.cos(math.pi/8)/math.cos(((a)%(math.pi/4))-math.pi/8)
def octo(prof,m,**k): return tour([(r/math.cos(math.pi/8),z) for r,z in prof],m,cote=okt,seg=128,lisse=False,**k)
# coupe octogonale, rebord mouluré, filets de laiton, fond de laiton pour les cendres
octo([(0,1.0),(6.4,1.0),(7.0,1.25),(7.5,1.9),(7.9,2.9),(8.6,3.7),(9.0,4.0),(9.0,4.6),(8.75,4.85),(8.1,4.85),(7.9,4.65),(7.6,3.6),(7.2,2.75),(0,2.6)],nz)
octo([(9.03,4.18),(9.10,4.24),(9.10,4.36),(9.03,4.42)],or_);octo([(8.72,4.86),(8.68,4.91),(8.24,4.91),(8.20,4.86)],or_)
for k in range(8):
    a=math.pi/4*k;p=tour([(0,1.3),(.8,1.3),(1.0,.9),(.75,.45),(.5,.25),(.62,0),(0,0)],or_,seg=32);p.location=(6.2*math.cos(a),6.2*math.sin(a),0)
f=tour([(0,2.78),(5.9,2.78),(6.5,3.0),(6.75,3.35),(6.85,3.36),(6.8,3.2),(6.5,2.85)],or_,seg=128)
def etoile(r,q=.765): return [((r if k%2==0 else r*q)*math.cos(k*math.pi/8),(r if k%2==0 else r*q)*math.sin(k*math.pi/8)) for k in range(16)]
for r,g in[(5.4,.10),(4.6,.05),(2.6,.07)]: fil([(x,y,2.8) for x,y in etoile(r)],g,or_,True)
# clous de laiton sur les huit faces
for k in range(8):
    a=math.pi/4*k+math.pi/8
    for s in(-1.9,0,1.9):
        o=tour([(0,.22),(.16,.17),(.26,0),(0,0)],or_,seg=20);r=8.32;o.location=(r*math.cos(a)-s*math.sin(a),r*math.sin(a)+s*math.cos(a),3.32);o.rotation_euler=(0,math.radians(118),a)
# support central et baton incline au-dessus de la coupe
sup=tour([(0,2.7),(1.7,2.7),(1.75,2.95),(1.1,3.2),(.7,3.7),(.95,4.2),(.95,4.5),(.55,4.8),(.2,4.85),(0,4.6)],or_,seg=64);sup.location=(-3.6,0,0)
P0=Vector((-3.6,0,4.5));D=Vector((.36,-.05,1)).normalized();LB=17.5;TIP=P0+D*LB
enc,n,l,b=mat('encens',(.060,.030,.016),.95);relief(n,l,b,bruit(n,l,30,6,.7).outputs[0],.6,.03)
bam,*_=mat('bambou',(.55,.36,.17),.6)
fil([P0,P0+D*3.2],.075,bam);fil([P0+D*(3.0+x) for x in np.linspace(0,LB-3.0,40)],.16,enc,res=6)
br,n,l,b=mat('braise');e=n.new('ShaderNodeEmission');no=bruit(n,l,7,6,.7);l.new(rampe(n,l,no.outputs[0],(.30,(.30,.012,.002)),(.52,(1,.13,.012)),(.72,(1,.42,.09))).outputs[0],e.inputs[0]);l.new(e.outputs[0],n['Material Output'].inputs[0])
def bout(x0,x1,r0,r1,m,cr=0,nom='bout'):
    o=tour([(0,x0),(r0,x0)]+[(r0+(r1-r0)*u+.012*math.sin(19*u),x0+(x1-x0)*u) for u in np.linspace(.05,.93,14)]+[(r1*.6,x1),(0,x1+.02)],m,seg=32);o.rotation_euler=D.to_track_quat('Z','Y').to_euler();o.location=TIP;return o
bout(-.02,.42,.165,.15,br)
cen,n,l,b=mat('cendre',(.30,.285,.27),1);relief(n,l,b,bruit(n,l,14,8,.75).outputs[0],1,.05)
c1=bout(.40,.78,.150,.115,cen)
c2=bout(.78,1.75,.128,.095,cen);c2_0=c2.location.copy();c2_r=c2.rotation_euler.copy()
feu=bpy.data.lights.new('feu','POINT');feu.color=(1,.28,.06);feu.shadow_soft_size=.3;fo=lier(bpy.data.objects.new('feu',feu));fo.location=TIP+Vector((-.1,-.9,.3))
# miettes de cendre deja dans la coupe et celles qui tombent
rng=np.random.default_rng(8)
def miette(L_,r): return tour([(0,-L_/2),(r*.8,-L_/2)]+[(r*(1+.12*math.sin(9*u+L_*5)),-L_/2+L_*u) for u in np.linspace(.1,.9,7)]+[(r*.7,L_/2),(0,L_/2)],cen,seg=14)
SOL=2.95;CX,CY=TIP.x+D.x*1.2,TIP.y
for k in range(7):
    o=miette(rng.uniform(.25,.7),rng.uniform(.08,.13));o.location=(CX-1.2+rng.uniform(-1.5,1.2),CY+rng.uniform(-1.6,1.6),SOL);o.rotation_euler=(1.57,0,rng.uniform(0,6))
ecl=[(miette(.42 if k<2 else rng.uniform(.10,.2),.115 if k<2 else .07),rng.uniform(-1,1),rng.uniform(-1,1),rng.uniform(0,6)) for k in range(9)]
# decor
ta,n,l,b=mat('laque',(.030,.007,.010),.16);b.inputs['Coat Weight'].default_value=.6;b.inputs['Coat Roughness'].default_value=.08;relief(n,l,b,bruit(n,l,.6,5,.5).outputs[0],.05,.03)
bloc((300,200,3),(0,-55,-1.5),ta,.3);mu=enduit('mur',(.075,.012,.018),(.15,.030,.034),.8,.03);maille('m',[(-300,42,-150),(300,42,-150),(300,42,300),(-300,42,300)],[(0,1,2,3)],mu,False)
# etui de batons et petits cones
et=bloc((4.2,4.2,13),(12.8,9,6.5),nz,.35,rz=.5)
for z in(1.2,11.6): bloc((4.4,4.4,.45),(12.8,9,z),or_,.12,rz=.5)
for k in range(11):
    x,y=12.8+rng.uniform(-1.1,1.1),9+rng.uniform(-1.1,1.1);fil([(x,y,8),(x+rng.uniform(-.9,.9),y+rng.uniform(-.6,.6),19.5+rng.uniform(-.8,.8))],.15,enc)
for x,y in[(12.0,-4.2),(13.9,-2.4),(14.4,-5.6)]: c=tour([(0,0),(.95,0),(.98,.12),(.15,2.5),(0,2.55)],enc,seg=40);c.location=(x,y,0)
# fumee : fines nappes enroulees, plus denses vues par la tranche ; tout le dessin monte avec l'air
NS,NV=260,15;SS=np.linspace(0,1,NS)**1.25;VV=np.linspace(-1,1,NV)
def fumee_mat(k):
    m=bpy.data.materials.new('fumee');m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;em=n.new('ShaderNodeEmission');em.inputs[0].default_value=(.80,.74,.78,1);em.inputs[1].default_value=.85
    tr=n.new('ShaderNodeBsdfTransparent');mx=n.new('ShaderNodeMixShader');lw=n.new('ShaderNodeLayerWeight');lw.inputs[0].default_value=.5;pw=n.new('ShaderNodeMath');pw.operation='POWER';pw.inputs[1].default_value=2.6;l.new(lw.outputs['Facing'],pw.inputs[0])
    ma=n.new('ShaderNodeMath');ma.operation='MULTIPLY_ADD';ma.inputs[1].default_value=.62;ma.inputs[2].default_value=.075;l.new(pw.outputs[0],ma.inputs[0])
    at=n.new('ShaderNodeAttribute');at.attribute_name='voile';mu_=n.new('ShaderNodeMath');mu_.operation='MULTIPLY';l.new(ma.outputs[0],mu_.inputs[0]);l.new(at.outputs['Fac'],mu_.inputs[1])
    l.new(mu_.outputs[0],mx.inputs[0]);l.new(tr.outputs[0],mx.inputs[1]);l.new(em.outputs[0],mx.inputs[2]);l.new(mx.outputs[0],n['Material Output'].inputs[0]);return m
FU=[]
for k in range(3):
    o=maille('fumee%d'%k,[(0,0,z) for z in range(NS*NV)],[(i*NV+j,i*NV+j+1,(i+1)*NV+j+1,(i+1)*NV+j) for i in range(NS-1) for j in range(NV-1)],fumee_mat(k));o.data.attributes.new('voile','FLOAT','POINT');o.visible_shadow=False;o.visible_diffuse=False;FU.append((o,rng.uniform(0,6.28,8)))
HF=62
def fumee(t):
    for k,(o,ph) in enumerate(FU):
        z=SS*HF;q=z-9.5*t;a=np.clip((z-2.2)/20,0,1)**1.35;g=np.clip(z/HF,0,1)
        x=a*(2.3*np.sin(.23*q+ph[0]*.25)+1.25*np.sin(.47*q+ph[1]*.5+.5*np.sin(.2*q))+.45*np.sin(1.05*q+ph[2]))+g*3.5*math.sin(.35*t+.5)-1.2*g
        y=a*(1.6*np.sin(.20*q+ph[3]*.4)+.8*np.sin(.52*q+ph[4]))
        w=.07+.03*z+1.5*a*(1+.45*np.sin(.33*q+ph[5]));th=.12*q+ph[6]+1.3*np.sin(.17*q+ph[7])
        v=VV[None,:];an=th[:,None]+1.7*v*a[:,None]*(1+.5*np.sin(.3*q+k))[:,None]
        X=TIP.x+D.x*.4+x[:,None]+w[:,None]*v*np.cos(an);Y=TIP.y+y[:,None]+w[:,None]*v*np.sin(an);Z=TIP.z+.35+z[:,None]+.5*(a[:,None])*np.sin(2.2*v+th[:,None])
        o.data.vertices.foreach_set('co',np.stack([X,Y,np.broadcast_to(Z,X.shape)],2).astype('f').ravel())
        al=(1-np.abs(v)**3)*((1-g)**1.1*np.clip(z/.5,0,1)*(.72+.28*np.sin(.41*q+ph[2]))*(1/(1+.012*z)))[:,None];al=np.broadcast_to(al,X.shape)
        o.data.attributes['voile'].data.foreach_set('value',np.clip(al,0,1).astype('f').ravel());o.data.update()
# lumieres : contre-jour chaud pour detacher la fumee
soleil((-.9,-.35,.75),1.7,(1,.66,.42),2.2,(200,.3),130);panneau((-34,26,46),(0,0,14),26000,22,(1,.62,.40));panneau((44,-30,34),(0,0,8),15000,20,(1,.74,.55));panneau((-45,-55,30),(0,0,6),11000,30,(.80,.62,.85));monde((.20,.09,.11),.4)
TA=3.75   # la cendre se detache
def anime(t):
    p=.5+.5*math.sin(2*math.pi*t/2.6-1.2);g=.45+.85*p**2;e.inputs[1].default_value=1.5*g;feu.energy=55*g
    u=max(t-TA,0);zc=TIP.z+1.2;h=zc-SOL;tc=math.sqrt(2*h/420);pose=u>=tc
    c2.hide_render=bool(pose)
    if u>0: c2.location=c2_0+Vector((.25*u*4,0,-210*u*u));c2.rotation_euler=(c2_r.x+1.5*u,c2_r.y+3.2*u,c2_r.z)
    else: c2.location=c2_0;c2.rotation_euler=c2_r
    for k,(o,a,b_,r) in enumerate(ecl):
        o.hide_render=bool(not pose);v=u-tc;s=1-math.exp(-max(v,0)*(5 if k>1 else 7));am=1.5 if k>1 else .42
        sa=abs(math.sin(min(v*11,math.pi)))*(.5 if k>1 else .18) if v>0 else 0
        o.location=(CX+.2+a*am*s,CY+b_*am*s,SOL+sa);o.rotation_euler=(1.57,2.5*s*a,r+2*s*b_)
    fumee(t)
def camera(t):
    if t<3.2: u=t/3.2;return [TIP.x+.35,TIP.y,TIP.z+1.5+.5*u,-16+9*u,4+2*u,46,9.2-.8*u,.9]
    if t<6.2: u=(t-3.2)/3;return [CX-1.6,CY,4.4-.2*u,30-12*u,26-2*u,60,15.5-1.2*u,1.2]
    u=ez((t-6.2)/4.2);v=(t-6.2)/8.8
    s=mel([.5,0,12,-24,14,80,26,1.2],[1.4,0,14.5,5,7,190,60,.9],u);s[3]+=5*v;s[5]=80*(190/80)**u;s[6]=26*(60/26)**u*(1-.035*v);return s
if __name__=='__main__': rendre(camera,anime,ev=float(os.environ.get('EV','.35')),rebonds=2)
