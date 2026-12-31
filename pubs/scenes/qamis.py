import sys,os;sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from studio import *
# qamis noir sur cintre : le tissu ondule, la lumiere glisse sur la patte de boutonnage, puis le vetement tourne et se pose
rng=np.random.default_rng(4);LG=138.
ip=lambda s,pts:np.interp(s,[p[0] for p in pts],[p[1] for p in pts])
def lisse(s,pts):   # profil adouci
    return sum(w*ip(s+d,pts) for d,w in((-3,.15),(-1.5,.2),(0,.3),(1.5,.2),(3,.15)))
WW=[(-9,7),(0,7.4),(1.5,10),(7.5,19.6),(11,21.6),(26,22.4),(60,25.5),(138,34),(150,35)];DD=[(-9,6),(0,6),(8,6.6),(26,9.5),(60,10.5),(138,15),(150,15.4)]
def corps(u,s,plis=1):
    c,k=np.cos(u),np.sin(u);W=lisse(s,WW);D=lisse(s,DD)
    x=W*np.sign(c)*np.abs(c)**.86;y=D*np.sign(k)*np.abs(k)**.92
    A=np.clip((s-6)/132,0,1)**.8*3.4+.12*np.clip(s/10,0,1);dv=np.exp(-((x/7.5)**2))*(k<0)*np.clip((62-s)/30,0,1)
    f=.55*np.sin(9*u+.9*np.sin(.022*s+1)+.6)+.38*np.sin(15*u+1.7+.010*s)+.25*np.sin(23*u+.5-.013*s);f=np.sign(f)*np.abs(f)**1.15
    r=np.hypot(x,y)+1e-6;q=1+plis*A*f*(1-.93*dv)/np.maximum(r,8);return np.stack([x*q,y*q,-s+0*u],-1)
def grille(V,nu,nv,ferme=True):
    f=[(j*nu+i,j*nu+(i+1)%nu,(j+1)*nu+(i+1)%nu,(j+1)*nu+i) for j in range(nv-1) for i in range(nu if ferme else nu-1)];return V.reshape(-1,3),f
P=[]   # (objet, sommets au repos)
def pose(nom,V,F,m,uv=None,lis=True):
    o=maille(nom,V,F,m,lis);P.append((o,np.array(V,float)))
    if uv is not None:
        l=o.data.uv_layers.new();ix=np.empty(len(o.data.loops),int);o.data.loops.foreach_get('vertex_index',ix);l.data.foreach_set('uv',uv[ix].astype('f').ravel())
    return o
def tube(pts,r,ferme=False,n=8):
    p=np.array(pts,float);t=np.roll(p,-1,0)-np.roll(p,1,0)
    if not ferme: t[0]=p[1]-p[0];t[-1]=p[-1]-p[-2]
    t/=np.linalg.norm(t,axis=1)[:,None]+1e-9;a=np.cross(t,[.03,1,.05]);a/=np.linalg.norm(a,axis=1)[:,None]+1e-9;b=np.cross(t,a);an=np.linspace(0,2*np.pi,n,endpoint=False)
    V=(p[:,None]+r*(np.cos(an)[None,:,None]*a[:,None]+np.sin(an)[None,:,None]*b[:,None])).reshape(-1,3);m=len(p)
    return V,[(i*n+j,i*n+(j+1)%n,((i+1)%m)*n+(j+1)%n,((i+1)%m)*n+j) for i in range(m if ferme else m-1) for j in range(n)]
# tissu noir a fin sergé
def tissu(nom,c,rug,sh):
    m,n,l,b=mat(nom,c,rug);b.inputs['Sheen Weight'].default_value=sh;b.inputs['Sheen Roughness'].default_value=.4;b.inputs['Sheen Tint'].default_value=(.75,.80,1,1);b.inputs['Specular IOR Level'].default_value=.24
    u=n.new('ShaderNodeUVMap');w=n.new('ShaderNodeTexWave');w.wave_type='BANDS';w.bands_direction='DIAGONAL';w.inputs['Scale'].default_value=2.6;w.inputs['Distortion'].default_value=.25;l.new(u.outputs[0],w.inputs[0]);relief(n,l,b,w.outputs[0],.35,.03);return m
