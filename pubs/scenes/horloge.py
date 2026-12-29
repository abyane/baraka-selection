import sys,os;sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from studio import *
# horloge numerique posee sur une console, au bord d'une fenetre : la nuit, l'heure change, l'aube entre
def arrondi(w,h,r,n=12):
    p=[]
    for cx,cy,a in[(w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)]:
        p+=[(cx+r*math.cos(math.radians(a+90*k/n)),cy+r*math.sin(math.radians(a+90*k/n))) for k in range(n+1)]
    return p
def dalle(w,h,ep,r,m,y0,z0,chanfrein=.25,nom='dalle'):
    """plaque verticale : face vers -y"""
    cs=[(0,-chanfrein),(chanfrein,0),(ep-chanfrein,0),(ep,-chanfrein)];v=[];k=0
    for y,d in cs:
        q=arrondi(w+2*d,h+2*d,max(r+d,.05));k=len(q);v+=[(x,y0+y,z0+z) for x,z in q]
    f=[(i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j) for i in range(3) for j in range(k)]+[tuple(range(k-1,-1,-1)),tuple(range(3*k,4*k))]
    o=maille(nom,v,f,m,False);return o
blanc,n,l,b=mat('coque',(.86,.84,.78),.32);b.inputs['Coat Weight'].default_value=.4
noir,n,l,b=mat('ecran',(.004,.007,.007),.10);b.inputs['Coat Weight'].default_value=1;b.inputs['Coat Roughness'].default_value=.04
or_=laiton(.22)
Z=9.4;dalle(33,17.4,3.2,2.6,blanc,0,Z);dalle(30.6,15,.5,1.7,noir,-.28,Z,.12)
fil([(x,-.30,Z+z) for x,z in arrondi(30.9,15.3,1.85)],.13,or_,True)
for s in(-1,1): bloc((7,5.4,.8),(s*8.5,1.6,.35),blanc,.3)
# segments lumineux
def led(nom,c,f):
    m=bpy.data.materials.new(nom);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;e=n.new('ShaderNodeEmission');e.inputs[0].default_value=(*c,1);e.inputs[1].default_value=f;l.new(e.outputs[0],n['Material Output'].inputs[0]);return m,e
AMB,eA=led('ambre',(1,.30,.03),1.0);VER,eV=led('vert',(.05,.85,.38),1.6);ETE,_=led('eteint',(.05,.06,.055),.10)
def seg(x0,z0,x1,z1,e,m,y=-.80):
    d=np.array([x1-x0,z1-z0]);L_=np.linalg.norm(d);d/=L_;p=np.array([-d[1],d[0]]);a=np.array([x0,z0])+d*.10*e/.42;b_=np.array([x1,z1])-d*.10*e/.42
    P=[a,a+(d+p)*e/2,b_+(-d+p)*e/2,b_,b_+(-d-p)*e/2,a+(d-p)*e/2];return maille('s',[(q[0],y,q[1]) for q in P],[(0,1,2,3,4,5)],m,False)
CH={'0':'abcdef','1':'bc','2':'abged','3':'abgcd','4':'fgbc','5':'afgcd','6':'afgedc','7':'abc','8':'abcdefg','9':'abcdfg'}
def chiffre(x,z,h,t,m,cache=None):
    w=h*.5;S={'a':(0,h,w,h),'b':(w,h,w,h/2),'c':(w,h/2,w,0),'d':(0,0,w,0),'e':(0,h/2,0,0),'f':(0,h,0,h/2),'g':(0,h/2,w,h/2)};out={}
    for k,(a,b_,c,d) in S.items(): out[k]=seg(x+a+z_pente(b_),z+b_,x+c+z_pente(d),z+d,h*.115,m if k in CH[t] else ETE)
    return out
z_pente=lambda h:h*.06
for x,t in[(-11.8,'0'),(-6.6,'5'),(1.0,'5')]: chiffre(x,Z-2.6,7.0,t,AMB)
der=chiffre(6.2,Z-2.6,7.0,'7',AMB)
for z in(-.2,2.2):
    m=dalle(.75,.75,.1,.3,AMB,-.83,Z+z,.02)
    m.location.x=-1.05
# cinq reperes de priere, le premier s'allume a l'aube
rep=[]
for i in range(5):
    x=-11.2+i*5.6;rep.append([seg(x-1.5,Z-5.2,x+1.5,Z-5.2,.42,VER),seg(x-1.5,Z-5.2,x+1.5,Z-5.2,.42,ETE)])
