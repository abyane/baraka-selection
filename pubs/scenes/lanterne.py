import sys,os;sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from studio import *
rng=np.random.default_rng(3)
or_=laiton(.26,(.80,.50,.17));fonce=laiton(.4,(.30,.17,.06))
NB=6;R=6.0;Z0,Z1=2.2,19.0   # cage hexagonale
S=lambda k,r=R:(r*math.cos(math.pi/3*k+math.pi/6),r*math.sin(math.pi/3*k+math.pi/6))
hexa=lambda a:math.cos(math.pi/6)/math.cos(((a-math.pi/6)%(math.pi/3))-math.pi/6)
# socle et toit : prismes hexagonaux moulures
def prisme(prof,m): return tour([(r/ math.cos(math.pi/6)*1.0,z) for r,z in prof],m,cote=lambda a:hexa(a)*1.0,seg=96,lisse=False)
for o in[prisme([(0,0),(6.9,0),(7.0,.12),(7.0,.55),(6.7,.75),(6.1,.9),(5.9,1.3),(6.1,1.6),(6.35,1.75),(6.35,2.1),(6.2,2.2),(0,2.2)],or_),
 prisme([(4.2,18.9),(6.35,18.9),(6.6,19.05),(6.75,19.4),(6.6,19.75),(6.1,19.95),(5.6,20.3),(5.45,20.5)],or_)]: pass
for k in range(6):
    a=math.pi/3*k+math.pi/6;pied=tour([(0,0),(.55,0),(.75,-.3),(.7,-.75),(.35,-1.0),(0,-1.05)],or_,seg=32);pied.location=(6.3*math.cos(a),6.3*math.sin(a),0)
# dome a cotes, col, fleuron, anneau
dome=[(5.35,20.4),(5.5,20.9)]+[(5.5*math.cos(u)**.8+.0,20.9+5.2*math.sin(u)) for u in np.linspace(.08,1.30,22)]
cot=lambda a:1+.028*abs(math.cos(6*a))
tour(dome,or_,cote=cot,seg=288)
zt=dome[-1][1];rt=dome[-1][0]
tour([(rt,zt-.05),(rt+.15,zt+.1),(rt*.8,zt+.45),(.8,zt+.6),(.65,zt+.9),(.95,zt+1.2),(1.0,zt+1.45),(.7,zt+1.75),(.35,zt+1.95),(.3,zt+2.3),(0,zt+2.35)],or_,seg=64)
fil([(1.55*math.cos(u),0,zt+3.6+1.55*math.sin(u)) for u in np.linspace(0,2*math.pi,60)[:-1]],.17,or_,True)
# piliers
for k in range(6):
    x,y=S(k,6.55);p=tour([(.42,Z0),(.42,Z0+.5),(.26,Z0+.7),(.24,(Z0+Z1)/2-.6),(.36,(Z0+Z1)/2-.3),(.36,(Z0+Z1)/2+.3),(.24,(Z0+Z1)/2+.6),(.26,Z1-.7),(.42,Z1-.5),(.42,Z1)],or_,seg=24);p.location=(x,y,0)
# panneaux : claire-voie en etoiles en bas et en haut, arc au milieu
ver,n,l,b=mat('verre');gl=n.new('ShaderNodeBsdfGlossy');gl.inputs['Roughness'].default_value=.02;tr=n.new('ShaderNodeBsdfTransparent');tr.inputs[0].default_value=(.97,.95,.88,1)
fr=n.new('ShaderNodeFresnel');fr.inputs[0].default_value=1.35;mx=n.new('ShaderNodeMixShader');l.new(fr.outputs[0],mx.inputs[0]);l.new(tr.outputs[0],mx.inputs[1]);l.new(gl.outputs[0],mx.inputs[2]);l.new(mx.outputs[0],n['Material Output'].inputs[0])
def etoile(cx,cz,r):
    return [(cx+(r if k%2==0 else r*.765)*math.cos(k*math.pi/8),cz+(r if k%2==0 else r*.765)*math.sin(k*math.pi/8)) for k in range(16)]
L2=3.0
for k in range(6):
    A,B=np.array(S(k,6.35)),np.array(S(k+1,6.35));m_=(A+B)/2;u=(B-A)/np.linalg.norm(B-A)
    P=lambda x,z:(m_[0]+u[0]*x,m_[1]+u[1]*x,z)
    w=np.linalg.norm(B-A)/2-.35
    def trait(pts,r=.10,ferme=False): fil([P(x,z) for x,z in pts],r,or_,ferme,res=2)
    for z in(Z0+.15,Z0+4.1,Z1-.15): trait([(-w,z),(w,z)],.14)
    # etoiles du bas : 2 rangees, 3 colonnes
    c=2*w/3
    for i in range(3):
        for j in range(2):
            cx,cz=-w+c*(i+.5),Z0+.2+1.9*(j+.5);trait(etoile(cx,cz,.93),.075,True);trait(etoile(cx,cz,.46),.05,True)
            for a in range(4):
                t=a*math.pi/2+math.pi/4;trait([(cx+.40*math.cos(t),cz+.40*math.sin(t)),(cx+1.33*math.cos(t),cz+1.33*math.sin(t))],.05)
    # arc outrepasse
    zc=Z1-3.6;arc=[(-w,Z0+4.2),(-w,zc)]+[(-w*math.cos(t)*(1-.0*t),zc+3.0*math.sin(t)**.85) for t in np.linspace(0,math.pi,40)][1:-1]+[(w,zc),(w,Z0+4.2)]
    trait(arc,.13)
    for s in(-1,1):
        cx=s*(w-.62);trait(etoile(cx,Z1-.85,.5),.05,True)
    maille('v',[P(-w,Z0+4),P(w,Z0+4),P(w,Z1),P(-w,Z1)],[(0,1,2,3)],ver,False)