noir=tissu('noir',(.0085,.0085,.0105),.72,.13);sat=tissu('satin',(.0095,.0095,.012),.42,.10);doubl,*_=mat('doublure',(.02,.02,.024),.8)
nu,nv=420,230;s=np.linspace(0,1,nv)**.9*LG;U,Sg=np.meshgrid(np.linspace(0,2*np.pi,nu,endpoint=False),s);V=corps(U,Sg);v,f=grille(V,nu,nv)
B=pose('corps',v,f,noir,np.stack([U*26,Sg],-1).reshape(-1,2));B.modifiers.new('e','SOLIDIFY').thickness=.22
# ourlet : surpiqure
for sx in(LG-2.6,): pose('ourlet',*tube(corps(np.linspace(0,2*np.pi,400,endpoint=False),np.full(400,sx))*[1.004,1.004,1],.05,True,5),sat)
# manches
def manche(k):
    n_,m_=110,120;an=np.linspace(0,2*np.pi,n_,endpoint=False);q=np.linspace(0,1,m_);V=[]
    for t in q:
        c=np.array([k*(16.0+5.2*math.sin(min(t*5,1.57))+7.5*t),-.6-1.0*t,-6.6-(3.*min(t*4,1)**1.6)-55*t]);ro=math.sqrt(max(1-(1-min(t/.13,1))**2,.0))*.93+.07;rx=(5.9+.3*math.sin(math.pi*min(t*2.5,1))-.5*t)*ro;ry=(5.6+.5*math.sin(math.pi*min(t*2,1))-.3*t)*ro
        fo=.5*np.sin(5*an+3*t+k)*t+.38*np.sin(8*an-9*t)*(.3+t)+.35*np.sin(2*an+16*t)*math.exp(-((t-.55)/.2)**2)
        V.append(np.stack([c[0]+(rx+fo)*np.cos(an)*(.93),c[1]+(ry+fo)*np.sin(an),c[2]+rx*np.cos(an)*k*.55*(1-t)*-1],-1))
    V=np.array(V);v,f=grille(V,n_,m_);o=pose('manche',v,f,noir,np.stack(np.meshgrid(an*7,q*52),-1).reshape(-1,2));o.modifiers.new('e','SOLIDIFY').thickness=.2
    for j in(-7,-6): pose('poignet',*tube(V[j]*[1,1,1]+(V[j]-V[j].mean(0))*.012,.05,True,5),sat)
manche(-1);manche(1)
# col droit ouvert devant
an=np.linspace(-math.pi/2+.012,1.5*math.pi-.012,150);CV=[]
for r,z in[(1.03,-.8),(1.02,0),(.99,1.4),(.97,3.0),(.955,3.55),(.93,3.6),(.92,3.2),(.93,1.2),(.95,-.8)]: CV.append(np.stack([7.6*r*np.cos(an),6.3*r*np.sin(an)-.1*z*(np.sin(an)<0),z+0*an-.7*np.exp(-((an+math.pi/2)/.5)**2)-.7*np.exp(-((an-1.5*math.pi)/.5)**2)],-1))
v,f=grille(np.array(CV),150,9,False);pose('col',v,f,sat,np.stack(np.meshgrid(an*7,np.arange(9)*.8),-1).reshape(-1,2))
# patte de boutonnage : bande satinee, galons, etoiles brodees, boutons
def devant(x,s,h):   # point sur le devant, a h cm au-dessus du tissu
    x=np.asarray(x,float);s=np.asarray(s,float)+0*x;W=lisse(s,WW);u=-np.pi/2+np.sign(x)*(np.pi/2-np.arccos(np.clip((np.abs(x)/W)**(1/.86),0,1)));p=corps(u,s);p[...,0]=x;p[...,1]-=h;return p
