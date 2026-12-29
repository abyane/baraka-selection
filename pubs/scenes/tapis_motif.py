"""Dessine le motif du tapis (couleur + relief) : 24 px par cm, 70 x 115 cm."""
import sys,math,numpy as np
from PIL import Image,ImageDraw,ImageFilter
E=24;W,H=70*E,115*E
VERT=(14,74,55);SOMBRE=(9,52,40);IVOIRE=(226,208,170);OR=(196,146,68)
im=Image.new('RGB',(W,H),SOMBRE);hm=Image.new('L',(W,H),200);d=ImageDraw.Draw(im);g=ImageDraw.Draw(hm)
c=lambda v:v*E
def pts(p): return [(c(x),c(115-y)) for x,y in p]     # y vers le haut
def cadre(m,coul): d.rectangle([c(m),c(m),W-c(m),H-c(m)],fill=coul)
def ligne(p,l,coul=None,creux=60,ferme=False):
    q=pts(p+([p[0],p[1]] if ferme else []))
    if coul: d.line(q,fill=coul,width=int(c(l)),joint='curve')
    g.line(q,fill=creux,width=max(3,int(c(l*.55 if coul is None else .16))),joint='curve')
def rect(m): return [(m,m),(70-m,m),(70-m,115-m),(m,115-m)]
def etoile(x,y,r,k_=.765,a0=0): return [(x+(r if k%2==0 else r*k_)*math.cos(k*math.pi/8+a0),y+(r if k%2==0 else r*k_)*math.sin(k*math.pi/8+a0)) for k in range(16)]
def plein(p,coul): d.polygon(pts(p),fill=coul)
cadre(1.6,IVOIRE);cadre(2.4,VERT);cadre(8.6,IVOIRE);cadre(9.3,SOMBRE)
for m in(1.6,2.4,8.6,9.3): ligne(rect(m),.12,None,40,True)
# bordure d'etoiles
nx,ny=11,18
P=[(5.5+i*59/(nx-1),y) for i in range(nx) for y in(5.5,109.5)]+[(x,5.5+j*104/(ny-1)) for j in range(1,ny-1) for x in(5.5,64.5)]
for x,y in P:
    plein(etoile(x,y,2.55),OR);plein(etoile(x,y,2.05),VERT);plein(etoile(x,y,1.35),IVOIRE);plein(etoile(x,y,.6),VERT)
    ligne(etoile(x,y,2.55),.1,None,50,True);ligne(etoile(x,y,1.35),.1,None,80,True)
# ecoincons : treillis d'etoiles
p=7.0
for i in range(-1,9):
    for j in range(-1,17):
        x,y=35+(i-3.5)*p,14+j*p
        if 10.5<x<59.5 and 10.5<y<104.5: ligne(etoile(x,y,p*.5),.16,(28,98,72),110,True);ligne(etoile(x,y,p*.27),.14,(28,98,72),130,True)
# mihrab : arc brise en accolade
def arc(dx,haut,base,ep):
    y1=66;q=[(35-dx,base),(35-dx,y1)]
    for t in np.linspace(0,1,40)[1:]:
        # epaule ronde puis pointe
        x=dx*(1-t)**.62 if t<1 else 0;yy=y1+(haut-y1)*(math.sin(t*math.pi/2)*.72+.28*t**3.2)
        q.append((35-x,yy))
    return q+[(70-x,y) for x,y in q[::-1][1:]]
for dx,h_,b_,coul in[(22.6,101.5,12.6,OR),(21.7,100.2,13.4,IVOIRE),(20.6,98.7,14.4,VERT),(19.0,96.6,15.8,OR),(18.7,96.2,16.1,(13,70,52))]:
    a=arc(dx,h_,b_,0);plein(a,coul);ligne(a,.12,None,45,True)
# lampe suspendue
ligne([(35,95),(35,88.5)],.22,OR,120);L=[(34,88.5),(36,88.5),(36.5,87.3),(38.6,85.4),(39,83.6),(37.7,81.6),(36,80.7),(36.6,79.4),(33.4,79.4),(34,80.7),(32.3,81.6),(31,83.6),(31.4,85.4),(33.5,87.3)]
plein(L,OR);ligne(L,.1,None,60,True);plein(etoile(35,83.7,1.7),(13,70,52));plein(etoile(35,83.7,.9),IVOIRE)
# frise du bas
for i in range(5):
    x=35+(i-2)*6.6;plein(etoile(x,21.5,2.7),OR);plein(etoile(x,21.5,2.25),(13,70,52));plein(etoile(x,21.5,1.2),IVOIRE);ligne(etoile(x,21.5,2.7),.1,None,50,True)
rng=np.random.default_rng(1);A=np.asarray(im.filter(ImageFilter.GaussianBlur(1.6))).astype(float);n=np.asarray(Image.fromarray((rng.uniform(0,1,(H//3,W//3))*255).astype('uint8')).resize((W,H),3)).astype(float)/255
Image.fromarray(np.clip(A*(.86+.28*n[...,None]),0,255).astype('uint8')).save(sys.argv[1]+'/tapis_c.png');hm.filter(ImageFilter.GaussianBlur(5)).save(sys.argv[1]+'/tapis_h.png')
