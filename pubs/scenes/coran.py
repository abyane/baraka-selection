import sys,os;sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from studio import *
# le Livre Saint, pose en hauteur dans une niche : la lumiere du matin glisse sur la couverture, les pages se referment, puis la niche s'illumine
# (aucun texte visible sur les pages ni sur la couverture : ornements seulement)
rng=np.random.default_rng(21)
or_=laiton(.20,(.90,.62,.25));orp=laiton(.28,(.86,.60,.26))
LW,LH,LE=17.,24.,4.4;NP=46
piv=lier(bpy.data.objects.new('livre',None))
def fils(*o,p=piv):
    for x in o:x.parent=p
    return o
cuir,n,l,b=mat('cuir',(.70,.62,.50),.42);relief(n,l,b,bruit(n,l,12,8,.7).outputs[0],.20,.03);b.inputs['Coat Weight'].default_value=.2;b.inputs['Coat Roughness'].default_value=.25
pg,n,l,b=mat('pages',(.86,.79,.64),.75);b.inputs['Subsurface Weight'].default_value=0
tr,n,l,b=mat('tranche',(.80,.60,.28),.42,.55);relief(n,l,b,bruit(n,l,1,3,.5,mapping=(.2,30,.2)).outputs[0],.45,.04)
sat,n,l,b=mat('signet',(.02,.13,.085),.35);b.inputs['Sheen Weight'].default_value=.5
# repere du livre : charniere (dos) a x=-LW/2, face vers -y, bas a z=0 ; epaisseur de y=0 (arriere) a y=-LE (avant)
EA=LE*.56   # bloc de pages fixe
fils(bloc((LW,.30,LH),(0,0,LH/2),cuir,.1),bloc((LW-.8,EA-.2,LH-.8),(-.1,-EA/2-.1,LH/2),tr,.04))
dos=[(-LW/2-.55*math.sin(u),-LE/2+LE/2*math.cos(u)) for u in np.linspace(0,math.pi,18)]
d_=maille('dos',[(x,y,z) for z in(0,LH) for x,y in dos],[(i,i+1,i+19,i+18) for i in range(17)],cuir);d_.modifiers.new('e','SOLIDIFY').thickness=.28;fils(d_)
for z in(3.2,8.0,16,20.8): fils(fil([(-LW/2-.62*math.sin(u),-LE/2+LE/2*1.03*math.cos(u),z) for u in np.linspace(0,math.pi,18)],.09,or_))
# feuilles mobiles : chacune est une bande de 18 segments
NS=18;S=np.linspace(0,LW-.9,NS+1);FE=[]
for i in range(NP):
    o=maille('feuille',[(x,0,z) for z in(.42,LH-.42) for x in S],[(k,k+1,k+NS+2,k+NS+1) for k in range(NS)],pg);o.modifiers.new('e','SOLIDIFY').thickness=.03;FE.append(o);fils(o)
# couverture avant : articulee sur le dos
cv=lier(bpy.data.objects.new('couv',None));cv.parent=piv;cv.location=(-LW/2,-LE,0)
fils(bloc((LW,.30,LH),(LW/2,0,LH/2),cuir,.1),p=cv)
def etoile(cx,cz,r,k_=.765): return [(cx+(r if k%2==0 else r*k_)*math.cos(k*math.pi/8),cz+(r if k%2==0 else r*k_)*math.sin(k*math.pi/8)) for k in range(16)]
def dore(pts,r=.07,f=True): fils(fil([(x+LW/2,-.16,z) for x,z in pts],r,or_,f,res=3),p=cv)
for m,r in[(.85,.12),(1.25,.05),(2.35,.07)]: dore([(-LW/2+m,m),(LW/2-m,m),(LW/2-m,LH-m),(-LW/2+m,LH-m)],r)
for k in range(1,10):   # frise de perles et losanges
    for s in(-1,1): dore(etoile(s*(LW/2-1.8),1.8+(LH-3.6)*k/10,.30,.5),.045)