croi=[(1.0*math.cos(a),1.0*math.sin(a)) for a in np.linspace(.75,2*math.pi-.75,30)];ci=[(.42+.78*math.cos(a),.78*math.sin(a)) for a in np.linspace(2*math.pi-1.06,1.06,30)]
maille('lune',[(x+11.6,-.80,z+Z+4.6) for x,z in croi+ci],[(i,i+1,58-i,59-i) for i in range(29)],AMB,False)
# ondes de l'appel : anneaux fins et doux
OND,eO=led('onde',(1,.72,.35),1.0);ondes=[]
for k in range(3):
    c=fil([(math.cos(a),0,math.sin(a)) for a in np.linspace(0,2*math.pi,160)[:-1]],.012,OND,True);c.location=(0,4.4,Z);ondes.append(c)
# decor : console en noyer, mur, livre et tasse
nz=bois((.035,.014,.006),(.09,.036,.014),(.16,.066,.026),.5,(.10,1,1));bloc((160,34,3),(0,6,-1.55),nz,.25)
mu=enduit('mur',(.020,.060,.058),(.045,.105,.095),.75,.03);maille('m',[(-300,24,-150),(300,24,-150),(300,24,300),(-300,24,300)],[(0,1,2,3)],mu,False)
cer,n,l,b=mat('tasse',(.72,.62,.46),.35);t_=tour([(0,0),(2.3,0),(2.9,.3),(3.4,2.2),(3.55,5.6),(3.45,5.7),(3.25,5.5),(3.1,2.4),(2.4,.6),(0,.5)],cer);t_.location=(22,-1.5,0)
the,*_=mat('the',(.16,.045,.010),.08);tt=tour([(0,0),(3.2,0)],the);tt.location=(22,-1.5,4.7)
cu1,*_=mat('toile',(.035,.13,.10),.75);cu2,*_=mat('toile2',(.42,.16,.07),.75);pg,*_=mat('pages',(.80,.72,.56),.8)
for (w,d,h,z,m,r) in[(17,12.5,2.4,0,cu2,.10),(15.5,11.5,1.9,2.4,cu1,-.12)]:
    bloc((w,d,h),(-25.5,2,z+h/2),m,.12,rz=r);bloc((w-.7,d-.2,h-.5),(-25.5+.1,1.75,z+h/2),pg,.03,rz=r)
# lumieres
lu,_,gob,Ls=soleil((-1.0,-.95,.62),0,(1,.62,.34),2.2,(260,.35),160)
nuit,_=panneau((-60,-70,70),(0,5,8),0,50,(.35,.55,1));lamp,_=panneau((40,-40,30),(0,0,8),0,20,(1,.72,.45))
ecl=bpy.data.lights.new('halo','AREA');ecl.energy=0;ecl.size=12;ecl.color=(1,.56,.18);eo=lier(bpy.data.objects.new('halo',ecl));eo.location=(0,-4,Z);eo.rotation_euler=(math.radians(-60),0,0)
monde((.10,.16,.26),.10);fond=sc.world.node_tree.nodes['Background']
TC=4.0  # bascule de l'heure
def anime(t):
    j=ez((t-4.6)/6.5);lu.energy=7.0*j;nuit.energy=52000*(1-.75*j);lamp.energy=9000;ecl.energy=4200;fond.inputs[1].default_value=.10+.55*j
    fond.inputs[0].default_value=(.10+.25*j,.16+.10*j,.26-.06*j,1);gob.location=Ls*160+Vector((-10+1.3*t,4-.5*t,0))
    on='7' if t<TC else '8'
    for k,o in der.items(): o.data.materials[0]=AMB if k in CH[on] else ETE
    for i,(a,b) in enumerate(rep): f=(i==0 and t>=TC);a.hide_render=not f;b.hide_render=f
    eA.inputs[1].default_value=1.0*(1+.5*math.exp(-max(t-TC,0)*3)*(t>=TC))
    for k,o in enumerate(ondes):
        u=(t-6.6-.9*k)/4.2;v=0<u<1;o.hide_render=not v
        if v: r=18+34*u**.8;o.scale=(r,1,r);o.data.bevel_depth=.17*(1-u)/r+.0004
def camera(t):
    if t<3.2: u=t/3.2;return [6.5-1.2*u,-.6,Z+1.1,-24+6*u,8,58,13.5-1.0*u,1.5]
    if t<6.2: u=(t-3.2)/3;return [7.6,-.6,Z+.6,14-7*u,3+2*u,58,17-1.5*u,1.3]
    u=ez((t-6.2)/4.4);v=(t-6.2)/8.8
    a=[0,0,Z,20,5,110,30,1.3];b=[0,0,Z+4.5,-7,7,260,88,1.5];s=mel(a,b,u);s[3]+=5*v
    s[5]=110*(260/110)**u;s[6]=30*(88/30)**u*(1-.04*v);return s
if __name__=='__main__': rendre(camera,anime,ev=float(os.environ.get('EV','.2')),rebonds=2)
