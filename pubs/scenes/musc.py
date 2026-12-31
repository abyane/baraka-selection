import sys,os;sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from studio import *
# coffret de musc tahara blanc et rose : la goutte tombe du baton de verre, l'huile ondule, les bouchons d'or se referment
rng=np.random.default_rng(12)
or_=laiton(.17,(.95,.62,.26));orb=laiton(.10,(.98,.68,.32))
def verre(teinte=(.985,.98,.985),ior=1.45):
    m,n,l,b=mat('verre');g=n.new('ShaderNodeBsdfGlossy');g.inputs['Roughness'].default_value=.015;t=n.new('ShaderNodeBsdfTransparent');t.inputs[0].default_value=(*teinte,1);f=n.new('ShaderNodeFresnel');f.inputs[0].default_value=ior;x=n.new('ShaderNodeMixShader')
    l.new(f.outputs[0],x.inputs[0]);l.new(t.outputs[0],x.inputs[1]);l.new(g.outputs[0],x.inputs[2]);l.new(x.outputs[0],n['Material Output'].inputs[0]);return m
ve=verre()
def huile(c,c2):
    m,n,l,b=mat('huile',rug=.12);no=bruit(n,l,.55,4,.55,dist=1.6);l.new(rampe(n,l,no.outputs[0],(.3,c),(.7,c2)).outputs[0],b.inputs['Base Color']);b.inputs['Coat Weight'].default_value=1;b.inputs['Coat Roughness'].default_value=.03;b.inputs['Sheen Weight'].default_value=.2;return m
hb=huile((.80,.74,.70),(.93,.90,.87));hr=huile((.78,.26,.30),(.93,.50,.50))
cote=lambda a:1+.030*abs(math.cos(8*a))
PRO=[(0,0),(2.35,0),(2.75,.14),(2.98,.55),(3.05,1.3),(3.0,2.6),(2.75,3.7),(2.2,4.55),(1.6,5.05),(1.32,5.35)];COL=[(1.32,5.3),(1.30,5.9),(1.42,6.0),(1.48,6.12),(1.46,6.26),(1.34,6.34),(1.18,6.32),(1.10,6.2),(1.08,5.9)]
ZL=5.78   # niveau de l'huile dans le col
def flacon(x,y,mh):
    e=bpy.data.objects.new('flacon',None);lier(e);e.location=(x,y,0);L=[tour(PRO,ve,cote=cote,seg=192),tour(COL,ve,seg=96)]
    L.append(tour([(0,.32)]+[(max(r-.24,.02),z+(.32 if z<.5 else 0)) for r,z in PRO[1:]]+[(1.10,5.4),(1.06,ZL)],mh,cote=lambda a:1+.018*abs(math.cos(8*a)),seg=192))
    # surface de l'huile (grille polaire) pour les ondes
    nr,na=46,72;v=[(1.06*(i/(nr-1))*math.cos(2*math.pi*j/na),1.06*(i/(nr-1))*math.sin(2*math.pi*j/na),ZL) for i in range(nr) for j in range(na)]
    su=maille('surface',v,[(i*na+j,i*na+(j+1)%na,(i+1)*na+(j+1)%na,(i+1)*na+j) for i in range(nr-1) for j in range(na)],mh);L.append(su)
    # collier d'or perle
    L.append(tour([(1.40,5.10),(1.62,5.12),(1.66,5.25),(1.60,5.42),(1.38,5.46)],or_,seg=96))
    for k in range(26):
        a=2*math.pi*k/26;p=tour([(0,-.10),(.07,-.07),(.10,0),(.07,.07),(0,.10)],orb,seg=14);p.location=(1.66*math.cos(a),1.66*math.sin(a),5.26);L.append(p)
    # medaillon etoile sur le ventre
    for r,g in((.98,.045),(.62,.03)):
        q=[((r if k%2==0 else r*.765)*math.cos(k*math.pi/8),(r if k%2==0 else r*.765)*math.sin(k*math.pi/8)) for k in range(16)];L.append(fil([(px,-3.13+.055*px*px+.03*(pz**2),2.0+pz) for px,pz in q],g,orb,True))
    L.append(fil([(1.2*math.cos(a),-3.13+.055*(1.2*math.cos(a))**2+.03*(1.2*math.sin(a))**2,2.0+1.2*math.sin(a)) for a in np.linspace(0,2*math.pi,80)[:-1]],.04,orb,True))
    for o in L:o.parent=e
    return e,su,np.array(v)
