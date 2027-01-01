import sys,os;sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from studio import *
# compteurs de dhikr a bague (lot de 10), echelle x5 : le bouton s'enfonce, le chiffre avance ; les bagues se posent une a une sur leurs chevilles de bois
rng=np.random.default_rng(31)
def lin(h): return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 if int(h[i:i+2],16)>10 else int(h[i:i+2],16)/3294 for i in(0,2,4))
COUL=['0f6b4f','f4efe4','1f3f8c','f2b21c','d9412b','18a7a4','7b4bb3','ef7fa5','1c1c20','f07a22']
chro=laiton(.16,(.88,.88,.90));noirm,*_=mat('cadre',(.012,.012,.014),.22);lcd,n,l,b=mat('lcd',(.44,.52,.40),.30);b.inputs['Coat Weight'].default_value=.8;b.inputs['Coat Roughness'].default_value=.04;b.inputs['Emission Color'].default_value=(.55,.66,.48,1);b.inputs['Emission Strength'].default_value=.10
enc,*_=mat('encre',(.010,.016,.014),.4);fan,*_=mat('fantome',(.37,.44,.34),.4)
A_,B_,EP=9.6,7.6,5.2   # demi-largeur, demi-hauteur, epaisseur du boitier
YB=-7.4                # dos du boitier (axe de la cheville en x=y=0, face vers -y)
def ovale(a,b,ex,n_=120):
    u=np.linspace(0,2*np.pi,n_,endpoint=False);c,s=np.cos(u),np.sin(u);return np.stack([a*np.sign(c)*abs(c)**(2/ex),b*np.sign(s)*abs(s)**(2/ex)],1)
def galet(a,b,ex,prof,m,x0=0,z0=0,y0=0,nom='galet'):   # prof : [(facteur de retrait, avancee vers -y)]
    V=[];n_=120
    for ret,h in prof: V+=[(x+x0,y0-h,z+z0) for x,z in ovale(max(a-ret,.01),max(b-ret,.01),ex,n_)]
    F=[(i*n_+k,i*n_+(k+1)%n_,(i+1)*n_+(k+1)%n_,(i+1)*n_+k) for i in range(len(prof)-1) for k in range(n_)];return maille(nom,V,F,m)
rond=lambda e,r,d=.5:[(e*.2+r*(1-math.sin(u)),r*(1-math.cos(u))*.8) for u in np.linspace(.0,1.57,8)][:0]+[(e,0),(.25,.3),(0,1.0),(0,EP-2.0)]+[(2.0*(1-math.cos(u)),EP-2.0+2.0*math.sin(u)) for u in np.linspace(.15,1.45,10)]+[(3.2,EP+.10),(6,EP+d*.5),(A_*.99,EP+d*.6)]
SEG={'a':((0,1),1),'b':((1,.5),0),'c':((1,-.5),0),'d':((0,-1),1),'e':((-1,-.5),0),'f':((-1,.5),0),'g':((0,0),1)}
CH=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgedc','abc','abcdefg','abcdfg']
class Compteur:
    def __init__(s,k,val):
        s.e=lier(bpy.data.objects.new('compteur',None));c=lin(COUL[k]);m,n,l,b=mat('plastique',c,.30);b.inputs['Coat Weight'].default_value=.55;b.inputs['Coat Roughness'].default_value=.08;b.inputs['Subsurface Weight'].default_value=0
        ms,n,l,b=mat('silicone',tuple(x*.82 for x in c),.55);s.L=[]
        P=s.L.append;P(galet(A_,B_,2.7,rond(1.2,2.0),m,y0=YB));P(galet(A_+.05,B_+.05,2.7,[(.12,2.4),(-.06,2.48),(-.06,2.66),(.12,2.74)],chro,y0=YB))
        yf=YB-EP-.34;s.yf=yf
        P(galet(7.0,2.75,5,[(0,0),(0,.34),(.10,.42),(.30,.44),(.42,.36)],noirm,0,2.5,yf+.10));P(galet(6.55,2.3,5,[(0,0),(.4,0),(2.29,0)],lcd,0,2.5,yf-.27))
        s.seg=[]
        for d in range(5):
            cx=-4.72+2.36*d;D={}
            for kk,((sx,sz),hor) in SEG.items():
                w,h=.74,1.48;x,z=cx+sx*w,2.5+sz*h/1.0*1.0;lo,ep=(.62,.15) if hor else (.62,.15)
                if not hor: z=2.5+sz*h*1.0
                q=[(-lo,0),(-lo+ep,ep),(lo-ep,ep),(lo,0),(lo-ep,-ep),(-lo+ep,-ep)] if hor else [(0,-lo),(ep,-lo+ep),(ep,lo-ep),(0,lo),(-ep,lo-ep),(-ep,-lo+ep)]
                it=.10*(z-2.5);o=maille('seg',[(x+p+.10*(z+r-2.5),yf-.30,z+r) for p,r in q],[tuple(range(6))],enc,False);D[kk]=o;P(o)
                P(maille('fant',[(x+p+.10*(z+r-2.5),yf-.285,z+r) for p,r in q],[tuple(range(6))],fan,False))
            s.seg.append(D)
        # bouton principal et petit bouton de remise a zero
        P(galet(3.0,2.45,2.2,[(0,0),(0,.3),(.14,.42),(.34,.42),(.42,.2)],chro,0,-3.1,yf+.12));s.bt=galet(2.52,1.98,2.2,[(0,0),(0,.95),(.10,1.14),(.34,1.25),(1.1,1.16),(2.5,1.02)],m,0,-3.1,yf+.1);P(s.bt)
        P(galet(.85,.85,2,[(0,0),(0,.2),(.1,.3),(.25,.3)],chro,5.5,-3.1,yf+.12));P(galet(.58,.58,2,[(0,0),(0,.45),(.12,.56),(.57,.58)],m,5.5,-3.1,yf+.1))
        # bague de silicone
        R,ep,ha=7.3,.75,2.9;an=np.linspace(0,2*np.pi,120,endpoint=False);pr=[(R,-ha),(R+ep*.6,-ha),(R+ep,-ha+.4),(R+ep,ha-.4),(R+ep*.6,ha),(R,ha),(R-.1,0)];pr=pr+[pr[0]]
        P(tour(pr,ms,seg=120))
        for o in s.L: o.parent=s.e
        s.val=None;s.met(val)
    def met(s,v):
        if v==s.val: return
        s.val=v
        for d,D in zip(f'{v:05d}',s.seg):
            for k,o in D.items(): o.hide_render=bool(k not in CH[int(d)])
    def presse(s,x): s.bt.location=(0,.78*x,0)
    def voir(s,v):
        for o in s.L:o.hide_render=bool(not v)
        if v: w=s.val;s.val=None;s.met(w)
