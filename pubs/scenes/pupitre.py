import sys,os;sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from studio import *
rng=np.random.default_rng(8)
# grand pupitre de table en bois : il se redresse, puis un livre ferme vient s'y poser
nz=bois((.10,.036,.012),(.27,.115,.040),(.44,.215,.085),.55,(.10,1,1));or_=laiton(.24)
som=bois((.035,.014,.006),(.08,.032,.013),(.14,.058,.024),.45,(.08,1,1))
W_,H_=36.,27.
def etoile(cx,cz,r,k_=.765): return [(cx+(r if k%2==0 else r*k_)*math.cos(k*math.pi/8),cz+(r if k%2==0 else r*k_)*math.sin(k*math.pi/8)) for k in range(16)]
# panneau ajoure : cadre + treillis d'etoiles en bois, dans son repere local (charniere en bas, face -y)
pan=lier(bpy.data.objects.new('panneau',None));piv=lier(bpy.data.objects.new('livre',None))
def fils(*o,p=pan):
    for x in o: x.parent=p
    return o
c_=3.0
for d,p in[((W_,1.7,c_),(0,0,c_/2)),((W_,1.7,c_),(0,0,H_-c_/2)),((c_,1.7,H_-2*c_+.1),(-W_/2+c_/2,0,H_/2)),((c_,1.7,H_-2*c_+.1),(W_/2-c_/2,0,H_/2))]: fils(bloc(d,p,nz,.22))
iw,ih=W_-2*c_,H_-2*c_;pas=iw/5
def baguette(p,q,l_=.62,e=.8):
    d=np.array(q)-np.array(p);L=np.linalg.norm(d);o=bloc((L+l_*.8,e,l_),((p[0]+q[0])/2,0,(p[1]+q[1])/2),nz,.07);o.rotation_euler=(0,-math.atan2(d[1],d[0]),0);fils(o)
cl=lambda x,z:(min(max(x,-iw/2),iw/2),min(max(z,c_),c_+ih))
for i in range(5):
    for j in range(4):
        cx,cz=-iw/2+pas*(i+.5),c_+ih*(j+.5)/4;r=pas*.5;P=etoile(cx,cz,r)
        for a in range(16):
            p,q=cl(*P[a]),cl(*P[(a+1)%16]);
            if math.hypot(p[0]-q[0],p[1]-q[1])>.2: baguette(p,q,.42)
        fils(*[fil([(x,-.42,z) for x,z in etoile(cx,cz,r*.42)],.13,nz,True)])
fils(fil([(x,-.88,z) for x,z in[(-iw/2-.55,c_-.55),(iw/2+.55,c_-.55),(iw/2+.55,c_+ih+.55),(-iw/2-.55,c_+ih+.55)]],.09,or_,True))
# tablette et rebord qui retiennent le livre
fils(bloc((W_,6.2,1.3),(0,-3.2,.55),nz,.2));fils(bloc((W_,1.0,2.6),(0,-6.1,1.2),nz,.25));fils(fil([(-W_/2+.8,-6.62,1.6),(W_/2-.8,-6.62,1.6)],.08,or_))
# bequille
beq=lier(bpy.data.objects.new('bequille',None));fils(bloc((3,1.2,23),(-9,0,-11.5),nz,.2),bloc((3,1.2,23),(9,0,-11.5),nz,.2),bloc((21,1.2,2.6),(0,0,-16),nz,.2),p=beq)
# livre ferme : toile verte, dorures, tranche creme
cuir,n,l,b=mat('cuir',(.012,.105,.072),.42);relief(n,l,b,bruit(n,l,14,8,.7).outputs[0],.22,.03);b.inputs['Coat Weight'].default_value=.12
pg,n,l,b=mat('pages',(.82,.73,.55),.8);relief(n,l,b,bruit(n,l,1,3,.5,mapping=(.2,26,.2)).outputs[0],.5,.04)
LW,LH,LE=17.,24.,3.6
fils(bloc((LW,.32,LH),(0,-LE/2,LH/2),cuir,.12),bloc((LW,.32,LH),(0,LE/2,LH/2),cuir,.12),bloc((LW-.7,LE-.3,LH-.7),(.0,0,LH/2),pg,.05),p=piv)
dos=[(-LW/2+.1+(-.75*math.sin(u)),-LE/2*math.cos(u)*1.08) for u in np.linspace(0,math.pi,16)]
v=[(x,y,z) for z in(0,LH) for x,y in dos];fils(maille('dos',v,[(i,i+1,i+17,i+16) for i in range(15)],cuir),p=piv);dd=piv.children[-1].modifiers.new('e','SOLIDIFY');dd.thickness=.3
yf=-LE/2-.17
def dore(pts,r=.07,f=True): fils(fil([(x,yf,z) for x,z in pts],r,or_,f,res=2),p=piv)
for m,r in[(1.1,.10),(1.55,.05)]: dore([(-LW/2+m,m),(LW/2-m,m),(LW/2-m,LH-m),(-LW/2+m,LH-m)],r)
for r,e in[(5.2,.11),(4.55,.05),(3.4,.09),(1.7,.08)]: dore(etoile(0,LH/2,r),e)
for a in range(8):
    t=a*math.pi/4+math.pi/8;dore([(1.5*math.cos(t),LH/2+1.5*math.sin(t)),(3.9*math.cos(t),LH/2+3.9*math.sin(t))],.05,False)