# bougie
cire,n,l,b=mat('cire',(.80,.60,.40),.5);b.inputs['Subsurface Weight'].default_value=.0
geo=n.new('ShaderNodeTexCoord');sx=n.new('ShaderNodeSeparateXYZ');l.new(geo.outputs['Object'],sx.inputs[0])
mr=n.new('ShaderNodeMapRange');mr.inputs['From Min'].default_value=5;mr.inputs['From Max'].default_value=9.6;l.new(sx.outputs[2],mr.inputs[0])
pw=n.new('ShaderNodeMath');pw.operation='POWER';pw.inputs[1].default_value=2.2;l.new(mr.outputs[0],pw.inputs[0])
ml=n.new('ShaderNodeMath');ml.operation='MULTIPLY';ml.inputs[1].default_value=.9;l.new(pw.outputs[0],ml.inputs[0]);l.new(ml.outputs[0],b.inputs['Emission Strength']);b.inputs['Emission Color'].default_value=(1,.42,.12,1)
ZB=9.6
tour([(0,2.2),(2.1,2.2),(2.12,2.4),(2.1,ZB-.3),(2.0,ZB-.02),(1.8,ZB+.04),(1.55,ZB-.08),(1.1,ZB-.22),(0,ZB-.26)],cire,cote=lambda a:1+.012*math.sin(3*a)+.008*math.sin(7*a+1))
meche,*_=mat('meche',(.02,.012,.008),.9);fil([(0,0,ZB-.3),(.03,0,ZB+.1),(.10,.02,ZB+.42)],.055,meche)
fm,n,l,b=mat('flamme');em=n.new('ShaderNodeEmission');tc=n.new('ShaderNodeTexCoord');sx=n.new('ShaderNodeSeparateXYZ');l.new(tc.outputs['Object'],sx.inputs[0])
cr=rampe(n,l,sx.outputs[2],(0,(.10,.16,.8)),(.16,(.9,.30,.05)),(.42,(1,.62,.20)),(.95,(1,.50,.12)));l.new(cr.outputs[0],em.inputs[0])
lw=n.new('ShaderNodeLayerWeight');lw.inputs[0].default_value=.35;tr=n.new('ShaderNodeBsdfTransparent');mx=n.new('ShaderNodeMixShader');l.new(lw.outputs['Facing'],mx.inputs[0]);l.new(em.outputs[0],mx.inputs[1]);l.new(tr.outputs[0],mx.inputs[2]);l.new(mx.outputs[0],n['Material Output'].inputs[0])
prof=[(0,0)]+[(.42*math.sin(math.pi*u**.62)**1.15*(1-.25*u),u) for u in np.linspace(.03,.97,30)]+[(0,1)]
fl=tour(prof,fm,seg=48);fl.location=(.05,0,ZB+.12);fl.visible_shadow=False;fl.visible_diffuse=False
base=np.array([v.co[:] for v in fl.data.vertices])
pt=bpy.data.lights.new('feu','POINT');pt.shadow_soft_size=.16;pt.color=(1,.52,.20);po=lier(bpy.data.objects.new('feu',pt))
# decor : tablette et mur
mur=enduit('mur',(.006,.050,.040),(.016,.105,.082),.6,.05);pl=enduit('table',(.010,.050,.038),(.022,.10,.075),.32,.08)
sol(pl,600,-1.05);W_=300;maille('mur',[(-W_,13,-2),(W_,13,-2),(W_,13,400),(-W_,13,400)],[(0,1,2,3)],mur,False)
soleil((-1.0,-.75,1.05),.55,(.45,.70,1),2.5,(60,.3),40)
panneau((-34,-20,40),(0,0,12),9000,22,(.55,.78,1));panneau((40,6,30),(0,0,16),5200,10,(1,.75,.45))
monde((.03,.08,.08),.35)
# allumette : elle approche, allume la meche, se retire
al=bpy.data.objects.new('allumette',None);lier(al)
pin,*_=mat('pin',(.62,.42,.22),.7);br,*_=mat('brule',(.015,.01,.008),.9)
q1=fil([(0,0,0),(5.5,-6.5,3.6)],.13,pin);q2=fil([(-.05,.06,-.03),(.5,-.6,.33)],.15,br)
fm2=fm.copy();e2=[x for x in fm2.node_tree.nodes if x.type=='EMISSION'][0];e2.inputs[1].default_value=9
q3=tour(prof,fm2,seg=32);q3.scale=(.7,.7,1.5);q3.location=(.1,-.12,.0);q3.visible_shadow=False;q3.visible_diffuse=False
pa=bpy.data.lights.new('feu2','POINT');pa.shadow_soft_size=.15;pa.color=(1,.52,.20);q4=lier(bpy.data.objects.new('feu2',pa));q4.location=(.15,-.2,.9)
for q in(q1,q2,q3,q4): q.parent=al
# coupelle de dattes
cer,n,l,b=mat('ceramique',(.86,.80,.66),.25);b.inputs['Coat Weight'].default_value=.5
cx_,cy_=11.5,-3.2
c=tour([(0,.0),(2.0,.0),(2.1,.25),(3.4,1.1),(4.3,2.3),(4.42,2.35),(4.4,2.2),(3.4,.95),(2.0,.4),(0,.35)],cer);c.location=(cx_,cy_,-1.05)
o2=tour([(4.3,2.3),(4.46,2.42),(4.42,2.22)],or_);o2.location=(cx_,cy_,-1.03)
dat,n,l,b=mat('datte',(.105,.030,.010),.28);b.inputs['Coat Weight'].default_value=.6
relief(n,l,b,bruit(n,l,3.2,4,.6,mapping=(1,1,.22),dist=.6).outputs[0],.9,.16)
def datte(x,y,z,rz,ry):
    d=tour([(0,-1.75)]+[(.86*math.sin(u)**.75,-1.72*math.cos(u)) for u in np.linspace(.12,3.02,24)]+[(0,1.75)],dat,seg=40,cote=lambda a:1+.03*math.sin(5*a+x));d.location=(x,y,z);d.rotation_euler=(0,ry,rz);return d
