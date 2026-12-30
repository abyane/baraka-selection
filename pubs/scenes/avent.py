import sys,os;sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from studio import *
# calendrier du Ramadan pour enfants, accroche au mur d'une chambre le soir : les etoiles se collent une a une jusqu'a l'Aid
ici=os.path.dirname(os.path.abspath(__file__))
# affiche (image tiree de avent_affiche.html), 40 x 56 cm, legerement souple
pap,n,l,b=mat('papier',rug=.85);im=n.new('ShaderNodeTexImage');im.image=bpy.data.images.load(ici+'/avent_affiche.png');l.new(im.outputs[0],b.inputs['Base Color']);b.inputs['Specular IOR Level'].default_value=.15
def creux(x,z): return -.35*math.cos(x/40*math.pi)*math.sin((z+28)/56*math.pi)+.05*math.sin(z*.35+x*.1)
nx,nz=24,34;v=[(-20+40*i/nx,creux(-20+40*i/nx,-28+56*j/nz),-28+56*j/nz) for j in range(nz+1) for i in range(nx+1)]
af=maille('affiche',v,[(j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i+1,(j+1)*(nx+1)+i) for j in range(nz) for i in range(nx)],pap)
uv=af.data.uv_layers.new()
for lo in af.data.loops: x,_,z=af.data.vertices[lo.vertex_index].co;uv.data[lo.index].uv=((x+20)/40,(z+28)/56)
bo=bois((.30,.14,.05),(.48,.25,.10),(.62,.36,.16),1.0,(.12,1,1))
for z in(28.2,-28.2): bloc((43,1.5,1.7),(0,.1,z),bo,.3)
corde,*_=mat('corde',(.75,.62,.42),.9);fil([(-19,.0,29),(0,.6,33.2),(19,.0,29)],.16,corde);cl=tour([(0,0),(.55,0),(.6,.25),(.3,.5),(0,.55)],laiton(.25),seg=32);cl.location=(0,.9,33.3);cl.rotation_euler=(math.radians(90),0,0)
# etoiles autocollantes, dorees et rebondies
orf,n,l,b=mat('feuille',(1,.70,.22),.27,.8);relief(n,l,b,bruit(n,l,5,3,.5).outputs[0],.10,.03);b.inputs['Coat Weight'].default_value=.5
NA=60
def contour(r):
    # etoile a cinq branches aux pointes arrondies
    p=[]
    for k in range(NA):
        a=2*math.pi*k/NA;q=abs(((a/(2*math.pi/5)+.5)%1)-.5)*2;p.append((r*(.60+.40*(1-q)**1.35)*math.sin(a),r*(.60+.40*(1-q)**1.35)*math.cos(a)))
    return p
