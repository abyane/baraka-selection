"""Musique originale d'une pub (15 s) : oud, ney, nappe, coups graves aux changements de plan, bruitages.
Usage : python3 musique.py <graine> <maqam> <bruitage> <sortie.wav>   (une graine par video, jamais la meme)
Accents a 3,2 s, 6,2 s, 9,05 s et 13,5 s, cales sur les plans et les textes."""
import sys,wave,numpy as np
graine,maq,bru,out=int(sys.argv[1]),sys.argv[2],sys.argv[3].split(','),sys.argv[4]
SR=44100;D=15.0;N=int(SR*D);rng=np.random.default_rng(graine);t=np.arange(N)/SR;L=np.zeros(N);R=np.zeros(N);wet=np.zeros(N)
G={'hijaz':[0,1,4,5,7,8,10],'nahawand':[0,2,3,5,7,8,10],'kurd':[0,1,3,5,7,8,10],'ajam':[0,2,4,5,7,9,11],'rast':[0,2,4,5,7,9,10],'saba':[0,1,3,4,7,8,10],'hijazkar':[0,1,4,5,7,8,11]}[maq]
f0=146.83*2**(rng.choice([-2,-1,0,1,2,3])/12);deg=lambda k:f0*2**((G[k%7]+12*(k//7))/12)
def add(s,t0,pan=0,g=1,w=.5):
    i=int(t0*SR);j=min(N,i+len(s));s=s[:j-i]*g;L[i:j]+=s*np.sqrt((1-pan)/2);R[i:j]+=s*np.sqrt((1+pan)/2);wet[i:j]+=s*w
def oud(f,dur=3.2):
    n0=int(SR*dur);n=int(n0*1.02);P=int(SR/f);b=rng.uniform(-1,1,P);b=np.convolve(np.r_[b,b,b],np.ones(9)/9,'same')[P:2*P];b-=np.roll(b,P//5)*.6
    o=np.empty(n);c=b
    for s in range(0,n,P): e=min(P,n-s);o[s:s+e]=c[:e];c=.4984*(c+np.roll(c,-1))
    o=np.interp(np.arange(n0)*f*(P+.5)/SR,np.arange(n),o);d=int(.011*SR);o2=np.r_[np.zeros(d),o[:-d]]*.5
    return (o+o2)*np.minimum(1,np.arange(n0)/(.003*SR))*np.minimum(1,(n0-np.arange(n0))/(.3*SR))
# melodie : marche dans la gamme, phrases posees entre les accents
pas=rng.choice([.38,.42,.46,.52]);k=int(rng.choice([4,7]));mel=[]
def phrase(a,b,k,cible,f):
    x=a;prem=True
    while x<b-.25:
        mel.append((x,k,f*(1.15 if prem else rng.uniform(.75,1))));prem=False
        if rng.random()<.22: mel.append((x+pas/2,k+1,f*.45))
        x+=pas*rng.choice([1,1,1,1.5,2]);k+=int(np.sign(cible-k)*rng.choice([1,1,2]) if rng.random()<.62 else rng.choice([-1,1]));k=min(max(k,-2),11)
    return k
mel.append((.3,0,.8));k=phrase(.35,3.1,k,2,.75);mel.append((3.2,0,.6));k=phrase(3.2,6.0,k,5,.72)
mel+=[(6.2,0,.9),(6.2,-7,.7)];k=phrase(6.6,8.9,k,8,.7);mel+=[(9.05,7,.95),(9.05,0,.5)];phrase(10.7,13.2,7,1,.55);mel+=[(13.5,0,.85),(13.5,-7,.6)]
for a,d,g in mel: add(oud(deg(d)),a,rng.uniform(-.25,.25),.5*g,.6)
env=lambda a,b,at,rl:np.clip((t-a)/at,0,1)**1.5*np.clip((b-t)/rl,0,1)**1.5
for r,g,p in[(.5,.08,0),(.75,.04,-.5),(1,.026,.5),(1.0033,.026,-.3),(1.5,.013,.6)]:
    f=f0*r;add(np.sin(2*np.pi*f*t+rng.uniform(0,6))*env(0,15,1.2,2.4)*(.8+.2*np.sin(2*np.pi*t/6+f))*(1+.5*np.clip((t-6.2)/3,0,1)),0,p,g,.4)
def ney(f,dur,g):
    n=int(SR*dur);x=np.arange(n)/SR;v=1+.006*np.clip((x-.35)/.5,0,1)*np.sin(2*np.pi*5.1*x);ph=2*np.pi*np.cumsum(f*v)/SR
    return g*np.minimum(1,x/.22)*np.minimum(1,(dur-x)/.5)*(np.sin(ph)+.35*np.sin(2*ph)+.12*np.sin(3*ph)+.22*np.convolve(rng.normal(0,1,n),np.ones(14)/14,'same'))
q=int(rng.choice([7,9,11]))
for a,d,du,g in[(8.95,q,1.9,.085),(10.6,q+1,.55,.06),(11.0,q,2.2,.075),(13.0,q-int(rng.choice([2,3])),1.8,.055)]: add(ney(deg(d),du,g),a,.1,.6,1.1)
def dum():
    n=int(1.1*SR);x=np.arange(n)/SR;return np.sin(2*np.pi*(46*x+30/14*(1-np.exp(-x*14))))*np.exp(-x*4.2)
for a,g in[(3.2,.3),(6.2,.45),(9.05,.38),(13.5,.28)]: add(dum(),a,0,g,.25)
def souffle(a,d,g,l=40,mont=True):
    n=int(d*SR);x=np.arange(n)/n;no=np.convolve(rng.normal(0,1,n),np.ones(l)/l,'same');e=x**2.5*np.minimum(1,(1-x)/.04) if mont else np.sin(np.pi*x)**1.5
    add(no*e,a,0,g,.6)
souffle(6.2,2.85,.2)
def clic(f):
    n=int(.09*SR);x=np.arange(n)/SR;return np.sin(2*np.pi*f*x)*np.exp(-x*95)+.5*np.sin(2*np.pi*f*2.37*x)*np.exp(-x*150)+.25*rng.normal(0,1,n)*np.exp(-x*420)
def tinte(f):
    n=int(1.6*SR);x=np.arange(n)/SR;return sum(a*np.sin(2*np.pi*f*r*x)*np.exp(-x*d) for r,a,d in[(1,1,3),(2.76,.5,5),(5.4,.25,9)])
if 'flamme' in bru:
    souffle(.55,.5,.5,6,False)
    for a in rng.uniform(.8,14,70): add(clic(rng.uniform(2500,5000)),a,rng.uniform(-.4,.4),rng.uniform(.008,.03),.3)
if 'tissu' in bru:
    souffle(.1,2.8,.10,12,False);souffle(3.3,2.4,.16,18,False);souffle(6.3,2.9,.34,14,False);add(dum(),9.2,0,.3,.2)
if 'bois' in bru:
    for a in(.4,3.35,6.3,9.1): add(clic(rng.uniform(500,800)),a,-.1,.3,.6)
if 'metal' in bru:
    for a in(3.25,9.1): add(tinte(rng.uniform(1500,2200)),a,.2,.035,.9)
if 'carillon' in bru:
    for a,k,g in[(4.0,7,.07),(4.45,9,.05),(4.9,11,.045)]: add(tinte(deg(k)*2),a,.15,g,1.0)
if 'papier' in bru:
    for a in(.5,1.7,3.6,4.8,6.6,7.5): souffle(a,.45,.22,4,False)
if 'clic' in bru:
    for a in(.6,1.4,2.2,3.6,4.4,5.2): add(clic(2600),a,.1,.14,.3)
M=int(2.8*SR);x=np.arange(M)/SR;F=1<<20
def rv(s):
    ir=rng.normal(0,1,M)*np.exp(-x*2.5);ir=np.convolve(ir,np.ones(6)/6,'same');ir[:int(.018*SR)]=0;ir/=np.sqrt((ir**2).sum());return np.fft.irfft(np.fft.rfft(s,F)*np.fft.rfft(ir,F),F)[:N]
o=np.stack([L+.33*rv(wet),R+.33*rv(wet)],1)*(np.minimum(1,t/.05)*np.clip((15-t)/1.2,0,1))[:,None];o=np.tanh(o/np.abs(o).max()*1.25);o*=.89/np.abs(o).max()
w=wave.open(out,'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((o*32767).astype('<i2').tobytes());w.close()