xs=np.linspace(-2.3,2.3,15);ss=np.linspace(-.2,36.4,130);X,S_=np.meshgrid(xs,ss);v,f=grille(devant(X,S_,.28-.22*np.abs(X/2.3)**8),15,130,False);pose('patte',v,f,sat,np.stack([X*1,S_],-1).reshape(-1,2))
fb,n,l,b=mat('broderie',(.030,.030,.036),.24);b.inputs['Sheen Weight'].default_value=.2
for x in(-2.0,-1.8,1.8,2.0): z=np.linspace(0,36.1,150);pose('galon',*tube(devant(np.full(150,x),z,.33),.055),fb)
def etoile(cs,r,q,g):
    a=np.linspace(0,2*np.pi,16,endpoint=False);R=np.where(np.arange(16)%2==0,r,r*q);pose('et',*tube(devant(R*np.cos(a),cs+R*np.sin(a),.34),g,True),fb)
nac,n,l,b=mat('nacre',(.10,.095,.10),.16);b.inputs['Coat Weight'].default_value=1;b.inputs['Thin Film Thickness'].default_value=420
for k in range(5):
    c=3.4+k*7.6;q=devant(np.array(0.),np.array(c),.42);pr=[(0,0),(.62,0),(.70,.08),(.70,.18),(.60,.25),(.50,.20),(.30,.16),(0,.16)];m_=40
    V=[(r*math.cos(a),-z,r*math.sin(a)) for r,z in pr for a in np.linspace(0,2*np.pi,m_,endpoint=False)];pose('bouton',np.array(V)+q,[(i*m_+j,i*m_+(j+1)%m_,(i+1)*m_+(j+1)%m_,(i+1)*m_+j) for i in range(len(pr)-1) for j in range(m_)],nac)
    for dx,dz in((-.13,-.13),(.13,.13),(.13,-.13),(-.13,.13)): pose('fil',*tube([q+[dx,-.17,dz],q+[dx*.2,-.22,dz*.2],q+[-dx,-.17,-dz]],.045),fb)
    if k<4: etoile(c+3.8,1.35,.765,.075);etoile(c+3.8,.72,.765,.05)
# cintre de bois et crochet
nz=bois((.14,.055,.018),(.28,.13,.05),(.42,.22,.09),.9,(.15,1,1));pts=np.array([(x,.2,-2.6-abs(x)**1.35*.15) for x in np.linspace(-15,15,60)]);cintre=pose('cintre',*tube(pts,1.0,n=14),nz)
la=laiton(.2);cr=[(0,0,-1.5),(0,0,4.5),(0,.5,6.4),(0,1.3,8.2)]+[(0,1.5*math.cos(a),9.6+1.45*math.sin(a)) for a in np.linspace(0,3.5,24)];CRO=fil(cr,.22,la);CRO.location=(0,0,0)
fil([(-90,0,10.0),(90,0,10.0)],.75,la,res=6)
# decor : mur de chaux sable, niche en arc, tabouret, kufi
mu=enduit('mur',(.33,.235,.145),(.47,.35,.225),.85,.02);maille('m',[(-300,34,-200),(300,34,-200),(300,34,250),(-300,34,250)],[(0,1,2,3)],mu,False)
pq=bois((.12,.055,.022),(.24,.12,.05),(.36,.20,.09),.5,(1,.08,1))
for i in range(-9,10): bloc((17.7,260,2),(i*18,-60,-158),pq,.12)
tb=bois((.07,.026,.009),(.15,.062,.022),(.24,.11,.042),.8,(.2,.2,1));t0=(47,12,-108);z=tour([(0,0),(15,0),(15.6,.6),(15.6,2.6),(15,3.2),(0,3.2)],tb);z.location=t0
for a in(.6,2.7,4.8): fil([(t0[0]+10*math.cos(a),t0[1]+10*math.sin(a),t0[2]+.5),(t0[0]+13.5*math.cos(a),t0[1]+13.5*math.sin(a),-157)],1.2,tb)
lin,n,l,b=mat('lin',(.72,.66,.54),.85);relief(n,l,b,bruit(n,l,3.5,5,.6).outputs[0],.3,.05)
for i,w in enumerate((21,20.4,19.6)): q=bloc((w,15,2.4),(t0[0],t0[1]-1,t0[2]+4.5+2.4*i),lin,1.1,rz=.12-.05*i)
kf,n,l,b=mat('kufi',(.80,.76,.66),.8);ku=tour([(8.6,0),(8.8,.3),(8.9,5.5),(8.6,7.4),(7.6,8.4),(0,8.8)],kf,cote=lambda a:1+.004*math.cos(40*a),seg=240);ku.location=(t0[0]-.5,t0[1]-1.5,t0[2]+10.5)
for h in(1.1,1.7,4.3,4.9): fil([(9.0*math.cos(a)+t0[0]-.5,9.0*math.sin(a)+t0[1]-1.5,t0[2]+10.5+h+.0) for a in np.linspace(0,2*np.pi,120)[:-1]],.12,la,True)
# lumiere : grand soleil rasant et panneau qui glisse
_,_,gob,Ls=soleil((-1.0,-.80,.72),5.2,(1,.80,.56),1.8,(420,.35),230)
panneau((95,-120,20),(0,0,-50),190000,70,(.75,.86,1));panneau((-80,-60,30),(0,0,-20),70000,30,(1,.88,.72));gl,go=panneau((-60,-46,-10),(0,0,-18),52000,16,(1,.90,.78));monde((.42,.36,.30),.45)
def pend(t,d):   # torsion et balancement qui s'amortissent, en retard vers le bas
    t=t-d*.0042
    if t<6.2: a=.055*math.sin(1.9*t);return a*(.4+d/140),.016*math.sin(1.3*t+.6)
    q=t-6.2;e=math.exp(-.62*max(q,0));return .98*e*math.cos(1.75*q)*(1-.0*d),.030*e*math.sin(2.3*q)+.004*math.sin(1.1*t)