an=[(1.0,0),(1.0,.05),(.95,.13),(.80,.22),(.55,.29),(.28,.32)]
V=[(x*f,-h,z*f) for f,h in an for x,z in contour(2.45)]+[(0,-.33,0)]
F=[(i*NA+k,i*NA+(k+1)%NA,(i+1)*NA+(k+1)%NA,(i+1)*NA+k) for i in range(len(an)-1) for k in range(NA)]+[((len(an)-1)*NA+k,(len(an)-1)*NA+(k+1)%NA,len(an)*NA) for k in range(NA)]
BASE=np.array(V);E=[]
rng=np.random.default_rng(5)
# instant ou chaque etoile est collee
TP=[1.35,2.55]+[-1]*10+[4.0,4.45,4.9]+list(np.linspace(6.75,8.65,14))+[9.05]
for k in range(30):
    x,z=-15+6*(k%6),9-6*(k//6);o=maille('e%d'%k,V,F,orf);o.rotation_euler=(0,rng.uniform(-.13,.13),0);E.append((o,x+rng.uniform(-.12,.12),z-.1+rng.uniform(-.12,.12),creux(x,z)-.03,TP[k],rng.uniform(-1,1)))
DUR=lambda k:.95 if k<2 else .6 if k<15 else .55
# chambre : mur, etagere, jouets de bois, veilleuse
mu=enduit('mur',(.30,.105,.066),(.42,.165,.105),.8,.03);maille('m',[(-300,1.6,-200),(300,1.6,-200),(300,1.6,300),(-300,1.6,300)],[(0,1,2,3)],mu,False)
ZE=-33.5;bloc((96,17,2.2),(0,-6.8,ZE-1.1),bo,.3)
teintes=[(.62,.13,.07),(.80,.36,.09),(.86,.62,.24),(.16,.36,.27),(.08,.20,.36)]
def peint(c): m,n,l,b=mat('p',c,.45);b.inputs['Coat Weight'].default_value=.25;return m
for i,c in enumerate(teintes):   # arches a empiler
    r=6.6-1.25*i;pr=[(r*math.cos(a),r*math.sin(a)) for a in np.linspace(0,math.pi,40)];pi=[((r-1.15)*math.cos(a),(r-1.15)*math.sin(a)) for a in np.linspace(math.pi,0,40)];p=pr+pi;m=len(p)
    q=[(x-19.5,-9.2,z+ZE) for x,z in p]+[(x-19.5,-5.4,z+ZE) for x,z in p]
    o=maille('arche',q,[(j,j+1,m-2-j,m-1-j) for j in range(39)]+[(m+m-1-j,m+m-2-j,m+j+1,m+j) for j in range(39)]+[(j,m+j,m+(j+1)%m,(j+1)%m) for j in range(m)],peint(c),False);mo=o.modifiers.new('b','BEVEL');mo.width=.12;mo.segments=2
for x,z,c,r in[(6.5,0,(.80,.36,.09),.2),(10.9,0,(.16,.36,.27),-.15),(8.6,3.9,(.86,.62,.24),.4)]: bloc((3.8,3.8,3.8),(x,-8,ZE+1.92+z),peint(c),.3,rz=r)
vl,n,l,b=mat('veilleuse',(1,.85,.6),.5);b.inputs['Emission Color'].default_value=(1,.60,.27,1);b.inputs['Emission Strength'].default_value=2.2
no=bruit(n,l,.35,5,.6);l.new(rampe(n,l,no.outputs[0],(.35,(1,.46,.17)),(.6,(1,.72,.40))).outputs[0],b.inputs['Emission Color'])
RL=4.6;lu=tour([(0,-RL)]+[(RL*math.sin(a),-RL*math.cos(a)) for a in np.linspace(.06,math.pi-.06,40)]+[(0,RL)],vl,seg=64);lu.location=(20,-7.5,ZE+RL+.9)
tour([(0,0),(2.6,0),(2.7,.3),(2.5,.9),(1.8,1.3),(0,1.3)],bo,seg=48).location=(20,-7.5,ZE)
pt=bpy.data.lights.new('v','POINT');pt.energy=15000;pt.color=(1,.60,.30);pt.shadow_soft_size=4;po=lier(bpy.data.objects.new('v',pt));po.location=(20,-14,ZE+8)
# guirlande de petites lumieres au-dessus
amp=[];fi,*_=mat('fil',(.10,.05,.03),.8)
def gz(x): return 49+(abs(x)%30-15)**2/15**2*4.5-abs(x)*.02
fil([(x,.9,gz(x)) for x in np.linspace(-60,60,120)],.10,fi)
for k in range(24):
    x=-57.5+5*k;m=bpy.data.materials.new('a');m.use_nodes=True;nn=m.node_tree.nodes;e=nn.new('ShaderNodeEmission');e.inputs[0].default_value=(1,.62,.25,1);m.node_tree.links.new(e.outputs[0],nn['Material Output'].inputs[0])
    o=tour([(0,-.75)]+[(.62*math.sin(a),-.75*math.cos(a)) for a in np.linspace(.2,2.9,12)]+[(0,.75)],m,seg=20);o.location=(x,.5,gz(x)-.8);amp.append(e)
# lumiere d'ensemble
soleil((-.8,-1.1,.9),1.1,(1,.80,.62),3,(110,.3),70);panneau((-55,-70,45),(0,0,0),62000,45,(1,.83,.66));gl,go=panneau((38,-40,22),(0,0,2),14000,14,(1,.74,.46));monde((.42,.32,.26),.5)
def anime(t):
    for k,(o,x,z,y,tp,s) in enumerate(E):
        u=(t-tp+DUR(k))/DUR(k) if tp>0 else float(t>=3.2)   # tp<0 : posee entre les deux plans
        o.hide_render=bool(u<=0)
        if u<=0: continue
        a=ez(min(u/.72,1));c=1-ez((u-.55)/.45)      # approche, puis l'etoile s'applique d'une pointe a l'autre
        o.location=(x+(1-a)*(2.6*s+1.2),y-(1-a)*8.5,z+(1-a)*3.2)
        q=BASE.copy();p=(q[:,0]*.55+q[:,2]*.83)/2.45+1;q[:,1]-=c*.62*np.maximum(p-.5,0)**2
        r=t-tp;f=1+.10*math.exp(-r*7)*math.sin(r*22) if r>0 else 1;o.scale=(f,1,f)
        o.data.vertices.foreach_set('co',q.astype('f').ravel());o.data.update();o.rotation_euler.x=.35*(1-a);o.rotation_euler.z=.5*s*(1-a)
    for k,e in enumerate(amp): e.inputs[1].default_value=(5+1.6*math.sin(1.5*t+k*2.1))*(1+.9*math.exp(-max(t-9.05,0)*1.3)*(t>=9.05))
    go.location.x=38-9*t/15*4;gl.energy=14000*(1+.5*math.exp(-max(t-9.05,0)*2)*(t>=9.05))
def camera(t):
    if t<3.2: u=t/3.2;return [-12.2+.6*u,-.4,8.9,-22+8*u,-6+2*u,62,22.5-1.5*u,1.6]
    if t<6.2: u=(t-3.2)/3;return [-9.6+1.6*u,-.4,-2.6,22-9*u,5,70,31-2*u,1.7]
    u=ez((t-6.2)/4.2);v=(t-6.2)/8.8
    s=mel([4,-.4,-5,-15,2,100,44,1.8],[0,0,-4,-6,1.5,270,130,1.2],u);s[3]+=5*v;s[5]=100*2.7**u;s[6]=44*(130/44)**u*(1-.035*v);return s
if __name__=='__main__': rendre(camera,anime,ev=float(os.environ.get('EV','.2')),rebonds=2)