def bouchon(perle):
    e=bpy.data.objects.new('bouchon',None);lier(e)
    L=[tour([(1.02,-.32),(1.05,0),(1.52,0),(1.60,.08),(1.60,.62),(1.50,.72),(1.36,.76),(1.42,.95)]+[(1.42*math.cos(u)**.75,.95+1.75*math.sin(u)) for u in np.linspace(.1,1.36,16)]+[(.34,2.72),(.22,2.85),(.32,3.0),(.30,3.12),(0,3.16)],or_,cote=lambda a:1+.022*math.cos(24*a),seg=288)]
    p=tour([(0,-.36)]+[(.36*math.sin(a),-.36*math.cos(a)) for a in np.linspace(.1,3.04,18)]+[(0,.36)],perle,seg=40);p.location=(0,0,3.44);L.append(p)
    for z,r in((.16,1.64),(.54,1.64)): L.append(fil([(r*math.cos(a),r*math.sin(a),z) for a in np.linspace(0,2*math.pi,90)[:-1]],.045,orb,True))
    L.append(tour([(0,-.3),(.17,-.3),(.165,-2.6),(.15,-3.2),(.20,-3.4),(.27,-3.62),(.26,-3.82),(.15,-3.98),(0,-4.02)],verre((.94,.93,.95),1.55),seg=40))
    # huile qui nappe le bout du baton
    for o in L:o.parent=e
    return e
pb,n,l,b=mat('perle',(.86,.82,.80),.16);b.inputs['Coat Weight'].default_value=1;b.inputs['Sheen Weight'].default_value=.3
pr_,n,l,b=mat('perle rose',(.85,.50,.52),.16);b.inputs['Coat Weight'].default_value=1
F1,S1,V1=flacon(-3.3,0,hb);F2,S2,V2=flacon(3.7,1.6,hr);B1=bouchon(pb);B2=bouchon(pr_)
film=tour([(0,0)]+[(np.interp(z,[0,.02,.08,.2,.32,.45,.62,.8,.95],[.02,.10,.20,.278,.292,.276,.232,.192,.172]),z) for z in np.linspace(.004,.95,48)**1.0],hb,seg=48);film.parent=B1;film.location=(0,0,-4.06)
gt=tour([(0,-.27)]+[(.25*math.sin(a)*(.5+.5*math.cos(a*.72)),-.27*math.cos(a)+.10*(a/math.pi)**4) for a in np.linspace(.08,3.08,36)]+[(0,.37)],hb,seg=48)
# decor : plateau de pierre, satin lavande, petales
pi_,n,l,b=mat('pierre',rug=.22);no=bruit(n,l,.09,9,.62,dist=1.8);l.new(rampe(n,l,no.outputs[0],(.32,(.085,.060,.105)),(.55,(.155,.115,.18)),(.72,(.30,.235,.31))).outputs[0],b.inputs['Base Color']);b.inputs['Coat Weight'].default_value=.4
tour([(0,-.9),(10.6,-.9),(10.9,-.75),(10.9,-.18),(10.7,0),(0,0)],pi_,seg=160).location=(0,.5,0);sol(pi_,300,-.9)
sa,n,l,b=mat('satin',(.150,.100,.195),.36);b.inputs['Sheen Weight'].default_value=.5;b.inputs['Sheen Tint'].default_value=(.85,.72,1,1);b.inputs['Anisotropic'].default_value=.5
gx,gz=np.meshgrid(np.linspace(-60,60,420),np.linspace(-1,75,60));gy=20+1.6*np.sin(.42*gx+.5*np.sin(.05*gz))+.9*np.sin(.83*gx+1.2+.02*gz)+.35*np.sin(1.9*gx+.03*gz)
maille('drape',np.stack([gx,gy,gz],-1).reshape(-1,3),[(j*420+i,j*420+i+1,(j+1)*420+i+1,(j+1)*420+i) for j in range(59) for i in range(419)],sa)
def petale(c,t):
    m,n,l,b=mat('petale',c,.6);b.inputs['Sheen Weight'].default_value=.4;V=[];nu,nv=14,14
    for i in range(nu):
        for j in range(nv):
            u=i/(nu-1);v=j/(nv-1)*2-1;w=math.sin(math.pi*min(u*.93+.07,1)**.72)**.8;x=v*w*.62;V.append((x*t,(u-.5)*1.7*t,(.55*x*x+.35*(u-.45)**2+.05*math.sin(5*u+3*v))*t))
    o=maille('petale',V,[(i*nv+j,i*nv+j+1,(i+1)*nv+j+1,(i+1)*nv+j) for i in range(nu-1) for j in range(nv-1)],m);o.modifiers.new('e','SOLIDIFY').thickness=.03;return o
