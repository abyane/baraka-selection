import sys,os;sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from studio import *
from PIL import Image
D='/tmp/motif-tapis';os.makedirs(D,exist_ok=True)
if not os.path.exists(D+'/tapis_h.png'): import subprocess;subprocess.check_call([sys.executable,ICI+'/scenes/tapis_motif.py',D])
rng=np.random.default_rng(5)
C=np.asarray(Image.open(D+'/tapis_c.png')).astype(float)/255;Hm=np.asarray(Image.open(D+'/tapis_h.png')).astype(float)/255;E=24
lin=lambda c:np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4)
LX,LY,EP=70.,115.,2.1
def lire(A,x,y): return A[np.clip(((LY-y)*E).astype(int),0,A.shape[0]-1),np.clip((x*E).astype(int),0,A.shape[1]-1)]
def haut(x,y):
    b=np.minimum(np.minimum(x,LX-x),np.minimum(y,LY-y));return (EP-.75*(1-lire(Hm,x,y)/.78))*(.35+.65*np.sqrt(np.clip(1-(1-np.clip(b/1.3,0,1))**2,0,1)))
# empreinte de main qui se releve (mousse epaisse)
MX,MY=35.,34.
def main_(x,y):
    a=math.radians(-8);X=(x-MX)*math.cos(a)+(y-MY)*math.sin(a);Y=-(x-MX)*math.sin(a)+(y-MY)*math.cos(a)
    def cap(x0,y0,x1,y1,r,s=.55):
        vx,vy=x1-x0,y1-y0;t=np.clip(((X-x0)*vx+(Y-y0)*vy)/(vx*vx+vy*vy),0,1);q=np.hypot(X-x0-t*vx,Y-y0-t*vy);return 1/(1+np.exp((q-r)/(.16*s/.55)))
    m=cap(-1.6,-1.8,1.7,-1.6,2.5);m=np.maximum(m,cap(-1.9,1.2,2.2,1.3,2.0))
    for x0,x1,l,r in[(-3.0,-3.9,8.1,.82),(-1.0,-1.3,9.7,.86),(1.05,1.3,9.0,.85),(2.9,3.9,6.9,.74)]: m=np.maximum(m,cap(x0,2.4,x1,l,r)*.92)
    return np.maximum(m,cap(-3.2,-1.6,-6.6,2.0,.92)*.95)
# ---- tapis : nappe fermee (dessus + dessous)
NX,NY=281,461;gx,gy=np.meshgrid(np.linspace(0,LX,NX),np.linspace(0,LY,NY));gx,gy=gx.ravel(),gy.ravel();h0=haut(gx,gy);mm=main_(gx,gy)
n_=NX*NY;i=(np.arange(NY-1)[:,None]*NX+np.arange(NX-1)[None]).ravel()
top=np.c_[i,i+1,i+1+NX,i+NX];bas=top[:,::-1]+n_
bd=np.r_[np.arange(NX-1),np.arange(NY-1)*NX+NX-1,(NY-1)*NX+np.arange(NX-1,0,-1),np.arange(NY-1,0,-1)*NX];bd2=np.roll(bd,-1);cote=np.c_[bd+n_,bd2+n_,bd2,bd]
F=np.r_[top,bas,cote]
me=bpy.data.meshes.new('tapis');me.vertices.add(2*n_);me.loops.add(F.size);me.polygons.add(len(F));me.loops.foreach_set('vertex_index',F.ravel());me.polygons.foreach_set('loop_start',np.arange(0,F.size,4))
uv=me.uv_layers.new();q=np.c_[gx/LX,gy/LY];q=np.r_[q,q][F.ravel()];uv.data.foreach_set('uv',q.astype('f').ravel())
def velours(nom):
    m,n,l,b=mat(nom,rug=.85);b.inputs['Sheen Weight'].default_value=.55;b.inputs['Sheen Roughness'].default_value=.35;b.inputs['Sheen Tint'].default_value=(.8,.95,.8,1);b.inputs['Specular IOR Level'].default_value=.15;return m,n,l,b