for sx in(-1,1):
    for sz in(0,1): dore(etoile(sx*(LW/2-3.1),3.1+sz*(LH-6.2),1.0),.06)
sat,n,l,b=mat('satin',(.62,.36,.10),.4);b.inputs['Sheen Weight'].default_value=.5
rub=maille('signet',[(3+x+.25*math.sin(z*.9),-.1+.12*math.sin(z*1.3),-z*.95+.3) for z in np.linspace(0,4.4,18) for x in(-.35,.35)],[(2*i,2*i+1,2*i+3,2*i+2) for i in range(17)],sat);fils(rub,p=piv)
# decor : table en noyer, mur terre, vase et branche seche floue
tb=som;bloc((190,90,3.4),(0,14,-1.7),tb,.3)
mu=enduit('mur',(.085,.040,.024),(.165,.082,.050),.8,.03);maille('m',[(-300,62,-120),(300,62,-120),(300,62,300),(-300,62,300)],[(0,1,2,3)],mu,False)
cer,*_=mat('vase',(.05,.15,.12),.35);vz=tour([(0,0),(3.8,0),(5.4,2),(6.2,6),(5.2,10.5),(2.6,13.6),(1.9,16),(2.5,17.6),(2.2,17.6),(1.6,16)],cer);vz.location=(31,27,0)
br,*_=mat('branche',(.45,.30,.16),.8)
for i in range(9):
    a=rng.uniform(-.55,.55);h=rng.uniform(22,38);q=[(31+math.sin(a)*h*u*(.5+.5*u),27+rng.normal(0,.2)+3*a*u,16+h*u) for u in np.linspace(0,1,12)];fil(q,.13,br)
    for u in np.linspace(.45,1,9):
        k=min(int(u*11),11);x,y,z=q[k];e=tour([(0,-.5),(.34,-.2),(.38,.1),(0,.9)],br,seg=10);e.location=(x+rng.normal(0,.7),y+rng.normal(0,.7),z+rng.normal(0,.6));e.rotation_euler=tuple(rng.uniform(-1,1,3))
lu,_,gob,Ls=soleil((-1.0,-.80,.72),8.5,(1,.74,.46),1.6,(260,.3),150)
panneau((70,-60,60),(0,0,12),42000,60,(.75,.85,1));panneau((-30,50,60),(0,0,20),26000,24,(1,.75,.5));monde((.22,.20,.18),.42)
A0,A1=math.radians(-88),math.radians(-24)   # couche vers l'arriere, puis redresse
def anime(t):
    # plan 1 : le pupitre se redresse ; plan 2 : detail ; plan 3 : le livre descend
    u=ez((t+.2)/2.6) if t<3.2 else 1;an=A0+(A1-A0)*u;pan.rotation_euler=(an,0,0);pan.location=(0,0,1.2)
    zc,yc=H_*.86*math.cos(an)+1.2,-H_*.86*math.sin(an)+.9;beq.location=(0,yc,zc);L=21.8
    beq.rotation_euler=(math.pi/2-math.asin(min(max(zc-.7,0)/L,1)) if zc<L else 0,0,0)
    s=ez((t-6.5)/2.5);h=(1-s)*30;piv.hide_render=False
    d=Vector((0,-math.sin(A1),math.cos(A1)));nrm=Vector((0,-math.cos(A1),-math.sin(A1)))
    piv.location=Vector((0,0,1.2))+d*(1.25+h)+nrm*(LE/2+1.15+4*(1-s));piv.rotation_euler=(A1+.10*(1-s),0,.10*(1-s))
    for o in piv.children: o.hide_render=t<6.2
    gob.location=Ls*150+Vector((-8+1.7*t,3-.6*t,0))
def camera(t):
    if t<3.2: u=t/3.2;return [-5+2*u,-1,9+3*u,-34+8*u,14+3*u,95,29-2*u,1.6]
    if t<6.2: u=(t-3.2)/3;return [6-3*u,3.5,13+2.5*u,26-9*u,10,70,13.5-1*u,1.7]
    u=ez((t-6.4)/3.6);v=(t-6.2)/8.8
    a=[0,2,18,-16,12,170,52,1.4];b=[0,4,20,-6,11,280,82,1.4];s=mel(a,b,u);s[3]+=5*v;s[6]*=1-.04*v;return s
if __name__=='__main__': rendre(camera,anime,ev=float(os.environ.get('EV','0')),rebonds=2)