for k in range(1,7):
    for s in(0,1): dore(etoile(-LW/2+1.8+(LW-3.6)*k/7,1.8+s*(LH-3.6),.30,.5),.045)
for r,e in[(4.9,.13),(4.35,.05),(3.1,.10),(2.7,.04),(1.3,.09)]: dore(etoile(0,LH/2,r),e)
for a in range(16):
    t=a*math.pi/8;dore([(1.35*math.cos(t),LH/2+1.35*math.sin(t)),(2.2*math.cos(t+.2),LH/2+2.2*math.sin(t+.2)),(2.6*math.cos(t),LH/2+2.6*math.sin(t)),(2.2*math.cos(t-.2),LH/2+2.2*math.sin(t-.2))],.035)
for a in range(8):
    t=a*math.pi/4;dore(etoile(3.95*math.cos(t+math.pi/8)*.93,LH/2+3.95*math.sin(t+math.pi/8)*.93,.34,.5),.04)
for s in(-1,1): dore([(x,LH/2+s*(5.1+1.5*math.exp(-(x/.9)**2)+.25)) for x in np.linspace(-2.6,2.6,40)],.06,False);dore(etoile(0,LH/2+s*7.6,.42),.05)
for sx in(-1,1):
    for sz in(0,1):
        cx,cz=sx*(LW/2-2.35),2.35+sz*(LH-4.7);h=1 if sz==0 else -1
        for R in(3.0,2.5): dore([(cx-sx*R*math.cos(u)*(1+.10*math.cos(6*u)),cz+h*R*math.sin(u)*(1+.10*math.cos(6*u))) for u in np.linspace(0,math.pi/2,40)],.06 if R==3 else .035,False)
        dore(etoile(cx-sx*1.15,cz+h*1.15,.7),.05)
# signet de satin qui depasse en bas
sg=lier(bpy.data.objects.new('signet',bpy.data.meshes.new('signet')));sg.data.materials.append(sat);NV=30
sg.data.from_pydata([(0,0,0)]*(2*NV),[],[(2*i,2*i+1,2*i+3,2*i+2) for i in range(NV-1)]);sg.parent=piv;sg.hide_render=True
for p in sg.data.polygons:p.use_smooth=True
sg.modifiers.new('e','SOLIDIFY').thickness=.05
# petit chevalet de laiton
ch=[fil([(s*5.2,-LE-1.2,1.1),(s*5.2,-LE-1.2,0),(s*5.2,-LE-.4,-.35),(s*5.2,.9,-.35),(s*4.2,.9,15.5)],.30,orp,res=6) for s in(-1,1)]+[fil([(-4.55,.9,10),(4.55,.9,10)],.26,orp,res=6),fil([(-5.2,.2,-.35),(5.2,.2,-.35)],.26,orp,res=6)]
che=lier(bpy.data.objects.new('chevalet',None));fils(*ch,p=che)
INC=math.radians(-17);ZB=3.0
for e in(piv,che): e.rotation_euler=(INC,0,0);e.location=(0,0,ZB)
pied=fil([(0,4.0,13.4),(0,13.0,.3)],.30,orp,res=6);pied2=fil([(s*5.2,-LE*.0-2.0,0.2) if k else (s*5.2,-1.8,2.6) for s in(1,) for k in(0,1)],.30,orp,res=6);pied3=fil([(-5.2,-1.8,2.6),(-5.2,-2.0,.2)],.30,orp,res=6)
# mur emeraude, niche en arc brise, tablette de marbre
mu=enduit('mur',(.006,.060,.044),(.016,.125,.090),.72,.05);mi=enduit('niche',(.010,.085,.062),(.024,.17,.125),.72,.05)
RX,HD=20.,24.;PR=24.   # demi-largeur, hauteur des montants, profondeur
def arc(rx,hd,fl,n_=50):
    R=rx*1.28;c=R-rx;P=[(-rx,-.0),(-rx,hd)];am=math.acos(c/R)
    P+=[(c-R*math.cos(a),hd+R*math.sin(a)*fl) for a in np.linspace(0,am,n_)[1:]];return P+[(-x,z) for x,z in P[::-1][1:]]
