"""python3 monter.py <id> <dossier images> <dossier sortie> : textes + musique + montage -> <id>.mp4, <id>-couverture.jpg
Les images manquantes d'un plan lent sont interpolees ; lire pubs.json pour les textes."""
import subprocess as S,os,sys,json,glob,shutil
ici=os.path.dirname(os.path.abspath(__file__));id_,src,out=sys.argv[1:4];pub=next(p for p in json.load(open(ici+'/pubs.json'))['pubs'] if p['id']==id_)
T=f'/tmp/montage-{id_}';shutil.rmtree(T,ignore_errors=True);os.makedirs(T);os.makedirs(out,exist_ok=True)
json.dump(pub['ecran'],open(T+'/ecran.json','w'));S.check_call(['node',ici+'/textes.js',T+'/ecran.json',T+'/o'],env={**os.environ,'NODE_PATH':S.getoutput('npm root -g')})
S.check_call([sys.executable,ici+'/musique.py',*map(str,pub['musique']),T+'/son.wav'])
have=sorted(int(os.path.basename(f)[:4]) for f in glob.glob(src+'/*.png'));H=set(have);segs=[];plans=[0,78,150,360]
for a,b in zip(plans,plans[1:]):          # jamais d'interpolation a travers une coupe
    f=a
    while f<b:
        n=1
        while f+n<b and f+n not in H: n+=1
        pas=n;g=f
        while g+pas<=b and (g+pas in H or g+pas==b) and all(k not in H for k in range(g+1,g+pas)): g+=pas
        if g==f: g=min(f+pas,b)
        segs.append((f,g,pas));f=g
print(segs);L=[]
for k,(a,b,p) in enumerate(segs):
    d=f'{T}/s{k}';os.mkdir(d);fr=[f for f in range(a,b,p)]
    if p>1 and b<360 and b in H and b not in plans: fr.append(b)
    fr+=[fr[-1]]*3
    if p==1: fr=list(range(a,b))
    for i,f in enumerate(fr): os.symlink(os.path.abspath(f'{src}/{f:04d}.png'),f'{d}/{i:04d}.png')
    vf=[] if p==1 else ['-vf','minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none']
    S.check_call(['ffmpeg','-v','error','-y','-framerate',f'24/{p}','-i',d+'/%04d.png',*vf,'-frames:v',str(b-a),'-r','24','-c:v','libx264','-qp','6','-preset','ultrafast','-pix_fmt','yuv444p',d+'.mkv']);L.append(d+'.mkv')
n=len(L);fc=''.join(f'[{i}]setpts=PTS-STARTPTS,settb=1/24[c{i}];' for i in range(n))+''.join(f'[c{i}]' for i in range(n))+f"concat=n={n},scale=1080:1920:flags=lanczos,unsharp=5:5:.45,eq=contrast=1.04:saturation=1.04[v];[v][{n}]overlay=format=auto,noise=alls=3:allf=t,format=yuv420p[o]"
S.check_call(['ffmpeg','-v','error','-y',*sum((['-i',x] for x in L),[]),'-framerate','24','-i',T+'/o/%04d.png','-i',T+'/son.wav','-filter_complex',fc,'-map','[o]','-map',f'{n+1}:a','-af','volume=-2.5dB','-c:v','libx264','-crf','18','-maxrate','14M','-bufsize','28M','-preset','medium','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-movflags','+faststart','-t','15',f'{out}/{id_}.mp4'])
S.check_call(['ffmpeg','-v','error','-y','-ss','14','-i',f'{out}/{id_}.mp4','-frames:v','1','-q:v','2',f'{out}/{id_}-couverture.jpg'])
# version TikTok : couverture sur les 0,25 premieres secondes (la 1re image sert de vignette)
S.check_call(['ffmpeg','-v','error','-y','-i',f'{out}/{id_}.mp4','-i',f'{out}/{id_}-couverture.jpg','-filter_complex',"[0][1]overlay=enable='lt(t,.25)',format=yuv420p",'-c:v','libx264','-crf','18','-maxrate','14M','-bufsize','28M','-c:a','copy','-movflags','+faststart',f'{out}/{id_}-tiktok.mp4'])