SG=np.linspace(-15,150,60)
def anime(t):
    T=np.array([pend(t,max(d,0)) for d in SG])
    for o,V in P:
        d=-V[:,2];th=np.interp(d,SG,T[:,0]);sw=np.interp(d,SG,T[:,1]);w=np.clip(d/138,0,1);c,s_=np.cos(th),np.sin(th);x,y=V[:,0],V[:,1]
        on=w**1.4*(.8*np.sin(2.1*t-.05*d+.12*x)+.4*np.sin(3.3*t-.09*d-.10*x))*((2.6 if t<3.2 else .8) if t<6.2 else .35+1.2*math.exp(-.6*(t-6.2)))
        x=x*(1+.010*on);y=y+1.1*on;q=np.stack([x*c-y*s_+sw*np.maximum(d,0),x*s_+y*c,V[:,2]+.0*d],1);o.data.vertices.foreach_set('co',q.astype('f').ravel());o.data.update()
    CRO.rotation_euler=(0,0,.12*pend(t,0)[0])
    u=(t-3.2)/3;go.location=(-60+(70*ez(u) if 0<u<1 else 0),-46,-10) if t>=3.2 else (-78+30*t/3.2,-40,-105);go.rotation_euler=(Vector(go.location)-Vector((0,0,-18 if t>=3.2 else -115))).to_track_quat('Z','Y').to_euler();gl.energy=52000 if t>=3.2 else 260000;gob.location=Ls*230+Vector((-20+3*t,6-1.2*t,0))
def camera(t):
    if t<3.2: u=t/3.2;return [9-5*u,-12,-117+4*u,-34+14*u,2+3*u,130,50-4*u,2.2]
    if t<6.2: u=(t-3.2)/3;return [.3,-8,-7.5-5*u,-22+13*u,5,95,20-1.0*u,1.8]
    u=ez((t-6.2)/4.4);v=(t-6.2)/8.8
    s=mel([0,-4,-22,-14,3,170,72,1.8],[3,0,-45,-7,1,430,205,1.4],u);s[3]+=5*v;s[5]=170*(430/170)**u;s[6]=72*(205/72)**u*(1-.03*v);return s
if __name__=='__main__': rendre(camera,anime,ev=float(os.environ.get('EV','.1')),rebonds=2)