vel,n,l,b=velours('velours');im=n.new('ShaderNodeTexImage');im.image=bpy.data.images.load(D+'/tapis_c.png');l.new(im.outputs[0],b.inputs['Base Color'])
uvn=n.new('ShaderNodeUVMap');sc_=n.new('ShaderNodeMapping');sc_.inputs['Scale'].default_value=(70,115,1);l.new(uvn.outputs[0],sc_.inputs[0]);no=n.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=5.5;no.inputs['Detail'].default_value=5;l.new(sc_.outputs[0],no.inputs[0])
b1=relief(n,l,b,no.outputs[0],.55,.16)
env,n,l,b=mat('envers',(.50,.42,.30),.9);uvn=n.new('ShaderNodeUVMap');ck=n.new('ShaderNodeTexVoronoi');ck.inputs['Scale'].default_value=1;mp=n.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(110,180,1);l.new(uvn.outputs[0],mp.inputs[0]);l.new(mp.outputs[0],ck.inputs[0]);ck.inputs['Randomness'].default_value=0;relief(n,l,b,ck.outputs[0],.5,.08)
me.materials.append(vel);me.materials.append(env);me.polygons.foreach_set('material_index',np.r_[np.zeros(len(top)),np.ones(len(bas)),np.zeros(len(cote))].astype('i'));me.polygons.foreach_set('use_smooth',np.ones(len(F),bool));me.update();me.validate()
tapis=lier(bpy.data.objects.new('tapis',me))
def forme(s0,pr):
    h=h0-pr*1.35*mm;P=np.empty((2*n_,3));s=gy;f=s<=s0
    P[:n_,0]=P[n_:,0]=gx-LX/2
    P[:n_,1]=P[n_:,1]=s;P[:n_,2]=h;P[n_:,2]=.02
    r=~f
    if r.any():
        th=EP*1.03;R=math.sqrt((LY-s0)*th/math.pi+.9);d=s[r]-s0;te=(R-np.sqrt(np.maximum(R*R-d*th/math.pi,.0)))*2*math.pi/th;rr=R-th*te/(2*math.pi)
        for o,off in((0,h[r]),(n_,np.zeros(r.sum()))):
            k=np.nonzero(r)[0]+o;q=rr-off;P[k,1]=s0+q*np.sin(te);P[k,2]=R-q*np.cos(te)+.02
    me.vertices.foreach_set('co',P.astype('f').ravel());me.update()
# ---- fibres pour les gros plans : brins courts, couleur du motif
fib,n,l,b=velours('fibres');at=n.new('ShaderNodeAttribute');at.attribute_name='coul';l.new(at.outputs[0],b.inputs['Base Color']);b.inputs['Sheen Weight'].default_value=.25;b.inputs['Roughness'].default_value=.6
def brins(x0,x1,y0,y1,dens,L=.42,cl=1.9):
    N=int((x1-x0)*(y1-y0)*dens);x=rng.uniform(x0,x1,N);y=rng.uniform(y0,y1,N);z=haut(x,y);a=rng.uniform(0,math.pi,N);w=.030
    lean=np.c_[rng.normal(.02,.09,N),rng.normal(.06,.09,N)];Lz=L*rng.uniform(.75,1.1,N);B=np.c_[x-LX/2,y,z-.12]
    dx=np.c_[np.cos(a)*w,np.sin(a)*w,0*a];tip=B+np.c_[lean,Lz];mid=B+np.c_[lean*.35,Lz*.6]
    V=np.stack([B-dx,B+dx,mid+dx*.8,mid-dx*.8,tip],1).reshape(-1,3);k=np.arange(N)[:,None]*5
    m=bpy.data.meshes.new('brins');quad=k+np.array([[0,1,2,3]]);tri=k+np.array([[3,2,4]]);ls=np.r_[quad.ravel(),tri.ravel()]
    m.vertices.add(5*N);m.loops.add(7*N);m.polygons.add(2*N);m.vertices.foreach_set('co',V.astype('f').ravel());m.loops.foreach_set('vertex_index',ls);m.polygons.foreach_set('loop_start',np.r_[np.arange(N)*4,4*N+np.arange(N)*3])
    c=lin(lire(C,x,y))*cl*rng.uniform(.75,1.3,(N,1));f=np.array([.55,.55,.9,.9,1.2]);col=(c[:,None,:]*f[None,:,None]).reshape(-1,3);ca=m.color_attributes.new('coul','FLOAT_COLOR','POINT');ca.data.foreach_set('color',np.c_[col,np.ones(5*N)].astype('f').ravel())
    m.materials.append(fib);m.update();m.validate();o=lier(bpy.data.objects.new('brins',m));return o,V,np.repeat(main_(x,y),5)