for x,y,z,rz,ry in[(-1.5,-1.2,.55,.3,1.5),(1.2,-1.5,.6,-.5,1.45),(0,1.3,.6,.1,1.6),(2.1,.5,.75,1.2,1.5),(-2.1,.7,.75,1.9,1.55),(-.4,-.3,1.95,.8,1.4),(1.3,-.3,2.0,-.3,1.65),(.2,-1.9,1.75,.0,1.5)]: datte(cx_+x,cy_+y,z+.55,rz,ry)
datte(5.2+2.2,-9.5,-.25,.5,1.57)
def vacille(t): return 1+.07*math.sin(2*math.pi*1.7*t)+.05*math.sin(2*math.pi*3.1*t+1)+.03*math.sin(2*math.pi*5.3*t+2)
def anime(t):
    # allumette
    e=ez(t/.7);r=ez((t-1.25)/.9);al.location=(.12+1.6*(1-e)+7*r,-.02-2.0*(1-e)-8*r,ZB+.45+.9*(1-e)+5*r);pa.energy=2600*vacille(t+.4)*(1 if t<3 else 0)
    for q in(q1,q2,q3): q.hide_render=t>3
    i=.02+.98*ez((t-.75)/.9);v=vacille(t);pt.energy=9500*i*v;hx=.10*math.sin(2*math.pi*.9*t)+.05*math.sin(2*math.pi*2.3*t)
    po.location=(.05+hx*.6,.03*math.sin(5*t),ZB+.95)
    h=2.15*(.0+1.0*i)*(1+.06*(v-1)/.1);w=.92*(.1+.9*i);q=base.copy();u=q[:,2].copy()
    q[:,0]=q[:,0]*w+hx*u**2;q[:,1]*=w;q[:,2]=u*h
    fl.data.vertices.foreach_set('co',q.astype('f').ravel());fl.data.update()
    em.inputs[1].default_value=9*i*v;sx_=cr.color_ramp.elements
    for e,p in zip(sx_,(0,.16,.42,.95)): e.position=min(1,p)
    ml.inputs[1].default_value=.9*i*v
def camera(t):
    if t<3.2: u=t/3.2;return [.05,0,ZB+.9,22+9*u,8+1.5*u,46,9.4-1.0*u,.8]
    if t<6.2: u=(t-3.2)/3;return [2.2-1.6*u,-5.4,4.4+.5*u,56-14*u,12,52,9.6,1.3]
    u=ez((t-6.2)/4.2);v=(t-6.2)/8.8
    a=[0,-2,22,4,16,60,14,1.4];b=[1.6,0,11.6,24,9.5,150,60,1.1];s=mel(a,b,u)
    s[5]=math.exp(math.log(60)+(math.log(150)-math.log(60))*u);s[6]=math.exp(math.log(14)+(math.log(62)-math.log(14))*u)*(1-.045*v);s[3]+=5*v;return s
if __name__=='__main__': rendre(camera,anime,ev=float(os.environ.get('EV','.45')),rebonds=2)