# gradins et chevilles
pl=enduit('gradin',(.50,.155,.085),(.66,.235,.135),.75,.035);hb=bois((.060,.022,.009),(.135,.055,.022),(.215,.095,.040),.55,(1,1,.10))
RANG=[(0,[-24,0,24]),(1,[-36,-12,12,36]),(2,[-24,0,24])];DY,DZ=27.,23.;POS=[]
for r,xs in RANG:
    bloc((118,DY+.02 if r<2 else 60,DZ*(r+1)),(0,r*DY+(0 if r<2 else 16.5),DZ*(r+1)/2-DZ),pl,.8)
    for x in xs: POS.append((x,r*DY-1.0,r*DZ))
HP=17.5
for x,y,z in POS:
    o=tour([(0,HP),(6.0,HP),(6.35,HP-.08),(6.65,HP-.35),(6.75,HP-.8),(7.1,0)],hb,seg=90);o.location=(x,y,z)
sol(pl,900,-DZ);fo=enduit('fond',(.56,.19,.10),(.70,.27,.155),.8,.012);maille('m',[(-500,120,-200),(500,120,-200),(500,120,500),(-500,120,500)],[(0,1,2,3)],fo,False)
# ordre : 0 = devant au centre (heros, emeraude) ; 1 = devant a droite ; puis les autres
ORD=[1,2,0,3,6,4,5,7,9,8];VAL=[30,0,7,99,12,34,66,3,100,21]
C=[Compteur(k,VAL[k]) for k in range(10)]
ZR=11.6   # hauteur de la bague sur la cheville
ARR=[-9,3.05]+[6.55+.36*i for i in range(8)]
PRS0=[.6,1.4,2.2];PRS1=[4.4,5.2]
soleil((-.9,-.75,.95),4.3,(1,.86,.68),2.2,(330,.25),200);panneau((-80,-110,90),(0,0,15),95000,46,(1,.90,.78));panneau((100,-90,40),(0,20,20),50000,60,(1,.80,.72));panneau((0,-70,140),(0,20,20),60000,50,(1,.95,.88));monde((.50,.40,.36),.5)
def appui(t,L): return max([math.exp(-((t-a)/.085)**2) for a in L]+[0])
def anime(t):
    for k in range(10):
        x,y,z=POS[ORD[k]];c=C[k];q=(t-ARR[k])/.55;c.voir(q>0)
        if q<=0: continue
        if q<1: h=34*(1-q*q);rz=2.6*(1-q)**1.5
        else: w=(t-ARR[k]-.55);h=1.5*abs(math.sin(9*w))*math.exp(-6*w);rz=.10*math.exp(-4*w)*math.sin(16*w)
        c.e.location=(x,y,z+ZR+h);c.e.rotation_euler=(0,0,rz)
    C[0].met(30+sum(t>=a for a in PRS0));C[0].presse(appui(t,PRS0))
    C[1].met(sum(t>=a for a in PRS1));C[1].presse(appui(t,PRS1))
def camera(t):
    if t<3.2: u=t/3.2;return [.4,-13,10.9+.5*u,-24+13*u,13-3*u,90,30-3*u,1.5]
    if t<6.2: u=(t-3.2)/3;return [12+1.5*u,-9,13.5,15-9*u,9,170,84-9*u,1.8]
    u=ez((t-6.2)/3.6);v=(t-6.2)/8.8;s=mel([2,-6,16,-14,13,230,74,2.4],[0,22,31,-5,12,480,186,2.0],u);s[3]+=5*v;s[6]*=1-.035*v;return s
if __name__=='__main__': rendre(camera,anime,ev=float(os.environ.get('EV','.0')),rebonds=2)