A=arc(RX,HD,1.0);ZH=max(z for _,z in A);m_=len(A);YF=-8.
B=[]   # bord exterieur du mur
for x,z in A:
    d=np.array([x,z-HD*.6]);d=d/np.linalg.norm(d)*400;B.append((d[0],HD*.6+d[1]))
V=[(x,YF,z) for x,z in A]+[(x,YF,z) for x,z in B]+[(x,PR-8,z) for x,z in A]
maille('murf',V[:2*m_],[(i,i+1,m_+i+1,m_+i) for i in range(m_-1)],mu,False);maille('murb',[(-500,YF,0),(500,YF,0),(500,YF,-400),(-500,YF,-400)],[(0,1,2,3)],mu,False)
maille('niche',V[:m_]+V[2*m_:],[(i,i+1,m_+i+1,m_+i) for i in range(m_-1)],mi);maille('fond',[V[2*m_+i] for i in range(m_)],[tuple(range(m_))],mi,False)
for g,e in((1.3,.42),(2.6,.14)): fil([(x*(1+g/RX),YF-.1,z+(g if i not in(0,m_-1) else 0)*min(1,z/HD)) for i,(x,z) in enumerate(A)],e,or_,res=5)
ma,n,l,b=mat('marbre',rug=.18);no=bruit(n,l,.07,9,.62,dist=1.9);l.new(rampe(n,l,no.outputs[0],(.36,(.42,.36,.28)),(.52,(.72,.66,.56)),(.66,(.84,.80,.72))).outputs[0],b.inputs['Base Color']);b.inputs['Coat Weight'].default_value=.3
bloc((2*RX+9,PR+6,2.4),(0,PR/2-8-3,-1.2),ma,.35);bloc((2*RX+6.5,1.2,1.0),(0,YF-4.6,-2.8),ma,.25)
# vase blanc et rameaux d'olivier
cer,n,l,b=mat('vase',(.78,.72,.62),.5);VX,VY=14.2,3.0;v_=tour([(0,0),(1.9,0),(2.9,1.2),(3.3,3.4),(2.7,6.0),(1.35,7.8),(1.05,9.2),(1.4,10.1),(1.2,10.1),(.85,9.2)],cer);v_.location=(VX,VY,0)
tig,*_=mat('tige',(.16,.11,.05),.8);fe,n,l,b=mat('olivier',(.10,.17,.07),.5)
for i in range(6):
    a=rng.uniform(-.75,.35);h=rng.uniform(9,16);q=[(VX+math.sin(a)*h*u*(.35+.65*u),VY-1.5*u*(i%3-1),9+h*u*(1-.18*u)) for u in np.linspace(0,1,16)];fil(q,.09,tig)
    for k in range(4,16):
        for s in(-1,1):
            x,y,z=q[k];L_=rng.uniform(1.5,2.3);e=maille('f',[(0,0,0),(.24,.06,.3*L_),(.20,.08,.7*L_),(0,.05,L_),(-.20,.08,.7*L_),(-.24,.06,.3*L_)],[(0,1,2,3,4,5)],fe);e.location=(x,y,z);e.rotation_euler=(rng.uniform(-.5,.5),s*rng.uniform(.6,1.2)+a,rng.uniform(-1,1))