f1,_,_=brins(9,37,1,34,330);f2,V2,M2=brins(13,57,18,66,230,.36,3.6)
# ---- parquet de noyer
bo=bois((.030,.012,.005),(.075,.030,.012),(.13,.055,.022),.55,(1,.07,1));n,l=bo.node_tree.nodes,bo.node_tree.links
oi=n.new('ShaderNodeObjectInfo');mp=[x for x in n if x.type=='MAPPING'][0];cx=n.new('ShaderNodeCombineXYZ')
ma=n.new('ShaderNodeMath');ma.operation='MULTIPLY';ma.inputs[1].default_value=61;l.new(oi.outputs['Random'],ma.inputs[0]);l.new(ma.outputs[0],cx.inputs[0]);l.new(ma.outputs[0],cx.inputs[1]);l.new(cx.outputs[0],mp.inputs['Location'])
for i_ in range(-11,12):
    y=-190+rng.uniform(-60,0)
    while y<330: L_=rng.uniform(85,150);bloc((13.8,L_-.2,2),(i_*14,y+L_/2,-1.0),bo,.12);y+=L_
# ---- lumiere du matin par le moucharabieh
_,_,gob,Ls=soleil((-1.0,.75,.95),7.5,(1,.77,.50),1.5,(330,.3),190)
panneau((90,170,120),(0,50,0),160000,120,(.62,.80,1));monde((.20,.24,.24),.5)
pm,_=panneau((-75,75,42),(0,38,0),0,26,(1,.80,.55))
def anime(t):
    g=t<6.2;f1.hide_render=not t<3.2;f2.hide_render=not 3.2<=t<6.2
    if t<3.2: forme(LY,0)
    elif t<6.2:
        u=(t-3.2);pr=1-ez((u-.35)/2.1);forme(LY,pr);V=V2.copy();V[:,2]-=pr*1.35*M2;f2.data.vertices.foreach_set('co',V.astype('f').ravel());f2.data.update()
    else: forme(9+107*ez((t-6.1)/3.3) if t<9.4 else LY,0)
    pm.energy=(0 if t<3.2 or t>=6.2 else 150000);gob.hide_render=3.2<=t<6.2
    gob.location=Ls*190+Vector((-14+2.6*t,10-1.0*t,0))
def camera(t):
    if t<3.2: u=t/3.2;return [-12.5+3*u,12+5*u,1.8,-28+9*u,24+3*u,62,11.5-.8*u,2.2]
    if t<6.2: u=(t-3.2)/3;return [-2.2,37.2,1.2,20-10*u,40+3*u,90,25-2*u,1.6]
    u=ez((t-6.2)/3.6);v=(t-6.2)/8.8
    a=[0,24,5,-20,17,150,70,2.0];b=[0,74,0,0,73,420,166,1.5];s=mel(a,b,u);s[6]*=(1-.035*v);return s
if __name__=='__main__': rendre(camera,anime,ev=float(os.environ.get('EV','0')),rebonds=2)