ros=[(.85,.48,.52),(.90,.66,.66),(.90,.84,.80)]
for k,(x,y) in enumerate([(-7.6,-3.4),(-6.2,-5.4),(-.4,-4.6),(1.5,-6.2),(6.9,-3.6),(8.3,-1.5),(5.0,-5.6),(-8.8,.5),(.6,-2.9),(-3.0,-6.8)]): o=petale(ros[k%3],rng.uniform(.75,1.15));o.location=(x,y,.12);o.rotation_euler=(rng.uniform(-.2,.2),rng.uniform(-.25,.25),rng.uniform(0,6))
VOL=[(petale(ros[k%3],1.0),*q) for k,q in enumerate([(-7.5,-2.5,0,.6),(7.8,-1.0,1.1,2.1),(1.0,-4.5,2.6,4.0),(-1.0,5.5,.7,5.2)])]
# lumieres
soleil((-.9,-.7,.85),2.3,(1,.86,.78),2.0,(120,.35),75);panneau((-17,-13,17),(0,0,3),2300,9,(1,.90,.86));panneau((19,-9,12),(0,0,3),1700,8,(.86,.80,1));panneau((2,14,24),(0,0,4),2100,12,(1,.84,.90));monde((.26,.21,.32),.55)
TG=1.45;G=46.;ZM=6.34
def onde(su,V,t0,t,a):
    r=np.hypot(V[:,0],V[:,1]);q=t-t0;z=V[:,2].copy()
    if q>0: fr=np.clip((q*2.4-r)/.25,0,1);z+=a*np.exp(-2.0*q)*np.cos(13*r-26*q)*fr*np.clip((1.06-r)/.08,0,1)
    if q>0: z-=.16*np.exp(-9*q)*np.exp(-(r/.22)**2)
    P=V.copy();P[:,2]=z;su.data.vertices.foreach_set('co',P.astype('f').ravel());su.data.update()
def anime(t):
    # bouchon blanc : au-dessus du col, puis il se referme pendant la revelation
    f=ez((t-6.5)/2.45);zb=ZM+4.02+1.55+.12*math.sin(1.6*t) if t<3.2 else ZM+6.2
    if t>=6.2: zb=ZM+(6.2)*(1-f)
    B1.location=(-3.3,0,zb);B1.rotation_euler=(0,0,3.6*(1-f) if t>=6.2 else 0)
    f2=ez((t-3.2)/1.85);B2.location=(3.7,1.6,ZM+5.0*(1-f2) if t>=3.2 else ZM+7);B2.rotation_euler=(0,0,5.5*(1-f2))
    # goutte : elle gonfle, s'etire, se detache
    bout=ZM+4.02+1.55+.12*math.sin(1.6*min(t,TG))-4.04
    for q in(0,1.55):
        u=(t-q)/TG if t>=q else 0
        if u>0: break
    q=0 if t<1.72 else 1.72;u=t-q;g=min(max(u/TG,0),1);ta=max(u-TG,0);z=bout-.05-.27*g**1.3-.5*G*ta*ta
    gt.hide_render=bool(t>=3.2 or z<ZL or u<.05);e=.25+.75*g**.8;st=1+.35*max(0,g-.8)/.2 if ta==0 else 1.12;gt.scale=(e/math.sqrt(st),e/math.sqrt(st),e*st);gt.location=(-3.3,0,z)
    tc=math.sqrt(2*(bout-.35-ZL)/G);t1=TG+tc;onde(S1,V1,t1 if t<1.72+t1 else 1.72+t1,t,.075);onde(S2,V2,3.55,t,.05)
    for o,x,y,d,p in VOL:
        w=t-6.0-d;o.hide_render=bool(w<0 or t<6.2);zz=max(17-2.15*w,.2);k=1 if zz>.2 else 0
        w_=min(w,(17-.2)/2.15);o.location=(x+1.1*math.sin(1.1*w_+p),y+.5*math.sin(.9*w_),zz);o.rotation_euler=((.9*math.sin(1.3*w_+p))*min(1,(zz-.2)/2),(.8*math.sin(1.7*w_))*min(1,(zz-.2)/2),p+.7*w_)
def camera(t):
    if t<3.2: u=t/3.2;return [-3.3,0,6.75+.1*u,-20+8*u,20+3*u,26,5.6-.5*u,.35]
    if t<6.2: u=(t-3.2)/3;return [3.7,1.6,6.1-.6*u,26-12*u,7+2*u,40,13.0-1.0*u,.5]
    u=ez((t-6.2)/4.4);v=(t-6.2)/8.8
    s=mel([-2.0,0,6.6,-16,10,50,16,.7],[.1,0,5.2,2,9,110,28,.6],u);s[3]+=5*v;s[5]=50*2.2**u;s[6]=16*(28/16)**u*(1-.035*v);return s
if __name__=='__main__': rendre(camera,anime,ev=float(os.environ.get('EV','.2')),rebonds=2)