# lumieres : soleil du matin qui monte, ombre de moucharabieh
S_,So,gob,Ls=soleil((-.85,-1.0,.62),7.0,(1,.78,.50),1.3,(150,.3),110)
pa,pao=panneau((-26,-44,30),(0,0,14),15000,14,(1,.86,.66));panneau((48,-60,20),(0,0,14),15000,40,(.78,.90,1));panneau((0,-3,48),(0,2,10),1600,8,(1,.84,.6));monde((.20,.24,.24),.45)
pou,n,l,b=mat('poussiere',(1,.85,.55));b.inputs['Emission Color'].default_value=(1,.82,.5,1);b.inputs['Emission Strength'].default_value=1.1
PO=[]
for i in range(46):
    o=tour([(0,-.055),(.055,0),(0,.055)],pou,seg=8);PO.append((o,rng.uniform([-22,-24,6],[18,-6,58]),rng.uniform(0,6,3)))
def anime(t):
    for i,o in enumerate(FE):
        f=(i+1)/NP;u=1-ez((t-3.35-.95*f)/1.15);ph=math.radians(50)*f**1.15*u if t>=3.0 else 0;ph+=.022*math.sin(7*t+5*f)*u*f
        th=ph*(1.28-.56*S/S[-1]);ds=S[1]-S[0];X=-LW/2+np.concatenate([[0],np.cumsum(np.cos(th[1:])*ds)]);Y=-EA-.06-(LE-EA-.25)*f-np.concatenate([[0],np.cumsum(np.sin(th[1:])*ds)])
        P=np.zeros((2*(NS+1),3));P[:,0]=np.tile(X,2);P[:,1]=np.tile(Y,2);P[:NS+1,2]=.42;P[NS+1:,2]=LH-.42;o.data.vertices.foreach_set('co',P.astype('f').ravel());o.data.update()
    uc=1-ez((t-4.25)/1.35);cv.rotation_euler=(0,0,-math.radians(62)*uc if 3.0<=t<6.2 else 0)
    s=np.linspace(0,1,NV);x=2.2+.25*np.sin(3*s+1.6*t)*s;y=-EA-.1-1.9*np.minimum(s*2.2,1)**2*0-.9*np.sin(np.minimum(s*1.6,1)*1.57)*(s>.12)-.35*np.sin(4*s-1.9*t)*s;z=.5-s*5.6
    P=np.stack([np.stack([x-.28,y,z],1),np.stack([x+.28,y+.05,z-(s>.98)*.35],1)],1).reshape(-1,3);sg.data.vertices.foreach_set('co',P.astype('f').ravel());sg.data.update()
    j=ez((t-6.3)/3.4) if t>=6.2 else .5;S_.energy=2.2+6.8*j;gob.location=Ls*110+Vector((-3+.55*t,1.5-.25*t,0))
    k=t/3.2;pao.location=(-34+52*k,-40,26) if t<3.2 else (-26,-44,30);pao.rotation_euler=(pao.location-Vector((0,0,14))).to_track_quat('Z','Y').to_euler();pa.energy=21000 if t<3.2 else 15000
    for o,p,h in PO: o.hide_render=bool(t<6.2);o.location=(p[0]+1.2*math.sin(.35*t+h[0]),p[1]+.8*math.sin(.3*t+h[1]),p[2]+.25*(t-6)*math.sin(h[2])+.5*math.sin(.4*t+h[2]))
def camera(t):
    if t<3.2: u=t/3.2;return [.6-1.0*u,-2.6,13.5+2.0*u,-22+12*u,16-2*u,60,14.6+.8*u,1.3]
    if t<6.2: u=(t-3.2)/3;return [3.8-2.6*u,-7.0+2.5*u,14.6,47-20*u,15-2*u,95,40-5.5*u,1.1]
    u=ez((t-6.2)/4.2);v=(t-6.2)/8.8;s=mel([0,-2,15,-16,8,120,36,1.0],[0,0,22.5,-5,3,230,88,1.0],u);s[3]+=4*v;s[6]*=1-.035*v;return s
if __name__=='__main__': rendre(camera,anime,ev=float(os.environ.get('EV','.1')),rebonds=2)
